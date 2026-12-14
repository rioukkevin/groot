import { MAX_TAKE } from "../ai/nim";
import { nimStart } from "../rules";

import type { BoardProps } from "./types";

/**
 * One row of matches. Only the last three can be taken: each is a button
 * that takes itself and the matches to its right (hovering lifts that group).
 * The others are disabled buttons, not spans: a match that becomes takable
 * keeps its element (no remount), so it never replays an entrance animation.
 * Taken matches fly off (in the AI's colour when it took them) and leave
 * their place empty, so the row never shifts.
 */
export function Nim({ round, press, t, boardRef, active }: BoardProps<number, number>) {
  const n = round.s;
  const locked = !!round.end || round.turn !== "you";
  const last = round.last;
  const size = nimStart(round.starter);

  return (
    <div ref={boardRef} className="nim" data-target={active ? "game-board" : undefined}>
      <div className="nrow" role="group" aria-label={t.left(n)}>
        {Array.from({ length: size }, (_, i) => {
          const style = { "--i": i } as React.CSSProperties;
          if (i >= n) {
            const justNow = last && i < n + last.m;
            return <span key={i} className={`m gone${justNow ? ` ${last.by}` : ""}`} style={style} aria-hidden="true" />;
          }
          const take = n - i;
          if (take > MAX_TAKE)
            return <button key={i} type="button" className="m idle" style={style} disabled tabIndex={-1} aria-hidden="true" />;
          return (
            <button
              key={i}
              type="button"
              className="m"
              style={style}
              data-move={take}
              data-target={active ? `nim-take-${take}` : undefined}
              aria-label={t.match(take)}
              aria-disabled={locked}
              onClick={() => press(take)}
            />
          );
        })}
      </div>
      <p className="meta ncount" aria-hidden="true">
        {t.left(n)}
      </p>
    </div>
  );
}
