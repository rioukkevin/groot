"use client";

import { usePathname, useRouter } from "next/navigation";

import { strings } from "../i18n";

import { otherLocale, type Locale } from "@/shared/content/locale";

/**
 * FR/EN switch. Locales are routes, so this is a link to the other one; on
 * click it carries the section being read, so the reader lands where they were.
 * Only the first path segment (the locale) is swapped.
 * (proxy.ts records the choice in the locale cookie.)
 */
export function LangToggle({ locale, current }: { locale: Locale; current: string }) {
  const router = useRouter();
  const t = strings(locale);
  const other = otherLocale(locale);
  // Only the locale segment changes, so a sub-route (e.g. /fr/v2-proposal) is kept.
  const path = usePathname().replace(/^\/[^/]+/, `/${other}`) || `/${other}`;

  const onClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    const hash = current === "profile" ? "" : `#${current}`;
    router.push(`${path}${hash}`);
  };

  return (
    <a
      id="lang"
      href={path}
      hrefLang={other}
      aria-label={t.lang.label}
      data-target="lang-toggle"
      onClick={onClick}
    >
      <b>{t.lang.current}</b> <span>/ {t.lang.other}</span>
    </a>
  );
}
