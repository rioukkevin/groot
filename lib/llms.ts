import { contactChannels, firstParagraph, linkMd, looseText, rates } from "@/shared/content/derive";
import { isLocale } from "@/shared/content/locale";
import { SITE_URL } from "@/shared/seo/seo";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

/**
 * The site as markdown, for language models: the same static content in the
 * shape a model handles best · headed sections, short lines, no chrome.
 * `full` keeps every paragraph; otherwise each item is cut to a line.
 */
export function llmsTxt(c: SiteContent, locale: Locale, full: boolean) {
  const L = (s: string) => s.replace(/\s+/g, " ").trim();
  const short = (s: string) => (full ? L(s) : L(s).slice(0, 160));
  const { profile } = c;
  const other: Locale = locale === "en" ? "fr" : "en";

  const out: string[] = [
    `# ${profile.name}`,
    "",
    `> ${L(profile.tagline)}. ${firstParagraph(profile.sections_md.about)}`,
    "",
    `- Language of this file: ${locale}`,
    `- This page: ${SITE_URL}/${locale}`,
    `- Other language: ${SITE_URL}/${other}`,
    `- Location: ${profile.location}`,
    `- Availability: ${profile.availability}`,
    "",
  ];

  out.push("## Contact", "");
  for (const ch of contactChannels(c)) out.push(`- ${ch.label}: ${ch.value}`);
  out.push(`- CV (PDF, ${locale}): ${SITE_URL}${c.cv[locale]}`);
  out.push(`- CV (PDF, ${other}): ${SITE_URL}${c.cv[other]}`);
  out.push(`- Contact form: ${SITE_URL}/${locale}#contact`);
  const note = looseText(profile.sections_md.contact);
  if (note) out.push("", note);
  out.push("");

  out.push("## Experience", "");
  for (const r of c.roles) {
    out.push(`### ${r.title} · ${r.company}${r.where ? `, ${r.where}` : ""} (${r.when})`, "");
    for (const s of r.sections) {
      out.push(`- ${s.label ? `${s.label}: ` : ""}${short(s.text)}`);
      if (full) for (const i of s.items ?? []) out.push(`  - ${L(i)}`);
    }
    if (r.technologies.length) out.push(`- Technologies: ${r.technologies.join(", ")}`);
    out.push("");
  }

  out.push("## Projects", "");
  for (const p of c.projects) {
    out.push(`### ${p.name}`, "", L(p.what), "", `- Stack: ${p.stack.join(", ")}`,
      `- Year: ${p.year}`, `- Status: ${p.status}`);
    if (p.links.length) out.push(`- Links: ${p.links.map(linkMd).join(", ")}`);
    if (full) {
      out.push("");
      for (const para of p.paragraphs) out.push(L(para), "");
      for (const b of p.bullets) out.push(`- ${L(b)}`);
    }
    out.push("");
  }

  out.push("## Alongside", "");
  for (const x of c.extras) out.push(`- ${x}`);
  out.push("");

  out.push("## Education", "");
  for (const e of c.education) out.push(`- ${e.what}, ${e.where} (${e.when})`);
  out.push("");

  out.push("## Skills", "");
  for (const g of [...c.stack, ...c.aiSkills, ...c.softSkills]) out.push(`- ${g.group}: ${g.items.join(", ")}`);
  out.push("");

  const r = rates(c);
  if (r.length) {
    out.push("## Rates", "");
    for (const x of r) out.push(`- ${x.label}: ${x.value}`);
    out.push("");
  }

  out.push("## Machine access", "",
    `- MCP endpoint: ${SITE_URL}/api/portfolio-mcp (read-only tools for this content)`,
    `- Discovery: ${SITE_URL}/.well-known/mcp.json`,
    `- Full text: ${SITE_URL}/llms-full.txt`,
    "");

  return out.join("\n");
}

/** The locale a plain-text request asks for: `?lang=`, then Accept-Language. */
export function requestedLocale(req: Request): Locale {
  const asked = new URL(req.url).searchParams.get("lang");
  if (isLocale(asked)) return asked;
  const header = req.headers.get("accept-language") ?? "";
  return header.toLowerCase().startsWith("fr") ? "fr" : "en";
}
