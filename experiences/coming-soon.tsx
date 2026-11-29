import { experienceBySlug } from "./registry";

import type { ExperienceSlug } from "./registry";
import type { Locale } from "@/shared/content/locale";

/**
 * What an experience shows before it is built: its name, its pitch, and the
 * fact that it is not there yet. Placed here rather than copied into each
 * stub so the three of them say the same thing, and so replacing one with a
 * real experience is a matter of deleting a line.
 */
const SOON: Record<Locale, string> = { en: "coming soon", fr: "bientôt" };

export function ComingSoon({
  slug,
  locale,
}: {
  slug: ExperienceSlug;
  locale: Locale;
}) {
  const experience = experienceBySlug(slug);

  return (
    <main className="flex min-h-dvh flex-col justify-center gap-3 px-6 py-16">
      <h1 style={{ color: "var(--accent)", fontWeight: 700 }}>
        {experience.name}
      </h1>
      <p className="max-w-[60ch]" style={{ color: "var(--fg)" }}>
        {experience.pitch[locale]}
      </p>
      <p style={{ color: "var(--faint)" }}>{SOON[locale]}</p>
    </main>
  );
}
