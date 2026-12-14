import { getImageProps } from "next/image";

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
