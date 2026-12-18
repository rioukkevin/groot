"use client";

import { useEffect, useRef, useState } from "react";

import { farSpot, slipsFor, type Point } from "./dodge";

import type { CaptchaWords } from "./words";

import "./captcha.css";

/** The box's slip (captcha.css); a second approach within it is the same one. */
const SLIP_MS = 220;
/** After the tick, the check stays this long before it gives the chat back (ms). */
const OK_MS = 700;

/**
 * The troll captcha (sending three questions in three seconds): a "not a robot"
 * box that slips away from the pointer 3 to 6 times, to random spots, then
 * lets itself be ticked. Only the × or Esc closes it early; a click outside does not.
 */
export function Captcha({ words, onDone }: { words: CaptchaWords; onDone: (passed: boolean) => void }) {
  const [slips] = useState(() => slipsFor(Math.random));
  const [dodged, setDodged] = useState(0);
  const [at, setAt] = useState<Point>({ x: 0, y: 0 });
  const [ticked, setTicked] = useState(false);
  const area = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLButtonElement>(null);
  const last = useRef(0);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });

  // Once: focus the box, Esc closes, focus goes back where it was (the chat's field or button).
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") done.current(false);
    };
    addEventListener("keydown", key);
    return () => {
      removeEventListener("keydown", key);
      prev?.focus({ preventScroll: true });
    };
  }, []);

  const caught = dodged >= slips;

  /** The box slips to a random spot away from the pointer (or from where it was, for the keyboard). */
  const dodge = (client?: Point) => {
    const a = area.current?.getBoundingClientRect();
    const b = box.current?.getBoundingClientRect();
    // Entering and pressing (a tap does both at once) count as one approach.
    if (caught || !a || !b || performance.now() - last.current < SLIP_MS) return;
    last.current = performance.now();
    const pointer = client
      ? { x: client.x - a.left, y: client.y - a.top }
      : { x: at.x + b.width / 2, y: at.y + b.height / 2 };
    setAt(farSpot({ w: a.width, h: a.height }, { w: b.width, h: b.height }, pointer, Math.random));
    setDodged((d) => d + 1);
  };

  // A pointer already made it slip on its way in or down; the keyboard (detail 0) has neither, so its press does.
  const tick = (e: React.MouseEvent) => {
    if (!caught) return void (e.detail === 0 && dodge());
    // The press that made it slip last lands on it mid-slide: not a tick yet.
    if (ticked || performance.now() - last.current < SLIP_MS) return;
    setTicked(true);
    setTimeout(() => done.current(true), OK_MS);
  };

  const said = ticked ? words.ok : dodged > 0 ? words.dodge[(dodged - 1) % words.dodge.length] : "";

  return (
    <div className="cap-veil">
      <div className="cap" role="dialog" aria-modal="true" aria-labelledby="cap-title">
        <header>
          <h2 id="cap-title">{words.title}</h2>
          <button type="button" className="cap-x" aria-label={words.close} onClick={() => onDone(false)}>
            ×
          </button>
        </header>
        <div ref={area} className="cap-box">
          <button
            ref={box}
            type="button"
            className="cap-tick"
            role="checkbox"
            aria-checked={ticked}
            style={{ translate: `${at.x}px ${at.y}px` }}
            onPointerEnter={(e) => dodge({ x: e.clientX, y: e.clientY })}
            onPointerDown={(e) => dodge({ x: e.clientX, y: e.clientY })}
            onClick={tick}
          >
            <i aria-hidden="true" />
            {words.box}
          </button>
        </div>
        <p className="cap-say" aria-live="polite">
          {said}
        </p>
      </div>
    </div>
  );
}
