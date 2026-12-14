import { notFound } from "next/navigation";

import { getContent } from "@/content";
import { FantomeV3 } from "@/fantome/v3";
import { proposalMetadata } from "@/fantome/v2/metadata";
import { isLocale } from "@/shared/content/locale";

import type { Metadata } from "next";

/** The v2 design system with rounded shapes (fantome/v3). Not indexed. */
export async function generateMetadata({ params }: PageProps<"/[locale]/v3-proposal">): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? proposalMetadata(locale, "v3") : {};
}

export default async function V3Proposal({ params }: PageProps<"/[locale]/v3-proposal">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <FantomeV3 locale={locale} content={getContent(locale)} />;
}
