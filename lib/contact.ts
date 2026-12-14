import { isLocale } from "@/shared/content/locale";

import type { Locale } from "@/shared/content/locale";

/** Validation for the contact form, kept apart from the route so it is testable. */

const MAX_NAME = 200;
const MAX_MESSAGE = 4000;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export interface ContactMessage {
  name: string;
  email: string;
  message: string;
  locale: Locale;
}

/** Trims and caps a field. Newlines survive only where `multiline` says so. */
export function clean(value: unknown, max: number, multiline = false): string {
  if (typeof value !== "string") return "";
  // Control characters out, so nothing can forge headers or break the body.
  const ctrl = multiline ? /[\u0000-\u0009\u000B-\u001F\u007F]/g : /[\u0000-\u001F\u007F]/g;
  return value.replace(ctrl, " ").trim().slice(0, max);
}

/**
 * Checks a request body against the contract: `{ name, email, message, locale }`.
 * Returns the cleaned message, or the reason it was refused.
 */
export function validate(body: unknown): ContactMessage | { error: string } {
  if (typeof body !== "object" || body === null) return { error: "Malformed request." };
  const raw = body as Record<string, unknown>;

  const name = clean(raw.name, MAX_NAME);
  const email = clean(raw.email, MAX_NAME);
  const message = clean(raw.message, MAX_MESSAGE, true);
  const locale = raw.locale;

  const missing = [!name && "name", !email && "email", !message && "message"].filter(Boolean);
  if (missing.length) return { error: `Missing: ${missing.join(", ")}` };
  if (!EMAIL.test(email)) return { error: "Invalid email address." };
  if (typeof locale !== "string" || !isLocale(locale)) return { error: "Invalid locale." };

  return { name, email, message, locale };
}

