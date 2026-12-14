/** Shared vocabulary of the game AIs. Pure: no DOM, no React. */

/** 1 and 2 are the two players; 0 is an empty cell. */
export type Mark = 1 | 2;
export type Cell = 0 | Mark;

export type Level = "easy" | "normal" | "hard";
export const LEVELS: readonly Level[] = ["easy", "normal", "hard"];

/** A source of randomness in [0, 1); tests pass a seeded one. */
export type Rng = () => number;

export const other = (m: Mark): Mark => (m === 1 ? 2 : 1);

export const pick = <T>(xs: readonly T[], rng: Rng): T => xs[Math.floor(rng() * xs.length) % xs.length];

/** How often each level plays a random legal move instead of its best one. */
export const BLUNDER: Record<Level, number> = { easy: 0.5, normal: 0.15, hard: 0 };

/** Deterministic generator (mulberry32) for tests and replays. */
export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
