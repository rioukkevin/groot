/**
 * The mini-games' AIs (fantome/games/ai): win detection, perfect tic-tac-toe,
 * connect-four tactics, misère Nim against a brute-force oracle.
 *
 *   bun test tests/games.test.ts
 */
import { describe, expect, test } from "bun:test";

import * as c4 from "@/fantome/games/ai/connect4";
import * as nim from "@/fantome/games/ai/nim";
import * as ttt from "@/fantome/games/ai/tictactoe";
import { nimStart } from "@/fantome/games/rules";
import { other, seeded, type Cell, type Level, type Mark } from "@/fantome/games/ai/types";

/** Board from a picture: "." empty, "x" player 1, "o" player 2. */
const parse = (s: string): Cell[] =>
  [...s.replace(/\s/g, "")].map((ch) => (ch === "x" ? 1 : ch === "o" ? 2 : 0));

describe("tic-tac-toe", () => {
  test("detects rows, columns and diagonals", () => {
    expect(ttt.winner(parse("xxx ... ...."))?.line).toEqual([0, 1, 2]);
    expect(ttt.winner(parse("o.. o.. o.."))).toEqual({ mark: 2, line: [0, 3, 6] });
    expect(ttt.winner(parse("..x .x. x.."))?.line).toEqual([2, 4, 6]);
    expect(ttt.winner(parse("xox oxo oxo"))).toBeNull();
    expect(ttt.isOver(parse("xox xoo oxx"))).toBe(true);
  });

  /** Every line of play for the human against the AI at `hard`; returns how many games the AI lost. */
  function losses(b: ttt.Board, turn: Mark, ai: Mark): number {
    const w = ttt.winner(b);
    if (w) return w.mark === ai ? 0 : 1;
    if (!ttt.moves(b).length) return 0;
    if (turn === ai) {
      // Every optimal move must hold, not only the one a seed would pick.
      return ttt.bestMoves(b, ai).reduce((n, i) => n + losses(ttt.place(b, i, ai), other(turn), ai), 0);
    }
    return ttt.moves(b).reduce((n, i) => n + losses(ttt.place(b, i, turn), other(turn), ai), 0);
  }

  test("never loses at the top level, whoever starts", () => {
    expect(losses(ttt.empty(), 2, 2)).toBe(0); // AI starts
    expect(losses(ttt.empty(), 1, 2)).toBe(0); // human starts
  });

  test("takes a win and blocks a loss", () => {
    expect(ttt.aiMove(parse("oo. xx. ..."), 2, "hard", seeded(1))).toBe(2);
    expect(ttt.aiMove(parse("xx. o.. ..."), 2, "hard", seeded(1))).toBe(2);
  });

  test("easy sometimes plays off the best line, and always legally", () => {
    const b = parse("xx. o.. ...");
    const rng = seeded(7);
    const seen = new Set(Array.from({ length: 200 }, () => ttt.aiMove(b, 2, "easy", rng)));
    expect(seen.size).toBeGreaterThan(1);
    for (const i of seen) expect(b[i]).toBe(0);
  });
});

