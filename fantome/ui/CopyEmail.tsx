"use client";

import { useEffect, useRef, useState } from "react";

import { strings } from "../i18n";

import type { Locale } from "@/shared/content/locale";

/** The address as large text, plus a button that copies it (or selects it). */
export function CopyEmail({ locale, email }: { locale: Locale; email: string }) {
  const t = strings(locale);
  const [label, setLabel] = useState(t.copy);
  const text = useRef<HTMLSpanElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setLabel(t.copied);
    } catch {
      setLabel(t.copyFail);
      if (text.current) {
        const r = document.createRange();
        r.selectNodeContents(text.current);
        const s = getSelection();
        s?.removeAllRanges();
        s?.addRange(r);
      }
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setLabel(t.copy), 2200);
  };

  return (
    <div className="mail">
      <span ref={text} className="t" data-target="email">
        {email}
      </span>
      <button className="btn" type="button" data-target="email-copy" onClick={copy} aria-live="polite">
        {label}
      </button>
    </div>
  );
}
