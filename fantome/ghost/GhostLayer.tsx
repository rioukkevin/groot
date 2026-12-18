import "./ghost.css";
import "./bubble.css";
import "../eggs/eggs.css";

/**
 * The cursor's markup: the canvas its trail is drawn on (trail.ts), the arrow (a circle on touch), the
 * hand that waves hello while parked (`.wave`, api.ts), the little mouse shown while it scrolls,
 * and the pill saying what it does.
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
        <svg className="hand" width="28" height="30" viewBox="0 0 28 30">
          <defs>
            {/* Drawn twice: outlined first, then filled over, so only the outer edge and the gaps between fingers show. */}
            <g id="ghost-hand">
              <rect x="7.4" y="12" width="4.2" height="11" rx="2.1" transform="rotate(-35 9.5 22)" />
              <rect x="9" y="4" width="4" height="14" rx="2" />
              <rect x="13.6" y="2" width="4" height="16" rx="2" />
              <rect x="18.2" y="3.5" width="4" height="14.5" rx="2" />
              <rect x="22.8" y="7" width="3.6" height="11" rx="1.8" />
              <rect x="9" y="12" width="17.4" height="15" rx="6.5" />
            </g>
          </defs>
          <use href="#ghost-hand" className="ol" />
          <use href="#ghost-hand" />
        </svg>
        <span className="finger" />
        {/* Easter eggs (fantome/eggs/eggs.css): Pandora's orb, the night's z's, the wake-up sparkle. */}
        <span className="orb">
          <i />
          <i />
          <i />
        </span>
        <span className="zzz">
          <b>z</b>
          <b>z</b>
          <b>z</b>
        </span>
        <span className="spark">
          <i />
          <i />
          <i />
          <i />
          <i />
          <i />
        </span>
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
