"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { HINT_AFTER_MS, complete, step } from "./sequence";

/** Where the inspector works: a fine pointer that hovers, on a wide screen. */
const DESKTOP = "(hover: hover) and (pointer: fine) and (min-width: 1024px)";

/** True on a desktop-class device; false on the server and on touch or small screens. */
export function useDesktop(): boolean {
  return useSyncExternalStore(
    (fn) => {
      const mq = matchMedia(DESKTOP);
      mq.addEventListener("change", fn);
      return () => mq.removeEventListener("change", fn);
    },
    () => matchMedia(DESKTOP).matches,
    () => false,
  );
}

/** Keys typed into a field are the visitor's text, not a code. */
const typing = (t: EventTarget | null) =>
  t instanceof Element &&
  t.closest("input, textarea, select, [contenteditable]:not([contenteditable='false'])") !== null;

/**
 * Listens for the Konami code while `enabled`. Returns the correct keys in a
 * row so far and whether the visitor has hesitated mid-way; calls `onComplete`
 * once the code is typed (the progress then rests at the full length).
 */
export function useKonami(enabled: boolean, onComplete: () => void) {
  const [progress, setProgress] = useState(0);
  const [hesitating, setHesitating] = useState(false);
  const done = useRef(onComplete);
  useEffect(() => {
    done.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    if (!enabled) return;
    let p = 0;
    let wait: ReturnType<typeof setTimeout> | undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing(e.target)) return;
      if (e.key === "Shift" || e.key === "CapsLock") return;
      clearTimeout(wait);
      p = step(p, e.key);
      setHesitating(false);
      if (complete(p)) {
        setProgress(p);
        p = 0;
        done.current();
        return;
      }
      setProgress(p);
      if (p > 0) wait = setTimeout(() => setHesitating(true), HINT_AFTER_MS);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      clearTimeout(wait);
      setHesitating(false);
    };
  }, [enabled]);

  const reset = useCallback(() => setProgress(0), []);
  return { progress, hesitating, reset };
}
