import type { Locale } from "@/shared/content/locale";
import type { ShellContentData } from "@/shared/content/shell-content";

/**
 * The experiences the portfolio can be read through.
 *
 * The same content, driven four different ways. This module is the single
 * place that knows which ones exist: the router validates a URL segment
 * against it, the switcher lists it, the sitemap walks it. It holds data
 * only — no component imports — so listing the experiences never pulls any
 * one of them into the bundle.
 */

export const EXPERIENCE_SLUGS = ["terminal", "ai", "data", "graph"] as const;

export type ExperienceSlug = (typeof EXPERIENCE_SLUGS)[number];

export interface Experience {
  slug: ExperienceSlug;
  /** Shown in the switcher. The same word in both languages. */
  name: string;
  /** One line on what this experience is, per locale. */
  pitch: Record<Locale, string>;
}

export const EXPERIENCES: readonly Experience[] = [
  {
    slug: "terminal",
    name: "terminal",
    pitch: {
      en: "A portfolio you drive like a shell: type a question, read the answer.",
      fr: "Un portfolio qui se pilote comme un shell : une question, une réponse.",
    },
  },
  {
    slug: "ai",
    name: "ai",
    pitch: {
      en: "Chat with the portfolio: plain language, rich answers, models run on your device.",
      fr: "Discuter avec le portfolio : langage simple, réponses riches, modèles sur votre appareil.",
    },
  },
  {
    slug: "data",
    name: "data",
    pitch: {
      en: "The raw content as a JSON tree: click a key, dive in, follow the references.",
      fr: "Le contenu brut en arbre JSON : cliquer une clé, descendre, suivre les références.",
    },
  },
  {
    slug: "graph",
    name: "graph",
    pitch: {
      en: "Roles, projects and technologies as nodes you can drag; your layout stays on this device.",
      fr: "Rôles, projets et technologies en nœuds à déplacer ; votre disposition reste sur cet appareil.",
    },
  },
];

/** Narrows a URL segment, so the router can `notFound()` on anything else. */
export function isExperienceSlug(
  v: string | undefined | null,
): v is ExperienceSlug {
  return (EXPERIENCE_SLUGS as readonly string[]).includes(v ?? "");
}

/** Where an experience lives. The only place a path is spelled out. */
export function href(locale: Locale, slug: ExperienceSlug): string {
  return `/${locale}/${slug}`;
}

export const experienceBySlug = (slug: ExperienceSlug): Experience =>
  EXPERIENCES.find((e) => e.slug === slug)!;

/**
 * What every experience body is handed.
 *
 * Both locales, because the terminal switches language in place rather than
 * navigating; an experience that does not need the other one simply reads
 * `content[locale]`.
 */
export interface ExperienceProps {
  locale: Locale;
  content: Record<Locale, ShellContentData>;
}
