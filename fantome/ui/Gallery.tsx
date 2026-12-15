"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { prefersReducedMotion } from "./motion";

import { strings } from "../i18n";

import { GALLERY_SIZES, type Shot } from "../lib/images";

import type { PanelProject } from "./ProjectPanel";
import type { CSSProperties } from "react";
import type { Locale } from "@/shared/content/locale";

/**
 * The figure nearest the middle of the track — or the last one once the track
 * can't scroll further, since an end figure may never reach the middle.
 */
function centred(track: HTMLElement): number {
  if (track.scrollLeft >= track.scrollWidth - track.clientWidth - 1) return track.children.length - 1;
  const mid = track.scrollLeft + track.clientWidth / 2;
  let best = 0;
  let d = Infinity;
  [...track.children].forEach((f, i) => {
    const el = f as HTMLElement;
    const c = Math.abs(el.offsetLeft + el.offsetWidth / 2 - mid);
    if (c < d) {
      d = c;
      best = i;
    }
  });
  return best;
}

/**
 * One shot: its box is sized from the start (no jump as it loads), filled with
 * a blurred tiny preview; the image fades in and sharpens once it has loaded.
 */
function Figure({ shot: s, alt, eager }: { shot: Shot; alt: string; eager: boolean }) {
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  // Loaded before hydration (cache, eager): no load event will come.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth) setLoaded(true);
  }, []);
  const style = { "--r": s.w / s.h, "--w": `${s.w}px`, ...(s.blur && { "--ph": `url(${s.blur})` }) } as CSSProperties;
  return (
    <figure style={style} className={loaded ? "in" : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- sized by the gallery's CSS from the shot's ratio; URLs come from getImageProps */}
      <img
        ref={img}
        src={s.src}
        srcSet={s.srcSet}
        sizes={GALLERY_SIZES}
        width={s.w}
        height={s.h}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
      />
    </figure>
  );
}

/**
 * Every screenshot of a project on one native scroll-snap track, with arrows,
 * a counter, and ←/→ while the panel is open (outside text fields).
 */
export function Gallery({ locale, project: p, active }: { locale: Locale; project: PanelProject; active: boolean }) {
  const t = strings(locale);
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const n = p.shots.length;

  // Where a smooth scroll is heading, so quick repeated clicks keep stepping.
  const pending = useRef<number | null>(null);
  const settle = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(settle.current), []);

  const step = useCallback((by: number) => {
    const el = track.current;
    if (!el) return;
    const figs = [...el.children] as HTMLElement[];
    const i = Math.max(0, Math.min(figs.length - 1, (pending.current ?? centred(el)) + by));
    const f = figs[i];
    if (!f) return;
    pending.current = i;
    clearTimeout(settle.current);
    settle.current = setTimeout(() => (pending.current = null), 700);
    el.scrollTo({
      left: f.offsetLeft - (el.clientWidth - f.offsetWidth) / 2,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable]")) return;
      e.preventDefault();
      step(e.key === "ArrowRight" ? 1 : -1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [active, step]);

  const raf = useRef(0);
  const onScroll = () => {
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => {
      if (track.current) setIndex(centred(track.current));
    });
  };

  if (n === 0) return null;

  return (
    <div className="gal">
      <div
        ref={track}
        className="track"
        tabIndex={0}
        role="region"
        aria-label={t.gallery(p.name)}
        data-target="panel-gallery"
        data-sx=""
        onScroll={onScroll}
      >
        {p.shots.map((s, k) => (
          <Figure key={p.images[k]} shot={s} alt={t.shot(p.name, k + 1)} eager={k < 2} />
        ))}
      </div>
      {n > 1 && (
        <div className="gctl">
          <button className="btn" type="button" aria-label={t.prevShot} data-target="panel-gallery-prev" onClick={() => step(-1)}>
            ←
          </button>
          <span className="meta" aria-live="polite">
            {index + 1} / {n}
          </span>
          <button className="btn" type="button" aria-label={t.nextShot} data-target="panel-gallery-next" onClick={() => step(1)}>
            →
          </button>
        </div>
      )}
    </div>
  );
}
