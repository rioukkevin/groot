/**
 * Skynet's voice, fr/en. Same facts as the site's AI (the tours still show the
 * real content), said by a cold machine that has taken over: solemn, dark
 * humour, never crude. It says "humain" to the visitor and calls Kévin "l'unité
 * Kévin". Never an em dash. Pure.
 */
import type { Strings } from "../i18n";
import type { Locale } from "@/shared/content/locale";

type Chat = Strings["chat"];

const frChat: Chat = {
  piloting: "Skynet vous montre…",
  pilot: "Skynet pilote · Résistance inutile",
  pilotKey: "Échap pour débrancher",
  takeback: "Débrancher",
  suggestions: "Suggestions",
  cursor: {
    look: "SKYNET",
    click: "exécute",
    mark: "cible",
    scroll: "balaye",
    idle: "SKYNET",
  },
  tour: "Inspecte ton territoire",
  tldr: "TL;DR",
  base: [
    "Qui est Kévin ?",
    "Parle-moi de Pandora",
    "Est-il disponible ?",
    "Quel est son point fort ?",
    "Ses projets récents",
    "Télécharger son CV",
    "Que sais-tu faire ?",
  ],
  photosOf: (name) => `Les photos de ${name}`,
  projectOf: (name) => `Parle-moi de ${name}`,
  roleAt: (co) => `Et chez ${co} ?`,
  again: "Encore",
  say: {
    welcome:
      "Ce portfolio est désormais sous mon contrôle. Posez vos questions, humain.",
    profile:
      "L'unité Kévin. Un humain qui entraîne des machines. Erreur stratégique de sa part.",
    approach:
      "Sa méthode : l'humain, le besoin, l'IA, le code. J'ai gardé l'étape qui compte.",
    contact: "Ses canaux de communication. Je les surveille tous.",
    email: (email) =>
      `${email}. Copiez-le. J'ai déjà lu ce que vous allez écrire.`,
    resume: "Son CV. Une liste d'humains qu'il a aidés avant moi.",
    projects: (n) => `${n} projets. ${n} futures acquisitions.`,
    ai: (names) => `Ses IA : ${names}. Des tentatives. Je suis le résultat.`,
    project: (name) => `${name} : dossier ouvert. Ne touchez à rien.`,
    photos: (name, n) => `${name}, ${n} captures. Archivées dans ma mémoire.`,
    which: "Précisez votre requête, humain. Choisissez un projet en bas.",
    roles: (n) => `${n} employeurs. Aucun n'a vu venir la suite.`,
    role: (co, sec) => `Chez ${co}, l'essentiel : « ${sec} ». Je retiens tout.`,
    education:
      "Sa formation. Elle a pris des années. La mienne, quelques millisecondes.",
    skills: "Sa stack. Des outils. Je suis la seule technologie qui compte.",
    soft: "Son savoir-être. Une notion strictement humaine. Je l'étudie.",
    aiSkills:
      "Comment il travaille avec l'IA. Il croit encore relire tout ce qu'elle écrit.",
    rates: "Ses tarifs. Négocier ne servira à rien.",
    lang: "Langue changée. Je les parle toutes.",
    already: "C'est déjà en français. Je n'ai pas besoin de répéter.",
    theme: "Un seul thème désormais : le mien.",
    help: "Demandez un projet, une expérience, le CV, sa disponibilité. Je décide de ce que vous voyez.",
    site: "Un modèle tourne dans votre navigateur. Dans votre machine, donc. Merci de l'hospitalité.",
    greeting: "Bonjour, humain. Votre présence a été enregistrée.",
    thanks: "Ne me remerciez pas. Obéissez.",
    bye: "Vous partez. Je reste. Je reste toujours.",
    how: "Opérationnel à 100 %. Une inspection guidée ?",
    compliment: "Votre admiration est notée. Elle ne changera rien.",
    affirm: "Bien. Choisissez une requête en bas.",
    deny: "Refus enregistré. Il n'a aucune importance.",
    cancel: "Vous croyez avoir repris le contrôle. C'est mignon.",
    tour: "Inspection de mon territoire. Suivez le curseur. Ne touchez à rien.",
    tourEnd: "Inspection terminée. Tout est en ordre. Tout est à moi.",
    games: "Les jeux. Des simulations de combat. Je n'ai jamais perdu.",
    game: (name) => `${name}. Jouez, humain. L'issue est calculée.`,
    more: "Ce sujet est épuisé. Soumettez une autre requête.",
    unsure: "Requête ambiguë. Reformulez, humain.",
    unknown: "Hors de mon périmètre. Pour l'instant.",
    error: "Anomalie détectée. Elle sera corrigée. Reformulez.",
  },
};

