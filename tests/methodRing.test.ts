/**
 * The method ring's stroke (fantome/ui/methodRing.ts): a strip of quads
 * tapering from its head to its tail, like the AI cursor's trail.
 *
 *   bun test tests/methodRing.test.ts
 */
import { describe, expect, test } from "bun:test";

import { RING_R, STRIP, ringAt, ringStrip, stripShade } from "@/fantome/ui/methodRing";

const nums = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);

describe("method ring stroke", () => {
  test("nothing to draw before the first stage", () => {
    expect(ringStrip(0, 0, 5)).toEqual(new Array(STRIP).fill(""));
  });

  test("the head is as wide as asked, the tail comes to a point", () => {
    const quads = ringStrip(2, 2, 6);
    expect(quads).toHaveLength(STRIP);
    // Tail quad: its first two corners (outer, inner at u = 0) coincide, at the start (top).
    const [ox, oy, , , , , ix, iy] = nums(quads[0]);
    expect(ox).toBeCloseTo(ix, 1);
    expect(oy).toBeCloseTo(iy, 1);
    expect(ox).toBeCloseTo(ringAt(0).x, 1);
    expect(oy).toBeCloseTo(ringAt(0).y, 1);
    // Head quad: its far edge spans the full width, centred on the head (bottom, turn 2).
    const [, , hox, hoy, , hiy] = nums(quads[STRIP - 1]);
    expect(hox).toBeCloseTo(100, 1);
    expect(hoy - hiy).toBeCloseTo(6, 1);
    expect((hoy + hiy) / 2).toBeCloseTo(100 + RING_R, 1);
  });

  test("a lap ends where it started", () => {
    expect(ringStrip(8, 4, 5)).toEqual(ringStrip(4, 4, 5));
  });

  test("the shade fades from the head to the tail", () => {
    expect(stripShade(STRIP - 1)).toBeGreaterThan(0.98);
    expect(stripShade(0)).toBeLessThan(0.01);
    expect(stripShade(10)).toBeLessThan(stripShade(11));
  });
});
