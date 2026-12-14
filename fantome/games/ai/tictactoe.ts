/**
 * Tic-tac-toe: a 3×3 board as 9 cells, row by row. The AI is a full minimax
 * with alpha-beta pruning (the tree is tiny), preferring quicker wins and
 * slower losses; lower levels sometimes play a random legal move.
 */
import { BLUNDER, other, pick, type Cell, type Level, type Mark, type Rng } from "./types";

export type Board = readonly Cell[];

export const LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

export const empty = (): Board => Array<Cell>(9).fill(0);

export const moves = (b: Board): number[] => b.flatMap((c, i) => (c === 0 ? [i] : []));

export function place(b: Board, i: number, m: Mark): Board {
  if (b[i] !== 0) throw new Error(`cell ${i} is taken`);
  const n = b.slice();
  n[i] = m;
  return n;
}

/** The winner and its line, or null. */
export function winner(b: Board): { mark: Mark; line: readonly [number, number, number] } | null {
  for (const l of LINES) {
    const c = b[l[0]];
    if (c !== 0 && c === b[l[1]] && c === b[l[2]]) return { mark: c, line: l };
  }
  return null;
}

export const isOver = (b: Board): boolean => !!winner(b) || moves(b).length === 0;

/** Score of `b` for `me`, `turn` to play: +10 − depth for a win, the reverse for a loss, 0 for a draw. */
function minimax(b: Board, me: Mark, turn: Mark, depth: number, alpha: number, beta: number): number {
  const w = winner(b);
  if (w) return w.mark === me ? 10 - depth : depth - 10;
  const free = moves(b);
  if (!free.length) return 0;
  const n = b.slice();
  if (turn === me) {
    let best = -Infinity;
    for (const i of free) {
      n[i] = turn;
      best = Math.max(best, minimax(n, me, other(turn), depth + 1, alpha, beta));
      n[i] = 0;
      alpha = Math.max(alpha, best);
      if (alpha >= beta) break;
    }
    return best;
  }
  let best = Infinity;
  for (const i of free) {
    n[i] = turn;
    best = Math.min(best, minimax(n, me, other(turn), depth + 1, alpha, beta));
    n[i] = 0;
    beta = Math.min(beta, best);
    if (alpha >= beta) break;
  }
  return best;
}

/** Every optimal move for `me` (exact root scores, so ties can be broken at random). */
export function bestMoves(b: Board, me: Mark): number[] {
  let top = -Infinity;
  let best: number[] = [];
  for (const i of moves(b)) {
    const s = minimax(place(b, i, me), me, other(me), 1, -Infinity, Infinity);
    if (s > top) [top, best] = [s, [i]];
    else if (s === top) best.push(i);
  }
  return best;
}

export function aiMove(b: Board, me: Mark, level: Level, rng: Rng = Math.random): number {
  const free = moves(b);
  if (!free.length) throw new Error("no move left");
  if (rng() < BLUNDER[level]) return pick(free, rng);
  return pick(bestMoves(b, me), rng);
}
