/**
 * Each game as the same small contract, so one match loop (useMatch) drives
 * all three. The visitor is mark 1, the AI mark 2. Pure.
 */
import * as c4 from "./ai/connect4";
import * as nim from "./ai/nim";
import * as ttt from "./ai/tictactoe";

import type { Level, Mark, Rng } from "./ai/types";

export const GAMES = ["tictactoe", "connect4", "nim"] as const;
export type GameId = (typeof GAMES)[number];

export type Side = "you" | "ai";
export type Outcome = Side | "draw";
export const MARK: Record<Side, Mark> = { you: 1, ai: 2 };
export const opponent = (s: Side): Side => (s === "you" ? "ai" : "you");
export const sideOf = (m: Mark): Side => (m === 1 ? "you" : "ai");

export interface Rules<S, M> {
  /** The opening position; `starter` plays first. */
  start(starter: Side): S;
  legal(s: S, m: M): boolean;
  apply(s: S, m: M, by: Side): S;
  /** Who won once `by` has just played, or null while the game goes on. */
  outcome(s: S, by: Side): Outcome | null;
  ai(s: S, level: Level, rng: Rng): M;
  /** The `data-move` of the button that plays `m`. */
  key(m: M): string;
}

export const tictactoe: Rules<ttt.Board, number> = {
  start: ttt.empty,
  legal: (b, i) => b[i] === 0,
  apply: (b, i, by) => ttt.place(b, i, MARK[by]),
  outcome: (b) => {
    const w = ttt.winner(b);
    return w ? sideOf(w.mark) : ttt.moves(b).length ? null : "draw";
  },
  ai: (b, level, rng) => ttt.aiMove(b, MARK.ai, level, rng),
  key: String,
};

export const connect4: Rules<c4.Board, number> = {
  start: c4.empty,
  legal: (b, c) => c4.landing(b, c) >= 0,
  apply: (b, c, by) => c4.drop(b, c, MARK[by]).board,
  outcome: (b) => {
    const w = c4.winner(b);
    return w ? sideOf(w.mark) : c4.isFull(b) ? "draw" : null;
  },
  ai: (b, level, rng) => c4.aiMove(b, MARK.ai, level, rng),
  key: String,
};

/**
 * Nim: 17 matches when the visitor starts, 18 when the AI does. With perfect
 * play the opener loses from 17 and wins from 18, so "Imbattable" never loses:
 * the visitor's chances come from the lower levels' slips.
 */
export const nimStart = (starter: Side): number => (starter === "ai" ? nim.WINNING_START : nim.LOSING_START);

export const nimRules: Rules<number, number> = {
  start: nimStart,
  legal: (n, k) => nim.moves(n).includes(k),
  apply: (n, k) => nim.apply(n, k),
  // Misère: whoever takes the last match loses.
  outcome: (n, by) => (nim.isOver(n) ? opponent(by) : null),
  ai: (n, level, rng) => nim.aiMove(n, level, rng),
  key: String,
};
