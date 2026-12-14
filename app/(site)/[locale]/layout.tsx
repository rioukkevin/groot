import { LOCALES, isLocale } from "@/shared/content/locale";

import "../../globals.css";

/**
 * `/en` and `/fr`, prerendered at build with everything under them (the page
 * and its share card); any other locale is a 404.
 */
export function generateStaticParams() {
  return LOCALES.map((locale) => ({ locale }));
}

export const dynamicParams = false;

/**
 * The root layout. It sits under [locale] so `<html lang>` matches the page:
 * the site is one page per language and nothing else renders HTML.
 * Fonts, theme and everything visual belong to `@/fantome`.
 */
export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  return (
    <html lang={isLocale(locale) ? locale : "en"}>
      <body>{children}</body>
    </html>
  );
}
