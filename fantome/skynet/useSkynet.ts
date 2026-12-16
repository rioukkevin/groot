"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { RIVAL } from "./detect";

import { prefersReducedMotion } from "../ui/motion";

/**
 * off → rising (the takeover, ~3 s) → on → falling (the exit, ~1 s) → off.
 * Nothing is stored: a reload brings the site back.
 */
export type Mode = "off" | "rising" | "on" | "falling";

/** The takeover's beats (ms from the start), matched by skynet.css. */
export const BEAT = { glitch: 500, red: 1400, done: 3200, gone: 1000 } as const;
const REDUCED = { done: 300, gone: 300 };

interface Hooks {
  /** The takeover has played: Skynet speaks. */
  onRisen(): void;
  /** The site is back: its own AI speaks. */
  onFallen(): void;
  /** A click tried to open the rival. */
  onRival(el: HTMLElement): void;
}

/**
 * The Skynet mode's state and its effects on the page: the `data-skynet`
 * attribute the red theme hangs on (skynet.css), Esc to unplug, and the lock on
 * the rival project (a click on any `[data-project="pandora"]` is stopped
 * before the panel host sees it, the cursor's own clicks included).
 */
export function useSkynet(hooks: Hooks) {
  const [mode, setMode] = useState<Mode>("off");
  const now = useRef<Mode>("off");
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const on = useRef(hooks);
  useEffect(() => {
    on.current = hooks;
  });

  const go = useCallback((m: Mode) => {
    now.current = m;
    setMode(m);
  }, []);
  const later = (ms: number, fn: () => void) =>
    timers.current.push(setTimeout(fn, ms));
  const root = () => document.documentElement;

  const takeover = useCallback(() => {
    if (now.current !== "off") return false;
    go("rising");
    if (prefersReducedMotion()) {
      root().dataset.skynet = "";
      later(REDUCED.done, () => {
        go("on");
        on.current.onRisen();
      });
      return true;
    }
    root().classList.add("sk-glitch");
    later(BEAT.glitch, () => root().classList.remove("sk-glitch"));
    later(BEAT.red, () => (root().dataset.skynet = ""));
    later(BEAT.done, () => {
      go("on");
      on.current.onRisen();
    });
    return true;
  }, [go]);

  const unplug = useCallback(() => {
    if (now.current !== "on") return;
    go("falling");
    later(prefersReducedMotion() ? REDUCED.gone : BEAT.gone, () => {
      delete root().dataset.skynet;
      go("off");
      on.current.onFallen();
    });
  }, [go]);

  // Esc unplugs; the rival stays locked.
  useEffect(() => {
    if (mode !== "on") return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") unplug();
    };
    const click = (e: MouseEvent) => {
      const el =
        e.target instanceof Element
          ? e.target.closest<HTMLElement>(`[data-project="${RIVAL}"]`)
          : null;
      if (!el) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      el.classList.remove("sk-denied");
      void el.offsetWidth; // restart the shake
      el.classList.add("sk-denied");
      on.current.onRival(el);
    };
    addEventListener("keydown", key);
    // Capture, on the window: before PanelHost's delegated listener.
    addEventListener("click", click, true);
    return () => {
      removeEventListener("keydown", key);
      removeEventListener("click", click, true);
    };
  }, [mode, unplug]);

  useEffect(
    () => () => {
      timers.current.forEach(clearTimeout);
      root().classList.remove("sk-glitch");
      delete root().dataset.skynet;
    },
    [],
  );

  return { mode, on: mode === "on", takeover, unplug };
}
