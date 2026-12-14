"use client";

import { useEffect } from "react";

import { prefersReducedMotion } from "./motion";

/**
 * What fades in as it scrolls into view: leaf blocks only, never a section or
 * a .wrap (a transform there would capture fixed children such as #peek).
 * Other sections opt in with `data-reveal`. The hero has its own entrance in CSS.
 */
const SELECTOR = [
  // Scroll-filled titles (ScrollFill) and the method's steps (lit by scroll) have their own motion: never both.
  "main section:not(#profile) :is(h2, h3, .lede, .ret):not(.fill-title, .orb-steps *)",
  ".role",
  ".edu > div",
  ".plist > li",
  ".rows > div",
  "#contact :is(.mail, .links, .cgrid > *)",
  "[data-reveal]",
].join(", ");

/** Delay between blocks entering together, and the most steps (≤ 600ms in all with the 340ms animation). */
const STEP_MS = 40;
const MAX_STEPS = 6;

/**
 * Arms the scroll reveal once the page is interactive. Only blocks still off
 * screen are hidden (`.rv`), so nothing visible blinks, and without JS or with
 * reduced motion nothing is ever hidden. A revealed block is handed back clean
 * (no class, no style) once its entrance ends.
 */
export function Reveal() {
  useEffect(() => {
    if (prefersReducedMotion() || typeof IntersectionObserver !== "function") return;
    const all = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
    // Outermost only: a stage reveals with its heading inside, not twice.
    const blocks = all.filter((el) => !el.parentElement?.closest(SELECTOR));

    const done = (e: AnimationEvent) => {
      const el = e.currentTarget as HTMLElement;
      if (e.target !== el || e.animationName !== "rv-in") return;
      el.classList.remove("rv", "in");
      el.style.removeProperty("--rv-d");
      el.removeEventListener("animationend", done);
    };

    const io = new IntersectionObserver(
      (entries) => {
        let n = 0;
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          io.unobserve(el);
          el.style.setProperty("--rv-d", `${Math.min(n++, MAX_STEPS) * STEP_MS}ms`);
          el.addEventListener("animationend", done);
          el.classList.add("in");
        }
      },
      { rootMargin: "0px 0px -6% 0px" },
    );

    for (const el of blocks) {
      const r = el.getBoundingClientRect();
      const onScreen = r.bottom > 0 && r.top < innerHeight && r.height > 0;
      if (onScreen) continue;
      el.classList.add("rv");
      io.observe(el);
    }

    return () => {
      io.disconnect();
      for (const el of blocks) {
        el.classList.remove("rv", "in");
        el.style.removeProperty("--rv-d");
        el.removeEventListener("animationend", done);
      }
    };
  }, []);

  return null;
}
