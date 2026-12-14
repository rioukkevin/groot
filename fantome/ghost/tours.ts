/**
 * Tours: one choreography per intent, written as data. A tour states goals
 * ("reach the Technis role, section Shipped") and gestures (mark, hover,
 * click); the planner (plan.ts) picks the path to each goal and the player
 * (player.ts) performs it. Pure: content in, script out — so the golden test
 * can read a tour's first goal without a browser.
 *
 * Words: what is said about Kévin comes from the content; interface lines
 * come from fantome/i18n.ts.
 */
import { PANEL_WHAT, ref, type Goal, type Ref, type SectionId } from "./plan";

import { gameStrings } from "../games/strings";
import { socialLinks } from "../lib/profile";

import type { Strings } from "../i18n";
import type { Role, SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";
import type { Game } from "@/shared/llm/slots";

import { email as emailOf, roleOfProject } from "@/shared/content/derive";

export type Action =
  | { do: "reach"; goal: Goal }
  /** Highlight the first `.t` of the element (or the element itself). */
  | { do: "mark"; ref: Ref }
  /** Highlight every `.t` inside the element, one after the other. */
  | { do: "markAll"; ref: Ref }
  | { do: "hover"; ref: Ref; ms: number }
  | { do: "click"; ref: Ref }
  /** Light a method stage (`.lit`). */
  | { do: "lit"; ref: Ref }
  /** Light the chat's loop up to step n (0 human, 1 need, 2 AI, 3 dev). */
  | { do: "phase"; n: number }
  /** Append a crumb to the caption. */
  | { do: "trace"; text: string }
  | { do: "say"; text: string }
  | { do: "wait"; ms: number };

export type Script = Action[];

/** What the last answer was about, for "more" and the contextual suggestions. */
export type Last = { kind: "project" | "photos"; key: string } | { kind: "role"; key: string } | { kind: "offer-tour" } | null;

export interface TourCtx {
  content: SiteContent;
  locale: Locale;
  t: Strings;
}

const page = (target: string, section: SectionId | "header", sel?: string): Action => ({
  do: "reach",
  goal: { kind: "page", ref: ref(target, sel), section },
});

/** The section of a role worth showing first: what was shipped or solved. */
export function pickSection(role: Role): number {
  const i = role.sections.findIndex((s) => /^(Livré|Shipped|Résolu|Solved|Construit|Built)$/.test(s.label ?? ""));
  return i >= 0 ? i : Math.min(1, role.sections.length - 1);
}

/** Projects that touch AI, read from their stacks (Pandora, Gantt MCP). */
export const aiProjects = (c: SiteContent) => c.projects.filter((p) => p.stack.some((s) => /MCP|llama|whisper/i.test(s)));

export const roleName = (r: Role) => r.company || r.title;

export function profile({ t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.profile },
    page("profile", "profile", ".about .t"),
    { do: "phase", n: 3 },
    { do: "mark", ref: ref("profile", ".about .t") },
    { do: "hover", ref: ref("profile", ".portrait img"), ms: 500 },
  ];
}

export function availability({ content }: TourCtx): Script {
  return [
    { do: "say", text: content.profile.availability },
    page("availability", "profile"),
    { do: "phase", n: 3 },
    { do: "mark", ref: ref("availability") },
  ];
}

export function approach({ content, t }: TourCtx): Script {
  const script: Script = [{ do: "say", text: t.chat.say.approach }];
  content.method.stages.forEach((st, i) => {
    script.push(
      page(`method-stage-${i}`, "method", ".word"),
      { do: "phase", n: i },
      { do: "trace", text: st.word },
      { do: "lit", ref: ref(`method-stage-${i}`) },
      { do: "hover", ref: ref(`method-stage-${i}`, ".word"), ms: 420 },
    );
  });
  // The AI stage is the one this site is about.
  script.push({ do: "phase", n: 3 }, { do: "mark", ref: ref("method-stage-2") }, { do: "mark", ref: ref("method", ".ret .t") });
  return script;
}

export function contact({ content, t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.contact },
    page("email", "contact"),
    { do: "phase", n: 3 },
    { do: "mark", ref: ref("email") },
    ...socialLinks(content).map((l): Action => ({ do: "hover", ref: ref(`link-${l.label}`), ms: 320 })),
  ];
}

