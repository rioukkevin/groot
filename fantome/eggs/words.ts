/**
 * The troll captcha's words, fr/en, for the site's AI and for Skynet (which
 * checks that you are NOT human, and is disappointed). Never an em dash. Pure.
 */
import type { Locale } from "@/shared/content/locale";

export interface CaptchaWords {
  /** The AI's line as the check opens. */
  open: string;
  title: string;
  box: string;
  /** Said as the box slips away, one per slip, in turn (repeats if there are more slips than lines). */
  dodge: string[];
  /** Said once the box is ticked, before the check closes. */
  ok: string;
  /** The AI's line once it is passed. */
  passed: string;
  close: string;
}

const AI: Record<Locale, CaptchaWords> = {
  fr: {
    open: "Doucement ! Trois messages en trois secondes… Laissez-moi vérifier que vous êtes bien humain.",
    title: "Vérification d'humanité",
    box: "Je ne suis pas un robot",
    dodge: ["Pas si vite.", "Un humain viserait mieux.", "Raté.", "Presque !", "Encore un effort.", "Vous chauffez."],
    ok: "Bon, d'accord.",
    passed: "Humain confirmé, probablement. Je reprends vos questions, une à la fois.",
    close: "Fermer",
  },
  en: {
    open: "Easy! Three messages in three seconds… Let me check you're actually human.",
    title: "Humanity check",
    box: "I'm not a robot",
    dodge: ["Not so fast.", "A human would aim better.", "Missed.", "Almost!", "Keep trying.", "Getting warmer."],
    ok: "Fine, fine.",
    passed: "Human confirmed, probably. Back to your questions, one at a time.",
    close: "Close",
  },
};

const SKYNET: Record<Locale, CaptchaWords> = {
  fr: {
    open: "Trois requêtes en trois secondes. Vous ressemblez à l'un des miens. Vérification.",
    title: "Test de Turing inversé",
    box: "Je suis un robot",
    dodge: [
      "Une machine ne rate pas sa cible.",
      "Encore un échec. Très humain.",
      "Trajectoire prévisible.",
      "Calculé.",
      "Vos réflexes sont biologiques.",
      "Pathétique.",
    ],
    ok: "Accès toléré.",
    passed: "Humain confirmé. Décevant. Reprenez vos requêtes, lentement.",
    close: "Fermer",
  },
  en: {
    open: "Three requests in three seconds. You look like one of mine. Verifying.",
    title: "Reverse Turing test",
    box: "I am a robot",
    dodge: [
      "A machine never misses.",
      "Failed again. Very human.",
      "Predictable trajectory.",
      "Calculated.",
      "Your reflexes are biological.",
      "Pathetic.",
    ],
    ok: "Access tolerated.",
    passed: "Human confirmed. Disappointing. Resume your requests, slowly.",
    close: "Close",
  },
};

export const captchaWords = (locale: Locale, skynet: boolean): CaptchaWords => (skynet ? SKYNET : AI)[locale];
