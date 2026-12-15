/**
 * The AI's speech bubble, its pure parts: which lines may be said
 * (fantome/ghost/speech.ts), where the bubble sits (perch.ts), and how often
 * the games comment (fantome/games/commentary.ts).
 *
 *   bun test tests/speech.test.ts
 */
import { describe, expect, test } from "bun:test";

import { seeded } from "@/fantome/games/ai/types";
import { Gate, pickLine, remarkOf, strong, type Moment } from "@/fantome/games/commentary";
import { GAP, cursorBox, perch, type Box } from "@/fantome/ghost/perch";
import { Speech, readMs, typeMs } from "@/fantome/ghost/speech";

describe("speech: one bubble per request", () => {
  test("one answer per request, the next request speaks again", () => {
    const s = new Speech();
    s.request();
    expect(s.say("first", "answer")?.text).toBe("first");
    expect(s.say("second", "answer")).toBeNull();
    expect(s.shown?.text).toBe("first");
    s.request();
    expect(s.shown).toBeNull();
    expect(s.say("third", "answer")?.text).toBe("third");
  });

  test("a tour (multi) speaks once per step", () => {
    const s = new Speech();
    s.request(true);
    expect(s.say("step 1", "answer")).not.toBeNull();
    expect(s.say("step 2", "answer")?.text).toBe("step 2");
  });

  test("a comment never covers an answer being read, replaces a comment, and comes back once it is read", () => {
    const s = new Speech();
    s.request();
    s.say("answer", "answer");
    expect(s.say("nice move", "comment")).toBeNull();
    s.clear();
    expect(s.say("nice move", "comment")).not.toBeNull();
    expect(s.say("my turn", "comment")?.text).toBe("my turn");
    // An answer always replaces a comment.
    s.request();
    expect(s.say("answer 2", "answer")?.text).toBe("answer 2");
  });

  test("the welcome speaks once, only before any request, over nothing", () => {
    const s = new Speech();
    expect(s.say("hello", "welcome")).not.toBeNull();
    s.clear();
    expect(s.say("hello again", "welcome")).toBeNull();

    const busy = new Speech();
    busy.say("a remark", "comment");
    expect(busy.say("hello", "welcome")).toBeNull();

    const asked = new Speech();
    asked.request();
    expect(asked.say("hello", "welcome")).toBeNull();
  });

  test("empty lines are never shown", () => {
    expect(new Speech().say("  ", "answer")).toBeNull();
  });

  test("reading time grows with length, within bounds; typing stays quick", () => {
    expect(readMs("Ok.")).toBe(3200);
    expect(readMs("x".repeat(100))).toBeGreaterThan(readMs("x".repeat(50)));
    expect(readMs("x".repeat(1000))).toBe(12000);
    expect(typeMs("x".repeat(1000))).toBeLessThanOrEqual(900);
  });
});

describe("perch: where the bubble sits", () => {
  const bounds: Box = { left: 8, top: 64, right: 1272, bottom: 700 };
  const size = { w: 280, h: 60 };
  const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
  const boxOf = (p: { x: number; y: number }) => ({ left: p.x, top: p.y, right: p.x + size.w, bottom: p.y + size.h });
  const inside = (p: { x: number; y: number }, b: Box) =>
    p.x >= b.left && p.y >= b.top && p.x + size.w <= b.right && p.y + size.h <= b.bottom;

  test("above and right of the cursor by default, clear of it and its pill", () => {
    const at = { x: 400, y: 400 };
    const p = perch(at, size, bounds);
    expect(p.vert).toBe("above");
    expect(p.side).toBe("right");
    expect(p.y + size.h).toBe(cursorBox(at.x, at.y).top - GAP);
    expect(overlaps(boxOf(p), cursorBox(at.x, at.y))).toBe(false);
    expect(p.tail).toBe(at.x - p.x);
  });

  test("below near the top edge", () => {
    const p = perch({ x: 400, y: 90 }, size, bounds);
    expect(p.vert).toBe("below");
    expect(inside(p, bounds)).toBe(true);
  });

  test("flips left near the right edge, and stays in the viewport", () => {
    const at = { x: 1250, y: 400 };
    const p = perch(at, size, bounds);
    expect(p.side).toBe("left");
    expect(inside(p, bounds)).toBe(true);
    // The tail still points at the cursor.
    expect(Math.abs(p.x + p.tail - at.x)).toBeLessThanOrEqual(10);
  });

  test("clamped on a narrow phone", () => {
    const phone: Box = { left: 8, top: 64, right: 367, bottom: 640 };
    const p = perch({ x: 200, y: 400 }, { w: 340, h: 80 }, phone);
    expect(p.x).toBeGreaterThanOrEqual(phone.left);
    expect(p.x + 340).toBeLessThanOrEqual(phone.right);
  });

  test("never covers the element pointed at when there is room", () => {
    const at = { x: 420, y: 300 };
    const target: Box = { left: 400, top: 250, right: 800, bottom: 330 };
    const p = perch(at, size, bounds, target);
    expect(overlaps(boxOf(p), target)).toBe(false);
    expect(overlaps(boxOf(p), cursorBox(at.x, at.y))).toBe(false);
  });

  test("an element far from the cursor does not push the bubble away from it", () => {
    const at = { x: 100, y: 650 };
    const board: Box = { left: 300, top: 200, right: 700, bottom: 500 };
    const p = perch(at, size, { ...bounds, bottom: 900 }, board);
    expect(p.y + size.h).toBe(cursorBox(at.x, at.y).top - GAP);
  });

  test("stays above the cursor when the element is in the way but too tall to pass over", () => {
    const at = { x: 420, y: 400 };
    const target: Box = { left: 400, top: 120, right: 800, bottom: 420 };
    const p = perch(at, size, bounds, target);
    expect(p.vert).toBe("above");
    expect(p.y + size.h).toBe(cursorBox(at.x, at.y).top - GAP);
  });

  test("goes below the element when there is no room above", () => {
    const at = { x: 420, y: 110 };
    const target: Box = { left: 400, top: 90, right: 800, bottom: 160 };
    const p = perch(at, size, bounds, target);
    expect(p.vert).toBe("below");
    expect(overlaps(boxOf(p), target)).toBe(false);
  });

  test("a parked cursor below a board: the bubble stays by the cursor rather than jump over the board", () => {
    const at = { x: 350, y: 560 };
    const board: Box = { left: 300, top: 200, right: 700, bottom: 520 };
    const p = perch(at, size, { ...bounds, bottom: 640 }, board);
    expect(p.y + size.h).toBe(cursorBox(at.x, at.y).top - GAP);
  });

  test("an element too tall to clear: the bubble still clears the cursor", () => {
    const at = { x: 420, y: 380 };
    const huge: Box = { left: 0, top: 70, right: 1280, bottom: 690 };
    const p = perch(at, size, bounds, huge);
    expect(overlaps(boxOf(p), cursorBox(at.x, at.y))).toBe(false);
    expect(inside(p, bounds)).toBe(true);
  });
});

