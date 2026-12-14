"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";

import { LEVELS, type Level } from "./ai/types";
import { Connect4 } from "./boards/Connect4";
import { Nim } from "./boards/Nim";
import { TicTacToe } from "./boards/TicTacToe";
import { Match } from "./Match";
import { GAMES, connect4, nimRules, tictactoe, type GameId } from "./rules";
import { gameStrings } from "./strings";

import { prefersReducedMotion } from "../ui/motion";
import { ScrollFill } from "../ui/ScrollFill";

import "./games.css";

import type { Locale } from "@/shared/content/locale";

/** How long the previous game takes to slide out (games.css `g-out`). */
const OUT_MS = 320;
/**
 * How long the chosen game takes to build in: the last of Nim's 18 matches
 * starts at 80 + 17 x 26 ms and lasts 420 ms (games.css `g-build`). After
 * that the stage drops `.anim`, or every piece mounted later (a match that
 * becomes takable, a restarted board) would build in again.
 */
const BUILD_MS = 1000;

/**
 * Mini-games against the AI: tic-tac-toe, connect four, misère Nim. On its
 * turn the AI takes the page's cursor and clicks its move like a person
 * (useMatch). The three games stay mounted, so switching tabs keeps a game;
 * the one left slides out while the chosen one builds in.
 */
export function Games({ locale }: { locale: Locale }) {
  const t = gameStrings(locale);
  const [game, setGame] = useState<GameId>("tictactoe");
  const [level, setLevel] = useState<Level>("normal");
  // The game sliding out while the chosen one builds in, and which way they go.
  const [leaving, setLeaving] = useState<GameId | null>(null);
  const [dir, setDir] = useState<1 | -1>(1);
  const [switched, setSwitched] = useState(false);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const outTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const buildTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(
    () => () => {
      clearTimeout(outTimer.current);
      clearTimeout(buildTimer.current);
    },
    [],
  );

  const select = (g: GameId) => {
    if (g === game) return;
    clearTimeout(outTimer.current);
    clearTimeout(buildTimer.current);
    setDir(GAMES.indexOf(g) > GAMES.indexOf(game) ? 1 : -1);
    setGame(g);
    if (prefersReducedMotion()) return setLeaving(null);
    setSwitched(true);
    setLeaving(game);
    outTimer.current = setTimeout(() => setLeaving(null), OUT_MS);
    buildTimer.current = setTimeout(() => setSwitched(false), BUILD_MS);
  };

  // Tabs: arrows move between them (roving tabindex), Home/End jump.
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = GAMES.length;
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1 + n, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    const j = to % n;
    select(GAMES[j]);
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
                onClick={() => select(g)}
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

        <div
          className={switched ? "gstage anim" : "gstage"}
          style={{ "--dx": dir } as React.CSSProperties}
          data-reveal
        >
          <Match game="tictactoe" rules={tictactoe} Board={TicTacToe} level={level} t={t} shown={game} leaving={leaving} />
          <Match game="connect4" rules={connect4} Board={Connect4} level={level} t={t} shown={game} leaving={leaving} />
          <Match game="nim" rules={nimRules} Board={Nim} level={level} t={t} shown={game} leaving={leaving} />
        </div>
      </div>
    </section>
  );
}
