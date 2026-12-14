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
 */
export function FantomeV2({ locale, content }: { locale: Locale; content: SiteContent }) {
  return (
    <div className="v2">
      <Fantome locale={locale} content={content} />
    </div>
  );
}
