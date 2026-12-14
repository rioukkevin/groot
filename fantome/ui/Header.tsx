"use client";

import { useCallback, useEffect, useState } from "react";
import { flushSync } from "react-dom";

import { LangToggle } from "./LangToggle";
import { Menu } from "./Menu";
import { prefersReducedMotion } from "./motion";
import { SECTIONS, type SectionId } from "./sections";

import { strings } from "../i18n";

import type { Locale } from "@/shared/content/locale";

/** Scrolls to a section and records it in the hash, without a jump. */
function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", id === "profile" ? location.pathname : `#${id}`);
}

/** The fixed bar: the menu toggle, the name, the language switch. The menu itself is a drawer (Menu). */
export function Header({ locale, name }: { locale: Locale; name: string }) {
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

  const onNav = (id: SectionId) => (e: React.MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    // Close first, synchronously, so the scroll lock is released before scrolling.
    flushSync(() => setOpen(false));
    goTo(id);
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
      <Menu t={t} open={open} current={current} onNav={onNav} onClose={close} />
    </>
  );
}
