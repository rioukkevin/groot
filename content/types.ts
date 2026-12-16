/**
 * The shape of everything the site says about Kévin, one object per locale.
 *
 * The data lives beside this file as `site.<locale>.json`, exported once from
 * the former CMS and edited by hand from now on. French and English share the
 * same keys and the same order, so a key found in one locale exists in the
 * other.
 */

export interface Link {
  label: string;
  /** Null when the thing exists but has no public address yet. */
  url: string | null;
}

export interface Project {
  key: string;
  name: string;
  /** The project's own colour (hex, from its brand), for its dot in a role's chips; the same in every locale. */
  color: string;
  stack: string[];
  /** A year, or "—" when undated. */
  year: string;
  status: string;
  links: Link[];
  /** One-line summary. */
  what: string;
  paragraphs: string[];
  bullets: string[];
  /** Gallery media, in order: images, or an .mp4 with its poster beside it (`<name>.poster.jpg`). The first is the thumbnail. */
  images: string[];
}

export interface RoleSection {
  /** "Périmètre", "Livré"…; null for an unlabelled paragraph. */
  label: string | null;
  text: string;
  items?: string[];
}

export interface Role {
  key: string;
  title: string;
  company: string;
  when: string;
  where: string;
  /** Keys of the projects built in this role; the project → role link is derived (`roleOfProject`). */
  projects?: string[];
  /** Technologies used in this role, as grey pills like a project's `stack`; edited by hand, the same in every locale. */
  technologies: string[];
  /** More projects were built here than can be shown: a "+ many more I can't share" pill follows the chips. */
  confidential?: boolean;
  sections: RoleSection[];
}

export interface Study {
  when: string;
  what: string;
  where: string;
}

export interface Group {
  group: string;
  items: string[];
}

export interface MethodStage {
  /** Humain / Besoin / IA / Développement. */
  word: string;
  h: string;
  p: string;
  /** Real examples: a project key, a role key, or every project (a tag that opens the first one). */
  ex: ({ project: string } | { role: string } | { all: true })[];
}

export interface Method {
  title: string;
  lede: string;
  stages: MethodStage[];
  back: string;
}

export interface Profile {
  name: string;
  tagline: string;
  location: string;
  availability: string;
  /** Markdown blocks. `now` is a diff block; `rates` is shown only when asked. */
  sections_md: { about: string; now: string; rates: string; contact: string };
}

export interface SiteContent {
  locale: "fr" | "en";
  profile: Profile;
  method: Method;
  projects: Project[];
  roles: Role[];
  /** What Kévin did alongside his roles (teaching, volunteering…), one sentence each, shown under the experience. */
  extras: string[];
  education: Study[];
  stack: Group[];
  softSkills: Group[];
  /** How Kévin works with AI, one line per kind (cloud, open weight, embedded): its own table, next to the stack. */
  aiSkills: Group[];
  resume_txt: string;
  portrait: string;
  cv: { fr: string; en: string };
}
