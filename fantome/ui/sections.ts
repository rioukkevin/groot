import type { SiteContent } from "@/content";

/** Section ids, in page order; the same in both locales, so the hash survives a language switch. */
export const SECTIONS = ["profile", "method", "roles", "projects", "stack", "games", "contact"] as const;
export type SectionId = (typeof SECTIONS)[number];

/** The sections whose menu item opens a list of their parts. */
export const PARENTS = ["method", "roles", "projects"] as const;
export type Parent = (typeof PARENTS)[number];
export const isParent = (id: SectionId): id is Parent => (PARENTS as readonly string[]).includes(id);

/** A part of a section in the menu: what it says, the data-target it scrolls to, the project it opens. */
export interface SubLink {
  key: string;
  label: string;
  target: string;
  project?: string;
}
export type SubLinks = Record<Parent, SubLink[]>;

/** The method's stages, the experiences and the projects, from the content. */
export function subLinks(content: SiteContent): SubLinks {
  return {
    method: content.method.stages.map((st, i) => ({ key: String(i), label: st.word, target: `method-stage-${i}` })),
    roles: content.roles.map((r) => ({ key: r.key, label: r.company || r.title, target: `role-${r.key}` })),
    projects: content.projects.map((p) => ({ key: p.key, label: p.name, target: `project-${p.key}`, project: p.key })),
  };
}
