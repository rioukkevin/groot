import { plain } from "@/shared/markdown/parse";

import type { Role, SiteContent } from "@/content";

/**
 * Plain facts read out of the profile's markdown blocks, for the consumers
 * that need text rather than markup: metadata, JSON-LD, llms.txt, the MCP
 * tools. The page itself renders the markdown; this never decides layout.
 */

export interface Pair {
  label: string;
  value: string;
}

/** A markdown block as one line of plain text: no markers, no emphasis. */
export function plainText(md: string): string {
  return md
    .split("\n")
    .filter((l) => !l.trim().startsWith("```"))
    .map((l) => plain(l.replace(/^\s*(?:[-*+]|\d+[.)])\s+/, "").replace(/^#+\s+/, "")))
    .filter((l) => l.trim())
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

/** The first paragraph of a markdown block, as plain text. */
export const firstParagraph = (md: string): string => plainText(md.split(/\n\s*\n/)[0] ?? "");

/** `- **label** · value` list items, as pairs. Other lines are ignored. */
export function listPairs(md: string): Pair[] {
  const out: Pair[] = [];
  for (const line of md.split("\n")) {
    const m = /^\s*[-*+]\s+\*\*(.+?)\*\*\s*·\s*(.+)$/.exec(line);
    if (m) out.push({ label: m[1].trim(), value: plain(m[2]).trim() });
  }
  return out;
}

/** The lines of a markdown block that are not list items: a footer note. */
export function looseText(md: string): string {
  return plainText(
    md
      .split("\n")
      .filter((l) => !/^\s*[-*+]\s/.test(l))
      .join("\n"),
  );
}

/** Contact channels: email, github, linkedin… */
export const contactChannels = (c: SiteContent): Pair[] => listPairs(c.profile.sections_md.contact);

/** Day rates and how work is priced. */
export const rates = (c: SiteContent): Pair[] => listPairs(c.profile.sections_md.rates);

/** The email address, read from the contact block. */
export function email(c: SiteContent): string | undefined {
  return /[^\s@*`]+@[^\s@*`]+\.[a-z]{2,}/i.exec(c.profile.sections_md.contact)?.[0];
}

/** What is true now: the added (`+`) lines of the `now` diff block. */
export function nowLines(c: SiteContent): string[] {
  return c.profile.sections_md.now
    .split("\n")
    .filter((l) => l.startsWith("+"))
    .map((l) => plain(l.slice(1)).trim())
    .filter(Boolean);
}

/** A link as markdown, or its label alone when it has no public address. */
export const linkMd = (l: { label: string; url: string | null }): string =>
  l.url ? `[${l.label}](${l.url})` : l.label;

/** The role a project was built in: the reverse of `Role.projects`, never stored twice. */
export const roleOfProject = (c: SiteContent, projectKey: string): Role | undefined =>
  c.roles.find((r) => r.projects?.includes(projectKey));
