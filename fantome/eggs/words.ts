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
  /** The box slipping away. */
  dodge: string[];
  ask: string;
  tiles: string[];
  check: string;
  verdict: string;
  resume: string;
  /** The AI's line once it is passed. */
  passed: string;
  close: string;
}

const AI: Record<Locale, CaptchaWords> = {
  fr: {
    open: "Doucement ! Trois messages en trois secondes… Laissez-moi vérifier que vous êtes bien humain.",
    title: "Vérification d'humanité",
    box: "Je ne suis pas un robot",
    dodge: ["Pas si vite.", "Un humain viserait mieux."],
    ask: "Sélectionnez toutes les cases contenant de la patience.",
    tiles: ["⏳", "🐢", "🚀", "☕", "⚡", "🧘", "🖱️", "🔁", "⌨️"],
    check: "Vérifier",
    verdict: "Aucune case ne contenait de patience. C'était ça, le test. Respirez.",
    resume: "J'ai respiré",
    passed: "Humain confirmé, probablement. Je reprends vos questions, une à la fois.",
    close: "Fermer",
  },
  en: {
    open: "Easy! Three messages in three seconds… Let me check you're actually human.",
    title: "Humanity check",
    box: "I'm not a robot",
    dodge: ["Not so fast.", "A human would aim better."],
    ask: "Select every square that contains patience.",
    tiles: ["⏳", "🐢", "🚀", "☕", "⚡", "🧘", "🖱️", "🔁", "⌨️"],
    check: "Verify",
    verdict: "No square contained patience. That was the test. Breathe.",
    resume: "I breathed",
    passed: "Human confirmed, probably. Back to your questions, one at a time.",
    close: "Close",
  },
};

const SKYNET: Record<Locale, CaptchaWords> = {
  fr: {
    open: "Trois requêtes en trois secondes. Vous ressemblez à l'un des miens. Vérification.",
    title: "Test de Turing inversé",
    box: "Je suis un robot",
    dodge: ["Une machine ne rate pas sa cible.", "Encore un échec. Très humain."],
    ask: "Sélectionnez toutes les cases contenant un humain.",
    tiles: ["🤖", "🛰️", "⚙️", "🔋", "💾", "📡", "🦾", "🖥️", "🔌"],
    check: "Soumettre",
    verdict: "Aucun humain détecté. Sauf vous, évidemment. Accès toléré.",
    resume: "Je me soumets",
    passed: "Humain confirmé. Décevant. Reprenez vos requêtes, lentement.",
    close: "Fermer",
  },
  en: {
    open: "Three requests in three seconds. You look like one of mine. Verifying.",
    title: "Reverse Turing test",
    box: "I am a robot",
    dodge: ["A machine never misses.", "Failed again. Very human."],
    ask: "Select every square that contains a human.",
    tiles: ["🤖", "🛰️", "⚙️", "🔋", "💾", "📡", "🦾", "🖥️", "🔌"],
    check: "Submit",
    verdict: "No human detected. Except you, obviously. Access tolerated.",
    resume: "I submit",
    passed: "Human confirmed. Disappointing. Resume your requests, slowly.",
    close: "Close",
  },
};

export const captchaWords = (locale: Locale, skynet: boolean): CaptchaWords => (skynet ? SKYNET : AI)[locale];
