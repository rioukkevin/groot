"use client";

import { useEffect, useRef, type RefObject } from "react";

import { getGhost } from "@/fantome/ghost/api";

import { Gate, pickLine, remarkOf, type Moment } from "./commentary";

import type { GameId } from "./rules";
import type { GameStrings } from "./strings";

/** The board's middle is on screen: a remark about a game nobody is looking at is noise. */
function inView(el: HTMLElement | null): el is HTMLElement {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  const y = r.top + r.height / 2;
  return r.width > 0 && y > 0 && y < innerHeight;
}

/**
 * The AI comments on the game in its speech bubble: on the first move, a
 * strong move of the visitor's, now and then its own, always on the result.
 * Rate-limited by commentary.ts; only for the game shown, its board in view.
 */
export function useCommentary(game: GameId, round: Moment, active: boolean, board: RefObject<HTMLElement | null>, t: GameStrings) {
  const prev = useRef(round);
  const gate = useRef<Gate | null>(null);
  const said = useRef<string | undefined>(undefined);

  useEffect(() => {
    const before = prev.current;
    prev.current = round;
    gate.current ??= new Gate();
    if (round.gen !== before.gen) gate.current.reset();
    const r = remarkOf(game, before, round);
    if (!r || !active || !inView(board.current)) return;
    if (!gate.current.allow(r, round.ply)) return;
    const talk = t.talk;
    const lines = r === "end" ? (round.end ? talk.end[round.end] : []) : r === "strong" && game === "nim" ? talk.nim : talk[r];
    const text = pickLine(lines, Math.random, said.current);
    if (text && getGhost()?.say(text, { kind: "comment", near: board.current })) said.current = text;
  }, [game, round, active, board, t]);
}
