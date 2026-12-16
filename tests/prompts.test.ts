/**
 * Quality gates on the visitor prompt sets: 3 000 prompts per language
 * (tests/data/prompts.<lang>.json) written blind (without sight of the
 * training data), the way visitors type them, labelled with the intent and the
 * project, role or game they name. They are never trained on: they live here,
 * not in ml/data, and each set is checked not to overlap the training rows.
 *
 * Each prompt goes through `understand()` with the shipped full-tier model and
 * then `respond()`, as on the page, and is scored on what the page does: act
 * on the right intent, act on a wrong one, or offer suggestions. A second,
 * blind labelling checked every label; the prompts it read differently are
 * marked `ambiguous` and kept out of the gates. The gates are floors under
 * the measured quality: a retrain, a slot or a mapping change that makes the
 * chat worse fails here. `bun run ml:bench [fr|en] --misses` prints the same
 * numbers, per intent, with the misses.
 *
 *   bun test tests/prompts.test.ts
 */
import { beforeAll, describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";

import { loadFullModel, pct, promptKey, readPrompts, score, trainedOn, type Score } from "@/ml/score";
import { parseChatModel } from "@/shared/llm/chat-model";

import manifest from "@/public/models/chat-manifest.json";

import type { Locale } from "@/shared/content/locale";

interface Gates {
  /** The page acts on the right intent (and the named project, role or game). */
  right: number;
  /** The page acts on the wrong intent: the cursor heads somewhere it should not. At most. */
  wrong: number;
  /** A named project, role or game is picked up, when the intent is right. */
  slots: number;
  /** Per intent, on its own prompts: three rows under the measure. */
  intent: Record<string, number>;
}

/**
 * Regression floors, measured on the shipped models and set a few rows under.
 * Raise them when the model gets better; never lower them to make a worse
 * model pass.
 */
const GATES: Record<Locale, Gates> = {
  // 2026-12-16, after the visitor templates and the slot fixes: right 85.7%,
  // wrong 3.7%, slots 98.6% (before them: 76.9%, 5.4%, 91.9%).
  fr: {
    right: 84,
    wrong: 4.5,
    slots: 97,
    intent: {
      about_site: 71,
      affirm: 68,
      compliment: 78,
      deny: 73,
      get_approach: 78,
      get_availability: 87,
      get_contact: 83,
      get_education: 91,
      get_email: 93,
      get_photos: 94,
      get_profile: 63,
      get_project: 90,
      get_rates: 79,
      get_resume: 80,
      get_role: 92,
      get_skills: 80,
      get_soft_skills: 74,
      get_tour: 81,
      goodbye: 74,
      greeting: 78,
      help: 69,
      how_are_you: 82,
      language: 90,
      list_projects: 85,
      list_roles: 79,
      more: 72,
      play_game: 83,
      set_theme: 90,
      thanks: 74,
      unknown: 88,
    },
  },
  // 2026-12-16, as the set was written, with the models above: right 80.7%,
  // wrong 6.0%, slots 95.4%.
  en: {
    right: 79,
    wrong: 7,
    slots: 94,
    intent: {
      about_site: 75,
      affirm: 77,
      compliment: 66,
      deny: 80,
      get_approach: 70,
      get_availability: 66,
      get_contact: 83,
      get_education: 93,
      get_email: 95,
      get_photos: 78,
      get_profile: 60,
      get_project: 86,
      get_rates: 80,
      get_resume: 70,
      get_role: 92,
      get_skills: 64,
      get_soft_skills: 70,
      get_tour: 76,
      goodbye: 82,
      greeting: 69,
      help: 72,
      how_are_you: 70,
      language: 92,
      list_projects: 63,
      list_roles: 84,
      more: 57,
      play_game: 76,
      set_theme: 90,
      thanks: 66,
      unknown: 86,
    },
  },
};

const labelsOf = (l: Locale) => {
  const buf = readFileSync(`public${manifest[l].file}`);
  return parseChatModel(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer).header.labels;
};

for (const l of ["fr", "en"] as Locale[]) {
  const rows = readPrompts(l);
  const gates = GATES[l];

  describe(`${l}: the prompt set`, () => {
    test("3 000 prompts over every intent the model knows", () => {
      expect(rows.length).toBe(3000);
      expect(new Set(rows.map((r) => r.intent))).toEqual(new Set(labelsOf(l)));
    });

    test("no two prompts alike (case, accents and punctuation aside)", () => {
      const seen = new Map<string, string>();
      const dupes = rows.filter((r) => seen.has(promptKey(r.q)) || !seen.set(promptKey(r.q), r.q));
      expect(dupes.map((r) => r.q)).toEqual([]);
    });

    test("none of them is trained on (templates with their slots filled included)", () => {
      const trained = trainedOn();
      expect(rows.filter((r) => trained(r.q)).map((r) => r.q)).toEqual([]);
    });
  });

  describe(`${l}: the chat's answers`, () => {
    let s: Score;
    beforeAll(async () => {
      loadFullModel(l);
      // Prompts a second, blind labelling read differently are reported by
      // ml:bench but kept out of the gates.
      s = await score(
        rows.filter((r) => !r.ambiguous),
        l,
      );
    });

    const misses = (filter: (o: Score["outcomes"][number]) => boolean, n = 40) =>
      s.outcomes
        .filter(filter)
        .slice(0, n)
        .map((o) => `${o.row.intent} → ${o.got} ${o.confidence.toFixed(2)} · ${o.row.q}`)
        .join("\n");

    test(`right on at least ${gates.right}%`, () => {
      expect(
        pct(s.ok, s.total),
        misses((o) => !o.ok),
      ).toBeGreaterThanOrEqual(gates.right);
    });

    test(`acts on the wrong intent at most ${gates.wrong}% of the time`, () => {
      expect(
        pct(s.wrong, s.total),
        misses((o) => o.wrong),
      ).toBeLessThanOrEqual(gates.wrong);
    });

    test(`picks up the named project, role or game in at least ${gates.slots}%`, () => {
      expect(
        pct(s.slots.ok, s.slots.total),
        misses((o) => o.slotMiss),
      ).toBeGreaterThanOrEqual(gates.slots);
    });

    test("every intent holds its floor", () => {
      expect(Object.keys(gates.intent).sort()).toEqual(Object.keys(s.byIntent).sort());
      const low = Object.entries(s.byIntent)
        .filter(([k, b]) => pct(b.ok, b.total) < gates.intent[k])
        .map(([k, b]) => `${k}: ${pct(b.ok, b.total).toFixed(1)}% of ${b.total}, floor ${gates.intent[k]}%`);
      expect(low).toEqual([]);
    });

    test("every reply carries out what was understood: suggestions, the project, the role, the game", () => {
      const off = s.outcomes.filter((o) => !o.answered).map((o) => `${o.got} → ${o.to} · ${o.row.q}`);
      expect(off).toEqual([]);
    });
  });
}
