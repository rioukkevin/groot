import { COLS, ROWS, landing, winner, type Board } from "../ai/connect4";
import { sideOf } from "../rules";

import type { BoardProps } from "./types";

/**
 * Seven columns, each one button: the piece drops from above the board to its
 * row (the fall lasts longer the deeper it goes), the four in a row get a line.
 */
export function Connect4({ round, press, t, boardRef, active }: BoardProps<Board, number>) {
  const b = round.s;
  const w = winner(b);
  const locked = !!round.end || round.turn !== "you";
  const cols = Array.from({ length: COLS }, (_, c) => c);
  const rows = Array.from({ length: ROWS }, (_, r) => r);
  const center = (i: number) => ({ x: (i % COLS) + 0.5, y: Math.floor(i / COLS) + 0.5 });
  const p = center(w?.cells[0] ?? 0);
  const q = center(w?.cells[3] ?? 0);

  return (
    <div ref={boardRef} className="c4" data-target={active ? "game-board" : undefined}>
      {cols.map((c) => {
        const next = landing(b, c);
        const free = next + 1;
        return (
          <button
            key={c}
            type="button"
            className="col"
            data-move={c}
            style={{ "--i": c } as React.CSSProperties}
            aria-label={t.column(c + 1, free)}
            aria-disabled={locked || next < 0}
            onClick={() => press(c)}
          >
            {rows.map((r) => {
              const i = r * COLS + c;
              const v = b[i];
              return (
                <span key={r} className={r === next ? "slot next" : "slot"}>
                  {v ? (
                    <span
                      className={`piece ${sideOf(v)}${w?.cells.includes(i) ? " win" : ""}`}
                      style={{ "--r": r } as React.CSSProperties}
                    />
                  ) : null}
                </span>
              );
            })}
          </button>
        );
      })}
      {w && (
        <svg className={`winline ${sideOf(w.mark)}`} viewBox={`0 0 ${COLS} ${ROWS}`} preserveAspectRatio="none" aria-hidden="true">
          <line x1={p.x} y1={p.y} x2={q.x} y2={q.y} pathLength={1} />
        </svg>
      )}
    </div>
  );
}
