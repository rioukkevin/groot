/**
 * The shipped intent models, run through the browser's own code, on the
 * golden questions in ml/data/<lang>/questions.fantome.json: every intent the
 * page answers, the known past misses (a bare "CV", team experience, weather
 * in Paris, "how does this portfolio work"), questions about Kévin in the
 * third person ("comment travaille-t-il ?", "les photos de Pandora"), requests
 * for the guided tour, the mini-games with the game they name, and a few
 * rows in the other language. Asserts the intent, that the model is sure, and the project or
 * role it names.
 *
 *   bun test tests/intent.test.ts
 */
import { beforeEach, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { getContent } from "@/content";
import { parseChatModel } from "@/shared/llm/chat-model";
import { setLightModel } from "@/shared/llm/intent";
import { setFullModel } from "@/shared/llm/model-tiers";
import { understand } from "@/shared/llm/understand";

import manifest from "@/public/models/chat-manifest.json";

import type { ChatModel } from "@/shared/llm/chat-model";
import type { IntentModel } from "@/shared/llm/intent";
import type { Locale } from "@/shared/content/locale";

interface Golden {
  q: string;
  intent: string;
  project?: string;
  role?: string;
  game?: string;
}

const LOCALES: Locale[] = ["en", "fr"];
const golden = (l: Locale) =>
  JSON.parse(readFileSync(`ml/data/${l}/questions.fantome.json`, "utf8")) as Golden[];
function readFull(l: Locale): ChatModel {
  const buf = readFileSync(`public${manifest[l].file}`);
  return parseChatModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer);
}
const lightOf = (l: Locale) =>
  JSON.parse(readFileSync(`public/models/intent-${l}.json`, "utf8")) as IntentModel;

describe("light tier (before the full model arrives)", () => {
  beforeEach(() => {
    for (const l of LOCALES) {
      setLightModel(l, lightOf(l));
      setFullModel(l, null);
    }
  });

  for (const l of LOCALES) {
    test(`${l}: answers most golden questions it has a label for`, async () => {
      const labels = new Set(lightOf(l).labels);
      const rows = golden(l).filter((r) => labels.has(r.intent));
      const misses: string[] = [];
      for (const r of rows) {
        const u = await understand(r.q, l, getContent(l));
        expect(u.tier).toBe("light");
        const got = u.unsure ? "unknown" : u.intent;
        if (got !== r.intent) misses.push(`${r.q} → ${got}`);
      }
      // The light tier is a stopgap for the first seconds; it must be right
      // most of the time, not every time.
      expect(misses.length / rows.length, misses.join("\n")).toBeLessThan(0.2);
    });
  }
});

describe("full tier", () => {
  const full = Object.fromEntries(LOCALES.map((l) => [l, readFull(l)])) as Record<Locale, ChatModel>;
  beforeEach(() => {
    for (const l of LOCALES) setFullModel(l, full[l]);
  });

  for (const l of LOCALES) {
    describe(l, () => {
      const rows = golden(l);
      test("covers at least 60 questions and every intent the full model knows", () => {
        expect(rows.length).toBeGreaterThanOrEqual(60);
        const labels = full[l].header.labels;
        expect(new Set(rows.map((r) => r.intent))).toEqual(new Set(labels));
      });

      test("asks in the third person for every content intent", () => {
        const third = /\b(he|his|him|kevin|kévin|il|a-t-il|lui|son|sa|ses)\b/i;
        const content = new Set(rows.filter((r) => r.intent.startsWith("get_") || r.intent.startsWith("list_")).map((r) => r.intent));
        content.delete("get_tour");
        for (const intent of content) {
          expect(rows.some((r) => r.intent === intent && third.test(r.q)), intent).toBe(true);
        }
      });

      for (const r of rows) {
        test(`${r.intent}${r.project ? ` · ${r.project}` : ""}${r.role ? ` · ${r.role}` : ""}${r.game ? ` · ${r.game}` : ""} — ${r.q}`, async () => {
          const u = await understand(r.q, l, getContent(l));
          expect(u.tier).toBe("full");
          if (r.intent === "unknown") {
            // Being unsure about nonsense is right too.
            expect(u.unsure || u.intent === "unknown").toBe(true);
            return;
          }
          expect(u.intent).toBe(r.intent);
          expect(u.unsure).toBe(false);
          expect(u.project).toBe(r.project);
          expect(u.role).toBe(r.role);
          expect(u.game as string | undefined).toBe(r.game);
        });
      }
    });
  }
});
