import { FantomeV2 } from "../v2";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

import "./v3.css";

/** The v3 proposal: v2's design system, rounded (v3.css sets the radius tokens). */
export function FantomeV3({ locale, content }: { locale: Locale; content: SiteContent }) {
  return <FantomeV2 locale={locale} content={content} className="v3" />;
}
