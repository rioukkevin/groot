import "./ghost.css";
import "./bubble.css";

/**
 * The cursor's markup: the canvas its trail is drawn on (trail.ts), the arrow (a circle on touch), the
 * little mouse shown while it scrolls, and the pill saying what it does.
 * engine.ts drives it by id; it never takes a pointer event.
 *
 * Beside it, the speech bubble (bubble.ts): hidden from screen readers, which
 * hear the same line whole through the live region below it. `who` tags
 * each line with the speaker ("IA" / "AI").
 */
export function GhostLayer({ who }: { who: string }) {
  return (
    <>
      <canvas id="trail" aria-hidden="true" />
      <div id="ghost" aria-hidden="true">
        <svg className="arrow" width="26" height="30" viewBox="0 0 26 30">
          <path d="M2 2 L2 24.5 L8 19 L12.2 28.2 L16.6 26.3 L12.5 17.3 L20.6 17.3 Z" />
        </svg>
        <span className="finger" />
        <span className="mouse">
          <i />
        </span>
        <span className="pill" id="pill" />
      </div>
      <div id="bubble" aria-hidden="true">
        <p className="bb">
          <span className="who">{who}</span>
          <span className="said" />
          <span className="unsaid" />
        </p>
      </div>
      <p id="bubble-live" className="vh" aria-live="polite" />
    </>
  );
}
