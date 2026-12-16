"use client";

import { useEffect, useRef, useState } from "react";

import { GALLERY_SIZES, type Shot } from "../lib/images";

import type { CSSProperties, ReactNode } from "react";

/**
 * One gallery shot: its box is sized from the start (no jump as it loads),
 * filled with a blurred tiny preview; the image fades in and sharpens once it
 * has loaded. A video's poster is one too (Clip adds the player as children).
 */
export function Figure({
  shot: s,
  alt,
  eager,
  className,
  children,
}: {
  shot: Shot;
  alt: string;
  eager: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(false);
  // Loaded before hydration (cache, eager): no load event will come.
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth) setLoaded(true);
  }, []);
  const style = {
    "--r": s.w / s.h,
    "--w": `${s.w}px`,
    ...(s.blur && { "--ph": `url(${s.blur})` }),
  } as CSSProperties;
  return (
    <figure
      style={style}
      className={
        [className, loaded && "in"].filter(Boolean).join(" ") || undefined
      }
    >
      {children}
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
