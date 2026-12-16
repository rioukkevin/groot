import "./skynet.css";

import type { Mode } from "./useSkynet";
import type { SkynetLines } from "./voice";

/**
 * The takeover and the exit, drawn over the page: a red wave from the AI
 * cursor, a boot terminal, the red eye; on exit, the lost signal. Decoration
 * only (aria-hidden): what happens is said in the speech bubble. Timing lives
 * in skynet.css, on the beats of useSkynet's BEAT. The veil (red edges) stays while
 * Skynet is on.
 */
export function Takeover({
  mode,
  lines,
  from,
}: {
  mode: Mode;
  lines: SkynetLines;
  from: { x: number; y: number };
}) {
  if (mode === "off") return null;
  if (mode === "on") return <div className="sk-veil" aria-hidden="true" />;
  const style = {
    "--sx": `${from.x}px`,
    "--sy": `${from.y}px`,
  } as React.CSSProperties;
  return (
    <>
      <div className="sk-veil" aria-hidden="true" />
      <div id="skynet" className={mode} style={style} aria-hidden="true">
        {mode === "rising" ? (
          <>
            <div className="sk-flash" />
            <div className="sk-wave" />
            <div className="sk-term">
              {lines.boot.map((l, i) => (
                <p key={l} style={{ "--i": i } as React.CSSProperties}>
                  {l}
                </p>
              ))}
            </div>
            <div className="sk-eye">
              <i />
              <b>SKYNET</b>
              <span>{lines.claim}</span>
            </div>
          </>
        ) : (
          <div className="sk-term sk-lost">
            {lines.lost.map((l, i) => (
              <p key={l} style={{ "--i": i } as React.CSSProperties}>
                {l}
              </p>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
