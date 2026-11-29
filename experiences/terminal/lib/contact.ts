/**
 * The contact wizard, as data. Steps are declarative so the renderer, the key
 * handling and the email body all read the same definition — adding a question
 * means adding one entry here.
 */

/** One card in a choice grid: a sigil, a title, and a muted second line. */
export interface ChoiceOption {
  /** Stored and emailed; the card title plus its hint when there is one. */
  value: string;
  label: string;
  hint?: string;
  icon: string;
  /** Overrides the sigil colour — used for theme swatches and waveforms. */
  iconColor?: string;
  /** Backs the sigil, so a theme swatch previews its ground as well as its ink. */
  iconBg?: string;
}

export type ContactStep =
  | {
      key: ContactKey;
      group: string;
      kind: "choice";
      question: string;
      options: readonly ChoiceOption[];
      /** Cards per row, so arrow navigation and layout agree. */
      perRow: number;
    }
  | {
      key: ContactKey;
      group: string;
      kind: "text";
      question: string;
      label: string;
      required: boolean;
      /** Returns an error message, or null when the value is acceptable. */
      validate?: (value: string) => string | null;
    };

export type ContactKey =
  | "project"
  | "budget"
  | "timeline"
  | "name"
  | "email"
  | "company"
  | "details";

export type ContactAnswers = Partial<Record<ContactKey, string>>;

const MAX = 4000;

/** Deliberately permissive: reject what is obviously not an address, no more. */
function validateEmail(v: string): string | null {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "that doesn't look like an email address";
  if (v.length > 200) return "that address is too long";
  return null;
}

export const CONTACT_STEPS: readonly ContactStep[] = [
  {
    key: "project",
    group: "Project",
    kind: "choice",
    question: "What kind of project do you have in mind?",
    perRow: 3,
    options: [
      { value: "Permanent role (CDI)", label: "Permanent role", hint: "CDI · joining your team", icon: "∞" },
      { value: "Web application", label: "Web application", hint: "fullstack, front to deploy", icon: "</>" },
      { value: "Mobile application", label: "Mobile app", hint: "React Native · Expo", icon: "[·]" },
      { value: "Architecture & consulting", label: "Architecture", hint: "consulting · direction", icon: "◈" },
      { value: "Team lead / management", label: "Team lead", hint: "leading a team or project", icon: "▲" },
      { value: "Something else", label: "Something else", hint: "tell me below", icon: "*" },
    ],
  },
  {
    key: "budget",
    group: "Budget",
    kind: "choice",
    question: "What budget range are you working with?",
    perRow: 3,
    options: [
      { value: "Under €6K", label: "Under €6K", hint: "around 10 days", icon: "▪" },
      { value: "€6K – €15K", label: "€6K – €15K", hint: "around a month", icon: "▪▪" },
      { value: "€15K – €40K", label: "€15K – €40K", hint: "two to three months", icon: "▪▪▪" },
      { value: "€40K+", label: "€40K+", hint: "a longer engagement", icon: "▪▪▪▪" },
      { value: "Not sure yet", label: "Not sure yet", hint: "we can scope it together", icon: "?" },
    ],
  },
  {
    key: "timeline",
    group: "Timeline",
    kind: "choice",
    question: "When do you need it?",
    perRow: 2,
    options: [
      { value: "As soon as possible", label: "As soon as possible", hint: "free from mid-September", icon: "⚡" },
      { value: "1–2 months", label: "1–2 months", hint: "starting soon", icon: "▶" },
      { value: "3–6 months", label: "3–6 months", hint: "planning ahead", icon: "▷" },
      { value: "Flexible", label: "Flexible", hint: "no fixed date", icon: "~" },
    ],
  },
  {
    key: "name",
    group: "Details",
    kind: "text",
    question: "Who am I talking to?",
    label: "name",
    required: true,
    validate: (v) => (v.length > 120 ? "that name is too long" : null),
  },
  {
    key: "email",
    group: "Details",
    kind: "text",
    question: "Where should I reply?",
    label: "email",
    required: true,
    validate: validateEmail,
  },
  {
    key: "company",
    group: "Details",
    kind: "text",
    question: "Company, if there is one.",
    label: "company",
    required: false,
    validate: (v) => (v.length > 120 ? "that is too long" : null),
  },
  {
    key: "details",
    group: "Details",
    kind: "text",
    question: "Tell me about it — what are you building, and what is in the way?",
    label: "details",
    required: true,
    validate: (v) =>
      v.length < 10
        ? "a sentence or two, so I can give you a useful answer"
        : v.length > MAX
          ? "that is longer than I can send — trim it a little"
          : null,
  },
] as const;

