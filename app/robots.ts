import { SITE_URL } from "@/shared/seo/seo";

import type { MetadataRoute } from "next";

/**
 * Open to crawlers, including the AI ones.
 *
 * A portfolio wants to be found and quoted — being summarised accurately by an
 * assistant is the modern equivalent of ranking. The API is the only thing
 * kept out, because it is not content.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
