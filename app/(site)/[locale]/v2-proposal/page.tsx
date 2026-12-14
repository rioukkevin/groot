import { notFound } from "next/navigation";

import { getContent } from "@/content";
import { FantomeV2 } from "@/fantome/v2";
import { proposalMetadata } from "@/fantome/v2/metadata";
import { isLocale } from "@/shared/content/locale";

import type { Metadata } from "next";

/**
 * A design proposal: the same page, content, chat, cursor and games as
 * `/[locale]`, under a harmonised, square design system (fantome/v2). Not indexed.
 */
export async function generateMetadata({ params }: PageProps<"/[locale]/v2-proposal">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? proposalMetadata(locale, "v2") : {};
}

export default async function V2Proposal({ params }: PageProps<"/[locale]/v2-proposal">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <FantomeV2 locale={locale} content={getContent(locale)} />;
}
