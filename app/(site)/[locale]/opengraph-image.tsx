import { getContent } from "@/content";
import { isLocale } from "@/shared/content/locale";
import { loadCardAssets } from "@/shared/seo/og/assets";
import { CARD_SIZE, renderCard } from "@/shared/seo/og/card";
import { SITE_URL } from "@/shared/seo/seo";

/**
 * The card a link to the site unfurls into, drawn per locale from the static
 * content. Twitter cards take this image too: the page declares none of its
 * own. The route group gives the URL a hash suffix; the page's og:image tag
 * carries it.
 */

export const alt = "Kévin Riou — portfolio";
export const size = CARD_SIZE;
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  const locale = isLocale(raw) ? raw : "en";
  const { profile } = getContent(locale);

  return renderCard(
    {
      name: profile.name,
      tagline: profile.tagline,
      location: profile.location,
      prefix: "portfolio",
      banner: profile.availability,
      placeholder: locale === "fr" ? "posez une question" : "ask anything",
      host: new URL(SITE_URL).host,
    },
    await loadCardAssets(),
  );
}
