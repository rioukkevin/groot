"use client";

import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";

import { LangToggle } from "./LangToggle";
import { Menu } from "./Menu";
import { prefersReducedMotion } from "./motion";
import { SECTIONS, type SectionId, type SubLink, type SubLinks } from "./sections";

import { strings } from "../i18n";

import type { Locale } from "@/shared/content/locale";

/** Scrolls to a section and records it in the hash, without a jump. */
function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", id === "profile" ? location.pathname : `#${id}`);
}

/** Runs `then` once a smooth scroll has come to rest (at once under reduced motion). */
function afterScroll(then: () => void) {
  if (prefersReducedMotion()) return then();
  let done = false;
  const go = () => {
    if (done) return;
    done = true;
    removeEventListener("scrollend", go);
    then();
  };
  addEventListener("scrollend", go);
  setTimeout(go, 1200);
}

/**
 * Scrolls a part of a section (a stage, an experience, a project row) to the
 * middle of the screen, or its top under the header when it is taller than
 * that; a project then opens.
 */
function goToPart(section: SectionId, sub: SubLink) {
  const el = document.querySelector<HTMLElement>(`[data-target="${sub.target}"]`);
  if (!el) return goTo(section);
  const r = el.getBoundingClientRect();
  const hd = document.getElementById("top")?.offsetHeight ?? 0;
  const by = r.height < innerHeight - hd - 160 ? r.top + r.height / 2 - innerHeight / 2 : r.top - hd - 24;
  const still = Math.abs(by) < 4;
  scrollTo({ top: scrollY + by, behavior: prefersReducedMotion() ? "auto" : "smooth" });
  history.replaceState(history.state, "", `#${section}`);
  // The row's own click opens the panel (PanelHost), so focus comes back to it, and Skynet still guards its rival.
  if (!sub.project) return;
  if (still) el.click();
  else afterScroll(() => el.click());
}

/** The fixed bar: the menu toggle, the name, the language switch. The menu itself is a drawer (Menu). */
export function Header({ locale, name, subs }: { locale: Locale; name: string; subs: SubLinks }) {
  const t = strings(locale);
  const [current, setCurrent] = useState<SectionId>("profile");
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  // The menu follows the reading position.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setCurrent(e.target.id as SectionId);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    for (const id of SECTIONS) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, []);

  const onNav = (id: SectionId, sub?: SubLink) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    // Close first, synchronously, so the scroll lock is released before scrolling.
    flushSync(() => setOpen(false));
    if (sub) goToPart(id, sub);
    else goTo(id);
  };

  return (
    <>
      <header id="top">
        <div className="wrap">
          <button
            id="menu-toggle"
            className="mt"
            type="button"
            aria-expanded={open}
            aria-controls="menu-drawer"
            aria-label={open ? t.menu.close : t.menu.open}
            data-target="menu-toggle"
            onClick={() => setOpen((o) => !o)}
          >
            <span className="burger" aria-hidden="true">
              <i />
              <i />
            </span>
            <span className="mt-l">{t.menu.title}</span>
          </button>
          <a className="me" href="#profile" onClick={onNav("profile")}>
            {name}
          </a>
          <LangToggle locale={locale} current={current} />
        </div>
      </header>
      <Menu t={t} open={open} current={current} subs={subs} onNav={onNav} onClose={close} />
    </>
  );
}
