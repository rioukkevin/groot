import { getShellContent } from "@/shared/content/cms";
import { SITE_URL } from "@/shared/seo/seo";

import type { Locale } from "@/shared/content/locale";
import type { Metadata } from "next";

/**
 * The page head, built from the CMS, for whichever page asks.
 *
 * Every page on the site describes the same person with the same content, so
 * the title, the description and the keywords are computed once here. What
 * differs is only *where* the page lives: `path` is everything after the
 * locale — "" for the switcher, "/terminal" for an experience — and it is
 * what the canonical, the alternates and the Open Graph URL point at, so no
 * two pages claim the same address.
 */
export async function pageMetadata(
  locale: Locale,
  path = "",
): Promise<Metadata> {
  const c = await getShellContent(locale);
  const title = `${c.name} — ${c.tagline}`;
  const description = c.about.split("\n")[0];

  return {
    title,
    description,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: `/${locale}${path}`,
      languages: {
        en: `/en${path}`,
        fr: `/fr${path}`,
        "x-default": `/en${path}`,
      },
    },
    openGraph: {
      type: "profile",
      locale: locale === "fr" ? "fr_FR" : "en_GB",
      alternateLocale: locale === "fr" ? "en_GB" : "fr_FR",
      url: `${SITE_URL}/${locale}${path}`,
      title,
      description,
      siteName: c.name,
    },
    twitter: { card: "summary_large_image", title, description },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-snippet": -1 },
    },
    keywords: [
      ...Object.values(c.projects).map((p) => p.name),
      ...c.stack.flatMap(([, , items]) => items),
    ].slice(0, 24),
  };
}
