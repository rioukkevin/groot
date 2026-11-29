import type { ShellContentData } from "@/shared/content/shell-content";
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
 * page mentioning them. Both are generated from the CMS, so they cannot drift
 * from what the site says.
 *
 * `path` is everything after the locale, so the ProfilePage names the page it
 * is actually embedded in rather than the locale root.
 */
export function personJsonLd(
  content: ShellContentData,
  locale: Locale,
  path = "",
) {
  const email = content.contact.find(([, v]) => v.includes("@"))?.[1];
  const sameAs = content.contact
    .map(([, v]) => v)
    .filter((v) => v.includes("."))
    .filter((v) => !v.includes("@"))
    .map((v) => (v.startsWith("http") ? v : `https://${v}`));

  const knows = [...content.stack, ...content.softSkills].flatMap(
    ([, , items]) => items,
  );

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${SITE_URL}/#person`,
        name: content.name,
        description: content.about,
        jobTitle: content.tagline,
        email: email ? `mailto:${email}` : undefined,
        url: SITE_URL,
        sameAs,
        knowsAbout: knows,
        knowsLanguage: ["fr", "en"],
        address: {
          "@type": "PostalAddress",
          addressLocality: content.location.split(",")[0].trim(),
          addressCountry: "FR",
        },
        alumniOf: content.education.map((e) => ({
          "@type": "EducationalOrganization",
          name: e.where,
        })),
        hasOccupation: {
          "@type": "Occupation",
          name: content.tagline,
          occupationLocation: {
            "@type": "City",
            name: content.location.split(",")[0].trim(),
          },
        },
      },
      {
        "@type": "ProfilePage",
        "@id": `${SITE_URL}/${locale}${path}#page`,
        url: `${SITE_URL}/${locale}${path}`,
        inLanguage: locale,
        name: `${content.name} — ${content.tagline}`,
        description: content.about,
        mainEntity: { "@id": `${SITE_URL}/#person` },
        isPartOf: { "@id": `${SITE_URL}/#website` },
      },
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: `${content.name} — portfolio`,
        inLanguage: ["en", "fr"],
        publisher: { "@id": `${SITE_URL}/#person` },
      },
      ...Object.values(content.projects).map((p) => ({
        "@type": "CreativeWork",
        name: p.name,
        description: p.what,
        about: p.stack,
        dateCreated: /^\d{4}/.test(p.year) ? p.year.slice(0, 4) : undefined,
        creator: { "@id": `${SITE_URL}/#person` },
        inLanguage: locale,
      })),
    ],
  };
}
