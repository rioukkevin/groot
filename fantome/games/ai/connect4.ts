/**
 * Connect four: 7 columns × 6 rows, row 0 at the top, cell = row * 7 + col.
 * The AI is a depth-limited negamax with alpha-beta pruning, centre-first
 * move ordering and a window-counting heuristic at the horizon.
 */
import { BLUNDER, other, pick, type Cell, type Level, type Mark, type Rng } from "./types";

export const COLS = 7;
export const ROWS = 6;
export type Board = readonly Cell[];

/** Search depth per level. */
export const DEPTH: Record<Level, number> = { easy: 2, normal: 4, hard: 7 };
const ORDER = [3, 2, 4, 1, 5, 0, 6];
const WIN = 1_000_000;

export const empty = (): Board => Array<Cell>(COLS * ROWS).fill(0);

/** All runs of four cells (horizontal, vertical, both diagonals). */
export const WINDOWS: readonly (readonly number[])[] = (() => {
  const out: number[][] = [];
  const dirs = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c < COLS; c++)
      for (const [dr, dc] of dirs) {
        const er = r + 3 * dr;
        const ec = c + 3 * dc;
        if (er < 0 || er >= ROWS || ec < 0 || ec >= COLS) continue;
        out.push([0, 1, 2, 3].map((k) => (r + k * dr) * COLS + (c + k * dc)));
      }
  return out;
})();

/** The row a piece dropped in `col` lands on, or -1 when the column is full. */
export function landing(b: Board, col: number): number {
  for (let r = ROWS - 1; r >= 0; r--) if (b[r * COLS + col] === 0) return r;
  return -1;
}

export const moves = (b: Board): number[] => ORDER.filter((c) => b[c] === 0);

export function drop(b: Board, col: number, m: Mark): { board: Board; row: number } {
  const row = landing(b, col);
  if (row < 0) throw new Error(`column ${col} is full`);
  const n = b.slice();
  n[row * COLS + col] = m;
  return { board: n, row };
}

export function winner(b: Board): { mark: Mark; cells: readonly number[] } | null {
  for (const w of WINDOWS) {
    const c = b[w[0]];
    if (c !== 0 && c === b[w[1]] && c === b[w[2]] && c === b[w[3]]) return { mark: c, cells: w };
  }
  return null;
}

export const isFull = (b: Board): boolean => moves(b).length === 0;
export const isOver = (b: Board): boolean => !!winner(b) || isFull(b);

/** Static value of `b` for `me`: open threes and twos, the centre column. */
export function evaluate(b: Board, me: Mark): number {
  const op = other(me);
  let s = 0;
  for (let r = 0; r < ROWS; r++) {
    const c = b[r * COLS + 3];
    if (c === me) s += 3;
    else if (c === op) s -= 3;
  }
  for (const w of WINDOWS) {
    let mine = 0;
    let theirs = 0;
    for (const i of w) {
      if (b[i] === me) mine++;
      else if (b[i] === op) theirs++;
    }
    if (mine && theirs) continue;
    if (mine === 3) s += 5;
    else if (mine === 2) s += 2;
    else if (theirs === 3) s -= 4;
    else if (theirs === 2) s -= 1;
  }
  return s;
}

/** Did the piece just played at (row, col) complete a four? */
function wins(b: Cell[], row: number, col: number): boolean {
  const m = b[row * COLS + col];
  for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
    let n = 1;
    for (const s of [1, -1]) {
      let r = row + dr * s;
      let c = col + dc * s;
      while (r >= 0 && r < ROWS && c >= 0 && c < COLS && b[r * COLS + c] === m) {
        n++;
        r += dr * s;
        c += dc * s;
      }
    }
    if (n >= 4) return true;
  }
  return false;
}

function negamax(b: Cell[], turn: Mark, depth: number, ply: number, alpha: number, beta: number): number {
  const free = ORDER.filter((c) => b[c] === 0);
  if (!free.length) return 0;
  if (depth === 0) return evaluate(b, turn);
  let best = -Infinity;
  for (const col of free) {
    const row = landing(b, col);
    const i = row * COLS + col;
    b[i] = turn;
    const v = wins(b, row, col) ? WIN - ply : -negamax(b, other(turn), depth - 1, ply + 1, -beta, -alpha);
    b[i] = 0;
    if (v > best) best = v;
    if (best > alpha) alpha = best;
    if (alpha >= beta) break;
  }
  return best;
}

/** Root scores per legal column for `me`, searched `depth` plies. */
export function scores(b: Board, me: Mark, depth: number): Map<number, number> {
  const out = new Map<number, number>();
  const n = b.slice() as Cell[];
  for (const col of moves(b)) {
    const row = landing(n, col);
    n[row * COLS + col] = me;
    out.set(col, wins(n, row, col) ? WIN : -negamax(n, other(me), depth - 1, 1, -Infinity, Infinity));
    n[row * COLS + col] = 0;
  }
  return out;
}

export function aiMove(b: Board, me: Mark, level: Level, rng: Rng = Math.random): number {
  const free = moves(b);
  if (!free.length) throw new Error("no move left");
  if (rng() < BLUNDER[level]) return pick(free, rng);
  const s = scores(b, me, DEPTH[level]);
  const top = Math.max(...s.values());
  return pick([...s].filter(([, v]) => v === top).map(([c]) => c), rng);
}