export function email({ content, t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.email(emailOf(content) ?? "") },
    page("email", "contact"),
    { do: "phase", n: 3 },
    { do: "mark", ref: ref("email") },
    { do: "click", ref: ref("email-copy") },
  ];
}

/** The CV of the page's language: shown and marked, not opened (it opens a new tab). */
export function resume({ locale, t }: TourCtx): Script {
  const cv = `cv-${locale}`;
  return [
    { do: "say", text: t.chat.say.resume },
    page(cv, "contact"),
    { do: "trace", text: t.h.cv },
    { do: "phase", n: 3 },
    { do: "hover", ref: ref(cv), ms: 400 },
    { do: "mark", ref: ref(cv, ".t") },
  ];
}

export function projects({ content, t }: TourCtx): Script {
  const [first] = content.projects;
  return [
    { do: "say", text: t.chat.say.projects(content.projects.length) },
    page(`project-${first.key}`, "projects"),
    { do: "phase", n: 3 },
    ...content.projects.map((p): Action => ({ do: "hover", ref: ref(`project-${p.key}`), ms: 170 })),
  ];
}

/** Open a project and mark its summary, then its first paragraph. */
export function project({ content, t }: TourCtx, key: string): Script {
  const p = content.projects.find((x) => x.key === key);
  if (!p) return [];
  return [
    { do: "say", text: t.chat.say.project(p.name) },
    { do: "reach", goal: { kind: "panel", project: p.key, ref: PANEL_WHAT } },
    { do: "trace", text: p.name },
    { do: "phase", n: 3 },
    { do: "mark", ref: PANEL_WHAT },
    { do: "mark", ref: ref("panel-section-0") },
    // Where it was built: the pill linking back to the role (pointed at, not clicked).
    ...(roleOfProject(content, p.key) ? [{ do: "hover", ref: ref("panel-role"), ms: 500 } as Action] : []),
  ];
}

/** The AI projects, one after the other: the planner decides how to go from one panel to the next. */
export function aiChain(ctx: TourCtx): Script {
  const list = aiProjects(ctx.content);
  const script: Script = [{ do: "say", text: ctx.t.chat.say.ai(list.map((p) => p.name).join(", ")) }];
  for (const p of list) {
    script.push(
      { do: "reach", goal: { kind: "panel", project: p.key, ref: PANEL_WHAT } },
      { do: "trace", text: p.name },
      { do: "phase", n: 3 },
      { do: "mark", ref: PANEL_WHAT },
      { do: "wait", ms: 700 },
    );
  }
  return script;
}

/** Open the gallery and step through the first images. */
export function photos({ content, t }: TourCtx, key: string): Script {
  const p = content.projects.find((x) => x.key === key);
  if (!p) return [];
  const n = p.images.length;
  return [
    { do: "say", text: t.chat.say.photos(p.name, n) },
    { do: "trace", text: p.name },
    { do: "reach", goal: { kind: "image", project: p.key, index: Math.min(3, Math.max(0, n - 1)) } },
    { do: "trace", text: t.chat.route.gallery },
    { do: "phase", n: 3 },
  ];
}

export function roles({ content, t }: TourCtx): Script {
  const [first] = content.roles;
  return [
    { do: "say", text: t.chat.say.roles(content.roles.length) },
    page(`role-${first.key}-toggle`, "roles"),
    { do: "phase", n: 3 },
    ...content.roles.map((r): Action => ({ do: "hover", ref: ref(`role-${r.key}-toggle`), ms: 170 })),
  ];
}

/** One role, landing on its most telling section. */
export function role({ content, t }: TourCtx, key: string): Script {
  const r = content.roles.find((x) => x.key === key);
  if (!r) return [];
  const i = pickSection(r);
  const sec = ref(`role-${r.key}-section-${i}`);
  return [
    { do: "say", text: t.chat.say.role(roleName(r), r.sections[i].label ?? "") },
    { do: "reach", goal: { kind: "role", key: r.key, section: i } },
    { do: "trace", text: roleName(r) },
    { do: "trace", text: r.sections[i].label ?? "" },
    { do: "phase", n: 3 },
    { do: "hover", ref: sec, ms: 260 },
    { do: "mark", ref: sec },
    // The projects built there, chip by chip.
    ...(r.projects ?? []).map((k): Action => ({ do: "hover", ref: ref(`role-${r.key}-project-${k}`), ms: 200 })),
  ];
}

