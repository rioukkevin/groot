"use client";

import { useEffect, useRef } from "react";

import { build, partsOf, settle } from "./build";
import { Field } from "./field";
import { heroStrings } from "./strings";

import { getSpeed } from "../../chat/speed";
import { getGhost, subscribeGhost, type Gestures } from "../../ghost/api";
import { prefersReducedMotion } from "../motion";

import type { Locale } from "@/shared/content/locale";

/** Past this, the CSS fallback (hero.css) has already shown the finished hero: do not hide it again. */
const FALLBACK_MS = 3000;
/** The chat says on arrival that the language changed (fantome/chat/Chat.tsx): no build then. */
const ARRIVE = "fantome.arrive";

function arrived(): boolean {
  try {
    return sessionStorage.getItem(ARRIVE) !== null;
  } catch {
    return false;
  }
}

/**
 * The hero's dot grid (field.ts) and the build, played once on arrival with
 * the real AI cursor (fantome/ghost/api.ts). Any click, wheel, touch or key
 * settles the finished hero at once; a chat question replaces the run, and
 * the hero settles too. The run ends with the cursor parked, idle.
 */
export function Director({ locale }: { locale: Locale }) {
  const s = heroStrings(locale);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const root = canvas.current?.closest<HTMLElement>(".hero-build");
    const p = root ? partsOf(root) : null;
    if (!p) return;
    const still = prefersReducedMotion();
    const field = new Field(p.canvas, p.stage, still);
    let mine: Gestures | null = null;
    let live = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let unsub: (() => void) | undefined;

    // Is the cursor's current run still ours? (A chat question may have replaced it.)
    const ours = () => {
      if (!mine) return false;
      try {
        mine.check();
        return true;
      } catch {
        return false;
      }
    };

    const finish = () => {
      listen(false);
      settle(p);
      field.calm(true);
      mine = null;
      live = false;
    };

    // The visitor's own input: their click, wheel, touch or key ends the show.
    const skip = (e: Event) => {
      if (!e.isTrusted || !live) return;
      if (ours()) getGhost()?.cancel();
      finish();
    };
    const EVENTS = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
    const listen = (on: boolean) =>
      EVENTS.forEach((t) => (on ? addEventListener : removeEventListener)(t, skip, { capture: true }));

    const run = async () => {
      const ghost = getGhost();
      if (!ghost || live) return;
      if (getSpeed() === 0 || prefersReducedMotion()) return finish();
      live = true;
      listen(true);
      // The name is measured: wait for its font (briefly).
      await Promise.race([document.fonts?.ready, new Promise((r) => setTimeout(r, 500))]);
      if (!live) return;
      await ghost.drive(
        async (g) => {
          mine = g;
          if (g.instant) return;
          await build(g, p, s, field);
        },
        { quiet: true, park: true },
      );
      if (live) finish();
    };

    const skipIntro =
      still ||
      getSpeed() === 0 ||
      scrollY > 40 ||
      (location.hash !== "" && location.hash !== "#profile") ||
      arrived() ||
      performance.now() > FALLBACK_MS - 200;

    if (skipIntro) {
      settle(p);
      field.calm(true);
    } else {
      // Take over from the CSS fallback: the wireframe stays until the cursor builds it.
      p.root.dataset.build = "play";
      field.draft();
      // The chat registers the cursor after this effect, then starts its own
      // entrance synchronously: start on the next task so ours replaces it.
      const go = () => {
        if (!getGhost()) return;
        unsub?.();
        unsub = undefined;
        clearTimeout(timer);
        timer = setTimeout(() => void run(), 0);
      };
      unsub = subscribeGhost(go);
      go();
      // No cursor at all (the chat failed to mount): show the finished hero.
      if (!getGhost()) {
        timer = setTimeout(() => {
          unsub?.();
          if (!live) finish();
        }, 2000);
      }
    }

    return () => {
      clearTimeout(timer);
      unsub?.();
      listen(false);
      if (ours()) getGhost()?.cancel();
      mine = null;
      live = false;
      field.dispose();
    };
  }, [s]);

  return <canvas ref={canvas} className="hb-dots" aria-hidden="true" />;
}
