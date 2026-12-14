/** The method ring (viewBox 0 0 200 200): radius, and the point of station `turn` (0 top, clockwise, 4 = back to the top). */
export const RING_R = 84;
export const ringAt = (turn: number, r = RING_R) => {
  const a = (turn * 90 - 90) * (Math.PI / 180);
  return { x: 100 + r * Math.cos(a), y: 100 + r * Math.sin(a) };
};

/**
 * The ring's stroke, drawn like the cursor's trail (fantome/ghost/trail.ts):
 * `STRIP` quads from the tail to the head, as wide as `width` at the head and
 * thinning to 0 at the tail. Each quad reaches a little into the next one,
 * which is painted over it: no seams at the joints.
 */
export const STRIP = 96;
const OVERLAP = 0.4;

/** How strong quad `i` is, 0 (tail) to 1 (head): the trail's fade. */
export const stripShade = (i: number) => ((i + 0.5) / STRIP) ** 1.3;

/** The outline of each quad (`STRIP` of them, "" when nothing shows) for a head at `head` turns and a tail `tail` turns long. */
export function ringStrip(head: number, tail: number, width: number): string[] {
  if (tail <= 0 || width <= 0) return new Array<string>(STRIP).fill("");
  const edge = (u: number) => {
    const turn = head - tail * (1 - u);
    const half = (width / 2) * u;
    return [ringAt(turn, RING_R + half), ringAt(turn, RING_R - half)];
  };
  const f = (n: number) => n.toFixed(2);
  return Array.from({ length: STRIP }, (_, i) => {
    const [o0, i0] = edge(i / STRIP);
    const [o1, i1] = edge(Math.min(1, (i + 1 + OVERLAP) / STRIP));
    return `M${f(o0.x)} ${f(o0.y)}L${f(o1.x)} ${f(o1.y)}L${f(i1.x)} ${f(i1.y)}L${f(i0.x)} ${f(i0.y)}Z`;
  });
}
