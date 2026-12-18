"use client";

import { useEffect, useRef, useState } from "react";

import type { CaptchaWords } from "./words";

import "./captcha.css";

/** Where the box sits: it slips to the next slot while it dodges. */
const SLOTS = ["s0", "s1", "s2"] as const;

/**
 * The troll captcha (sending three questions in three seconds): a box that
 * slips away twice, a grid asking for something no square holds, then a
 * verdict. Passing or closing it gives the chat back. Esc closes.
 */
export function Captcha({ words, onDone }: { words: CaptchaWords; onDone: (passed: boolean) => void }) {
  const [step, setStep] = useState<"box" | "grid" | "verdict">("box");
  const [dodged, setDodged] = useState(0);
  const [picked, setPicked] = useState<number[]>([]);
  const card = useRef<HTMLDivElement>(null);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  // Once: focus the box, Esc closes, focus goes back where it was (the chat's field or button).
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    card.current?.querySelector<HTMLElement>(".cap-tick")?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") done.current(false);
    };
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      prev?.focus({ preventScroll: true });
    };
  }, []);

  const caught = dodged >= words.dodge.length;
  // The pointer comes close: the box slips away (twice), then lets itself be ticked.
  const dodge = () => {
    if (!caught) setDodged((d) => d + 1);
  };
  // A pointer already made it dodge on the way in; the keyboard (detail 0) has no way in, so its press dodges.
  const tick = (e: React.MouseEvent) => {
    if (!caught) return void (e.detail === 0 && dodge());
    setTimeout(() => setStep("grid"), 450);
  };

  return (
    <div className="cap-veil" onClick={(e) => e.target === e.currentTarget && onDone(false)}>
      <div ref={card} className="cap" role="dialog" aria-modal="true" aria-labelledby="cap-title">
        <header>
          <h2 id="cap-title">{words.title}</h2>
          <button type="button" className="cap-x" aria-label={words.close} onClick={() => onDone(false)}>
            ×
          </button>
        </header>

        {step === "box" && (
          <div className="cap-box">
            <button
              type="button"
              className={`cap-tick ${SLOTS[Math.min(dodged, SLOTS.length - 1)]}`}
              role="checkbox"
              aria-checked={false}
              onPointerEnter={dodge}
              onClick={tick}
            >
              <i aria-hidden="true" />
              {words.box}
            </button>
            <p className="cap-say" aria-live="polite">
              {dodged > 0 ? words.dodge[Math.min(dodged, words.dodge.length) - 1] : ""}
            </p>
          </div>
        )}

        {step === "grid" && (
          <div className="cap-grid">
            <p>{words.ask}</p>
            <div role="group" aria-label={words.ask}>
              {words.tiles.map((tile, i) => (
                <button
                  key={i}
                  type="button"
                  aria-pressed={picked.includes(i)}
                  onClick={() => setPicked((p) => (p.includes(i) ? p.filter((x) => x !== i) : [...p, i]))}
                >
                  {tile}
                </button>
              ))}
            </div>
            <button type="button" className="btn solid" onClick={() => setStep("verdict")}>
              {words.check}
            </button>
          </div>
        )}

        {step === "verdict" && (
          <div className="cap-verdict">
            <i className="cap-breath" aria-hidden="true" />
            <p aria-live="polite">{words.verdict}</p>
            <button type="button" className="btn solid" onClick={() => onDone(true)}>
              {words.resume}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
