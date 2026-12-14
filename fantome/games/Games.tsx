"use client";

import { useRef, useState, type KeyboardEvent } from "react";

import { LEVELS, type Level } from "./ai/types";
import { Connect4 } from "./boards/Connect4";
import { Nim } from "./boards/Nim";
import { TicTacToe } from "./boards/TicTacToe";
import { Match } from "./Match";
import { GAMES, connect4, nimRules, tictactoe, type GameId } from "./rules";
import { gameStrings } from "./strings";

import { ScrollFill } from "../ui/ScrollFill";

import "./games.css";

import type { Locale } from "@/shared/content/locale";

/**
 * Mini-games against the AI: tic-tac-toe, connect four, misère Nim. On its
 * turn the AI takes the page's cursor and clicks its move like a person
 * (useMatch). The three games stay mounted, so switching tabs keeps a game.
 */
export function Games({ locale }: { locale: Locale }) {
  const t = gameStrings(locale);
  const [game, setGame] = useState<GameId>("tictactoe");
  const [level, setLevel] = useState<Level>("normal");
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  // Tabs: arrows move between them (roving tabindex), Home/End jump.
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = GAMES.length;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1 + n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const j = to % n;
    setGame(GAMES[j]);
    tabs.current[j]?.focus();
  };

  return (
    <section id="games" data-target="games" aria-labelledby="games-h">
      <div className="wrap">
        <ScrollFill as="h2" id="games-h">
          {t.title}
        </ScrollFill>
        <p className="lede" data-reveal>
          {t.lede}
        </p>

        <div className="gbar" data-reveal>
          <div className="seg" role="tablist" aria-label={t.gamesLabel}>
            {GAMES.map((g, i) => (
              <button
                key={g}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`games-tab-${g}`}
                aria-controls={`games-panel-${g}`}
                aria-selected={g === game}
                tabIndex={g === game ? 0 : -1}
                data-target={`games-tab-${g}`}
                onClick={() => setGame(g)}
                onKeyDown={(e) => onKey(e, i)}
              >
                {t.games[g]}
              </button>
            ))}
          </div>
          <fieldset className="seg level">
            <legend className="meta">{t.level}</legend>
            {LEVELS.map((l) => (
              <label key={l}>
                <input type="radio" name="games-level" value={l} checked={l === level} onChange={() => setLevel(l)} />
                <span>{t.levels[l]}</span>
              </label>
            ))}
          </fieldset>
        </div>

        <div className="gstage" data-reveal>
          <Match game="tictactoe" rules={tictactoe} Board={TicTacToe} level={level} t={t} active={game === "tictactoe"} />
          <Match game="connect4" rules={connect4} Board={Connect4} level={level} t={t} active={game === "connect4"} />
          <Match game="nim" rules={nimRules} Board={Nim} level={level} t={t} active={game === "nim"} />
        </div>
      </div>
    </section>
  );
}
