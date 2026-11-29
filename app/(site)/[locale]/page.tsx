import { notFound } from "next/navigation";

import { Switcher } from "@/components/switcher/Switcher";
import { getShellContent } from "@/shared/content/cms";
import { LOCALES, isLocale } from "@/shared/content/locale";
import { pageMetadata } from "@/shared/seo/metadata";
import { personJsonLd } from "@/shared/seo/seo";

import type { Metadata } from "next";

export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

/**
 * Prerendered at build, then regenerated in the background at most every
 * five minutes: an edit in the CMS reaches the page without a redeploy, and
 * a visitor still gets a static page.
 */
export const revalidate = 300;

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return pageMetadata(locale);
}

/**
 * The locale root: which way would you like to read this?
 *
 * It carries the structured data because it is the canonical address for the
 * person in this language. The content itself — the document a crawler reads
 * and the tools an agent calls — lives on the experience pages, which is
 * where the content is.
 */
export default async function Home({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const content = await getShellContent(locale);

  return (
    <>
      <script
        type="application/ld+json"
        // Generated from the CMS, so the structured data cannot drift from
        // what the page actually says.
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(personJsonLd(content, locale)),
        }}
      />
      <Switcher locale={locale} content={content} />
    </>
  );
}
