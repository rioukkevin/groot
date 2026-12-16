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
 * Regression floors. Retraining the same data with another seed moves the
 * overall scores by about a point and a single intent by 4 to 5 points on
 * average (up to 17), so the floors come from three seeds (the shipped one,
 * 11 and 22): the worst of the three, minus one point overall and three per
 * intent. They catch a real regression, not a reshuffle. Raise them when the
 * model gets better; never lower them to make a worse model pass.
 */
const GATES: Record<Locale, Gates> = {
  // 2026-12-16, shipped seed: right 85.7%, wrong 3.7%, slots 98.6%
  // (76.9%, 5.4%, 91.9% before the visitor templates and the slot fixes).
  fr: {
    right: 84,
    wrong: 5,
    slots: 97,
    intent: {
      about_site: 78,
      affirm: 75,
      compliment: 81,
      deny: 65,
      get_approach: 71,
      get_availability: 83,
      get_contact: 80,
      get_education: 89,
      get_email: 87,
      get_photos: 95,
      get_profile: 61,
      get_project: 87,
      get_rates: 77,
      get_resume: 80,
      get_role: 90,
      get_skills: 77,
      get_soft_skills: 79,
      get_tour: 82,
      goodbye: 77,
      greeting: 72,
      help: 68,
      how_are_you: 79,
      language: 89,
      list_projects: 79,
      list_roles: 82,
      more: 72,
      play_game: 84,
      set_theme: 90,
      thanks: 75,
      unknown: 87,
    },
  },
  // 2026-12-16, shipped seed: right 86.1%, wrong 3.4%, slots 95.8%
  // (80.7%, 6.0%, 95.4% before the English visitor templates).
  en: {
    right: 84,
    wrong: 5,
    slots: 94,
    intent: {
      about_site: 80,
      affirm: 79,
      compliment: 73,
      deny: 79,
      get_approach: 74,
      get_availability: 80,
      get_contact: 82,
      get_education: 89,
      get_email: 90,
      get_photos: 90,
      get_profile: 71,
      get_project: 81,
      get_rates: 84,
      get_resume: 73,
      get_role: 88,
      get_skills: 75,
      get_soft_skills: 77,
      get_tour: 79,
      goodbye: 83,
      greeting: 75,
      help: 69,
      how_are_you: 82,
      language: 87,
      list_projects: 73,
      list_roles: 76,
      more: 79,
      play_game: 77,
      set_theme: 97,
      thanks: 83,
      unknown: 88,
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
