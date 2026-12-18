import type { Locale } from "@/shared/content/locale";

/**
 * The developer easter egg's code: the browser console prints a link carrying
 * it (DevNote.tsx), and the contact form, opened with it, offers a hidden
 * "I'm a developer" subject with the code already in the message.
 */
export const DEV_CODE = "CONSOLE-42";

/** The contact form's id: the console's link lands on the form itself, not the top of the section. */
export const DEV_ANCHOR = "write";

/** The query parameter that carries the code. */
export const DEV_PARAM = "dev";

const CODE = /^[A-Z0-9][A-Z0-9-]{0,23}$/;

/** The code in a query string (`?dev=console-42` → "CONSOLE-42"), or null when absent or malformed. */
export function parseDevCode(search: string): string | null {
  const raw = new URLSearchParams(search).get(DEV_PARAM)?.trim().toUpperCase();
  return raw && CODE.test(raw) ? raw : null;
}

/** The link the console prints: the locale's page, the code, the contact form. */
export function devLink(origin: string, locale: Locale, code = DEV_CODE): string {
  const url = new URL(`/${locale}`, origin);
  url.searchParams.set(DEV_PARAM, code);
  url.hash = DEV_ANCHOR;
  return url.href;
}
