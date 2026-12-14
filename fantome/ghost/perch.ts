/**
 * Where the speech bubble sits next to the cursor. Pure: bubble.ts feeds it
 * the cursor, the bubble's size, the free part of the viewport and what not
 * to cover, every frame.
 *
 * Above the cursor by preference (its label pill hangs below right), below
 * when there is no room; right of the tip by preference, flipped left near the
 * right edge, then clamped. It never covers the cursor, its pill, nor the
 * element pointed at (`avoid`) when that element leaves room around it: as
 * close to the cursor as that allows.
 */
export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface Size {
  w: number;
  h: number;
}

export interface Perch {
  x: number;
  y: number;
  /** The bubble hangs right of the tip, or left of it. */
  side: "right" | "left";
  vert: "above" | "below";
  /** Where the tail sits, from the bubble's left edge (px). */
  tail: number;
}

/** Space between the bubble and what it avoids. */
export const GAP = 10;
/** How far past the cursor's own perch the bubble may go to clear the element pointed at. */
const REACH = 120;
/** The tail's tip sits this far inside the bubble's edge. */
const TAIL = 22;

/** The cursor's own footprint: the arrow (or the touch circle) and the label pill below right of it. */
export const cursorBox = (x: number, y: number): Box => ({ left: x - 18, top: y - 18, right: x + 64, bottom: y + 48 });

const union = (a: Box, b: Box): Box => ({
  left: Math.min(a.left, b.left),
  top: Math.min(a.top, b.top),
  right: Math.max(a.right, b.right),
  bottom: Math.max(a.bottom, b.bottom),
});

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/** Right of the tip, or flipped left when it would overflow; clamped, the tail kept over the tip. */
function across(x: number, size: Size, b: Box): Pick<Perch, "x" | "side" | "tail"> {
  let side: Perch["side"] = "right";
  let left = x - TAIL;
  if (left + size.w > b.right) {
    side = "left";
    left = x + TAIL - size.w;
  }
  left = clamp(left, b.left, Math.max(b.left, b.right - size.w));
  return { x: left, side, tail: clamp(x - left, TAIL, Math.max(TAIL, size.w - TAIL)) };
}

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

export function perch(at: { x: number; y: number }, size: Size, bounds: Box, avoid?: Box | null): Perch {
  const cur = cursorBox(at.x, at.y);
  const h = across(at.x, size, bounds);
  // Past the element, but never so far that the bubble leaves the cursor behind (a parked cursor, a board above it).
  const reach = size.h + 2 * GAP + REACH;
  const fits = (y: number) =>
    y >= bounds.top && y + size.h <= bounds.bottom && y + size.h >= cur.top - reach && y <= cur.bottom + reach;
  const clear = (y: number) => !avoid || !overlaps({ left: h.x, top: y, right: h.x + size.w, bottom: y + size.h }, avoid);
  // Closest to the cursor first; past the pointed element when it is in the way;
  // then, if nothing clears it (it fills the screen), the cursor alone.
  const shields = avoid ? [cur, union(cur, avoid)] : [cur];
  for (const strict of [true, false]) {
    for (const s of shields) {
      const above = s.top - GAP - size.h;
      if (fits(above) && (!strict || clear(above))) return { y: above, vert: "above", ...h };
      const below = s.bottom + GAP;
      if (fits(below) && (!strict || clear(below))) return { y: below, vert: "below", ...h };
    }
  }
  // No room either way: the side with more of it, clamped into the bounds.
  const up = cur.top - bounds.top >= bounds.bottom - cur.bottom;
  const y = up ? cur.top - GAP - size.h : cur.bottom + GAP;
  return { y: clamp(y, bounds.top, Math.max(bounds.top, bounds.bottom - size.h)), vert: up ? "above" : "below", ...h };
}