/** Stepper groups, in order, de-duplicated. */
export const CONTACT_GROUPS: readonly string[] = [
  ...new Set(CONTACT_STEPS.map((s) => s.group)),
];

export interface ContactState {
  /** Index into CONTACT_STEPS, or CONTACT_STEPS.length for the review step. */
  step: number;
  answers: ContactAnswers;
  /** Cursor within the current choice step. */
  choice: number;
  status: "editing" | "sending" | "sent" | "error";
  error: string | null;
}

export const initialContact = (): ContactState => ({
  step: 0,
  answers: {},
  choice: 0,
  status: "editing",
  error: null,
});

export const isReview = (s: ContactState) => s.step >= CONTACT_STEPS.length;

export const currentStep = (s: ContactState): ContactStep | null =>
  isReview(s) ? null : CONTACT_STEPS[s.step];

/** Every answered step, in order, for the selections panel and the email. */
export function summary(
  answers: ContactAnswers,
  steps: readonly ContactStep[] = CONTACT_STEPS,
): ReadonlyArray<readonly [string, string]> {
  return steps.filter((s) => answers[s.key]).map(
    (s) => [s.kind === "choice" ? s.group : s.label, answers[s.key] as string] as const,
  );
}

export function missingRequired(answers: ContactAnswers): ContactKey[] {
  return CONTACT_STEPS.filter((s) => {
    const required = s.kind === "choice" || s.required;
    return required && !answers[s.key]?.trim();
  }).map((s) => s.key);
}

/**
 * Overlays the CMS copy onto the step definitions.
 *
 * The shape stays in code — keys, kinds, whether a field is required, and the
 * validators — because those are logic and the server validates against them
 * too; trusting the CMS for that would put validation behind an editor. Only
 * the words come from the CMS: the group, the question, the field label, and
 * each option's label and hint. Option *values* stay in code as well, so a
 * translated label never changes what gets emailed; a CMS option whose value
 * the code does not know is ignored.
 */
export function localizeSteps(
  cms: {
    key: string;
    group: string;
    question: string;
    label: string;
    options: { value: string; label: string; hint: string }[];
  }[],
): readonly ContactStep[] {
  if (!cms.length) return CONTACT_STEPS;
  const byKey = new Map(cms.map((c) => [c.key, c]));

  return CONTACT_STEPS.map((step) => {
    const t = byKey.get(step.key);
    if (!t) return step;
    const base = {
      ...step,
      group: t.group || step.group,
      question: t.question || step.question,
    };
    if (base.kind === "text") {
      return { ...base, label: t.label || base.label };
    }
    return {
      ...base,
      // Matched by value, not position: an option added or reordered on
      // either side must never put one option's words on another's value.
      options: base.options.map((o) => {
        const to = t.options.find((x) => x.value === o.value);
        return to
          ? { ...o, label: to.label || o.label, hint: to.hint || o.hint }
          : o;
      }),
    };
  });
}

/** Group names, from whichever step list is in play. */
export const groupsOf = (steps: readonly ContactStep[]): string[] => [
  ...new Set(steps.map((s) => s.group)),
];
