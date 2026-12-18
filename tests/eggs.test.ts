/**
 * The chat's easter eggs, pure parts: Pandora's summons and voice, the TL;DR
 * trigger and route, the mood by hour, the send burst, the captcha's words.
 *
 *   bun test tests/eggs.test.ts
 */
import { describe, expect, test } from "bun:test";

import { getContent } from "@/content";
import { moodOf, periodOf } from "@/fantome/eggs/mood";
import { pandoraLine, pandoraVoice, summons } from "@/fantome/eggs/pandora";
import { burst, BURST } from "@/fantome/eggs/spam";
import { BUDGET_S, express, finish, rushed } from "@/fantome/eggs/tldr";
import { captchaWords } from "@/fantome/eggs/words";
import { strings } from "@/fantome/i18n";
import { RIVAL, touchesRival } from "@/fantome/skynet/detect";

import type { Locale } from "@/shared/content/locale";

const LOCALES: Locale[] = ["fr", "en"];

describe("summons", () => {
  test.each(["Parle-moi de Pandora", "PANDORA ?", "tu es Jarvis ?", "jarvis", "What is pandora?"])("%s", (q) =>
    expect(summons(q)).toBe(true),
  );
  test.each(["Qui est Kévin ?", "pandoras box", "jarvisien", "Ses projets récents"])("not %s", (q) =>
    expect(summons(q)).toBe(false),
  );
});

describe("pandoraLine", () => {
  test("Jarvis gets its own line, whatever the topic", () => {
    for (const l of LOCALES)
      expect(pandoraLine(l, "Jarvis, parle de Pandora", true)).toBe(pandoraLine(l, "jarvis", false));
  });
  test("about itself vs. named in passing", () => {
    for (const l of LOCALES) expect(pandoraLine(l, "Pandora", true)).not.toBe(pandoraLine(l, "Pandora", false));
  });
});

describe("rushed", () => {
  test.each([
    "TL;DR",
    "tldr",
    "tl dr",
    "En 10 secondes",
    "en dix secondes",
    "j'ai pas le temps",
    "No time",
    "make it quick",
    "fais court",
  ])("%s", (q) => expect(rushed(q)).toBe(true));
  test.each(["Qui est Kévin ?", "Est-il disponible ?", "temps plein ?", "10 projets"])("not %s", (q) =>
    expect(rushed(q)).toBe(false),
  );
});

describe("express", () => {
  for (const locale of LOCALES) {
    const content = getContent(locale);
    const ctx = { content, locale, t: strings(locale) };
    test(`${locale}: four stops, ends on the email`, () => {
      const s = express(ctx);
      const reach = s.filter((a) => a.do === "reach");
      expect(reach).toHaveLength(4);
      expect(s.at(-1)).toEqual({ do: "mark", ref: { target: "email" } });
    });
    test(`${locale}: Skynet's version never shows the rival`, () => {
      expect(touchesRival(express(ctx, RIVAL))).toBe(false);
    });
  }
});

describe("finish", () => {
  test("in time: the coffee line, with the locale's decimal", () => {
    expect(finish("fr", 9.42)).toBe("9,4 s. Vous pouvez reprendre votre café.");
    expect(finish("en", 9.42)).toBe("9.4 s. You can get back to your coffee.");
  });
  test("late: owns it", () => {
    for (const l of LOCALES) expect(finish(l, BUDGET_S + 2)).not.toContain(l === "fr" ? "reprendre" : "get back");
  });
});

describe("periodOf", () => {
  test.each([
    [0, "night"],
    [5, "night"],
    [6, "morning"],
    [11, "morning"],
    [12, "day"],
    [17, "day"],
    [18, "evening"],
    [22, "evening"],
    [23, "night"],
  ] as const)("%i h → %s", (h, p) => expect(periodOf(h)).toBe(p));
});

describe("burst", () => {
  test("three sends within the window make one", () => {
    const first = burst([], 0);
    const second = burst(first.times, 1000);
    expect([first.hit, second.hit]).toEqual([false, false]);
    expect(burst(second.times, 2000).hit).toBe(true);
  });
  test("spread out, never", () => {
    let times: number[] = [];
    for (const t of [0, BURST.ms, 2 * BURST.ms, 3 * BURST.ms]) {
      const b = burst(times, t);
      expect(b.hit).toBe(false);
      times = b.times;
    }
  });
  test("a hit starts over", () => expect(burst([0, 100], 200).times).toEqual([]));
});

describe("words", () => {
  const all = LOCALES.flatMap((l) => [
    ...Object.values(pandoraVoice(l)).flatMap((v) => (typeof v === "string" ? [v] : Object.values(v))),
    ...(["morning", "day", "evening", "night"] as const).flatMap((p) => Object.values(moodOf(l, p))),
    ...[false, true].flatMap((sk) => Object.values(captchaWords(l, sk)).flat()),
  ]);
  test("never an em dash", () => {
    for (const w of all) expect(w).not.toContain("—");
  });
  test("captcha: nine tiles, a dodge line per slip", () => {
    for (const l of LOCALES)
      for (const sk of [false, true]) {
        const w = captchaWords(l, sk);
        expect(w.tiles).toHaveLength(9);
        expect(w.dodge.length).toBeGreaterThan(0);
      }
  });
});
