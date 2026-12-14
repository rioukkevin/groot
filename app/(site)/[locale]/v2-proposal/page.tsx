import { notFound } from "next/navigation";

import { getContent } from "@/content";
import { FantomeV2 } from "@/fantome/v2";
import { isLocale } from "@/shared/content/locale";
import { pageMetadata } from "@/shared/seo/metadata";

import type { Metadata } from "next";

/**
 * A design proposal: the same page, content, chat, cursor and games as
 * `/[locale]`, under a harmonised design system (fantome/v2). Not indexed;
 * its canonical is the real page.
 */
export async function generateMetadata({ params }: PageProps<"/[locale]/v2-proposal">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const base = pageMetadata(getContent(locale), locale);
  return {
    ...base,
    title: `${String(base.title)} · v2`,
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function V2Proposal({ params }: PageProps<"/[locale]/v2-proposal">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <FantomeV2 locale={locale} content={getContent(locale)} />;
}
