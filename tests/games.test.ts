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

describe("nim (misère: whoever takes the last match loses)", () => {
  /** Brute force: does the player to move win with perfect play? */
  const memo = new Map<string, boolean>();
  function wins(r: nim.Rows): boolean {
    if (nim.isOver(r)) return true; // the other player took the last match
    const k = [...r].sort().join(",");
    const hit = memo.get(k);
    if (hit !== undefined) return hit;
    const v = nim.moves(r).some((m) => !wins(nim.apply(r, m)));
    memo.set(k, v);
    return v;
  }

  /** Every position reachable from 1-3-5-7. */
  const all: nim.Rows[] = [];
  for (let a = 0; a <= 1; a++)
    for (let b = 0; b <= 3; b++) for (let c = 0; c <= 5; c++) for (let d = 0; d <= 7; d++) all.push([a, b, c, d]);

  test("applies moves and refuses illegal ones", () => {
    expect(nim.apply(nim.START, { row: 3, take: 4 })).toEqual([1, 3, 5, 3]);
    expect(() => nim.apply(nim.START, { row: 0, take: 2 })).toThrow();
    expect(nim.moves([0, 2])).toEqual([{ row: 1, take: 1 }, { row: 1, take: 2 }]);
  });

  test("the strategy agrees with the oracle on every position", () => {
    for (const r of all) {
      if (nim.isOver(r)) continue;
      const m = nim.winningMove(r);
      expect({ r, winning: m !== null }).toEqual({ r, winning: wins(r) });
      if (m) expect({ r, after: wins(nim.apply(r, m)) }).toEqual({ r, after: false });
    }
  });

  test("the top level wins every game from every winning position", () => {
    const opponent = seeded(11);
    for (const r of all) {
      if (nim.isOver(r) || !wins(r)) continue;
      for (let game = 0; game < 3; game++) {
        let rows = r;
        let aiTurn = true;
        while (!nim.isOver(rows)) {
          const m = aiTurn ? nim.aiMove(rows, "hard") : nim.aiMove(rows, "easy", opponent);
          rows = nim.apply(rows, m);
          aiTurn = !aiTurn;
        }
        // The last match was taken by whoever just played; aiTurn now names the other one, who wins.
        expect({ r, aiWon: aiTurn }).toEqual({ r, aiWon: true });
      }
    }
  });

  test("1-3-5-7 is a losing start: whoever opens is lost against perfect play", () => {
    expect(wins(nim.START)).toBe(false);
    expect(nim.winningMove(nim.START)).toBeNull();
  });
});
