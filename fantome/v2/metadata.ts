import { getContent } from "@/content";
import { pageMetadata } from "@/shared/seo/metadata";

import type { Locale } from "@/shared/content/locale";
import type { Metadata } from "next";

/**
 * The head of a design proposal (/[locale]/v2-proposal, v3-proposal): the
 * real page's, tagged in the title and kept out of search engines.
 */
export function proposalMetadata(locale: Locale, tag: string): Metadata {
  const base = pageMetadata(getContent(locale), locale);
  return {
    ...base,
    title: `${String(base.title)} · ${tag}`,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}
