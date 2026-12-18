/**
 * Where the captcha's box slips to: a random spot of its area, away from the
 * pointer. Pure (the randomness is passed in), so it can be tested.
 */

export interface Size {
  w: number;
  h: number;
}
export interface Point {
  x: number;
  y: number;
}

/** How many times the box slips before it lets itself be ticked: 3 to 6. */
export const slipsFor = (rand: () => number): number => 3 + Math.floor(rand() * 4);

/** The box must land at least this far (px) from the pointer, edge to point, when the area allows it. */
export const CLEARANCE = 24;

/** Distance from a point to a box placed at `at` (0 when the point is on it). */
export const gap = (at: Point, box: Size, p: Point): number =>
  Math.hypot(Math.max(at.x - p.x, 0, p.x - (at.x + box.w)), Math.max(at.y - p.y, 0, p.y - (at.y + box.h)));

/**
 * A top-left corner for a `box` inside `area`, clear of `pointer` (area
 * coordinates): random among the spots clear of it, or the farthest one tried
 * when none is.
 */
export function farSpot(area: Size, box: Size, pointer: Point, rand: () => number, tries = 40): Point {
  const maxX = Math.max(0, area.w - box.w);
  const maxY = Math.max(0, area.h - box.h);
  let best: Point = { x: 0, y: 0 };
  let bestD = -1;
  for (let i = 0; i < tries; i++) {
    const p = { x: Math.round(rand() * maxX), y: Math.round(rand() * maxY) };
    const d = gap(p, box, pointer);
    if (d >= CLEARANCE) return p;
    if (d > bestD) [best, bestD] = [p, d];
  }
  return best;
}
