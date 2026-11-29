import { notFound } from "next/navigation";

import { AiExperience } from "@/experiences/ai";
import { DataExperience } from "@/experiences/data";
import { GraphExperience } from "@/experiences/graph";
import { EXPERIENCE_SLUGS, isExperienceSlug } from "@/experiences/registry";
import { TerminalExperience } from "@/experiences/terminal";
import { getShellContent } from "@/shared/content/cms";
import { LOCALES, isLocale } from "@/shared/content/locale";
import { ContentDocument } from "@/shared/seo/ContentDocument";
import { WebMcp } from "@/shared/seo/WebMcp";
import { pageMetadata } from "@/shared/seo/metadata";
import { personJsonLd } from "@/shared/seo/seo";

import type { ExperienceProps, ExperienceSlug } from "@/experiences/registry";
import type { Locale } from "@/shared/content/locale";
import type { ShellContentData } from "@/shared/content/shell-content";
import type { Metadata } from "next";
import type { ReactNode } from "react";

/** The registry says which experiences exist; this says what each one draws. */
const BODIES: Record<ExperienceSlug, (props: ExperienceProps) => ReactNode> = {
  terminal: TerminalExperience,
  ai: AiExperience,
  data: DataExperience,
  graph: GraphExperience,
};

export function generateStaticParams() {
  return LOCALES.flatMap((locale) =>
    EXPERIENCE_SLUGS.map((experience) => ({ locale, experience })),
  );
}

/** Same bargain as the switcher: static pages, refreshed behind the visitor. */
export const revalidate = 300;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]/[experience]">): Promise<Metadata> {
  const { locale, experience } = await params;
  if (!isLocale(locale) || !isExperienceSlug(experience)) return {};
  return pageMetadata(locale, `/${experience}`);
}

/**
 * One experience, at its own address.
 *
 * Reads both locales and hands both to the body, so an experience that
 * switches language in place — the terminal does — swaps rather than
 * navigates. The same content is also rendered as a plain document for
 * crawlers and offered as tools to agents, on every experience, because both
 * describe the content rather than the way it is being shown.
 */
export default async function ExperiencePage({
  params,
}: PageProps<"/[locale]/[experience]">) {
  const { locale, experience } = await params;
  if (!isLocale(locale) || !isExperienceSlug(experience)) notFound();

  const entries = await Promise.all(
    LOCALES.map(async (l) => [l, await getShellContent(l)] as const),
  );
  const content = Object.fromEntries(entries) as Record<Locale, ShellContentData>;
  const Body = BODIES[experience];

  return (
    <>
      <script
        type="application/ld+json"
        // Generated from the CMS, so the structured data cannot drift from
        // what the page actually says.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(
            personJsonLd(content[locale], locale, `/${experience}`),
          ),
        }}
      />
      <ContentDocument content={content[locale]} locale={locale} />
      <WebMcp content={content[locale]} />
      <Body locale={locale} content={content} />
    </>
  );
}
