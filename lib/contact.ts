import { isLocale } from "@/shared/content/locale";

import type { Locale } from "@/shared/content/locale";

/**
 * The contact form's contract, kept apart from the route so it is testable and
 * so the form and the server read the same choices. Option values are
 * language-neutral keys; the form translates them, the email names them in
 * English (EMAIL_LABELS).
 */

const MAX_NAME = 200;
const MAX_MESSAGE = 4000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** What the visitor writes about, as the form offers it to everyone. Decides which other choices apply. */
export const VISIBLE_KINDS = ["cdi", "freelance", "question", "other"] as const;
/**
 * Every subject the server accepts: the visible ones, plus `dev`, offered only
 * to visitors who followed the browser console's link (fantome/devnote). No
 * other choice applies to it.
 */
export const KINDS = [...VISIBLE_KINDS, "dev"] as const;
/** The kind of work (master's "project" step): a role for a CDI, a project for a mission. Several allowed. */
export const PROJECTS = ["web", "mobile", "architecture", "lead", "other"] as const;
/** Where a permanent role is based. */
export const WORK_MODES = ["onsite", "hybrid", "remote"] as const;
/** The client's budget for a mission (master's tiers). */
export const BUDGETS = ["lt6k", "6-15k", "15-40k", "gt40k", "unsure"] as const;
/** When it starts. */
export const TIMINGS = ["asap", "1-2m", "3-6m", "flexible"] as const;

export type Kind = (typeof KINDS)[number];
export type Project = (typeof PROJECTS)[number];
export type WorkMode = (typeof WORK_MODES)[number];
export type Budget = (typeof BUDGETS)[number];
export type Timing = (typeof TIMINGS)[number];

/** The optional choices, and the kinds they apply to. Anything else is dropped. */
export const CHOICES = {
  project: { options: PROJECTS, multiple: true, kinds: ["cdi", "freelance"] },
  workMode: { options: WORK_MODES, multiple: false, kinds: ["cdi"] },
  budget: { options: BUDGETS, multiple: false, kinds: ["freelance"] },
  timing: { options: TIMINGS, multiple: false, kinds: ["cdi", "freelance"] },
} as const satisfies Record<string, { options: readonly string[]; multiple: boolean; kinds: readonly Kind[] }>;

export type Choice = keyof typeof CHOICES;

export const applies = (choice: Choice, kind: Kind | null | undefined): boolean =>
  kind != null && (CHOICES[choice].kinds as readonly Kind[]).includes(kind);

export interface ContactMessage {
  kind: Kind;
  name: string;
  email: string;
  company: string;
  message: string;
  locale: Locale;
  project: Project[];
  workMode: WorkMode | null;
  budget: Budget | null;
  timing: Timing | null;
}

/** Trims and caps a field. Newlines survive only where `multiline` says so. */
export function clean(value: unknown, max: number, multiline = false): string {
  if (typeof value !== "string") return "";
  // Control characters out, so nothing can forge headers or break the body.
  const ctrl = multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return value.replace(ctrl, " ").trim().slice(0, max);
}

/** Field-level problems, so the form can point at each field and the server can refuse. */
export type Field = "kind" | "name" | "email" | "message" | "locale" | Choice;
export type Problem = "missing" | "invalid";

const isOneOf = <T extends string>(options: readonly T[], v: unknown): v is T =>
  typeof v === "string" && (options as readonly string[]).includes(v);

/**
 * Checks a request body against the contract. Returns the cleaned message, or
 * every problem found. A choice that does not apply to the kind is dropped,
 * not refused: the form only sends what it shows, and stale state is harmless.
 */
