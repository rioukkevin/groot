import { Geist, Geist_Mono } from "next/font/google";

import { Chat } from "./chat/Chat";
import { DevNote } from "./devnote/DevNote";
import { Inspector } from "./inspector/Inspector";
import { Games } from "./games/Games";
import { strings } from "./i18n";
import { shot } from "./lib/images";
import { Contact } from "./ui/Contact";
import { Footer } from "./ui/Footer";
import { Header } from "./ui/Header";
import { subLinks } from "./ui/sections";
import { Method } from "./ui/Method";
import { Hero } from "./ui/hero/Hero";
import { PanelHost } from "./ui/PanelHost";
import { Projects } from "./ui/Projects";
import { Reveal } from "./ui/Reveal";
import { Roles } from "./ui/Roles";
import { Stack } from "./ui/Stack";

import { roleOfProject } from "@/shared/content/derive";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

const sans = Geist({ subsets: ["latin"], variable: "--font-geist", display: "swap" });
const mono = Geist_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-geist-mono", display: "swap" });

/**
 * Fantôme: the portfolio as one calm editorial page. Every section is
 * server-rendered; the client islands are the menu drawer, the scroll reveal, the project panel and
 * gallery, the method animation, copy, the form and the rates.
 * Elements the AI cursor drives carry `data-target` (see README.md).
 */
/** Where a project was built, for the panel's "built at" link (derived from the roles). */
function builtIn(content: SiteContent, projectKey: string) {
  const r = roleOfProject(content, projectKey);
  return r ? { key: r.key, company: r.company || r.title } : undefined;
}

export function Fantome({ locale, content }: { locale: Locale; content: SiteContent }) {
  const t = strings(locale);
  const projects = content.projects.map((p) => ({
    ...p,
    shots: p.images.map(shot),
    role: builtIn(content, p.key),
  }));

  return (
    <div className={`fantome ${sans.variable} ${mono.variable}`}>
      <PanelHost locale={locale} projects={projects}>
        <Header locale={locale} name={content.profile.name} subs={subLinks(content)} />
        <main>
          <Hero locale={locale} content={content} t={t} />
          <Method content={content} t={t} />
          <Roles content={content} t={t} />
          <Projects content={content} t={t} />
          <Stack content={content} t={t} />
          <Games locale={locale} />
          <Contact locale={locale} content={content} t={t} />
        </main>
        <Footer content={content} />
        <Reveal />
      </PanelHost>
      {/* Outside PanelHost: the panel's inert never reaches the chat or the cursor. */}
      <Chat locale={locale} content={content} />
      <DevNote locale={locale} />
      <Inspector locale={locale} content={content} />
    </div>
  );
}
