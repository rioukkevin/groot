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
/** A section's parts replacing the menu's list: the old list is gone after this (app/globals.css, "menu parts"). */
export const MENU_SWAP_OUT_MS = 320;

/**
 * An experience folding open or shut (app/globals.css, "roles"): its height and
 * its sections have settled ROLE_MS after the toggle is clicked.
 */
export const ROLE_MS = 360;

/**
 * "Next project": the current project leaves for PANEL_OUT_MS (the sheet is
 * `aria-busy` meanwhile) before the next one is swapped in and staggers in.
 */
export const PANEL_OUT_MS = 240;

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
