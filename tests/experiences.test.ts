import { describe, expect, test } from "bun:test";

import {
  EXPERIENCES,
  EXPERIENCE_SLUGS,
  href,
  isExperienceSlug,
} from "@/experiences/registry";
import { LOCALES, pathForLocale } from "@/shared/content/locale";

describe("the experience registry", () => {
  test("lists the four experiences, once each", () => {
    expect(EXPERIENCES.map((e) => e.slug)).toEqual([
      "terminal",
      "ai",
      "data",
      "graph",
    ]);
    expect(new Set(EXPERIENCE_SLUGS).size).toBe(EXPERIENCE_SLUGS.length);
  });

  test("every experience has a name and a pitch in both languages", () => {
    for (const experience of EXPERIENCES) {
      expect(experience.name.length).toBeGreaterThan(0);
      for (const locale of LOCALES) {
        expect(experience.pitch[locale].length).toBeGreaterThan(0);
      }
    }
  });

  test("a slug is only a slug if the registry says so", () => {
    for (const slug of EXPERIENCE_SLUGS) expect(isExperienceSlug(slug)).toBe(true);
    // A URL segment is whatever someone typed: nothing else may pass.
    for (const bad of ["", "shell", "Terminal", "ai/", "en", undefined, null]) {
      expect(isExperienceSlug(bad)).toBe(false);
    }
  });

  test("href puts the locale first, then the slug", () => {
    expect(href("fr", "graph")).toBe("/fr/graph");
    expect(href("en", "terminal")).toBe("/en/terminal");
  });
});

describe("switching language in place", () => {
  test("keeps the experience", () => {
    expect(pathForLocale("/en/terminal", "fr")).toBe("/fr/terminal");
    expect(pathForLocale("/fr/graph", "en")).toBe("/en/graph");
  });

  test("works on the switcher, where there is nothing after the locale", () => {
    expect(pathForLocale("/en", "fr")).toBe("/fr");
  });

  test("leaves every experience reachable in the other language", () => {
    for (const slug of EXPERIENCE_SLUGS) {
      expect(pathForLocale(href("en", slug), "fr")).toBe(href("fr", slug));
    }
  });
});
