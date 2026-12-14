"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { Gallery } from "./Gallery";
import { lockScroll, prefersReducedMotion } from "./motion";
import { ProjectPanel } from "./ProjectPanel";

import type { PanelProject } from "./ProjectPanel";
import type { Locale } from "@/shared/content/locale";

/**
 * Owns the project panel. Clicks are delegated, as in the prototype: any
 * `[data-project]` opens that project and any `[data-goto-role]` scrolls to the
 * role, so a visitor's click and the cursor's `el.click()` take the same path
 * and the rows stay server-rendered. While the panel is open the page behind
 * it is inert.
 */
export function PanelHost({
  locale,
  projects,
  children,
}: {
  locale: Locale;
  projects: PanelProject[];
  children: React.ReactNode;
}) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  // The last project shown stays rendered while the panel slides out.
  const [shownKey, setShownKey] = useState<string | null>(null);
  // Bumped on every open, so the content re-runs its entrance even for the same project.
  const [entrance, setEntrance] = useState(0);
  const opener = useRef<HTMLElement | null>(null);
  const sheet = useRef<HTMLElement>(null);

  const open = useCallback((key: string, from: HTMLElement | null) => {
    if (from?.closest("#drawer") == null) opener.current = from;
    setOpenKey(key);
    setShownKey(key);
    setEntrance((n) => n + 1);
  }, []);

  const close = useCallback(() => setOpenKey(null), []);

  // Delegated clicks: rows, method examples, "next project".
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      const pr = el?.closest<HTMLElement>("[data-project]");
      if (pr?.dataset.project) {
        open(pr.dataset.project, pr);
        return;
      }
      const gr = el?.closest<HTMLElement>("[data-goto-role]");
      if (gr?.dataset.gotoRole) {
        const art = document.getElementById(`role-${gr.dataset.gotoRole}`);
        if (!art) return;
        art.scrollIntoView({ behavior: prefersReducedMotion() ? "auto" : "smooth", block: "start" });
        const toggle = art.querySelector<HTMLElement>(".rh");
        if (toggle?.getAttribute("aria-expanded") === "false") toggle.click();
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [open]);

  // Closed: give focus back to whoever opened the panel, once the page is no longer inert.
  const isOpen = openKey !== null;
  useEffect(() => {
    if (!isOpen && opener.current) {
      opener.current.focus({ preventScroll: true });
      opener.current = null;
    }
  }, [isOpen]);

  // Open: lock the page, reset the sheet, focus "close". Esc closes.
  useEffect(() => {
    if (!openKey) return;
    const unlock = lockScroll();
    sheet.current?.scrollTo({ top: 0 });
    sheet.current?.querySelector<HTMLElement>("[data-target=panel-close]")?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      unlock();
      document.removeEventListener("keydown", onKey);
    };
  }, [openKey, close]);

  const shown = projects.find((p) => p.key === shownKey);
  const index = shown ? projects.indexOf(shown) : -1;
  const next = index >= 0 ? projects[(index + 1) % projects.length] : undefined;

  return (
    <>
      <div className="page" inert={openKey !== null}>
        {children}
      </div>
      <div id="drawer" className={openKey ? "open" : undefined} inert={openKey === null}>
        <div className="veil" onClick={close} />
        <article
          ref={sheet}
          className="dw"
          role="dialog"
          aria-modal="true"
          aria-labelledby="dw-name"
          data-target="panel"
          data-sy=""
        >
          {shown && next && (
            <ProjectPanel
              key={`${shown.key}-${entrance}`}
              locale={locale}
              project={shown}
              position={`${index + 1} / ${projects.length}`}
              next={next}
              onClose={close}
              gallery={<Gallery key={shown.key} locale={locale} project={shown} active={openKey !== null} />}
            />
          )}
        </article>
      </div>
    </>
  );
}
