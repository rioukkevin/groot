import "./ghost.css";

/**
 * The cursor's markup: the trail it draws, the arrow (a circle on touch), the
 * little mouse shown while it scrolls, and the pill saying what it does.
 * engine.ts drives it by id; it never takes a pointer event.
 */
export function GhostLayer() {
  return (
    <>
      <svg id="trail" aria-hidden="true">
        <path d="" />
      </svg>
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
    </>
  );
}
