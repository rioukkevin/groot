"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { lockScroll, MENU_SWAP_OUT_MS, prefersReducedMotion } from "./motion";
import { SECTIONS, isParent, type Parent, type SectionId, type SubLink, type SubLinks } from "./sections";

import type { Strings } from "../i18n";

/** Everything a keyboard can reach in the open menu: the header toggle, then the drawer. */
function focusables(drawer: HTMLElement): HTMLElement[] {
  const toggle = document.getElementById("menu-toggle");
  return [...(toggle ? [toggle] : []), ...drawer.querySelectorAll<HTMLElement>("a[href], button")];
}

const nn = (i: number) => String(i + 1).padStart(2, "0");

/**
 * The menu, a drawer from the left (README: `menu-toggle`, `menu-drawer`,
 * `nav-*`). Open, it locks the page, traps Tab, and closes on Esc, on the veil
 * and after a link is followed. Timings live in motion.ts (MENU_OPEN_MS).
 *
 * Method, experiences and projects open a list of their parts: the items slide
 * out in a stagger, the parts slide in, under a back button and the section's
 * own title (which still goes to the section). The AI cursor's clicks are not
 * trusted events: on `nav-*` they go straight to the section, as before.
 */
export function Menu({
  t,
  open,
  current,
  subs,
  onNav,
  onClose,
}: {
  t: Strings;
  open: boolean;
  current: SectionId;
  subs: SubLinks;
  onNav: (id: SectionId, sub?: SubLink) => (e: React.MouseEvent) => void;
  onClose: () => void;
}) {
  const sheet = useRef<HTMLElement>(null);
  /** The list shown: the sections, or one section's parts. */
  const [view, setView] = useState<Parent | null>(null);
  /** The list on its way out, and which way the lists move (1: into a section, -1: back). */
  const [leaving, setLeaving] = useState(false);
  const [dir, setDir] = useState<1 | -1 | 0>(0);
  /** Where focus goes once the new list is in. */
  const focusNext = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Every opening starts on the sections.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setView(null);
      setLeaving(false);
      setDir(0);
    }
  }

  const swap = (next: Parent | null, d: 1 | -1, focus: string) => {
    clearTimeout(timer.current);
    focusNext.current = focus;
    setDir(d);
    if (prefersReducedMotion()) {
      setView(next);
      return;
    }
    setLeaving(true);
    timer.current = setTimeout(() => {
      setLeaving(false);
      setView(next);
    }, MENU_SWAP_OUT_MS);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // The new list is in: focus its first control (or the item we came back from).
  useEffect(() => {
    const target = focusNext.current;
    if (!target || leaving) return;
    focusNext.current = null;
    sheet.current?.querySelector<HTMLElement>(target)?.focus({ preventScroll: true });
  }, [view, leaving]);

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
      if (drawer.contains(document.activeElement))
        document.getElementById("menu-toggle")?.focus({ preventScroll: true });
    };
  }, [open, onClose]);

  const onSection = (id: SectionId) => (e: React.MouseEvent) => {
    // A person opens the parts; the AI cursor (untrusted click) and new-tab clicks go on as links.
    if (!isParent(id) || !e.isTrusted || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return onNav(id)(e);
    e.preventDefault();
    swap(id, 1, ".mback");
  };

  const cls = [leaving ? "leave" : dir ? "enter" : "", dir === -1 ? "back" : ""].filter(Boolean).join(" ") || undefined;

  return (
    <div id="menu-drawer" className={open ? "open" : undefined} inert={!open}>
      <div className="mveil" onClick={onClose} />
      <aside ref={sheet} className="msheet" aria-label={t.menu.title} data-target="menu-drawer">
        <nav id="menu" aria-label={t.nav.label}>
          {view === null ? (
            <ol key="sections" className={cls}>
              {SECTIONS.map((id, i) => (
                <li key={id} style={{ "--i": i } as React.CSSProperties}>
                  <a
                    href={`#${id}`}
                    data-target={`nav-${id}`}
                    aria-current={current === id ? "true" : undefined}
                    className={isParent(id) ? "mparent" : undefined}
                    onClick={onSection(id)}
                  >
                    <span className="meta">{nn(i)}</span>
                    <span className="ml">{t.nav[id]}</span>
                  </a>
                </li>
              ))}
            </ol>
          ) : (
            <ol key={view} className={cls}>
              <li style={{ "--i": 0 } as React.CSSProperties}>
                <button type="button" className="mback" onClick={() => swap(null, -1, `[data-target="nav-${view}"]`)}>
                  <span aria-hidden="true">←</span> {t.menu.back}
                </button>
              </li>
              <li style={{ "--i": 1 } as React.CSSProperties}>
                <a
                  href={`#${view}`}
                  data-target={`nav-${view}-top`}
                  aria-current={current === view ? "true" : undefined}
                  onClick={onNav(view)}
                >
                  <span className="meta">{nn(SECTIONS.indexOf(view))}</span>
                  <span className="ml">{t.nav[view]}</span>
                </a>
              </li>
              {subs[view].map((sub, i) => (
                <li key={sub.key} className="msub" style={{ "--i": i + 2 } as React.CSSProperties}>
                  <a href={`#${view}`} data-target={`nav-${view}-${sub.key}`} onClick={onNav(view, sub)}>
                    <span className="meta">{nn(i)}</span>
                    <span className="ml">{sub.label}</span>
                  </a>
                </li>
              ))}
            </ol>
          )}
        </nav>
      </aside>
    </div>
  );
}
