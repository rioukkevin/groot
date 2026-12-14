import { notFound } from "next/navigation";

import { getContent } from "@/content";
import { Fantome } from "@/fantome";
import { isLocale } from "@/shared/content/locale";
import { pageMetadata, pageViewport } from "@/shared/seo/metadata";
import { personJsonLd } from "@/shared/seo/seo";
import { WebMcp } from "@/shared/seo/WebMcp";

import type { Metadata } from "next";

export const viewport = pageViewport;

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(getContent(locale), locale);
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const content = getContent(locale);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd(content, locale)).replace(/</g, "\\u003c"),
        }}
      />
      <WebMcp content={content} />
      <Fantome locale={locale} content={content} />
    </>
  );
}
