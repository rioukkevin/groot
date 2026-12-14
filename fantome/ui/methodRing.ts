/** The method ring (viewBox 0 0 200 200): radius, and the point of station `turn` (0 top, clockwise, 4 = back to the top). */
export const RING_R = 84;
export const ringAt = (turn: number) => {
  const a = (turn * 90 - 90) * (Math.PI / 180);
  return { x: 100 + RING_R * Math.cos(a), y: 100 + RING_R * Math.sin(a) };
};
