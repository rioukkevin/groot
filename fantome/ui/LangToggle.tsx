"use client";

import { useRouter } from "next/navigation";

import { strings } from "../i18n";

import { otherLocale, type Locale } from "@/shared/content/locale";

/**
 * FR/EN switch. Locales are routes, so this is a link to the other one; on
 * click it carries the section being read, so the reader lands where they were.
 * (proxy.ts records the choice in the locale cookie.)
 */
export function LangToggle({ locale, current }: { locale: Locale; current: string }) {
  const router = useRouter();
  const t = strings(locale);
  const other = otherLocale(locale);

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const hash = current === "profile" ? "" : `#${current}`;
    router.push(`/${other}${hash}`);
  };

  return (
    <a
      id="lang"
      href={`/${other}`}
      hrefLang={other}
      aria-label={t.lang.label}
      data-target="lang-toggle"
      onClick={onClick}
    >
      <b>{t.lang.current}</b> <span>/ {t.lang.other}</span>
    </a>
  );
}
