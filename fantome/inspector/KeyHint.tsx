"use client";

import { CAP, CODE } from "./sequence";
import { useDockEdge } from "./useDockEdge";

import type { InspectorStrings } from "./strings";

/**
 * The code's progress, just above the chat bar: one key cap per key, filled as
 * they are typed. After a hesitation the rest shows greyed, the next one marked.
 */
export function KeyHint({
  progress,
  hint,
  done,
  t,
}: {
  progress: number;
  hint: boolean;
  done: boolean;
  t: InspectorStrings;
}) {
  const bottom = useDockEdge();
  const style = bottom === null ? undefined : { bottom: bottom + 10 };

  return (
    <div className={done ? "ki-ui ki-keys done" : "ki-ui ki-keys"} style={style} role="status" aria-label={t.keys}>
      <span className="ki-caps">
        {CODE.map((k, i) => {
          const state = i < progress ? "on" : hint ? (i === progress ? "next" : "ghost") : "off";
          return (
            <kbd key={i} className={state} style={{ "--i": i } as React.CSSProperties}>
              {state === "off" ? "" : CAP[k]}
            </kbd>
          );
        })}
      </span>
      {hint && !done && <span className="ki-tip">{t.hint}</span>}
    </div>
  );
}
