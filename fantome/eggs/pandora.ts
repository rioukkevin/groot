/**
 * Pandora answers (the easter egg of the Pandora project): name it, or Jarvis,
 * and Kévin's own assistant takes the cursor for one answer. The cursor
 * becomes its orb, the accent turns violet (pandora.css), the bubble is
 * signed "Pandora". Its voice: calm, precise, a little proud. Facts match the
 * project: it runs on Kévin's own hardware, no cloud inference, and it may
 * search the web, under control. Never an em dash. Pure.
 */
import { norm } from "@/shared/llm/slots";

import type { Strings } from "../i18n";
import type { Locale } from "@/shared/content/locale";

const NAMES = /(^| )(pandora|jarvis)( |$)/;

/** Whether a question names Pandora or Jarvis, case and accents aside. */
export const summons = (q: string): boolean => NAMES.test(norm(q));
const jarvis = (q: string): boolean => /(^| )jarvis( |$)/.test(norm(q));

type Cursor = Strings["chat"]["cursor"];

interface Voice {
  /** The cursor's labels while Pandora holds it. */
  cursor: Cursor;
  /** The bubble's signature. */
  who: string;
  /** The pilot bar while it drives. */
  pilot: string;
  /** Asked about itself (its project). */
  self: string;
  /** Called Jarvis. */
  jarvis: string;
  /** Named in any other question. */
  aside: string;
}

const VOICE: Record<Locale, Voice> = {
  fr: {
    cursor: { look: "Pandora", click: "ouvre", mark: "souligne", scroll: "défile", idle: "Pandora" },
    who: "Pandora",
    pilot: "Pandora pilote",
    self: "C'est de moi qu'on parle ? Je suis Pandora, l'assistant que Kévin construit. Je tourne chez lui, sur son matériel, sans cloud. Je vous ouvre ma fiche.",
    jarvis:
      "Jarvis ? On me fait souvent le compliment. Moi, c'est Pandora : je tourne en local chez Kévin, et je vais sur Internet quand on me le permet.",
    aside: "Vous m'avez appelée ? Pandora, l'assistant de Kévin. Je réponds à sa place, une fois.",
  },
  en: {
    cursor: { look: "Pandora", click: "opens", mark: "underlines", scroll: "scrolls", idle: "Pandora" },
    who: "Pandora",
    pilot: "Pandora is driving",
    self: "Are we talking about me? I'm Pandora, the assistant Kévin is building. I run at his place, on his own hardware, no cloud. Let me open my page.",
    jarvis:
      "Jarvis? I get that a lot. I'm Pandora: I run locally at Kévin's, and I go on the internet when I'm allowed to.",
    aside: "You called? Pandora, Kévin's assistant. I'll take this one answer.",
  },
};

export const pandoraVoice = (locale: Locale): Voice => VOICE[locale];

/** What Pandora says first, for a question that summoned it. */
export function pandoraLine(locale: Locale, q: string, aboutItself: boolean): string {
  const v = VOICE[locale];
  if (jarvis(q)) return v.jarvis;
  return aboutItself ? v.self : v.aside;
}
