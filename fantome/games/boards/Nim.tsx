import { START, type Move, type Rows } from "../ai/nim";

import type { BoardProps } from "./types";

/**
 * Rows of matches. A match is a button that takes itself and every match to
 * its right; hovering one lifts that whole group. Taken matches fly off
 * (in the AI's colour when it took them) and leave their place empty.
 */
export function Nim({ round, press, t, boardRef, active }: BoardProps<Rows, Move>) {
  const locked = !!round.end || round.turn !== "you";
  const last = round.last;

  return (
    <div ref={boardRef} className="nim" data-target={active ? "game-board" : undefined}>
      {START.map((size, row) => {
        const n = round.s[row];
        return (
          <div key={row} className="nrow" role="group" aria-label={t.rowLeft(row + 1, n)}>
            {Array.from({ length: size }, (_, i) => {
              if (i >= n) {
                const justNow = last && last.m.row === row && i < n + last.m.take;
                return <span key={i} className={`m gone${justNow ? ` ${last.by}` : ""}`} aria-hidden="true" />;
              }
              const take = n - i;
              return (
                <button
                  key={i}
                  type="button"
                  className="m"
                  data-move={`${row}-${take}`}
                  aria-label={t.match(row + 1, take)}
                  aria-disabled={locked}
                  onClick={() => press({ row, take })}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
