/**
 * Where the speech bubble sits next to the cursor. Pure: bubble.ts feeds it
 * the cursor, the bubble's size, the free part of the viewport and what not
 * to cover, every frame.
 *
 * Always above the cursor (its label pill hangs below right), and above the
 * element pointed at (`avoid`) when that stays close; below the cursor only
 * when the top edge leaves no room. Right of the tip by preference, flipped
 * left near the right edge, then clamped. It never covers the cursor or its pill.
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
  const room = bounds.top;
  // Past the element pointed at when it is in the way, but never so far that the bubble leaves the cursor behind.
  const reach = size.h + 2 * GAP + REACH;
  const inWay = (y: number) => !!avoid && overlaps({ left: h.x, top: y, right: h.x + size.w, bottom: y + size.h }, avoid);

  // Above: just over the cursor, or over the element too when it is in the way and close.
  let above = cur.top - GAP - size.h;
  if (avoid && inWay(above)) {
    const over = Math.min(cur.top, avoid.top) - GAP - size.h;
    if (over >= room && over + size.h >= cur.top - reach) above = over;
  }
  if (above >= room) return { y: above, vert: "above", ...h };

  // Below only when the top edge leaves no room: under the element too when it is in the way and close.
  let below = cur.bottom + GAP;
  if (avoid && inWay(below)) {
    const under = Math.max(cur.bottom, avoid.bottom) + GAP;
    if (under + size.h <= bounds.bottom && under <= cur.bottom + reach) below = under;
  }
  return { y: clamp(below, bounds.top, Math.max(bounds.top, bounds.bottom - size.h)), vert: "below", ...h };
}
