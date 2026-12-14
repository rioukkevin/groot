/** Section ids, in page order; the same in both locales, so the hash survives a language switch. */
export const SECTIONS = ["profile", "method", "roles", "projects", "stack", "games", "contact"] as const;
export type SectionId = (typeof SECTIONS)[number];
