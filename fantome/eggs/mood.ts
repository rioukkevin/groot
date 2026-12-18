/**
 * The AI's mood follows the visitor's clock: an early bird in the morning,
 * busy in the afternoon, relaxed in the evening, sleepy at night (the cursor
 * snores while idle, and sparkles awake to answer: mood.css). Pure.
 */
import type { Locale } from "@/shared/content/locale";

export type Period = "morning" | "day" | "evening" | "night";

/** The period of an hour (0-23) of the visitor's local time. */
export function periodOf(hour: number): Period {
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "day";
  if (hour >= 18 && hour < 23) return "evening";
  return "night";
}

interface Mood {
  /** The welcome, once per visit. */
  welcome: string;
  /** The cursor's label while it waits. */
  idle: string;
}

const MOODS: Record<Locale, Record<Period, Mood>> = {
  fr: {
    morning: {
      welcome:
        "Bonjour ! Café servi, je suis réveillé. Posez-moi une question sur Kévin, en bas : je vous montre la réponse sur la page.",
      idle: "IA",
    },
    day: {
      welcome:
        "Bonjour ! Je suis l'IA de ce site. Posez-moi une question sur Kévin, en bas : je vous montre la réponse sur la page.",
      idle: "IA",
    },
    evening: {
      welcome:
        "Bonsoir ! Fin de journée tranquille ici. Une question sur Kévin ? Je vous montre la réponse sur la page.",
      idle: "IA",
    },
    night: {
      welcome: "Oh, quelqu'un. Il est tard, je somnolais. Une question sur Kévin ? Je me réveille pour vous.",
      idle: "IA · zzz",
    },
  },
  en: {
    morning: {
      welcome: "Good morning! Coffee's in, I'm awake. Ask me about Kévin below: I'll show you the answer on the page.",
      idle: "AI",
    },
    day: {
      welcome: "Hello! I'm this site's AI. Ask me about Kévin below: I'll show you the answer on the page.",
      idle: "AI",
    },
    evening: {
      welcome: "Good evening! Quiet end of the day here. A question about Kévin? I'll show you the answer on the page.",
      idle: "AI",
    },
    night: {
      welcome: "Oh, someone. It's late, I was dozing. A question about Kévin? I'll wake up for you.",
      idle: "AI · zzz",
    },
  },
};

export const moodOf = (locale: Locale, period: Period): Mood => MOODS[locale][period];
