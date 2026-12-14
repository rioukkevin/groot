"use client";

import { useEffect, useState } from "react";

import { LangToggle } from "./LangToggle";
import { prefersReducedMotion } from "./motion";

import { strings } from "../i18n";

import type { Locale } from "@/shared/content/locale";

/** Section ids are the same in both locales, so the hash survives a language switch. */
export const SECTIONS = ["profile", "method", "roles", "projects", "stack", "contact"] as const;
export type SectionId = (typeof SECTIONS)[number];

/** Scrolls to a section and records it in the hash, without a jump. */
function goTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
  history.replaceState(history.state, "", id === "profile" ? location.pathname : `#${id}`);
}

export function Header({ locale, name }: { locale: Locale; name: string }) {
  const t = strings(locale);
  const [current, setCurrent] = useState<SectionId>("profile");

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
    goTo(id);
  };

  return (
    <header id="top">
      <div className="wrap">
        <a className="me" href="#profile" onClick={onNav("profile")}>
          {name}
        </a>
        <nav id="menu" aria-label={t.nav.label} data-sx="">
          {SECTIONS.map((id) => (
            <a
              key={id}
              href={`#${id}`}
              data-target={`nav-${id}`}
              aria-current={current === id ? "true" : undefined}
              onClick={onNav(id)}
            >
              {t.nav[id]}
            </a>
          ))}
        </nav>
        <LangToggle locale={locale} current={current} />
      </div>
    </header>
  );
}
