import { contactChannels } from "@/shared/content/derive";

import type { SiteContent } from "@/content";

/**
 * What the page needs out of the profile's markdown blocks, beyond the plain
 * helpers in `shared/content/derive`.
 */

/**
 * The "now" block: the `+ ` lines under the diff's second `##` heading (the
 * first heading is availability, shown on its own line; the third is rates).
 */
export function nowLines(c: SiteContent): string[] {
  let heading = -1;
  const out: string[] = [];
  for (const line of c.profile.sections_md.now.split("\n")) {
    if (/^\s*##/.test(line.replace(/^[+\- ] ?/, ""))) {
      heading++;
      continue;
    }
    if (heading === 1 && line.startsWith("+ ")) out.push(line.slice(2).trim());
  }
  return out;
}

/** GitHub and LinkedIn, as links; the email stays text. */
export function socialLinks(c: SiteContent): { label: string; value: string; href: string }[] {
  return contactChannels(c).flatMap(({ label, value }) => {
    const href = value.startsWith("github.com")
      ? `https://${value}`
      : value.startsWith("in/")
        ? `https://www.linkedin.com/${value}`
        : null;
    return href ? [{ label, value, href }] : [];
  });
}

/** About, one paragraph per blank-line-separated block. */
export const aboutParagraphs = (c: SiteContent): string[] =>
  c.profile.sections_md.about
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
