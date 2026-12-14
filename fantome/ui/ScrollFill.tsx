"use client";

import { useEffect, useRef } from "react";

import { prefersReducedMotion } from "./motion";

import "./fill.css";

type Tag = "h1" | "h2" | "h3" | "p" | "span" | "div";

/**
 * A title drawn as an outline that fills with ink, in reading order (across
 * every line), as it rises from 80% to 40% of the viewport; scrolling back up
 * empties it again. A title already on screen at load fills in by itself once.
 * Paint only: no layout shift, the element's box never changes.
 * Reduced motion: drawn filled.
 *
 *   <ScrollFill as="h2">{t.h.roles}</ScrollFill>
 *   <ScrollFill as="h1" className="name" data-target="profile-name">{name}</ScrollFill>
 *
 * Any other prop (id, className, data-*, aria-*) goes to the element. Tint the
 * fill with `--fill-color` (default `--ink`).
 */
export function ScrollFill({
  as: El = "h2",
  className,
  children,
  ...rest
}: { as?: Tag; className?: string; children: React.ReactNode } & Omit<React.HTMLAttributes<HTMLElement>, "children">) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = (f: number) => {
      el.style.setProperty("--fill", f.toFixed(3));
      el.classList.toggle("filled", f >= 1);
    };
    if (prefersReducedMotion()) return set(1);

    const byScroll = () => Math.min(1, Math.max(0, (innerHeight * 0.8 - el.getBoundingClientRect().top) / (innerHeight * 0.4)));
    // On screen at load (a hero name): fill in over 1.2s instead of popping in full.
    const t0 = performance.now();
    let intro = byScroll() > 0 ? 0 : 1;
    let raf = 0;
    const tick = () => {
      raf = 0;
      if (intro < 1) {
        intro = Math.min(1, (performance.now() - t0) / 1200);
        const k = intro * intro * (3 - 2 * intro);
        set(Math.min(byScroll(), k));
        if (intro < 1) raf = requestAnimationFrame(tick);
      } else set(byScroll());
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };
    tick();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", queue);
    return () => {
      removeEventListener("scroll", queue);
      removeEventListener("resize", queue);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <El ref={ref as React.Ref<never>} className={className ? `fill-title ${className}` : "fill-title"} {...rest}>
      <span className="fill-ink">{children}</span>
    </El>
  );
}
