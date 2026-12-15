/**
 * The gallery reserves each shot's box from content/images.json and shows its
 * blurred preview: every project image needs an entry (`bun run placeholders`).
 */
import { describe, expect, test } from "bun:test";

import previews from "@/content/images.json";
import en from "@/content/site.en.json";
import fr from "@/content/site.fr.json";

const P = previews as Record<string, { w: number; h: number; blur: string }>;

describe("image previews", () => {
  for (const [locale, site] of [
    ["fr", fr],
    ["en", en],
  ] as const) {
    test(`every ${locale} project image has a size and a light preview`, () => {
      for (const p of site.projects)
        for (const src of p.images) {
          expect(P[src], `${src}: run bun run placeholders`).toBeDefined();
          expect(P[src].w).toBeGreaterThan(0);
          expect(P[src].h).toBeGreaterThan(0);
          expect(P[src].blur.startsWith("data:image/webp;base64,")).toBe(true);
          expect(P[src].blur.length).toBeLessThan(600);
        }
    });
  }
});
