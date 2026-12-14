/**
 * The cursor's view of the page: elements by their `data-target` (the DOM
 * contract in fantome/README.md) and the band where each is comfortably seen.
 * Client only.
 */
import type { Ref, Span } from "./plan";

export function find(r: Ref): HTMLElement | null {
  const base = document.querySelector<HTMLElement>(`[data-target="${r.target}"]`);
  if (!base || !r.sel) return base;
  return base.querySelector<HTMLElement>(r.sel);
}

/** The highlightable text of an element: itself if it is a `.t`, else its first `.t`. */
export const textOf = (el: HTMLElement): HTMLElement | null => (el.matches(".t") ? el : el.querySelector<HTMLElement>(".t"));

/** The vertical scroller an element lives in (the project panel), or null for the page. */
export const scrollerOf = (el: Element): HTMLElement | null => el.closest<HTMLElement>("[data-sy]");

/** Fixed chrome (header, menu drawer, chat): never scrolled to. */
export const isChrome = (el: Element): boolean => !!el.closest("#top, #menu-drawer, #dock, #pilot");

/** Below the header, above the chat bar. */
export function pageBand(): Span {
  const top = (document.getElementById("top")?.getBoundingClientRect().bottom ?? 56) + 16;
  const dock = document.getElementById("dock");
  const bottom = (dock ? dock.getBoundingClientRect().top : innerHeight) - 16;
  return { top, bottom: Math.max(bottom, top + 120) };
}

/** The comfortable band of the scroller an element lives in. */
export function bandOf(el: Element): Span {
  const page = pageBand();
  const box = scrollerOf(el);
  if (!box) return page;
  const r = box.getBoundingClientRect();
  // The panel keeps a sticky bar at its top.
  const bar = box.querySelector(".dwbar")?.getBoundingClientRect().bottom ?? r.top;
  return { top: Math.max(r.top, bar) + 16, bottom: Math.min(r.bottom, page.bottom) };
}

/** An element's box as a Span, or undefined when it is not rendered. */
export function spanOf(el: Element | null): Span | undefined {
  if (!el) return undefined;
  const r = el.getBoundingClientRect();
  if (!r.width && !r.height) return undefined;
  return { top: r.top, bottom: r.bottom };
}

/** Clears what the last tour marked. */
export function resetMarks() {
  document.querySelectorAll(".t.hl").forEach((n) => n.classList.remove("hl", "on"));
  document.querySelectorAll(".lit").forEach((n) => n.classList.remove("lit"));
}
