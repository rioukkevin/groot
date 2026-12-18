"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Drawer } from "./Drawer";
import { resolve, type Hit } from "./registry";
import { inspectorStrings } from "./strings";
import { useDockEdge } from "./useDockEdge";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

/** Must match the push's duration in inspector.css (--t-slow). */
const LEAVE_MS = 360;

/** Our own interface: never picked, never blocked. */
const ours = (t: EventTarget | null) => t instanceof Element && t.closest(".ki-ui") !== null;

/** Events a pick swallows, so the page under it does nothing (no link, no panel, no toggle). */
const BLOCKED = ["pointerdown", "pointerup", "mousedown", "mouseup", "click", "dblclick", "auxclick"] as const;

const fileName = (f: string) => f.slice(f.lastIndexOf("/") + 1);

/** Places a fixed box over an element, or hides it. */
function place(box: HTMLElement | null, el: HTMLElement | null) {
  if (!box) return;
  const r = el?.isConnected ? el.getBoundingClientRect() : null;
  if (!r || r.width === 0 || r.height === 0) {
    box.style.opacity = "0";
    return;
  }
  box.style.opacity = "1";
  box.style.transform = `translate3d(${r.left}px, ${r.top}px, 0)`;
  box.style.width = `${r.width}px`;
  box.style.height = `${r.height}px`;
  box.classList.toggle("in", r.top < 84);
}

/**
 * The inspect mode: hovering outlines the closest component (registry.ts) in
 * the accent with its name, a click opens the drawer on it, Esc closes the
 * drawer then leaves. While it is on, clicks on the page are swallowed.
 */
export function Picker({ locale, content, onExit }: { locale: Locale; content: SiteContent; onExit: () => void }) {
  const t = inspectorStrings(locale);
  const [hover, setHover] = useState<Hit | null>(null);
  const [selected, setSelected] = useState<Hit | null>(null);
  // The last selection stays in the drawer while it slides out; `opened` re-keys its content.
  const [last, setLast] = useState<{ hit: Hit; n: number } | null>(null);
  const hoverBox = useRef<HTMLDivElement>(null);
  const selBox = useRef<HTMLDivElement>(null);
  const live = useRef({ hover, selected, onExit });
  useEffect(() => {
    live.current = { hover, selected, onExit };
  }, [hover, selected, onExit]);
  const bottom = useDockEdge();

  const select = useCallback((hit: Hit | null) => {
    if (!hit) return;
    setSelected(hit);
    setLast((l) => (l?.hit.el === hit.el ? l : { hit, n: (l?.n ?? 0) + 1 }));
  }, []);

  // The push: the page slides left while the drawer is open (inspector.css).
  useEffect(() => {
    document.documentElement.dataset.inspector = selected ? "open" : "pick";
  }, [selected]);
  useEffect(
    () => () => {
      const root = document.documentElement;
      root.dataset.inspector = "leave";
      setTimeout(() => {
        if (root.dataset.inspector === "leave") delete root.dataset.inspector;
      }, LEAVE_MS);
    },
    [],
  );

  // Pointer, clicks and Esc, all in the capture phase so the page never sees a pick.
  useEffect(() => {
    // The pointer's last position: what is under it is read every frame, so a scroll updates the pick too.
    let at: { x: number; y: number } | null = null;
    let frame = 0;
    const onMove = (e: PointerEvent) => {
      at = { x: e.clientX, y: e.clientY };
    };
    const onOut = (e: PointerEvent) => {
      if (!e.relatedTarget) at = null;
    };
    const onBlocked = (e: Event) => {
      // The AI cursor's clicks (`el.click()`, untrusted) still play: a game's turn, a tour.
      if (!e.isTrusted || ours(e.target)) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.type === "click") select(resolve(e.target as Element, content));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (live.current.selected) setSelected(null);
      else live.current.onExit();
    };
    let lastUnder: Element | null = null;
    const loop = () => {
      const found = at ? document.elementFromPoint(at.x, at.y) : null;
      const under = found && !ours(found) ? found : null;
      if (under !== lastUnder) {
        lastUnder = under;
        const hit = under ? resolve(under, content) : null;
        if (hit?.el !== live.current.hover?.el) setHover(hit);
      }
      place(hoverBox.current, lastUnder ? (live.current.hover?.el ?? null) : null);
      place(selBox.current, live.current.selected?.el ?? null);
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    addEventListener("pointermove", onMove, true);
    addEventListener("pointerout", onOut, true);
    addEventListener("keydown", onKey, true);
    for (const type of BLOCKED) addEventListener(type, onBlocked, true);
    return () => {
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", onMove, true);
      removeEventListener("pointerout", onOut, true);
      removeEventListener("keydown", onKey, true);
      for (const type of BLOCKED) removeEventListener(type, onBlocked, true);
    };
  }, [content, select]);

  return (
    <>
      <div ref={hoverBox} className="ki-box" aria-hidden="true">
        {hover && (
          <span className="ki-tag">
            <b>{fileName(hover.file)}</b> {hover.name}
          </span>
        )}
      </div>
      <div ref={selBox} className="ki-box sel" aria-hidden="true" />
      <div className="ki-ui ki-bar" role="status" style={bottom === null ? undefined : { bottom: bottom + 10 }}>
        <i aria-hidden="true" />
        <b>{t.mode}</b>
        <span className="ki-pick">{t.pick}</span>
        <span className="meta">{t.esc}</span>
        <button type="button" className="btn" onClick={onExit}>
          {t.quit}
        </button>
      </div>
      <Drawer
        n={last?.n ?? 0}
        hit={last?.hit ?? null}
        open={selected !== null}
        t={t}
        onClose={() => setSelected(null)}
      />
    </>
  );
}
