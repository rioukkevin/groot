"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";

import { getGhost } from "@/fantome/ghost/api";

import { record } from "./session";
import { opponent, type GameId, type Outcome, type Rules, type Side } from "./rules";

import { prefersReducedMotion } from "../ui/motion";

import type { Level } from "./ai/types";

export interface Round<S, M> {
  /** Bumped on every new game: a late move from the old one is ignored. */
  gen: number;
  ply: number;
  s: S;
  turn: Side;
  starter: Side;
  last: { m: M; by: Side } | null;
  end: Outcome | null;
}

/** What the AI is doing on its turn. */
export type Phase = "think" | "wait" | "play";

const fresh = <S, M>(rules: Rules<S, M>, gen: number, starter: Side): Round<S, M> => ({
  gen,
  ply: 0,
  s: rules.start(starter),
  turn: starter,
  starter,
  last: null,
  end: null,
});

/** The middle of the element is on screen (the cursor never drags the page back to the board). */
function onScreen(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  const y = r.top + r.height / 2;
  return r.width > 0 && y > 0 && y < innerHeight;
}

const sleep = (ms: number) => new Promise((res) => setTimeout(res, ms));

/**
 * One game against the AI. The visitor's moves and the AI's go through the
 * same `press` (the AI's arrive as a click of the cursor on the very button a
 * visitor would press). On its turn the AI thinks briefly, waits for the
 * cursor if a chat tour holds it, then has the cursor play. If the visitor
 * takes the controls back, or the board is off screen, the move lands at once.
 */
export function useMatch<S, M>(
  rules: Rules<S, M>,
  game: GameId,
  level: Level,
  board: RefObject<HTMLElement | null>,
  cursorLabel: string,
  /** False while another game's tab is shown: the AI then plays without the cursor. */
  active: boolean,
) {
  const [round, setRound] = useState(() => fresh(rules, 0, "you"));
  const [phase, setPhase] = useState<Phase>("think");
  // The latest round, for handlers that run between renders.
  const cur = useRef(round);
  // The move the AI chose and the round it belongs to: its click is accepted.
  const pending = useRef<{ gen: number; ply: number; key: string } | null>(null);

  const commit = useCallback(
    (m: M, by: Side, at: { gen: number; ply: number }) => {
      const c = cur.current;
      if (c.gen !== at.gen || c.ply !== at.ply || c.end || c.turn !== by || !rules.legal(c.s, m)) return;
      const s = rules.apply(c.s, m, by);
      const end = rules.outcome(s, by);
      const next: Round<S, M> = { ...c, s, ply: c.ply + 1, turn: opponent(by), last: { m, by }, end };
      cur.current = next;
      if (by === "ai") pending.current = null;
      else setPhase("think");
      setRound(next);
      if (end) record(game, end);
    },
    [rules, game],
  );

  /** A click on a cell, column or match: the visitor's on their turn, the cursor's on the AI's. */
  const press = useCallback(
    (m: M) => {
      const c = cur.current;
      if (c.end) return;
      if (c.turn === "you") return commit(m, "you", c);
      const p = pending.current;
      if (p && p.gen === c.gen && p.ply === c.ply && p.key === rules.key(m)) commit(m, "ai", c);
    },
    [commit, rules],
  );

  const restart = useCallback(() => {
    const c = cur.current;
    const next = fresh(rules, c.gen + 1, opponent(c.starter));
    cur.current = next;
    pending.current = null;
    setPhase("think");
    setRound(next);
  }, [rules]);

  // The AI's turn.
  useEffect(() => {
    if (round.turn !== "ai" || round.end) return;
    let alive = true;
    let driving = false;
    const at = { gen: round.gen, ply: round.ply };
    const s = round.s;
    void (async () => {
      await sleep(prefersReducedMotion() ? 250 : 450 + Math.random() * 450);
      if (!alive) return;
      const m = rules.ai(s, level, Math.random);
      const key = rules.key(m);
      pending.current = { ...at, key };
      const el = board.current?.querySelector<HTMLElement>(`[data-move="${key}"]`);
      let ghost = getGhost();
      if (active && ghost && el && onScreen(el)) {
        // A chat tour has the cursor: the game waits its turn (never cuts a tour short).
        while (ghost?.busy) {
          setPhase("wait");
          await ghost.whenIdle();
          if (!alive) return;
          ghost = getGhost();
        }
        if (ghost && onScreen(el)) {
          setPhase("play");
          driving = true;
          // Then the hand withdraws (parks above the chat bar), like an opponent's would.
          await ghost.play(el, { label: cursorLabel, park: true });
          driving = false;
        }
      }
      // Taken back, cancelled, no cursor or off screen: the move lands as is (a no-op if the click already played it).
      commit(m, "ai", at);
    })();
    return () => {
      alive = false;
      // Interrupted before its click landed (new game, another tab, new level): stop the cursor.
      const played = cur.current.gen === at.gen && cur.current.ply > at.ply;
      if (driving && !played) getGhost()?.cancel();
    };
  }, [round, level, rules, board, cursorLabel, active, commit]);

  return { round, phase, press, restart };
}
