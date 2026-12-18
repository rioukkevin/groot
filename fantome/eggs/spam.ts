/** How many sends, within how long, make a burst (the troll captcha). */
export const BURST = { n: 3, ms: 3000 } as const;

/** The send times still inside the window, `now` included, and whether they make a burst. */
export function burst(times: number[], now: number): { times: number[]; hit: boolean } {
  const kept = [...times.filter((t) => now - t < BURST.ms), now];
  return kept.length >= BURST.n ? { times: [], hit: true } : { times: kept, hit: false };
}
