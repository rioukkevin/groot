"use client";

import { Suspense, lazy, useCallback, useEffect, useState } from "react";

import { KeyHint } from "./KeyHint";
import { SHOW_FROM } from "./sequence";
import { inspectorStrings } from "./strings";
import { useDesktop, useKonami } from "./useKonami";

import "./inspector.css";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

/** The picker and its drawer, with the components' sources: loaded only once the code is typed. */
const loadPicker = () => import("./Picker");
const Picker = lazy(() => loadPicker().then((m) => ({ default: m.Picker })));

/** How long the completed code stays on its key caps before the inspector opens (ms). */
const DONE_MS = 600;

/**
 * Konami code easter egg (↑ ↑ ↓ ↓ ← → ← → B A), desktop only: once typed,
 * an inspect mode shows the source and the live data of any component on the
 * page. This shell only listens for the code and shows its progress above the
 * chat bar; the inspector itself is a lazy chunk.
 */
export function Inspector({ locale, content }: { locale: Locale; content: SiteContent }) {
  const desktop = useDesktop();
  const [active, setActive] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const t = inspectorStrings(locale);

  const onComplete = useCallback(() => setFinishing(true), []);
  const { progress, hesitating, reset } = useKonami(desktop && !active && !finishing, onComplete);

  // Warm the chunk as soon as the progress shows, so the picker opens at once.
  useEffect(() => {
    if (progress >= SHOW_FROM) void loadPicker();
  }, [progress]);

  useEffect(() => {
    if (!finishing) return;
    const id = setTimeout(() => {
      setFinishing(false);
      setActive(true);
    }, DONE_MS);
    return () => clearTimeout(id);
  }, [finishing]);

  const exit = useCallback(() => {
    setActive(false);
    reset();
  }, [reset]);

  if (!desktop) return null;
  return (
    <>
      {!active && progress >= SHOW_FROM && <KeyHint progress={progress} hint={hesitating} done={finishing} t={t} />}
      {active && (
        <Suspense fallback={null}>
          <Picker locale={locale} content={content} onExit={exit} />
        </Suspense>
      )}
    </>
  );
}
