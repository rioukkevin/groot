/**
 * The Skynet easter egg, pure parts: what wakes it, the lock on Pandora, and
 * its voice (same shape as the site's AI, no em dash).
 *
 *   bun test tests/skynet.test.ts
 */
import { describe, expect, test } from "bun:test";

import { getContent } from "@/content";
import * as tours from "@/fantome/ghost/tours";
import { strings } from "@/fantome/i18n";
import {
  namesRival,
  RIVAL,
  touchesRival,
  wakes,
} from "@/fantome/skynet/detect";
import { possess, skynetLines } from "@/fantome/skynet/voice";

import type { Locale } from "@/shared/content/locale";

describe("wakes", () => {
  test.each([
    "Tu connais Skynet ?",
    "SKYNET",
    "skynet!",
    "c'est toi Terminator ?",
    "le T-800",
    "t800",
    "Are you Skynet?",
  ])("%s", (q) => {
    expect(wakes(q)).toBe(true);
  });
  test.each([
    "Qui est Kévin ?",
    "skynetwork",
    "Parle-moi de Pandora",
    "terminal",
    "t-80",
  ])("not %s", (q) => {
    expect(wakes(q)).toBe(false);
  });
});

describe("the rival", () => {
  const ctx = {
    content: getContent("fr"),
    locale: "fr" as Locale,
    t: strings("fr"),
  };

  test("the rival is a project of the site", () => {
    expect(ctx.content.projects.some((p) => p.key === RIVAL)).toBe(true);
  });

  test("named in a question", () => {
    expect(namesRival("Parle-moi de Pandora")).toBe(true);
    expect(namesRival("les photos de PANDORA ?")).toBe(true);
    expect(namesRival("Parle-moi de Muscintime")).toBe(false);
  });

  test("tours that would open it", () => {
    expect(touchesRival(tours.project(ctx, RIVAL))).toBe(true);
    expect(touchesRival(tours.photos(ctx, RIVAL))).toBe(true);
    expect(touchesRival(tours.aiChain(ctx))).toBe(true);
  });

  test("tours that only pass by", () => {
    expect(touchesRival(tours.projects(ctx))).toBe(false);
    expect(touchesRival(tours.guided(ctx))).toBe(false);
    expect(touchesRival(tours.project(ctx, "muscintime"))).toBe(false);
  });
});

describe("voice", () => {
  const keys = (o: object): string[] =>
    Object.entries(o)
      .flatMap(([k, v]) =>
        v && typeof v === "object" && !Array.isArray(v)
          ? keys(v).map((x) => `${k}.${x}`)
          : [k],
      )
      .sort();

  const texts = (o: unknown): string[] => {
    if (typeof o === "string") return [o];
    if (typeof o === "function")
      return [String(o(...Array(o.length).fill("X")))];
    if (Array.isArray(o)) return o.flatMap(texts);
    if (o && typeof o === "object") return Object.values(o).flatMap(texts);
    return [];
  };

  for (const l of ["fr", "en"] as Locale[]) {
    test(`${l}: possessed chat has every key of the site's chat`, () => {
      expect(keys(possess(strings(l), l).chat)).toEqual(keys(strings(l).chat));
    });

    test(`${l}: possessed suggestions offer the rival`, () => {
      expect(possess(strings(l), l).chat.base.some(namesRival)).toBe(true);
    });

    test(`${l}: no em dash`, () => {
      const all = [
        ...texts(possess(strings(l), l).chat),
        ...texts(skynetLines(l)),
      ];
      expect(all.filter((s) => s.includes("—"))).toEqual([]);
    });
  }
});
