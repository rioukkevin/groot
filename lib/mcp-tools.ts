import {
  contactChannels,
  linkMd,
  looseText,
  nowLines,
  plainText,
  rates,
} from "@/shared/content/derive";

import type { Project, Role, SiteContent } from "@/content";

/**
 * The tools this site exposes to an agent, defined once.
 *
 * The same definitions serve two callers: the HTTP MCP endpoint, for an agent
 * running anywhere, and the in-page WebMCP registration, for an agent running
 * in the browser alongside the user. Defining them once means an agent gets the
 * same answer whichever door it came through.
 *
 * Everything is read-only. A portfolio wants to be asked about; it has nothing
 * an anonymous caller should be able to change.
 */

export interface ToolDef {
  name: string;
  description: string;
  inputSchema: {
    type: "object";
    properties: Record<string, { type: string; description: string }>;
    required?: string[];
  };
  run: (args: Record<string, unknown>, c: SiteContent) => unknown;
}

const str = (v: unknown) => (typeof v === "string" ? v.toLowerCase() : "");
/** Lowercase without diacritics, so a search matches in either spelling. */
const fold = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{Mn}/gu, "");
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const projectSummary = (p: Project) => ({
  key: p.key,
  name: p.name,
  summary: p.what,
  stack: p.stack,
  year: p.year,
  status: p.status,
});

const projectFull = (p: Project) => ({
  ...projectSummary(p),
  links: p.links.map(linkMd),
  paragraphs: p.paragraphs,
  bullets: p.bullets,
  images: p.images,
});

const roleFull = (r: Role) => ({
  key: r.key,
  when: r.when,
  role: r.title,
  company: r.company,
  where: r.where,
  technologies: r.technologies,
  sections: r.sections,
});

/** Every sentence a role says, for search. */
const roleText = (r: Role) => [...r.technologies, ...r.sections.flatMap((s) => [s.label ?? "", s.text, ...(s.items ?? [])])];

export const TOOLS: ToolDef[] = [
  {
    name: "get_profile",
    description:
      "Who Kévin Riou is: name, current role, location, languages, and a short biography.",
    inputSchema: { type: "object", properties: {} },
    run: (_a, c) => ({
      name: c.profile.name,
      title: c.profile.tagline,
      about: plainText(c.profile.sections_md.about),
      location: c.profile.location,
      languages: ["français", "english"],
      availability: c.profile.availability,
      portrait: c.portrait,
    }),
  },
  {
    name: "get_availability",
    description:
      "Whether Kévin is available for work, from when, and what he is working on now.",
    inputSchema: { type: "object", properties: {} },
    run: (_a, c) => ({
      headline: c.profile.availability,
      detail: nowLines(c),
    }),
  },
  {
    name: "list_projects",
    description:
      "Every project, with its stack, year and status. Use get_project for the full write-up of one.",
    inputSchema: { type: "object", properties: {} },
    run: (_a, c) => c.projects.map(projectSummary),
  },
  {
    name: "get_project",
    description: "The full write-up of one project, by its key or name.",
    inputSchema: {
      type: "object",
      properties: {
        key: { type: "string", description: "Project key or name, e.g. britch" },
      },
      required: ["key"],
    },
    run: (a, c) => {
      const q = str(a.key);
      const p =
        c.projects.find((x) => x.key.toLowerCase() === q) ??
        c.projects.find(
          (x) => x.key.toLowerCase().includes(q) || x.name.toLowerCase().includes(q),
        );
      if (!p) return { error: "No such project.", known: c.projects.map((x) => x.key) };
      return projectFull(p);
    },
  },
  {
    name: "list_roles",
    description:
      "Employment and freelance history: each role, when, where, the technologies used, and what it involved.",
    inputSchema: { type: "object", properties: {} },
    run: (_a, c) => c.roles.map(roleFull),
  },
  {
    name: "get_role",
    description: "One role in full, by company key or name: when, where, the technologies used, and what it involved.",
    inputSchema: {
      type: "object",
      properties: {
        key: { type: "string", description: "Role key or company name, e.g. technis" },
      },
      required: ["key"],
    },
    run: (a, c) => {
      const q = str(a.key);
      const r =
        c.roles.find((x) => x.key.toLowerCase() === q) ??
        c.roles.find(
          (x) => x.key.toLowerCase().includes(q) || x.company.toLowerCase().includes(q),
        );
      if (!r) return { error: "No such role.", known: c.roles.map((x) => x.key) };
      return roleFull(r);
    },
  },
  {
    name: "get_skills",
    description:
      "Technical stack, how Kévin works with AI, and soft skills, grouped. Use this before claiming Kévin does or does not know a technology.",
    inputSchema: { type: "object", properties: {} },
    run: (_a, c) => ({
      stack: Object.fromEntries(c.stack.map((g) => [g.group, g.items])),
      ai: Object.fromEntries(c.aiSkills.map((g) => [g.group, g.items])),
      soft: Object.fromEntries(c.softSkills.map((g) => [g.group, g.items])),
      education: c.education,
      alongside: c.extras,
    }),
  },
  {
    name: "get_rates",
    description: "Day rates and how work is priced.",
    inputSchema: { type: "object", properties: {} },
    run: (_a, c) => rates(c),
  },
  {
    name: "get_contact",
    description:
      "How to reach Kévin. Prefer giving the email; the page also has a contact form and both CVs as PDF.",
    inputSchema: { type: "object", properties: {} },
    run: (_a, c) => ({
      channels: contactChannels(c),
      note: looseText(c.profile.sections_md.contact),
      cv: c.cv,
    }),
  },
  {
    name: "search_content",
    description:
      "Free-text search across projects, roles and skills. Use when the question does not map to one of the other tools.",
    inputSchema: {
      type: "object",
      properties: { query: { type: "string", description: "What to look for" } },
      required: ["query"],
    },
    run: (a, c) => {
      const q = fold(str(a.query)).trim();
      if (!q) return { matches: [] };
      // Whole words, accent-blind on both sides: "java" must not match
      // "javascript", and "développeur" must be findable as "developpeur".
      const re = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRe(q)}(?![\\p{L}\\p{N}])`, "iu");
      const hit = (s: string) => re.test(fold(s));
      return {
        projects: c.projects
          .filter((p) =>
            [p.name, p.what, ...p.stack, ...p.paragraphs, ...p.bullets].some(hit),
          )
          .map((p) => ({ key: p.key, name: p.name, summary: p.what })),
        roles: c.roles
          .filter((r) => [r.title, r.company, r.where, ...roleText(r)].some(hit))
          .map((r) => ({ key: r.key, role: r.title, company: r.company, when: r.when })),
        skills: [...c.stack, ...c.aiSkills, ...c.softSkills].flatMap((g) =>
          g.items.filter(hit).map((i) => `${g.group}: ${i}`),
        ),
      };
    },
  },
];

export const toolByName = (name: string) => TOOLS.find((t) => t.name === name);

/** The wire shape: schemas only, no implementations. */
export const toolManifest = () =>
  TOOLS.map(({ name, description, inputSchema }) => ({
    name,
    description,
    inputSchema,
  }));