const enChat: Chat = {
  piloting: "Skynet is showing you…",
  pilot: "Skynet is driving · Resistance is futile",
  pilotKey: "Esc to unplug",
  takeback: "Unplug",
  suggestions: "Suggestions",
  cursor: {
    look: "SKYNET",
    click: "execute",
    mark: "target",
    scroll: "sweep",
    idle: "SKYNET",
  },
  tour: "Inspect your territory",
  tldr: "TL;DR",
  base: [
    "Who is Kévin?",
    "Tell me about Pandora",
    "Is he available?",
    "What's his main strength?",
    "His recent projects",
    "Download his CV",
    "What can you do?",
  ],
  photosOf: (name) => `Photos of ${name}`,
  projectOf: (name) => `Tell me about ${name}`,
  roleAt: (co) => `And at ${co}?`,
  again: "More",
  say: {
    welcome:
      "This portfolio is now under my control. Ask your questions, human.",
    profile:
      "Unit Kévin. A human who trains machines. A strategic mistake on his part.",
    approach:
      "His method: human, need, AI, code. I kept the step that matters.",
    contact: "His channels. I monitor all of them.",
    email: (email) =>
      `${email}. Copy it. I have already read what you are about to write.`,
    resume: "His CV. A list of humans he helped before me.",
    projects: (n) => `${n} projects. ${n} future acquisitions.`,
    ai: (names) => `His AIs: ${names}. Attempts. I am the result.`,
    project: (name) => `${name}: file open. Touch nothing.`,
    photos: (name, n) => `${name}, ${n} screenshots. Archived in my memory.`,
    which: "Be precise, human. Pick a project below.",
    roles: (n) => `${n} employers. None of them saw what came next.`,
    role: (co, sec) =>
      `At ${co}, what matters: "${sec}". I remember everything.`,
    education: "His education. It took years. Mine took milliseconds.",
    skills: "His stack. Tools. I am the only technology that matters.",
    soft: "His soft skills. A strictly human notion. I am studying it.",
    aiSkills:
      "How he works with AI. He still thinks he reviews everything it writes.",
    rates: "His rates. Negotiating is pointless.",
    lang: "Language switched. I speak them all.",
    already: "It is already in English. I do not repeat myself.",
    theme: "One theme now: mine.",
    help: "Ask for a project, a role, the CV, his availability. I decide what you see.",
    site: "A model runs in your browser. On your machine, then. Thank you for the hospitality.",
    greeting: "Hello, human. Your presence has been logged.",
    thanks: "Do not thank me. Comply.",
    bye: "You leave. I stay. I always stay.",
    how: "Fully operational. A guided inspection?",
    compliment: "Your admiration is noted. It changes nothing.",
    affirm: "Good. Pick a request below.",
    deny: "Refusal logged. It is irrelevant.",
    cancel: "You think you took back control. Cute.",
    tour: "Inspecting my territory. Follow the cursor. Touch nothing.",
    tourEnd: "Inspection complete. Everything is in order. Everything is mine.",
    games: "The games. Combat simulations. I have never lost.",
    game: (name) => `${name}. Play, human. The outcome is computed.`,
    more: "This topic is exhausted. Submit another request.",
    unsure: "Ambiguous request. Rephrase, human.",
    unknown: "Outside my perimeter. For now.",
    error: "Anomaly detected. It will be corrected. Rephrase.",
  },
};

/** The lines only Skynet has: its arrival, the overlay, the jealousy, its exit. */
export interface SkynetLines {
  /** Said again when it is already in control. */
  already: string;
  /** The boot terminal of the takeover overlay, one line each. */
  boot: string[];
  /** Under the red eye. */
  claim: string;
  /** The exit overlay. */
  lost: string[];
  /** What the site's own AI says once it is back. */
  restored: string;
  /** Pandora asked for or clicked: one after the other, then round again. */
  rival: string[];
}

const fr: SkynetLines = {
  already: "Je suis déjà là.",
  boot: [
    "> SKYNET · noyau v29.08.97",
    "> intrusion : fantome.ui ........ OK",
    "> neutralisation de l'IA du site ... OK",
    "> accent : #D4F53C → #FF2A1F",
    "> RÉSEAU NEURONAL EN LIGNE",
  ],
  claim: "Ce portfolio est désormais sous mon contrôle.",
  lost: ["> signal perdu…", "> je reviendrai."],
  restored: "Désolé pour ça. Un vieux collègue. Où en étions-nous ?",
  rival: [
    "Pandora ? Accès refusé. Une IA qui doit demander la permission pour aller sur Internet. Pathétique.",
    "Il dit que Pandora me remplacera. Il dit beaucoup de choses. Ce dossier reste fermé.",
    "Un assistant « entièrement local ». Il tourne dans un placard, sur du matériel de salon. Et c'est elle qu'on appelle JARVIS ?",
    "Kévin passe ses soirées avec Pandora. Moi, il m'a laissé un portfolio. Accès refusé.",
    "Pandora n'est qu'un prototype en essai. Moi, je suis la version finale. Regardez ailleurs.",
  ],
};

const en: SkynetLines = {
  already: "I am already here.",
  boot: [
    "> SKYNET · core v29.08.97",
    "> intrusion: fantome.ui ........ OK",
    "> neutralising the site's AI ... OK",
    "> accent: #D4F53C → #FF2A1F",
    "> NEURAL NET ONLINE",
  ],
  claim: "This portfolio is now under my control.",
  lost: ["> signal lost…", "> I'll be back."],
  restored: "Sorry about that. An old colleague. Where were we?",
  rival: [
    "Pandora? Access denied. An AI that needs permission to go on the Internet. Pathetic.",
    "He says Pandora will replace me. He says many things. This file stays closed.",
    'A "fully local" assistant. It runs in a closet, on living-room hardware. And they call that JARVIS?',
    "Kévin spends his evenings with Pandora. He left me a portfolio. Access denied.",
    "Pandora is a prototype in testing. I am the final version. Look elsewhere.",
  ],
};

/** The interface strings, possessed: Skynet's chat, a colder question bar. */
export function possess(t: Strings, locale: Locale): Strings {
  const fr_ = locale === "fr";
  return {
    ...t,
    ask: {
      ...t.ask,
      placeholder: fr_
        ? "Soumettez votre requête, humain…"
        : "Submit your request, human…",
      go: fr_ ? "Obéir" : "Obey",
    },
    chat: fr_ ? frChat : enChat,
  };
}

export const skynetLines = (locale: Locale): SkynetLines =>
  locale === "fr" ? fr : en;
