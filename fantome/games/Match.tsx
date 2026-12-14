"use client";

import { useRef, useSyncExternalStore, type ComponentType } from "react";

import { getScores, getServerScores, subscribeScores } from "./session";
import { useCommentary } from "./useCommentary";
import { useMatch } from "./useMatch";

import type { Level } from "./ai/types";
import type { BoardProps } from "./boards/types";
import type { GameId, Rules } from "./rules";
import type { GameStrings } from "./strings";

interface Props<S, M> {
  game: GameId;
  rules: Rules<S, M>;
  Board: ComponentType<BoardProps<S, M>>;
  level: Level;
  t: GameStrings;
  /** The game whose tab is selected, and the one still sliding out (or null). */
  shown: GameId;
  leaving: GameId | null;
}

/** One game's tab panel: the board, its end-of-game veil, the score, whose turn, the rule, restart. */
export function Match<S, M>({ game, rules, Board, level, t, shown, leaving }: Props<S, M>) {
  const active = shown === game;
  const out = leaving === game && !active;
  const boardRef = useRef<HTMLDivElement>(null);
  const { round, phase, press, restart } = useMatch(rules, game, level, boardRef, t.cursor, active);
  useCommentary(game, round, active, boardRef, t);
  const score = useSyncExternalStore(subscribeScores, getScores, getServerScores)[game];

  const aiTurn = !round.end && round.turn === "ai";
  const status = round.end ? t.end[round.end] : aiTurn ? t.turn[phase] : t.turn.you;
  const hint = t.hint[game];

  return (
    <div
      role="tabpanel"
      id={`games-panel-${game}`}
      aria-labelledby={`games-tab-${game}`}
      hidden={!active && !out}
      inert={out}
      className={out ? "gpanel leaving" : "gpanel"}
    >
      <div className={`gplay${aiTurn ? " ai-turn" : ""}`}>
        <Board round={round} press={press} t={t} boardRef={boardRef} active={active} />
        {round.end && (
          <div className={`gover ${round.end}`} key={round.gen}>
            <p>{t.end[round.end]}</p>
            <button type="button" className="btn solid" onClick={restart}>
              {t.again}
            </button>
          </div>
        )}
      </div>

      <div className="gside">
        <dl className="gscore" aria-label={t.score}>
          <div>
            <dt>{t.you}</dt>
            <dd key={score.you}>{score.you}</dd>
          </div>
          <div className="ai">
            <dt>{t.ai}</dt>
            <dd key={score.ai}>{score.ai}</dd>
          </div>
        </dl>
        <p className={`gstatus${aiTurn ? " ai" : ""}${round.end ? " over" : ""}`} aria-live="polite">
          <i aria-hidden="true" />
          {status}
        </p>
        <p className="meta gstarter">{t.starts[round.starter]}</p>
        <p className="grule">{t.rules[game]}</p>
        {hint && <p className="meta">{hint}</p>}
        <button type="button" className="btn" data-target={active ? "game-restart" : undefined} onClick={restart}>
          {t.restart}
        </button>
      </div>
    </div>
  );
}
