"use client";

import { useEffect, useRef } from "react";

import { PEEK_SIZES, type Optimized } from "../lib/images";

/** A thumbnail that follows a fine pointer over the project rows. */
export function Peek({ thumbs }: { thumbs: Record<string, Optimized> }) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (!img) return;
    const fine = matchMedia("(hover: hover) and (pointer: fine)");
    const onMove = (e: PointerEvent) => {
      const row = e.target instanceof Element ? e.target.closest<HTMLElement>(".pr") : null;
      const thumb = row?.dataset.project ? thumbs[row.dataset.project] : undefined;
      if (!thumb || e.pointerType !== "mouse" || !fine.matches) {
        img.classList.remove("on");
        return;
      }
      if (img.dataset.k !== row!.dataset.project) {
        img.dataset.k = row!.dataset.project;
        if (thumb.srcSet) img.srcset = thumb.srcSet;
        img.src = thumb.src;
      }
      img.style.transform = `translate3d(${Math.min(e.clientX + 28, innerWidth - 280)}px,${e.clientY - 90}px,0)`;
      img.classList.add("on");
    };
    // The page can scroll under a still pointer: hide until the pointer moves again.
    const hide = () => img.classList.remove("on");
    document.addEventListener("pointermove", onMove, { passive: true });
    addEventListener("scroll", hide, { passive: true });
    return () => {
      document.removeEventListener("pointermove", onMove);
      removeEventListener("scroll", hide);
    };
  }, [thumbs]);

  // eslint-disable-next-line @next/next/no-img-element -- src swaps per row; URLs come from getImageProps
  return <img ref={ref} id="peek" alt="" aria-hidden="true" sizes={PEEK_SIZES} />;
}
