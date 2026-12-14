"use client";

import { useEffect, useRef } from "react";

import { getGhost } from "../ghost/api";

import { ringAt, ringStrip } from "./methodRing";
import { prefersReducedMotion } from "./motion";

/** The lap around the whole ring when the stroke closes the circle (ms). */
const LAP_MS = 1600;
/** The lap plays when `f` reaches CLOSED, and again only once it has dropped under REARM. */
const CLOSED = 3.98;
const REARM = 3.5;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * Drives the method ring from the page's scroll. `f` runs from 0 (first stage
 * at mid-screen) to 3 (last stage) and 4 (the back line): the stroke's head
 * (and the lime runner) is at `f`, its tail reaches back to the start, and
 * every `[data-i]` of the stage in front gets `.on`. Reaching 4 closes the
 * circle and sends the head once around the whole ring (a lap). When the AI
 * cursor lights, hovers or marks a stage, that stage comes in front; the AI
 * stage in front makes the parked cursor wave (`ghost.wave`).
 * Reduced motion: the ring is drawn whole, no lap, only the stage in front changes.
 */
export function MethodLoop({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const $ = <T extends Element>(s: string) => root.querySelector<T>(s);
    const steps = [...root.querySelectorAll<HTMLElement>(".orb-steps > li")];
    const ret = $<HTMLElement>(".ret");
    const ring = $<HTMLElement>(".orb-ring");
    const strip = [...root.querySelectorAll<SVGPathElement>(".orb-strip > path")];
    const runner = $<SVGElement>(".orb-runner");
    const nodes = [...root.querySelectorAll<SVGElement>("[data-node]")];
    const indexed = [...root.querySelectorAll<Element>("[data-i]")];
    let active = -1;

    const front = (i: number) => {
      if (i === active) return;
      active = i;
      for (const el of indexed) el.classList.toggle("on", el.getAttribute("data-i") === String(i));
      getGhost()?.wave(!!steps[i]?.classList.contains("ai"));
    };

    // The stroke: head at `h` turns, tail back to the start (a full circle at most).
    // Its head width comes from CSS (per breakpoint), read on mount and resize;
    // the 96 quads are only rewritten when the picture changes.
    let width = 0;
    let painted = NaN;
    const measure = () => {
      width = parseFloat(ring ? getComputedStyle(ring).getPropertyValue("--orb-head") : "") || 5;
      painted = NaN;
    };
    measure();
    const paint = (h: number) => {
      if (Math.abs(h - painted) < 1e-3) return;
      painted = h;
      ringStrip(h, Math.min(h, 4), width).forEach((d, i) => strip[i]?.setAttribute("d", d));
      const p = ringAt(h);
      runner?.setAttribute("cx", p.x.toFixed(2));
      runner?.setAttribute("cy", p.y.toFixed(2));
    };

    // The lap: the head goes once more around, from 4 to 8 (the same picture as 4).
    let lap = 0;
    let armed = false;
    const stopLap = () => {
      cancelAnimationFrame(lap);
      lap = 0;
    };
    const playLap = () => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - t0) / LAP_MS);
        paint(4 + 4 * easeInOut(t));
        if (t < 1) lap = requestAnimationFrame(tick);
        else {
          lap = 0;
          draw(); // wherever the scroll went meanwhile
        }
      };
      lap = requestAnimationFrame(tick);
    };

    const draw = () => {
      const anchors = [...steps, ret].map((el) => {
        const r = el?.getBoundingClientRect();
        return r ? r.top + r.height / 2 : 0;
      });
      const vc = innerHeight * 0.5;
      const last = anchors.length - 1;
      let f = vc >= anchors[last] ? last : 0;
      for (let k = 0; k < last; k++) if (vc >= anchors[k] && vc < anchors[k + 1]) f = k + (vc - anchors[k]) / (anchors[k + 1] - anchors[k]);

      front(Math.min(steps.length - 1, Math.round(f)));
      const reduce = prefersReducedMotion();
      const shown = reduce ? last : f;
      nodes.forEach((n, i) => n.classList.toggle("on", shown >= i - 0.02));
      if (f < REARM) {
        armed = true;
        stopLap();
      }
      if (f >= CLOSED && armed && !reduce) {
        armed = false;
        playLap();
      }
      if (!lap) paint(shown);
    };

    let raf = 0;
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(() => ((raf = 0), draw()));
    };
    const resize = () => (measure(), queue());
    draw();
    addEventListener("scroll", queue, { passive: true });
    addEventListener("resize", resize);

    // The AI cursor's gestures bring the stage it is on to the front.
    // Only a gesture class just added counts: our own `.on` toggles must not
    // bounce between stages that all stay `.lit`.
    const GESTURES = ["lit", "ai-hover", "hl"];
    const mo = new MutationObserver((list) => {
      for (const m of list) {
        const t = m.target as HTMLElement;
        const before = ` ${m.oldValue ?? ""} `;
        if (!GESTURES.some((c) => t.classList.contains(c) && !before.includes(` ${c} `))) continue;
        const st = t.closest<HTMLElement>(".orb-steps > li");
        if (st) front(Number(st.dataset.i));
      }
    });
    mo.observe(root, { subtree: true, attributes: true, attributeFilter: ["class"], attributeOldValue: true });

    return () => {
      removeEventListener("scroll", queue);
      removeEventListener("resize", resize);
      cancelAnimationFrame(raf);
      stopLap();
      mo.disconnect();
      getGhost()?.wave(false);
    };
  }, []);

  return (
    <div ref={ref} className="orb-body">
      {children}
    </div>
  );
}
