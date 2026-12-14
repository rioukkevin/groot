import type { Locale } from "@/shared/content/locale";

/** The hero's own words, fr/en: the build's labels (the rest of the interface is in fantome/i18n.ts). */
const STRINGS = {
  fr: {
    about: "À propos",
    scroll: "Défiler",
    /** The cursor's pill, step by step. */
    cursor: {
      fetch: "va chercher",
      drag: "glisse",
      name: "écrit",
      photo: "me.jpg",
      drop: "dépose",
      paste: "colle",
      align: "aligne",
      stretch: "étire",
    },
    /** The wireframe's labels, before each piece lands. */
    slot: { avail: "statut", name: "h1", photo: "me.jpg", tag: "accroche", now: "en ce moment", cta: "chat" },
  },
  en: {
    about: "About",
    scroll: "Scroll",
    cursor: {
      fetch: "fetches",
      drag: "drags",
      name: "types",
      photo: "me.jpg",
      drop: "drops",
      paste: "pastes",
      align: "aligns",
      stretch: "stretches",
    },
    slot: { avail: "status", name: "h1", photo: "me.jpg", tag: "tagline", now: "now", cta: "chat" },
  },
} as const;

export type HeroStrings = (typeof STRINGS)[Locale];

export const heroStrings = (locale: Locale): HeroStrings => STRINGS[locale];
