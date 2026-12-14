"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { lockScroll } from "./motion";
import { SECTIONS, type SectionId } from "./sections";

import type { Strings } from "../i18n";

/** Everything a keyboard can reach in the open menu: the header toggle, then the drawer. */
function focusables(drawer: HTMLElement): HTMLElement[] {
  const toggle = document.getElementById("menu-toggle");
  return [...(toggle ? [toggle] : []), ...drawer.querySelectorAll<HTMLElement>("a[href], button")];
}

/**
 * The menu, a drawer from the left (README: `menu-toggle`, `menu-drawer`,
 * `nav-*`). Open, it locks the page, traps Tab, and closes on Esc, on the veil
 * and after a link is followed. Timings live in motion.ts (MENU_OPEN_MS).
 */
export function Menu({
  t,
  open,
  current,
  onNav,
  onClose,
}: {
  t: Strings;
  open: boolean;
  current: SectionId;
  onNav: (id: SectionId) => (e: React.MouseEvent) => void;
  onClose: () => void;
}) {
  const sheet = useRef<HTMLElement>(null);

  // A layout effect, so the lock is released in the same commit that closes the menu.
  useLayoutEffect(() => (open ? lockScroll() : undefined), [open]);

  useEffect(() => {
    const drawer = sheet.current;
    if (!open || !drawer) return;
    // Focus moves into the menu, unless it is in the chat (the AI opened the menu).
    if (!document.activeElement?.closest("#dock")) {
      const first = drawer.querySelector<HTMLElement>("a[aria-current]") ?? drawer.querySelector<HTMLElement>("a");
      first?.focus({ preventScroll: true });
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key !== "Tab") return;
      const items = focusables(drawer);
      const i = items.indexOf(document.activeElement as HTMLElement);
      if (i < 0) return; // focus is elsewhere (the chat): leave it alone
      const last = items.length - 1;
      if (e.shiftKey && i === 0) {
        e.preventDefault();
        items[last].focus();
      } else if (!e.shiftKey && i === last) {
        e.preventDefault();
        items[0].focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      // Closed with focus inside: give it back to the toggle.
      if (drawer.contains(document.activeElement)) document.getElementById("menu-toggle")?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  return (
    <div id="menu-drawer" className={open ? "open" : undefined} inert={!open}>
      <div className="mveil" onClick={onClose} />
      <aside ref={sheet} className="msheet" aria-label={t.menu.title} data-target="menu-drawer">
        <nav id="menu" aria-label={t.nav.label}>
          <ol>
            {SECTIONS.map((id, i) => (
              <li key={id} style={{ "--i": i } as React.CSSProperties}>
                <a
                  href={`#${id}`}
                  data-target={`nav-${id}`}
                  aria-current={current === id ? "true" : undefined}
                  onClick={onNav(id)}
                >
                  <span className="meta">{String(i + 1).padStart(2, "0")}</span>
                  <span className="ml">{t.nav[id]}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>
      </aside>
    </div>
  );
}