describe("connect four", () => {
  const board = (rows: string) => parse(rows) as c4.Board;

  test("drops to the lowest free row and detects every direction", () => {
    const { board: b, row } = c4.drop(c4.empty(), 3, 1);
    expect(row).toBe(5);
    expect(c4.drop(b, 3, 2).row).toBe(4);
    expect(c4.winner(board(`
      ....... ....... ....... ....... ....... xxxx...`))?.cells).toEqual([35, 36, 37, 38]);
    expect(c4.winner(board(`
      ....... ....... ..o.... ..o.... ..o.... ..o....`))?.mark).toBe(2);
    expect(c4.winner(board(`
      ....... ....... ...x... ..xo... .xoo... xooo...`))?.mark).toBe(1);
    expect(c4.winner(board(`
      ....... ....... x...... ox..... oox.... ooox...`))?.mark).toBe(1);
    expect(c4.winner(c4.empty())).toBeNull();
  });

  test("a full column is not a move", () => {
    const b = board(`
      x...... o...... x...... o...... x...... o......`);
    expect(c4.moves(b)).not.toContain(0);
    expect(() => c4.drop(b, 0, 1)).toThrow();
  });

  const levels: Level[] = ["normal", "hard"];

  test.each(levels)("takes an immediate win (%s)", (level) => {
    // o (AI) has three in column 5; x threatens too, but winning comes first.
    const b = board(`
      ....... ....... ....... .....o. .xxx.o. .xxo.o.`);
    for (let s = 0; s < 5; s++) expect(c4.aiMove(b, 2, level, seeded(s))).toBe(5);
  });

  test.each(levels)("blocks an immediate loss (%s)", (level) => {
    // x (human) threatens to complete the bottom row at column 4.
    const b = board(`
      ....... ....... ....... ....... ....... oxxx..o`);
    for (let s = 0; s < 5; s++) expect(c4.aiMove(b, 2, level, seeded(s))).toBe(4);
  });

  test.each(levels)("blocks a diagonal threat (%s)", (level) => {
    const b = board(`
      ....... ....... ....... ..xo... .xoo... xoox...`);
    // x needs (row 2, col 3) = 17; column 3 lands there next.
    expect(c4.landing(b, 3)).toBe(2);
    for (let s = 0; s < 3; s++) expect(c4.aiMove(b, 2, level, seeded(s))).toBe(3);
  });

  test("the top level answers fast enough for a turn", () => {
    const t0 = performance.now();
    c4.aiMove(c4.empty(), 2, "hard", seeded(3));
    c4.aiMove(board(`....... ....... ....... ...x... ..ox... .oxxo..`), 2, "hard", seeded(3));
    expect(performance.now() - t0).toBeLessThan(1500);
  });
});

describe("nim on one row (take 1 to 3; whoever takes the last match loses)", () => {
  /** Brute force: does the player to move win with perfect play? */
  const memo = new Map<number, boolean>([[0, true]]); // the other player just took the last match
  function wins(n: number): boolean {
    const hit = memo.get(n);
    if (hit !== undefined) return hit;
    const v = nim.moves(n).some((k) => !wins(n - k));
    memo.set(n, v);
    return v;
  }
  const COUNTS = Array.from({ length: 40 }, (_, i) => i + 1);

  test("applies moves and refuses illegal ones", () => {
    expect(nim.apply(17, 3)).toBe(14);
    expect(nim.moves(2)).toEqual([1, 2]);
    expect(() => nim.apply(17, 4)).toThrow();
    expect(() => nim.apply(2, 3)).toThrow();
    expect(() => nim.apply(5, 0)).toThrow();
  });

  test("the strategy agrees with the oracle on every count", () => {
    for (const n of COUNTS) {
      const k = nim.winningMove(n);
      expect({ n, winning: k !== null }).toEqual({ n, winning: wins(n) });
      if (k !== null) expect({ n, after: wins(n - k) }).toEqual({ n, after: false });
    }
  });

  /** Every line the opponent can play against the top level: true when the AI wins them all. */
  function aiWinsAll(n: number, aiTurn: boolean): boolean {
    if (n === 0) return aiTurn; // the previous player took the last match and lost
    if (aiTurn) return aiWinsAll(n - nim.aiMove(n, "hard", seeded(n)), false);
    return nim.moves(n).every((k) => aiWinsAll(n - k, true));
  }

  test("the top level never loses from a winning position, against every line", () => {
    for (const n of COUNTS) if (wins(n)) expect({ n, ok: aiWinsAll(n, true) }).toEqual({ n, ok: true });
  });

  test("the two starts: the visitor opens a lost 17, the AI opens a won 18", () => {
    expect(nimStart("you")).toBe(17);
    expect(nimStart("ai")).toBe(18);
    expect(wins(17)).toBe(false);
    expect(aiWinsAll(17, false)).toBe(true); // visitor starts
    expect(aiWinsAll(18, true)).toBe(true); // AI starts
  });

  test("lower levels slip sometimes, always legally", () => {
    const rng = seeded(5);
    const seen = new Set(Array.from({ length: 200 }, () => nim.aiMove(6, "easy", rng)));
    expect(seen.size).toBeGreaterThan(1);
    for (const k of seen) expect(k >= 1 && k <= 3).toBe(true);
  });
});
