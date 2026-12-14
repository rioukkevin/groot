"use client";

import { useEffect, useRef } from "react";

import { PEEK_SIZES, type Optimized } from "../lib/images";

/**
 * A thumbnail that follows a fine pointer over the project rows, in a blurred
 * glass frame. The shot keeps its own aspect ratio (capped in CSS), never cropped.
 */
export function Peek({ thumbs }: { thumbs: Record<string, Optimized> }) {
  const frameRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    const img = ref.current;
    if (!frame || !img) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const onMove = (e: PointerEvent) => {
      const row = e.target instanceof Element ? e.target.closest<HTMLElement>(".pr") : null;
      const thumb = row?.dataset.project ? thumbs[row.dataset.project] : undefined;
      if (!thumb || e.pointerType !== "mouse" || !fine.matches) {
        frame.classList.remove("on");
        return;
      }
      if (img.dataset.k !== row!.dataset.project) {
        img.dataset.k = row!.dataset.project;
        if (thumb.srcSet) img.srcset = thumb.srcSet;
        img.src = thumb.src;
      }
      // Sized by the shot itself: keep the whole frame on screen.
      const w = frame.offsetWidth;
      const h = frame.offsetHeight;
      const x = Math.min(e.clientX + 28, innerWidth - w - 12);
      const y = Math.max(8, Math.min(e.clientY - h / 2, innerHeight - h - 8));
      frame.style.transform = `translate3d(${x}px,${y}px,0)`;
      frame.classList.add("on");
    };
    // The page can scroll under a still pointer: hide until the pointer moves again.
    const hide = () => frame.classList.remove("on");
    document.addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", hide, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      removeEventListener("scroll", hide);
    };
  }, [thumbs]);

  return (
    <div ref={frameRef} id="peek" aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- src swaps per row; URLs come from getImageProps */}
      <img ref={ref} alt="" sizes={PEEK_SIZES} />
    </div>
  );
}
