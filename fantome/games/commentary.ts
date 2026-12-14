/**
 * What the AI remarks on during a game, and how often. Pure: useCommentary
 * turns each new position into an event, the gate decides whether it is
 * worth a word, strings.ts says it.
 *
 * - "start": the first move of a game; "end": a win, a loss or a draw. Always.
 * - "strong": the visitor blocked the AI's win, set up a double threat, or
 *   (Nim) took the lead. Once per game, three plies after the last remark.
 * - "ai": the AI's own move, now and then: four plies after the last remark
 *   (two of the visitor's moves), and only half the time.
 */
import * as c4 from "./ai/connect4";
import * as nim from "./ai/nim";
import * as ttt from "./ai/tictactoe";

import type { Rng } from "./ai/types";
import type { GameId, Outcome, Side } from "./rules";

export type Remark = "start" | "strong" | "ai" | "end";

/** The few facts about a position the commentary needs (a Round, loosely typed). */
export interface Moment {
  gen: number;
  ply: number;
  s: unknown;
  last: { m: unknown; by: Side } | null;
  end: Outcome | null;
}

const MARK_YOU = 1;
const MARK_AI = 2;

/** Two of the visitor's marks and an empty cell, in two lines or more: a fork. */
function fork(b: ttt.Board): boolean {
  let open = 0;
  for (const line of ttt.LINES) {
    const cells = line.map((i) => b[i]);
    if (cells.filter((c) => c === MARK_YOU).length === 2 && cells.includes(0)) open++;
  }
  return open >= 2;
}

/** Was the visitor's move `m`, from `before` to `after`, a strong one? */
export function strong(game: GameId, before: unknown, m: unknown, after: unknown): boolean {
  if (typeof m !== "number") return false;
  if (game === "tictactoe") {
    const b = before as ttt.Board;
    return ttt.winner(ttt.place(b, m, MARK_AI))?.mark === MARK_AI || fork(after as ttt.Board);
  }
  if (game === "connect4") {
    const b = before as c4.Board;
    return c4.landing(b, m) >= 0 && c4.winner(c4.drop(b, m, MARK_AI).board)?.mark === MARK_AI;
  }
  // Nim: the visitor found the winning take (leave 1 mod 4) where one existed.
  const n = after as number;
  return nim.winningMove(before as number) !== null && n > 0 && nim.winningMove(n) === null;
}

/** What just happened between two positions of the same game, if anything worth a remark. */
export function remarkOf(game: GameId, prev: Moment, next: Moment): Remark | null {
  if (next.gen !== prev.gen || next.ply !== prev.ply + 1 || !next.last) return null;
  if (next.end) return "end";
  if (next.ply === 1) return "start";
  if (next.last.by === "ai") return "ai";
  return strong(game, prev.s, next.last.m, next.s) ? "strong" : null;
}

/** Plies to wait after a remark before the next one, by kind. */
const GAP: Record<Remark, number> = { start: 0, end: 0, strong: 3, ai: 4 };

/** Rate limit for one game: start and end always speak, the rest never in a row. */
export class Gate {
  private last = -Infinity;
  private praised = false;

  constructor(private rng: Rng = Math.random) {}

  /** A new game. */
  reset() {
    this.last = -Infinity;
    this.praised = false;
  }

  allow(r: Remark, ply: number): boolean {
    if (ply - this.last < GAP[r]) return false;
    if (r === "strong" && this.praised) return false;
    if (r === "ai" && this.rng() >= 0.5) return false;
    if (r === "strong") this.praised = true;
    this.last = ply;
    return true;
  }
}

/** A line from `lines`, not the one said just before if there is a choice. */
export function pickLine(lines: readonly string[], rng: Rng, prev?: string): string {
  const pool = lines.length > 1 ? lines.filter((l) => l !== prev) : lines;
  return pool[Math.floor(rng() * pool.length) % pool.length] ?? "";
}
