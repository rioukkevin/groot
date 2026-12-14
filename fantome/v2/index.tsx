import { Fantome } from "..";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

import "./tokens.css";
import "./v2.css";

/**
 * The v2 design proposal: the production page as is (same components, same
 * `data-target` contract, same chat, cursor and games), restyled by the
 * stylesheets of this folder, every rule scoped under `.v2`.
 * See tokens.css for the system (type, spacing, radii, buttons, motion).
 * `className` adds a variant on top (v3 passes "v3").
 */
export function FantomeV2({ locale, content, className }: { locale: Locale; content: SiteContent; className?: string }) {
  return (
    <div className={className ? `v2 ${className}` : "v2"}>
      <Fantome locale={locale} content={content} />
    </div>
  );
}
