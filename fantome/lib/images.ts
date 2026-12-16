import { getImageProps } from "next/image";

import previews from "@/content/images.json";

export interface Optimized {
  src: string;
  srcSet?: string;
}

/**
 * Optimised URLs (resized, modern format) for a public image whose intrinsic
 * size is not known. Only the URLs are kept: the caller lays the image out by
 * height, so the placeholder width/height here never reach the DOM.
 */
export function optimized(src: string, maxWidth: number, sizes?: string): Optimized {
  // Animated GIFs are served as they are; the optimiser would only pass them through.
  if (/\.gif$/i.test(src)) return { src };
  const { props } = getImageProps({ src, alt: "", width: maxWidth, height: maxWidth, sizes });
  return { src: props.src, srcSet: props.srcSet };
}

/** Gallery shots are laid out by height (≤ 440px), so rarely wider than 800px. */
export const GALLERY_SIZES = "(max-width: 860px) 100vw, 800px";
/** The thumbnail that follows the pointer over project rows. */
export const PEEK_SIZES = "260px";

/** A gallery shot: its URLs, its size (the box is reserved before it loads) and a tiny blurred preview. */
export interface Shot extends Optimized {
  w: number;
  h: number;
  /** A ~16px WebP data URL (scripts/gen-placeholders.ts). */
  blur?: string;
  /** A video: its MP4; `src`/`srcSet` are then its poster's. */
  video?: string;
}

const VIDEO = /\.mp4$/i;
/** A gallery video's poster sits next to it: `Intro.mp4` → `Intro.poster.jpg`. */
export const posterOf = (src: string) => src.replace(VIDEO, ".poster.jpg");

const PREVIEWS = previews as Record<string, { w: number; h: number; blur: string }>;

/** A gallery shot from a public image or MP4; without an entry in content/images.json, a 16:10 box and no preview. */
export function shot(src: string): Shot {
  const p = PREVIEWS[src];
  const video = VIDEO.test(src) ? src : undefined;
  const image = video ? posterOf(src) : src;
  return { ...optimized(image, 1920, GALLERY_SIZES), w: p?.w ?? 1600, h: p?.h ?? 1000, blur: p?.blur, video };
}
