import { EXPERIENCE_SLUGS } from "@/experiences/registry";
import { LOCALES } from "@/shared/content/locale";
import { SITE_URL } from "@/shared/seo/seo";

import type { MetadataRoute } from "next";

/**
 * Every page there is: each locale's switcher, then each experience under it.
 * A page's alternates are the same path in the other language, so a crawler
 * that finds `/fr/graph` knows `/en/graph` is the same page.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const paths = ["", ...EXPERIENCE_SLUGS.map((slug) => `/${slug}`)];

  return paths.flatMap((path) =>
    LOCALES.map((locale) => ({
      url: `${SITE_URL}/${locale}${path}`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: (locale === "en" ? 1 : 0.9) - (path === "" ? 0 : 0.1),
      alternates: {
        languages: Object.fromEntries(
          LOCALES.map((l) => [l, `${SITE_URL}/${l}${path}`]),
        ),
      },
    })),
  );
}
