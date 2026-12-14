import type { Strings } from "../i18n";

/**
 * PHASE 2 — the chat bar goes here (fantome/chat/). Until then this is a
 * static, inert copy of the prototype's dock so the layout (and the bottom
 * padding the page keeps for it, --dock) is already right.
 */
export function ChatSlot({ t }: { t: Strings }) {
  return (
    <div id="dock" data-slot="chat" inert aria-hidden="true">
      <div className="drow">
        <div className="loop">
          {t.loop.map((word, i) => (
            <span key={word} className="loop-step">
              <span data-s={i} data-now={i === 0 ? "" : undefined} data-on={i === 0 ? "" : undefined}>
                {word}
              </span>
              {i < t.loop.length - 1 && <i data-s={i} />}
            </span>
          ))}
        </div>
      </div>
      <form className="ask">
        <input className="q" placeholder={t.ask.placeholder} aria-label={t.ask.label} />
        <button className="go" type="button">
          {t.ask.go}
        </button>
      </form>
    </div>
  );
}
