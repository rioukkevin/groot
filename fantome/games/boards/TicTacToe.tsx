import { LINES, winner, type Board } from "../ai/tictactoe";
import { sideOf } from "../rules";

import type { BoardProps } from "./types";

function Circle() {
  return (
    <svg className="mk" viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="27" pathLength={1} transform="rotate(-90 50 50)" />
    </svg>
  );
}

function Cross() {
  return (
    <svg className="mk" viewBox="0 0 100 100" aria-hidden="true">
      <path d="M26 26 L74 74" pathLength={1} />
      <path d="M74 26 L26 74" pathLength={1} style={{ animationDelay: "160ms" }} />
    </svg>
  );
}

/** 3×3 grid; circles are the visitor's, crosses the AI's; the winning line draws itself. */
export function TicTacToe({ round, press, t, boardRef, active }: BoardProps<Board, number>) {
  const b = round.s;
  const w = winner(b);
  const locked = !!round.end || round.turn !== "you";
  const [a, , z] = w?.line ?? LINES[0];
  const at = (i: number) => ({ x: (i % 3) + 0.5, y: Math.floor(i / 3) + 0.5 });
  const p = at(a);
  const q = at(z);
  // Run a little past both end cells.
  const dx = (q.x - p.x) * 0.16;
  const dy = (q.y - p.y) * 0.16;

  return (
    <div ref={boardRef} className="ttt" data-target={active ? "game-board" : undefined}>
      {b.map((c, i) => {
        const who = c ? sideOf(c) : null;
        return (
          <button
            key={i}
            type="button"
            className={`cell${who ? ` ${who}` : ""}${w?.line.includes(i) ? " win" : ""}`}
            data-move={i}
            style={{ "--i": (i % 3) + Math.floor(i / 3) } as React.CSSProperties}
            aria-label={t.cell(Math.floor(i / 3) + 1, (i % 3) + 1, who)}
            aria-disabled={locked || c !== 0}
            onClick={() => press(i)}
          >
            {who === "you" ? <Circle /> : who === "ai" ? <Cross /> : null}
          </button>
        );
      })}
      {w && (
        <svg className={`winline ${sideOf(w.mark)}`} viewBox="0 0 3 3" aria-hidden="true">
          <line x1={p.x - dx} y1={p.y - dy} x2={q.x + dx} y2={q.y + dy} pathLength={1} />
        </svg>
      )}
    </div>
  );
}
