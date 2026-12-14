/**
 * Nim, misère version: rows of matches (1, 3, 5, 7); a turn takes one or more
 * matches from a single row; whoever takes the last match loses.
 *
 * Strategy (Bouton, misère twist): while two or more rows hold more than one
 * match, play as in normal Nim (leave a nim-sum of zero). Once at most one row
 * holds more than one, leave an odd number of single matches instead.
 */
import { BLUNDER, pick, type Level, type Rng } from "./types";

export type Rows = readonly number[];
export interface Move {
  row: number;
  take: number;
}

export const START: Rows = [1, 3, 5, 7];

export const total = (r: Rows): number => r.reduce((a, b) => a + b, 0);
export const isOver = (r: Rows): boolean => total(r) === 0;
export const nimSum = (r: Rows): number => r.reduce((a, b) => a ^ b, 0);

export const moves = (r: Rows): Move[] =>
  r.flatMap((n, row) => Array.from({ length: n }, (_, k) => ({ row, take: k + 1 })));

export function apply(r: Rows, m: Move): Rows {
  if (m.take < 1 || m.take > (r[m.row] ?? 0)) throw new Error(`cannot take ${m.take} from row ${m.row}`);
  return r.map((n, i) => (i === m.row ? n - m.take : n));
}

/** A move that wins with perfect play, or null when the player to move is lost. */
export function winningMove(r: Rows): Move | null {
  if (isOver(r)) return null;
  const big = r.filter((n) => n > 1).length;
  if (big === 0) {
    // Only single matches: leave an odd number of them.
    const ones = r.filter((n) => n === 1).length;
    return ones % 2 === 0 ? { row: r.indexOf(1), take: 1 } : null;
  }
  if (big === 1) {
    // Shape the last big row so that an odd number of singles remains.
    const row = r.findIndex((n) => n > 1);
    const ones = r.filter((n) => n === 1).length;
    return { row, take: ones % 2 === 1 ? r[row] : r[row] - 1 };
  }
  const x = nimSum(r);
  if (x === 0) return null;
  const row = r.findIndex((n) => (n ^ x) < n);
  return { row, take: r[row] - (r[row] ^ x) };
}

/** Lost position: take a single match from the fullest row, hoping for a slip. */
function stall(r: Rows): Move {
  const row = r.indexOf(Math.max(...r));
  return { row, take: 1 };
}

export function aiMove(r: Rows, level: Level, rng: Rng = Math.random): Move {
  const all = moves(r);
  if (!all.length) throw new Error("no move left");
  if (rng() < BLUNDER[level]) return pick(all, rng);
  return winningMove(r) ?? stall(r);
}