export function check(body: unknown): { message: ContactMessage } | { problems: Partial<Record<Field, Problem>> } {
  const raw = typeof body === "object" && body !== null ? (body as Record<string, unknown>) : {};
  const problems: Partial<Record<Field, Problem>> = {};

  const kind = raw.kind;
  if (kind === undefined || kind === "") problems.kind = "missing";
  else if (!isOneOf(KINDS, kind)) problems.kind = "invalid";

  const name = clean(raw.name, MAX_NAME);
  const email = clean(raw.email, MAX_NAME);
  const company = clean(raw.company, MAX_NAME);
  const message = clean(raw.message, MAX_MESSAGE, true);
  if (!name) problems.name = "missing";
  if (!email) problems.email = "missing";
  else if (!EMAIL.test(email)) problems.email = "invalid";
  if (!message) problems.message = "missing";
  if (typeof raw.locale !== "string" || !isLocale(raw.locale)) problems.locale = "invalid";

  const project = raw.project ?? [];
  if (!Array.isArray(project) || !project.every((p) => isOneOf(PROJECTS, p))) problems.project = "invalid";
  for (const c of ["workMode", "budget", "timing"] as const) {
    const v = raw[c];
    if (v != null && v !== "" && !isOneOf(CHOICES[c].options, v)) problems[c] = "invalid";
  }

  if (Object.keys(problems).length) return { problems };

  const k = kind as Kind;
  const pick = <T>(c: Choice, v: T | null): T | null => (applies(c, k) && v ? v : null);
  return {
    message: {
      kind: k,
      name,
      email,
      company,
      message,
      locale: raw.locale as Locale,
      project: applies("project", k) ? [...new Set(project as Project[])] : [],
      workMode: pick("workMode", (raw.workMode as WorkMode) || null),
      budget: pick("budget", (raw.budget as Budget) || null),
      timing: pick("timing", (raw.timing as Timing) || null),
    },
  };
}

/**
 * The server's verdict: the cleaned message, or one readable reason. Missing
 * fields first (all of them), then the first invalid one.
 */
export function validate(body: unknown): ContactMessage | { error: string } {
  if (typeof body !== "object" || body === null) return { error: "Malformed request." };
  const res = check(body);
  if ("message" in res) return res.message;
  const entries = Object.entries(res.problems) as [Field, Problem][];
  const missing = entries.filter(([, p]) => p === "missing").map(([f]) => f);
  if (missing.length) return { error: `Missing: ${missing.join(", ")}` };
  const [field] = entries[0];
  if (field === "email") return { error: "Invalid email address." };
  return { error: `Invalid ${field}.` };
}

/** English names for the email, keyed like the choices. */
export const EMAIL_LABELS = {
  kind: {
    cdi: "Permanent role (CDI)",
    freelance: "Freelance mission",
    question: "Question",
    other: "Something else",
    dev: "Developer (console easter egg)",
  },
  project: { web: "Web application", mobile: "Mobile app", architecture: "Architecture & consulting", lead: "Team lead", other: "Something else" },
  workMode: { onsite: "On site", hybrid: "Hybrid", remote: "Remote" },
  budget: { lt6k: "Under 6K EUR", "6-15k": "6K to 15K EUR", "15-40k": "15K to 40K EUR", gt40k: "40K+ EUR", unsure: "Not sure yet" },
  timing: { asap: "As soon as possible", "1-2m": "In 1 to 2 months", "3-6m": "In 3 to 6 months", flexible: "Flexible" },
} as const satisfies {
  kind: Record<Kind, string>;
  project: Record<Project, string>;
  workMode: Record<WorkMode, string>;
  budget: Record<Budget, string>;
  timing: Record<Timing, string>;
};

/** The mail Kévin receives: the choices as a short header, then the message. */
export function composeEmail(m: ContactMessage): { subject: string; text: string } {
  const kind = EMAIL_LABELS.kind[m.kind];
  const rows: [string, string][] = [
    ["Subject", kind],
    ["Work", m.project.map((p) => EMAIL_LABELS.project[p]).join(", ")],
    ["Work mode", m.workMode ? EMAIL_LABELS.workMode[m.workMode] : ""],
    ["Budget", m.budget ? EMAIL_LABELS.budget[m.budget] : ""],
    ["Start", m.timing ? EMAIL_LABELS.timing[m.timing] : ""],
    ["Name", m.name],
    ["Company", m.company],
    ["Email", m.email],
    ["Locale", m.locale],
  ];
  const header = rows
    .filter(([, v]) => v)
    .map(([k, v]) => `${k.padEnd(10)} ${v}`)
    .join("\n");
  const who = m.company ? `${m.name} (${m.company})` : m.name;
  return {
    subject: `Portfolio · ${kind} · ${who}`,
    text: `${header}\n\n${m.message}\n\n--\nSent from the portfolio.`,
  };
}
