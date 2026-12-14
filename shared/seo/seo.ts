import { contactChannels, email, firstParagraph } from "@/shared/content/derive";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

/** Canonical origin. Vercel sets the deployment URL; fall back to the domain. */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : "https://kevin.riou.pro")
).replace(/\/$/, "");

/**
 * JSON-LD for the person and the page.
 *
 * Person is the entity search engines and assistants resolve a name against;
 * ProfilePage tells them this page *is* that person's profile rather than a
 * page mentioning them. Both are generated from the static content, so they
 * cannot drift from what the page says.
 */
export function personJsonLd(c: SiteContent, locale: Locale) {
  const { profile } = c;
  const about = firstParagraph(profile.sections_md.about);
  const mail = email(c);
  const city = profile.location.split(",")[0].trim();
  const sameAs = contactChannels(c)
    .map((ch) => ch.value)
    .filter((v) => v.includes(".") && !v.includes("@"))
    .map((v) => (v.startsWith("http") ? v : `https://${v}`));

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: profile.name,
        description: about,
        jobTitle: profile.tagline,
        email: mail ? `mailto:${mail}` : undefined,
        url: SITE_URL,
        image: `${SITE_URL}${c.portrait}`,
        sameAs,
        knowsAbout: [...c.stack, ...c.aiSkills, ...c.softSkills].flatMap((g) => g.items),
        knowsLanguage: ["fr", "en"],
        address: { "@type": "PostalAddress", addressLocality: city, addressCountry: "FR" },
        alumniOf: c.education.map((e) => ({ "@type": "EducationalOrganization", name: e.where })),
        hasOccupation: {
          "@type": "Occupation",
          name: profile.tagline,
          occupationLocation: { "@type": "City", name: city },
        },
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/${locale}#page`,
        url: `${SITE_URL}/${locale}`,
        inLanguage: locale,
        name: `${profile.name} · ${profile.tagline}`,
        description: about,
        mainEntity: { "@id": `${SITE_URL}/#person` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: `${profile.name} · portfolio`,
        inLanguage: ["en", "fr"],
        publisher: { "@id": `${SITE_URL}/#person` },
      },
      ...c.projects.map((p) => ({
        "@type": "CreativeWork",
        name: p.name,
        description: p.what,
        keywords: p.stack.join(", "),
        dateCreated: /^\d{4}/.test(p.year) ? p.year.slice(0, 4) : undefined,
        image: p.images[0] ? `${SITE_URL}${p.images[0]}` : undefined,
        creator: { "@id": `${SITE_URL}/#person` },
        inLanguage: locale,
      })),
    ],
  };
}
