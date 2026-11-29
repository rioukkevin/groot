import localFont from "next/font/local";

import type { Metadata, Viewport } from "next";

import "../globals.css";

/**
 * Self-hosted rather than pulled from Google Fonts: the `latin` subset there
 * omits box drawing (U+2500–257F) and block elements (U+2580–259F), so every
 * frame, meter bar and separator in the transcript fell back to a font with a
 * different advance width and broke the monospace grid.
 *
 * Subset to the glyphs the shell draws (scripts/subset-fonts.sh, sources in
 * fonts/full): the four faces together weigh about what one full face did,
 * and all four are preloaded on the first visit. Light is not shipped —
 * nothing renders at weight 300.
 */
const jetbrainsMono = localFont({
  variable: "--font-jetbrains-mono",
  display: "swap",
  src: [
    { path: "../fonts/JetBrainsMono-Regular.woff2", weight: "400", style: "normal" },
    { path: "../fonts/JetBrainsMono-Italic.woff2", weight: "400", style: "italic" },
    { path: "../fonts/JetBrainsMono-Medium.woff2", weight: "500", style: "normal" },
    { path: "../fonts/JetBrainsMono-Bold.woff2", weight: "700", style: "normal" },
  ],
});

export const metadata: Metadata = {
  title: "kr — portfolio shell",
  description:
    "Kévin Riou · fullstack web and mobile developer, Paris, open to a permanent role. A portfolio you drive like a terminal.",
};

export const viewport: Viewport = {
  themeColor: "#0c0c0c",
  // Edge to edge on notched phones; the on-screen keyboard shrinks the page
  // rather than sliding over it, so the prompt stays in view.
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

/**
 * The site's root layout. It lives in a route group so that Payload's admin,
 * in its own group with its own root layout, never inherits this stylesheet:
 * a top-level app/layout.tsx would wrap every route, admin included, and the
 * terminal's input reset and Tailwind's preflight would strip the admin's
 * borders.
 */
export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${jetbrainsMono.variable} h-full`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
