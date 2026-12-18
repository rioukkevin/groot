import type { Budget, Field, Kind, Problem, Project, Timing, WorkMode } from "@/lib/contact";
import type { Locale } from "@/shared/content/locale";

/** The contact form's words, fr/en. The choices themselves are keys from `lib/contact.ts`. */

type Options<K extends string> = Record<K, string>;

const fr = {
  title: "Écrire à Kévin",
  lead: "Quelques choix pour cadrer, puis un mot. Tout est facultatif sauf l'objet, le nom, l'email et le message.",
  groups: {
    kind: "Objet",
    project: { cdi: "Le poste", freelance: "Le projet" },
    workMode: "Rythme",
    budget: "Budget",
    timing: { cdi: "Prise de poste", freelance: "Démarrage" },
    you: "Vous",
    message: "Message",
  },
  several: "plusieurs choix possibles",
  kind: {
    cdi: "Offre de CDI",
    freelance: "Mission freelance",
    question: "Une question",
    other: "Autre chose",
    dev: "Je suis développeur",
  } satisfies Options<Kind>,
  kindHint: {
    cdi: "Un poste en CDI : précisez le rôle, le rythme et la date.",
    freelance: "Une mission : le type de projet, le budget, le calendrier.",
    question: "Sur un projet, la méthode, un outil : posez-la simplement.",
    other: "Tout le reste, sans case à cocher.",
    dev: "Entre devs : ta stack, ton projet, ou ce que tu changerais dans ce site.",
  } satisfies Options<Kind>,
  project: {
    web: "Application web",
    mobile: "Application mobile",
    architecture: "Architecture & conseil",
    lead: "Lead / management",
    other: "Autre",
  } satisfies Options<Project>,
  workMode: { onsite: "Sur site", hybrid: "Hybride", remote: "Télétravail" } satisfies Options<WorkMode>,
  budget: {
    lt6k: "Moins de 6 k€",
    "6-15k": "6 à 15 k€",
    "15-40k": "15 à 40 k€",
    gt40k: "40 k€ et plus",
    unsure: "Pas encore sûr",
  } satisfies Options<Budget>,
  timing: {
    asap: "Dès que possible",
    "1-2m": "Dans 1 à 2 mois",
    "3-6m": "Dans 3 à 6 mois",
    flexible: "Flexible",
  } satisfies Options<Timing>,
  name: "Nom",
  email: "Email",
  company: "Entreprise",
  optional: "facultatif",
  message: "Message",
  placeholder: {
    cdi: "Le poste, l'équipe, la stack, le contexte…",
    freelance: "Ce que vous construisez, et ce qui bloque…",
    question: "Votre question…",
    other: "Votre message…",
    dev: "Ce que tu construis, ce que tu as trouvé dans le code…",
  } satisfies Options<Kind>,
  /** The first line of the message when the form was opened from the console's link. */
  devCode: (code: string) => `Code console : ${code}\n\n`,
  recap: "Votre sélection",
  send: "Envoyer",
  sending: "Envoi en cours…",
  sentTitle: "Message envoyé.",
  sentBody: (email: string) => `Kévin vous répondra à ${email}.`,
  again: "Écrire un autre message",
  invalid: "Quelques champs sont à revoir.",
  problem: {
    missing: "À remplir.",
    invalid: "Ce n'est pas une valeur acceptée.",
    kindMissing: "Choisissez un objet.",
    emailInvalid: "Cette adresse ne ressemble pas à un email.",
  },
  tooMany: "Trop de messages d'un coup. Réessayez dans une minute.",
  error: "Le message n'est pas parti. Réessayez, ou écrivez directement à",
};

export type ContactStrings = typeof fr;

const en: ContactStrings = {
  title: "Write to Kévin",
  lead: "A few choices to frame it, then a note. Everything is optional except the subject, your name, your email and the message.",
  groups: {
    kind: "Subject",
    project: { cdi: "The role", freelance: "The project" },
    workMode: "Work mode",
    budget: "Budget",
    timing: { cdi: "Start date", freelance: "Start" },
    you: "You",
    message: "Message",
  },
  several: "pick as many as fit",
  kind: {
    cdi: "Permanent role (CDI)",
    freelance: "Freelance mission",
    question: "A question",
    other: "Something else",
    dev: "I'm a developer",
  },
  kindHint: {
    cdi: "A permanent role: say what it is, where, and when.",
    freelance: "A mission: the kind of project, the budget, the timing.",
    question: "About a project, the approach, a tool: just ask.",
    other: "Everything else, no boxes to tick.",
    dev: "Dev to dev: your stack, your project, or what you would change on this site.",
  },
  project: {
    web: "Web application",
    mobile: "Mobile app",
    architecture: "Architecture & consulting",
    lead: "Lead / management",
    other: "Other",
  },
  workMode: { onsite: "On site", hybrid: "Hybrid", remote: "Remote" },
  budget: {
    lt6k: "Under €6K",
    "6-15k": "€6K to €15K",
    "15-40k": "€15K to €40K",
    gt40k: "€40K and up",
    unsure: "Not sure yet",
  },
  timing: {
    asap: "As soon as possible",
    "1-2m": "In 1 to 2 months",
    "3-6m": "In 3 to 6 months",
    flexible: "Flexible",
  },
  name: "Name",
  email: "Email",
  company: "Company",
  optional: "optional",
  message: "Message",
  placeholder: {
    cdi: "The role, the team, the stack, the context…",
    freelance: "What you are building, and what is in the way…",
    question: "Your question…",
    other: "Your message…",
    dev: "What you are building, what you found in the code…",
  },
  devCode: (code: string) => `Console code: ${code}\n\n`,
  recap: "Your selection",
  send: "Send",
  sending: "Sending…",
  sentTitle: "Message sent.",
  sentBody: (email: string) => `Kévin will reply to ${email}.`,
  again: "Write another message",
  invalid: "A few fields need another look.",
  problem: {
    missing: "Required.",
    invalid: "That value is not accepted.",
    kindMissing: "Pick a subject.",
    emailInvalid: "That does not look like an email address.",
  },
  tooMany: "Too many messages at once. Try again in a minute.",
  error: "The message did not go through. Try again, or write directly to",
};

export const contactStrings = (locale: Locale): ContactStrings => (locale === "fr" ? fr : en);

/** The message under a field, for a problem `check()` found. */
export function problemText(t: ContactStrings, field: Field, problem: Problem): string {
  if (field === "kind" && problem === "missing") return t.problem.kindMissing;
  if (field === "email" && problem === "invalid") return t.problem.emailInvalid;
  return t.problem[problem];
}
