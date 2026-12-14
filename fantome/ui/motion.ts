/** True when the visitor asked for less motion. Client only. */
export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * The menu drawer's timings (keep in sync with app/globals.css, "menu drawer"):
 * once opened, every nav item is in its final place after MENU_OPEN_MS; once
 * closed, the drawer is gone after MENU_CLOSE_MS. The AI cursor waits on these.
 */
export const MENU_OPEN_MS = 500;
export const MENU_CLOSE_MS = 280;

/**
 * Scroll lock on <html>, shared by the menu and the project panel so that one
 * closing never releases the other's lock. Returns the release function.
 */
const locks = new Set<symbol>();
export function lockScroll(): () => void {
  const id = Symbol("lock");
  locks.add(id);
  document.documentElement.style.overflow = "hidden";
  return () => {
    if (!locks.delete(id)) return;
    if (locks.size === 0) document.documentElement.style.overflow = "";
  };
}
