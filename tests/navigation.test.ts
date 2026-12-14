/**
 * Golden navigation: a question, through the shipped model (`understand`) and
 * the chat's mapping (`respond` → tour), must send the cursor to the expected
 * first target. Also checks that every suggestion the chat offers leads
 * somewhere sensible, and the replies that must not move the cursor.
 *
 *   bun test tests/navigation.test.ts
 *
 * Skips (and says so) when the full models are not in public/models.
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";

import { getContent } from "@/content";
import { respond, type Reply } from "@/fantome/chat/respond";
import { goalTarget } from "@/fantome/ghost/plan";
import { firstGoal } from "@/fantome/ghost/tours";
import { strings } from "@/fantome/i18n";
import { parseChatModel } from "@/shared/llm/chat-model";
import { setFullModel } from "@/shared/llm/model-tiers";
import { understand } from "@/shared/llm/understand";

import type { Locale } from "@/shared/content/locale";

const MANIFEST = "public/models/chat-manifest.json";
const manifest = existsSync(MANIFEST)
  ? (JSON.parse(readFileSync(MANIFEST, "utf8")) as Record<Locale, { file: string }>)
  : null;
const haveModels = !!manifest && (["fr", "en"] as const).every((l) => existsSync(`public${manifest[l].file}`));
if (!haveModels) console.warn("navigation.test: full models missing in public/models — golden navigation skipped");

/** What a reply does: the first target the cursor heads for, or "line". */
async function where(q: string, locale: Locale): Promise<{ reply: Reply; to: string }> {
  const content = getContent(locale);
  const u = await understand(q, locale, content);
  const reply = respond(u, { content, locale, t: strings(locale), question: q, last: null });
  if (reply.kind === "line") return { reply, to: "line" };
  const goal = firstGoal(reply.script);
  return { reply, to: goal ? goalTarget(goal) : "none" };
}

const GOLDEN: [Locale, string, string][] = [
  ["fr", "Qui est Kévin ?", "profile"],
  ["fr", "Est-il disponible ?", "availability"],
  ["fr", "Quelle est sa méthode ?", "method-stage-0"],
  ["fr", "comment te contacter ?", "email"],
  ["fr", "c'est quoi ton adresse mail ?", "email"],
  ["fr", "Télécharger son CV", "cv-fr"],
  ["fr", "quels sont tes projets ?", "project-athle-equipements"],
  ["fr", "Parle-moi de Pandora", "project-pandora"],
  ["fr", "Les photos de Muscintime", "panel-gallery"],
  ["fr", "Ses projets IA", "project-pandora"],
  ["fr", "Quel est son point fort ?", "method-stage-0"],
  ["fr", "Montre-moi son projet e-commerce", "project-muscintime"],
  ["fr", "Ses projets récents", "project-athle-equipements"],
  ["fr", "tu as travaillé où ?", "role-nareli-toggle"],
  ["fr", "Que faisait-il chez Technis ?", "role-technis-section-3"],
  ["fr", "quelle formation as-tu ?", "education"],
  ["fr", "quelles technos maîtrises-tu ?", "stack"],
  ["fr", "comment utilise-t-il l'IA ?", "ai-skills"],
  ["fr", "ses compétences en IA", "ai-skills"],
  ["fr", "j'ai une question sur ta stack", "stack"],
  ["fr", "quels sont tes tarifs ?", "rates"],
  ["fr", "in english please", "lang-toggle"],
  ["fr", "on peut jouer ?", "games-tab-tictactoe"],
  ["fr", "on peut jouer au morpion ?", "games-tab-tictactoe"],
  ["fr", "une partie de puissance 4 ?", "games-tab-connect4"],
  ["en", "Who is Kévin?", "profile"],
  ["en", "Is he available?", "availability"],
  ["en", "What's his approach?", "method-stage-0"],
  ["en", "how can I reach you?", "email"],
  ["en", "what's his email?", "email"],
  ["en", "Download his CV", "cv-en"],
  ["en", "show me your projects", "project-athle-equipements"],
  ["en", "tell me about Gantt MCP", "project-gantt-mcp"],
  ["en", "Show me Muscintime's photos", "panel-gallery"],
  ["en", "His AI projects", "project-pandora"],
  ["en", "What's his main strength?", "method-stage-0"],
  ["en", "Show me his e-commerce project", "project-muscintime"],
  ["en", "His recent projects", "project-athle-equipements"],
  ["en", "What did he do at Technis?", "role-technis-section-3"],
  ["en", "where did you study?", "education"],
  ["en", "his soft skills", "soft-skills"],
  ["en", "how does he use AI?", "ai-skills"],
  ["en", "his AI skills", "ai-skills"],
  ["en", "what are your rates?", "rates"],
  ["en", "en français", "lang-toggle"],
  ["en", "can we play a game?", "games-tab-tictactoe"],
  ["en", "let's play connect four", "games-tab-connect4"],
  ["en", "a game of nim?", "games-tab-nim"],
];

/** Replies that must stay a line: the cursor never moves. */
const STILL: [Locale, string][] = [
  ["en", "What's the weather in Paris?"],
  ["fr", "bonjour"],
  ["en", "thanks!"],
  ["en", "do you speak English?"],
  ["fr", "tu parles français ?"],
];

describe.skipIf(!haveModels)("golden navigation", () => {
  beforeAll(() => {
    for (const l of ["fr", "en"] as const) {
      const buf = readFileSync(`public${manifest![l].file}`);
      setFullModel(l, parseChatModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer));
    }
  });

  for (const [l, q, target] of GOLDEN) {
    test(`${l}: "${q}" → ${target}`, async () => {
      expect((await where(q, l)).to).toBe(target);
    });
  }

  for (const [l, q] of STILL) {
    test(`${l}: "${q}" → a line, no motion`, async () => {
      expect((await where(q, l)).to).toBe("line");
    });
  }

  test("a typed tour request starts the guided tour, once the model knows the intent", async () => {
    const u = await understand("Give me the tour", "en", getContent("en"));
    if (u.intent !== "get_tour" && u.intent !== "help") throw new Error(`unexpected ${u.intent}`);
    if (u.intent !== "get_tour") return; // a model without get_tour: the chip still starts the tour
    expect((await where("Give me the tour", "en")).to).toBe("profile");
    expect((await where("Fais-moi visiter", "fr")).to).toBe("profile");
  });

  test("an off-topic question offers 3-4 suggestions", async () => {
    const { reply } = await where("What's the weather in Paris?", "en");
    expect(reply.kind).toBe("line");
    if (reply.kind === "line") {
      expect(reply.say).toBe(strings("en").chat.say.unknown);
      expect(reply.chips.length).toBeGreaterThanOrEqual(3);
      expect(reply.chips.length).toBeLessThanOrEqual(4);
    }
  });

  for (const l of ["fr", "en"] as const) {
    test(`${l}: every standing suggestion is understood and answered`, async () => {
      const misses: string[] = [];
      for (const q of strings(l).chat.base) {
        const u = await understand(q, l, getContent(l));
        if (u.unsure || u.intent === "unknown") misses.push(`${q} → ${u.intent} ${u.confidence.toFixed(2)}`);
      }
      expect(misses).toEqual([]);
    });
  }
});
