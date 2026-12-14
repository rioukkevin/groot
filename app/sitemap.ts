import { LOCALES } from "@/shared/content/locale";
import { SITE_URL } from "@/shared/seo/seo";

import type { MetadataRoute } from "next";

/** One page per locale, each naming the other as its alternate. */
export default function sitemap(): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(LOCALES.map((l) => [l, `${SITE_URL}/${l}`]));
  return LOCALES.map((locale) => ({
    url: `${SITE_URL}/${locale}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: locale === "en" ? 1 : 0.9,
    alternates: { languages },
  }));
}