describe("game commentary: rate limited", () => {
  const m = (ply: number, by: "you" | "ai" | null, s: unknown = 17, end: Moment["end"] = null, gen = 0): Moment => ({
    gen,
    ply,
    s,
    last: by ? { m: 1, by } : null,
    end,
  });

  test("start and end always speak", () => {
    const g = new Gate(() => 0);
    expect(g.allow("start", 1)).toBe(true);
    expect(g.allow("end", 2)).toBe(true);
  });

  test("never two remarks in a row: at most one per two of the visitor's moves", () => {
    const g = new Gate(() => 0); // the coin always says yes
    expect(g.allow("start", 1)).toBe(true);
    expect(g.allow("ai", 2)).toBe(false);
    expect(g.allow("strong", 3)).toBe(false);
    expect(g.allow("strong", 4)).toBe(true);
    expect(g.allow("ai", 6)).toBe(false);
    expect(g.allow("ai", 8)).toBe(true);
  });

  test("a strong move is praised once per game", () => {
    const g = new Gate(() => 0);
    expect(g.allow("strong", 5)).toBe(true);
    expect(g.allow("strong", 15)).toBe(false);
    g.reset();
    expect(g.allow("strong", 3)).toBe(true);
  });

  test("the AI's own moves speak only now and then", () => {
    const g = new Gate(() => 0.9); // the coin always says no
    expect(g.allow("ai", 10)).toBe(false);
  });

  test("over a long game, remarks stay sparse", () => {
    const g = new Gate(seeded(7));
    let said = 0;
    for (let ply = 2; ply <= 40; ply++) if (g.allow(ply % 2 ? "strong" : "ai", ply)) said++;
    expect(said).toBeLessThanOrEqual(Math.ceil(39 / 4));
    expect(said).toBeGreaterThan(0);
  });

  test("a new game resets the gate", () => {
    const g = new Gate(() => 0);
    g.allow("strong", 5);
    g.reset();
    expect(g.allow("strong", 1)).toBe(true);
  });

  test("what each move is worth a remark for", () => {
    expect(remarkOf("nim", m(0, null, 17), m(1, "you", 15))).toBe("start");
    expect(remarkOf("nim", m(4, "you", 10), m(5, "ai", 9))).toBe("ai");
    expect(remarkOf("nim", m(4, "you", 2), m(5, "ai", 0, "you"))).toBe("end");
    // A new game, a mount (same round twice) or a restart are not moves.
    expect(remarkOf("nim", m(3, "ai", 12), m(3, "ai", 12))).toBeNull();
    expect(remarkOf("nim", m(3, "ai", 12), m(0, null, 18, null, 1))).toBeNull();
  });

  test("strong moves: a block, a fork, the Nim trick", () => {
    // Tic-tac-toe, visitor 1 blocks the AI's (2) row at cell 2.
    expect(strong("tictactoe", [2, 2, 0, 1, 0, 0, 1, 0, 0], 2, [2, 2, 1, 1, 0, 0, 1, 0, 0])).toBe(true);
    // A fork: two open lines of the visitor's at once.
    expect(strong("tictactoe", [1, 0, 0, 0, 2, 0, 0, 0, 2], 2, [1, 0, 1, 0, 2, 0, 0, 0, 2])).toBe(false);
    expect(strong("tictactoe", [1, 0, 0, 0, 2, 0, 2, 0, 1], 2, [1, 0, 1, 0, 2, 0, 2, 0, 1])).toBe(true);
    // Nim: from 10 (winnable, take 1), leaving 9 (1 mod 4) is the trick; leaving 8 is not.
    expect(strong("nim", 10, 1, 9)).toBe(true);
    expect(strong("nim", 10, 2, 8)).toBe(false);
    // From a lost position there is no trick to find.
    expect(strong("nim", 9, 1, 8)).toBe(false);
  });

  test("lines are picked without repeating the last one", () => {
    const lines = ["a", "b"];
    for (let i = 0; i < 10; i++) expect(pickLine(lines, Math.random, "a")).toBe("b");
    expect(pickLine(["only"], Math.random, "only")).toBe("only");
  });
});
