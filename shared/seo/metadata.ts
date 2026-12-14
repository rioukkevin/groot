import { firstParagraph } from "@/shared/content/derive";
import { SITE_URL } from "@/shared/seo/seo";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";
import type { Metadata, Viewport } from "next";

/**
 * The page head, from the static content. There is one page per locale, so
 * the canonical is the locale root and the alternates are the other one.
 */
export function pageMetadata(c: SiteContent, locale: Locale): Metadata {
  const title = `${c.profile.name} · ${c.profile.tagline}`;
  const description = firstParagraph(c.profile.sections_md.about);

  return {
    title,
    description,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: `/${locale}`,
      languages: { en: "/en", fr: "/fr", "x-default": "/en" },
    },
    authors: [{ name: c.profile.name, url: SITE_URL }],
    creator: c.profile.name,
    openGraph: {
      type: "profile",
      firstName: c.profile.name.split(" ")[0],
      lastName: c.profile.name.split(" ").slice(1).join(" "),
      locale: locale === "fr" ? "fr_FR" : "en_GB",
      alternateLocale: locale === "fr" ? "en_GB" : "fr_FR",
      url: `${SITE_URL}/${locale}`,
      title,
      description,
      siteName: c.profile.name,
    },
    twitter: { card: "summary_large_image", title, description },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, "max-snippet": -1 },
    },
    keywords: [
      ...c.projects.map((p) => p.name),
      ...c.stack.flatMap((g) => g.items),
    ].slice(0, 24),
  };
}

/** The browser's chrome takes the page's background, light or dark like the page. */
export const pageViewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfbf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0e0e0d" },
  ],
};