export function education({ t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.education },
    page("education", "roles", "h3"),
    { do: "trace", text: t.h.education },
    { do: "phase", n: 3 },
    { do: "markAll", ref: ref("education") },
  ];
}

/** The stack row by row, then the AI table next to it, marked: the highlight of the section. */
export function skills({ content, t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.skills },
    page("stack", "stack", "h3"),
    { do: "phase", n: 3 },
    ...content.stack.map((_, i): Action => ({ do: "hover", ref: ref(`stack-${i}`), ms: 110 })),
    ...(content.aiSkills.length ? [{ do: "mark", ref: ref("ai-skills-0") } as Action] : []),
  ];
}

/** How Kévin works with AI: the AI table, every line marked. */
export function aiSkills({ t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.aiSkills },
    page("ai-skills", "stack", "h3"),
    { do: "trace", text: t.h.ai },
    { do: "phase", n: 3 },
    { do: "markAll", ref: ref("ai-skills") },
  ];
}

export function softSkills({ t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.soft },
    page("soft-skills", "stack", "h3"),
    { do: "trace", text: t.h.soft },
    { do: "phase", n: 3 },
    { do: "markAll", ref: ref("soft-skills") },
  ];
}

/** The chat reveals the rates (the planner's first step) before the cursor goes there. */
export function rates({ t }: TourCtx): Script {
  return [
    { do: "say", text: t.chat.say.rates },
    { do: "reach", goal: { kind: "rates" } },
    { do: "trace", text: t.h.rates },
    { do: "phase", n: 3 },
    { do: "markAll", ref: ref("rates", "ul") },
  ];
}

/**
 * The games section, for the guided tour: shown, never played (the board
 * ignores clicks that are not the AI's own move).
 */
export function games({ t }: TourCtx): Script {
  return [
    page("games-tab-tictactoe", "games"),
    { do: "trace", text: t.nav.games },
    { do: "phase", n: 3 },
    { do: "hover", ref: ref("games-tab-tictactoe"), ms: 300 },
    { do: "hover", ref: ref("game-board"), ms: 600 },
  ];
}

/** "Can we play?": the games, and the one named, if any, opened by its tab. The first move is the visitor's. */
export function play(ctx: TourCtx, game?: Game): Script {
  const { t, locale } = ctx;
  if (!game) return [{ do: "say", text: t.chat.say.games }, ...games(ctx)];
  const tab = `games-tab-${game}`;
  const name = gameStrings(locale).games[game];
  return [
    { do: "say", text: t.chat.say.game(name) },
    page(tab, "games"),
    { do: "trace", text: t.nav.games },
    { do: "trace", text: name },
    { do: "phase", n: 3 },
    { do: "click", ref: ref(tab) },
    { do: "hover", ref: ref("game-board"), ms: 500 },
  ];
}

/** Click FR/EN; the page changes language (the next page says so). */
export function language(): Script {
  return [page("lang-toggle", "header"), { do: "click", ref: ref("lang-toggle") }];
}

/** The guided tour behind the first suggestion. */
export function guided(ctx: TourCtx): Script {
  const { content, t } = ctx;
  const withRole = content.roles.find((r) => r.key === "technis") ?? content.roles[0];
  const withPhotos = content.projects.find((p) => p.key === "muscintime") ?? content.projects[0];
  return [
    { do: "say", text: t.chat.say.tour },
    ...profile(ctx).filter((a) => a.do !== "say"),
    { do: "wait", ms: 400 },
    ...role(ctx, withRole.key).filter((a) => a.do !== "say"),
    { do: "wait", ms: 500 },
    ...photos(ctx, withPhotos.key).filter((a) => a.do !== "say"),
    { do: "wait", ms: 400 },
    ...games(ctx),
    // Shown, not clicked: the tour does not write to the visitor's clipboard unasked.
    ...email(ctx).map((a): Action => (a.do === "click" ? { do: "hover", ref: a.ref, ms: 500 } : a)).filter((a) => a.do !== "say"),
    { do: "say", text: t.chat.say.tourEnd },
  ];
}

/** First "reach" of a script: where the cursor heads first. */
export const firstGoal = (s: Script): Goal | undefined => s.find((a): a is Extract<Action, { do: "reach" }> => a.do === "reach")?.goal;
