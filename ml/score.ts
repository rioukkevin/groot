/**
 * Scores the chat's understanding on a labelled prompt set, the way the page
 * acts on it: a sure intent moves the cursor, an unsure one (or "unknown")
 * shows suggestions. Shared by tests/prompts.test.ts (the quality gates) and
 * ml/bench.mts (the readable report).
 */
import { readdirSync, readFileSync } from "node:fs";

import { getContent } from "@/content";
import { respond, type Reply } from "@/fantome/chat/respond";
import { goalTarget, type Goal } from "@/fantome/ghost/plan";
import { firstGoal } from "@/fantome/ghost/tours";
import { strings } from "@/fantome/i18n";
import { parseChatModel } from "@/shared/llm/chat-model";
import { setFullModel } from "@/shared/llm/model-tiers";
import { norm } from "@/shared/llm/slots";
import { understand, type Understanding } from "@/shared/llm/understand";

import manifest from "@/public/models/chat-manifest.json";

import type { Locale } from "@/shared/content/locale";

export interface Prompt {
  q: string;
  intent: string;
  project?: string;
  role?: string;
  game?: string;
  /** A second, blind labelling disagreed: the prompt reads two ways. Scored,
   *  reported, kept out of the quality gates. */
  ambiguous?: true;
}

export interface Outcome {
  row: Prompt;
  /** What the page acts on: the intent, or "unknown" when it offers suggestions instead. */
  got: string;
  confidence: number;
  /** The page acts on the right intent (and on the named project, role or game). */
  ok: boolean;
  /** Acts on the wrong intent: the cursor goes somewhere it should not. The costly miss. */
  wrong: boolean;
  /** A labelled project, role or game the page did not pick up (intent right). */
  slotMiss: boolean;
  /** The chat's reply to the prompt, and where the cursor heads first ("line": it stays). */
  reply: Reply;
  to: string;
  /** The reply carries out what the page understood: suggestions when
   *  unsure, the project's row or gallery, the role, the game's tab. */
  answered: boolean;
}

/** Whether a reply carries out what the page understood (`got`, and the
 *  project, role or game found): the mapping's half of the job. */
function carriesOut(u: Understanding, got: string, reply: Reply, goal: Goal | undefined, to: string): boolean {
  if (got === "unknown") return reply.kind === "line";
  if (u.project && (got === "get_project" || got === "get_photos"))
    return (goal?.kind === "panel" || goal?.kind === "image") && goal.project === u.project;
  if (u.role && got === "get_role") return goal?.kind === "role" && goal.key === u.role;
  if (u.game && got === "play_game") return to === `games-tab-${u.game}`;
  return true;
}

export interface Score {
  total: number;
  ok: number;
  wrong: number;
  /** Rows labelled with a slot whose intent was right, and how many of them got the slot. */
  slots: { total: number; ok: number };
  byIntent: Record<string, { total: number; ok: number; wrong: number }>;
  outcomes: Outcome[];
}

export const promptsPath = (l: Locale) => `tests/data/prompts.${l}.json`;
export const readPrompts = (l: Locale): Prompt[] => JSON.parse(readFileSync(promptsPath(l), "utf8")) as Prompt[];

/** Puts the shipped full-tier model of `l` on duty, as the page has it once loaded. */
export function loadFullModel(l: Locale) {
  const buf = readFileSync(`public${manifest[l].file}`);
  setFullModel(l, parseChatModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer));
}

/** The key two prompts collide on: case, accents and punctuation aside. */
export const promptKey = (q: string) => norm(q);

/**
 * Whether a prompt is one the models train on, in either language: a golden
 * question, an unknown row, or a template once its {slots} are filled from
 * ml/data/slots.json. The training noise (typos, lead-ins) is not undone: a
 * prompt that matches a noised row is still a fair test.
 */
export function trainedOn(): (q: string) => boolean {
  const exact = new Set<string>();
  const patterns: RegExp[] = [];
  const slots = JSON.parse(readFileSync("ml/data/slots.json", "utf8")) as Record<Locale, Record<string, string[]>>;
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  for (const l of ["fr", "en"] as Locale[]) {
    const fill = (name: string) => `(${(slots[l][name] ?? []).map((v) => esc(norm(v))).join("|")})`;
    const add = (x: string) => {
      if (!x.includes("{")) return void exact.add(norm(x));
      const parts = x.split(/\{(\w+)\}/);
      const src = parts.map((part, i) => (i % 2 ? fill(part) : esc(norm(part)))).join(" ?");
      patterns.push(new RegExp(`^ ?${src} ?$`));
    };
    const walk = (x: unknown): void => {
      if (typeof x === "string") add(x);
      else if (Array.isArray(x)) x.forEach(walk);
      else if (x && typeof x === "object") {
        const q = (x as { q?: unknown }).q;
        if (typeof q === "string") add(q);
        else Object.values(x).forEach(walk);
      }
    };
    for (const f of readdirSync(`ml/data/${l}`).filter((f) => /^(questions\.|templates\.|unknown\.json$)/.test(f)))
      walk(JSON.parse(readFileSync(`ml/data/${l}/${f}`, "utf8")));
  }
  return (q) => {
    const k = norm(q);
    return exact.has(k) || patterns.some((re) => re.test(k));
  };
}

export async function score(rows: Prompt[], l: Locale): Promise<Score> {
  const content = getContent(l);
  const t = strings(l);
  const outcomes: Outcome[] = [];
  for (const row of rows) {
    const u = await understand(row.q, l, content);
    const reply = respond(u, { content, locale: l, t, question: row.q, last: null });
    // What the page does, which is what counts: respond() acts on some unsure
    // understandings (a project or role named outright, AI named), and offers
    // suggestions for the rest.
    const still = reply.kind === "line" && (reply.say === t.chat.say.unknown || reply.say === t.chat.say.unsure);
    const got = still ? "unknown" : u.intent;
    const goal = reply.kind === "tour" ? firstGoal(reply.script) : undefined;
    const to = reply.kind === "line" ? "line" : goal ? goalTarget(goal) : "none";
    const slotted = !!(row.project || row.role || row.game);
    const slotOk =
      (!row.project || u.project === row.project) &&
      (!row.role || u.role === row.role) &&
      (!row.game || u.game === row.game);
    const intentOk = got === row.intent;
    outcomes.push({
      row,
      got,
      confidence: u.confidence,
      ok: intentOk && slotOk,
      wrong: got !== "unknown" && got !== row.intent,
      slotMiss: intentOk && slotted && !slotOk,
      reply,
      to,
      answered: carriesOut(u, got, reply, goal, to),
    });
  }
  const byIntent: Score["byIntent"] = {};
  for (const o of outcomes) {
    const b = (byIntent[o.row.intent] ??= { total: 0, ok: 0, wrong: 0 });
    b.total++;
    if (o.ok) b.ok++;
    if (o.wrong) b.wrong++;
  }
  const slotted = outcomes.filter((o) => (o.row.project || o.row.role || o.row.game) && o.got === o.row.intent);
  return {
    total: outcomes.length,
    ok: outcomes.filter((o) => o.ok).length,
    wrong: outcomes.filter((o) => o.wrong).length,
    slots: { total: slotted.length, ok: slotted.filter((o) => !o.slotMiss).length },
    byIntent,
    outcomes,
  };
}

export const pct = (n: number, d: number) => (d ? (100 * n) / d : 100);
