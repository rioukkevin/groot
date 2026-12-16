"use client";

import { useEffect, useRef, useState } from "react";

import { Figure } from "./Figure";

import type { Strings } from "../i18n";
import type { Shot } from "../lib/images";
import type { MouseEvent } from "react";

type State = "idle" | "playing" | "paused" | "ended";

/**
 * A demo video in the gallery, with its own controls: play/pause and a
 * progress bar to seek. Nothing is downloaded before the first play; then the
 * MP4 (moov atom first) streams by range requests and starts at once. The
 * poster is a regular shot (blurred preview, fade in) that gives way on the
 * first frame. Silent, inline on phones; it pauses when scrolled out of view.
 */
export function Clip({
  shot: s,
  alt,
  eager,
  t,
}: {
  shot: Shot;
  alt: string;
  eager: boolean;
  t: Strings["clip"];
}) {
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>("idle");

  // Off screen (the track scrolled on, the panel closed): pause.
  useEffect(() => {
    const v = video.current;
    if (!v) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting && !v.paused) v.pause();
      },
      { threshold: 0.25 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused || v.ended) void v.play().catch(() => setState("paused"));
    else v.pause();
  };

  const progress = () => {
    const v = video.current;
    if (v?.duration)
      bar.current?.style.setProperty("--p", String(v.currentTime / v.duration));
  };

  const seek = (e: MouseEvent<HTMLDivElement>) => {
    const v = video.current;
    if (!v?.duration) return;
    const r = e.currentTarget.getBoundingClientRect();
    v.currentTime =
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration;
    progress();
  };

  const playing = state === "playing";
  return (
    <Figure shot={s} alt={alt} eager={eager} className={`clip ${state}`}>
      <video
        ref={video}
        src={s.video}
        preload="none"
        muted
        playsInline
        aria-label={alt}
        onClick={toggle}
        onPlaying={() => setState("playing")}
        onPause={(e) => setState(e.currentTarget.ended ? "ended" : "paused")}
        onEnded={() => setState("ended")}
        onTimeUpdate={progress}
      />
      <button
        type="button"
        className="cplay"
        aria-label={playing ? t.pause : t.play}
        onClick={toggle}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {playing ? (
            <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />
          ) : (
            <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z" />
          )}
        </svg>
      </button>
      <div ref={bar} className="cbar" aria-hidden="true" onClick={seek}>
        <i />
      </div>
    </Figure>
  );
}
