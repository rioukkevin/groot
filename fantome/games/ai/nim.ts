/**
 * Nim on a single row, misère: players take 1, 2 or 3 matches in turn;
 * whoever takes the last match loses.
 *
 * Strategy: a count of 1 (mod 4) is lost for the player to move (whatever
 * they take, the other restores 1 mod 4, down to the last match). So the
 * winning move is to leave 1 (mod 4): take (n − 1) mod 4 when that is 1..3.
 */
import { BLUNDER, pick, type Level, type Rng } from "./types";

export const MAX_TAKE = 3;

/** A start the player to move loses with perfect play (17 ≡ 1 mod 4)... */
export const LOSING_START = 17;
/** ...and one the player to move wins (take 1, leave 17). */
export const WINNING_START = 18;

export const isOver = (n: number): boolean => n === 0;

export const moves = (n: number): number[] => [1, 2, 3].filter((k) => k <= n);

export function apply(n: number, take: number): number {
  if (!Number.isInteger(take) || take < 1 || take > Math.min(MAX_TAKE, n)) throw new Error(`cannot take ${take} of ${n}`);
  return n - take;
}

/** The take that wins with perfect play, or null when the player to move is lost. */
export function winningMove(n: number): number | null {
  if (n <= 0) return null;
  const k = (n - 1) % 4;
  return k === 0 ? null : k;
}

export function aiMove(n: number, level: Level, rng: Rng = Math.random): number {
  const all = moves(n);
  if (!all.length) throw new Error("no move left");
  if (rng() < BLUNDER[level]) return pick(all, rng);
  // Lost against perfect play: take one and hope for a slip.
  return winningMove(n) ?? 1;
}
