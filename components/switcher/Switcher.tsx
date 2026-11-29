import Link from "next/link";

import { EXPERIENCES, href } from "@/experiences/registry";

import type { Locale } from "@/shared/content/locale";
import type { ShellContentData } from "@/shared/content/shell-content";

/**
 * The page that asks which way you want to read this.
 *
 * A placeholder: the four experiences, each with its pitch and its link,
 * drawn with the palette the rest of the site already defines. The real
 * design is being chosen separately, and replaces this file.
 */
export function Switcher({
  locale,
  content,
}: {
  locale: Locale;
  content: ShellContentData;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[72ch] flex-col justify-center gap-8 px-6 py-16">
      <header className="flex flex-col gap-1">
        <h1 style={{ color: "var(--accent)", fontWeight: 700 }}>
          {content.name}
        </h1>
        <p style={{ color: "var(--dim)" }}>{content.tagline}</p>
      </header>

      <ul className="flex flex-col">
        {EXPERIENCES.map((experience) => (
          <li key={experience.slug}>
            <Link
              href={href(locale, experience.slug)}
              className="flex flex-col gap-1 py-3"
              style={{ borderTop: "1px solid var(--hair)", borderBottom: "0" }}
            >
              <span style={{ color: "var(--accent)", fontWeight: 500 }}>
                /{locale}/{experience.slug}
              </span>
              <span style={{ color: "var(--dim)" }}>
                {experience.pitch[locale]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
