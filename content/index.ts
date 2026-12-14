import en from "./site.en.json";
import fr from "./site.fr.json";

import type { SiteContent } from "./types";
import type { Locale } from "@/shared/content/locale";

export type * from "./types";

const SITE = { fr, en } as unknown as Record<Locale, SiteContent>;

/** Everything the site says, in one locale. Static: no CMS, no fetch. */
export function getContent(locale: Locale): SiteContent {
  return SITE[locale];
}
