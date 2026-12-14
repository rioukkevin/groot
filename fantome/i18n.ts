import type { Locale } from "@/shared/content/locale";

/**
 * Interface strings, fr/en. Only the words of the interface live here: what the
 * site says about Kévin comes from `@/content`. Chat strings arrive in phase 2.
 */
const fr = {
  nav: {
    label: "Sections",
    profile: "Profil",
    method: "Méthode",
    roles: "Expériences",
    projects: "Projets",
    stack: "Stack",
    contact: "Contact",
  },
  lang: { label: "Langue / Language", current: "FR", other: "EN" },
  h: {
    roles: "Expériences",
    education: "Formation",
    projects: "Projets",
    stack: "Stack",
    soft: "Savoir-être",
    contact: "Contact",
    cv: "CV",
    rates: "Tarifs",
    write: "Écrire à Kévin",
  },
  howto: {
    lead: "Posez une question en bas de l'écran.",
    rest: " Au lieu de répondre en texte, l'IA prend un second curseur et va chercher la réponse sur la page, sous vos yeux. Tout reste navigable à la main.",
  },
  portraitAlt: "Portrait de Kévin Riou",
  now: "En ce moment",
  seenIn: "vu dans",
  close: "Fermer",
  nextProject: "Projet suivant",
  prevShot: "Capture précédente",
  nextShot: "Capture suivante",
  shot: (name: string, i: number) => `${name}, capture ${i}`,
  gallery: (name: string) => `Galerie : ${name}`,
  cv: { fr: "CV en français", en: "CV in English", pdf: "PDF" },
  copy: "Copier",
  copied: "Copié",
  copyFail: "Sélectionnez le texte",
  form: {
    name: "Nom",
    email: "Email",
    message: "Message",
    send: "Envoyer",
    sending: "Envoi…",
    sent: "Merci, votre message est parti. Kévin vous répondra à l'adresse indiquée.",
    error: "Le message n'est pas parti. Réessayez, ou écrivez directement à",
  },
  loop: ["Humain", "Besoin", "IA", "Dév"],
  ask: { label: "Votre question", placeholder: "Posez une question sur Kévin…", go: "Demander" },
};

export type Strings = typeof fr;

const en: Strings = {
  nav: {
    label: "Sections",
    profile: "Profile",
    method: "Approach",
    roles: "Experience",
    projects: "Projects",
    stack: "Stack",
    contact: "Contact",
  },
  lang: { label: "Language / Langue", current: "EN", other: "FR" },
  h: {
    roles: "Experience",
    education: "Education",
    projects: "Projects",
    stack: "Stack",
    soft: "Soft skills",
    contact: "Contact",
    cv: "Resume",
    rates: "Rates",
    write: "Write to Kévin",
  },
  howto: {
    lead: "Ask a question at the bottom of the screen.",
    rest: " Instead of answering in text, the AI takes a second cursor and finds the answer on the page, in front of you. Everything still works by hand.",
  },
  portraitAlt: "Portrait of Kévin Riou",
  now: "Now",
  seenIn: "seen in",
  close: "Close",
  nextProject: "Next project",
  prevShot: "Previous screenshot",
  nextShot: "Next screenshot",
  shot: (name, i) => `${name}, screenshot ${i}`,
  gallery: (name) => `Gallery: ${name}`,
  cv: { fr: "CV en français", en: "Resume in English", pdf: "PDF" },
  copy: "Copy",
  copied: "Copied",
  copyFail: "Select the text",
  form: {
    name: "Name",
    email: "Email",
    message: "Message",
    send: "Send",
    sending: "Sending…",
    sent: "Thanks, your message is on its way. Kévin will reply to the address you gave.",
    error: "The message didn't go through. Try again, or write directly to",
  },
  loop: ["Human", "Need", "AI", "Dev"],
  ask: { label: "Your question", placeholder: "Ask anything about Kévin…", go: "Ask" },
};

const STRINGS: Record<Locale, Strings> = { fr, en };

export const strings = (locale: Locale): Strings => STRINGS[locale];
