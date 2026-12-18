import type { SourceFile } from "./files";
import type { Project, SiteContent } from "@/content";

/**
 * What the inspector can pick: for a page element, the component that renders
 * it and the data it renders, read live. Elements are found by the cursor's
 * own hooks (`data-target`, see fantome/README.md) and a few selectors for
 * parts that carry none (the portrait, the chat bar and its chips). Targets
 * are compared whole, built from content keys, because keys contain hyphens.
 */
export interface Hit {
  el: HTMLElement;
  /** Shown on the hover label and the drawer: the target, or a selector. */
  name: string;
  file: SourceFile;
  /** The component's data now; called again while the drawer is open. */
  data: () => unknown;
}

type Match = Omit<Hit, "el">;
type Entry = (el: HTMLElement, target: string, c: SiteContent) => Match | null;

const attr = (el: Element | null, name: string) => el?.getAttribute(name) ?? null;
const text = (el: Element | null) => el?.textContent?.trim() ?? "";
const root = () => document.documentElement;

/** A project as a row shows it, without the panel's long text. */
const brief = (p: Project) => ({
  key: p.key,
  name: p.name,
  year: p.year,
  status: p.status,
  what: p.what,
  color: p.color,
});

/** The project the panel shows, found by its title. */
const panelProject = (c: SiteContent) => {
  const open = document.getElementById("drawer")?.classList.contains("open") ?? false;
  const name = text(document.getElementById("dw-name"));
  return { open, project: open ? (c.projects.find((p) => p.name === name) ?? null) : null };
};

const ENTRIES: Entry[] = [
  // The chat bar and its suggestion chips.
  (el) => {
    if (!el.matches("#dock .chips > button")) return null;
    const chips = [...(el.parentElement?.children ?? [])];
    const index = chips.indexOf(el);
    return {
      name: "#dock .chips > button",
      file: "fantome/chat/Chat.tsx",
      data: () => ({ label: text(el), index, kind: index === 0 ? "tour" : "suggestion" }),
    };
  },
  (el, _t, c) =>
    el.id === "dock"
      ? {
          name: "#dock",
          file: "fantome/chat/Chat.tsx",
          data: () => ({
            locale: c.locale,
            question: el.querySelector<HTMLInputElement | HTMLTextAreaElement>(".q")?.value ?? "",
            piloting: el.classList.contains("piloting"),
            suggestions: [...el.querySelectorAll(".chips > button")].map(text),
            skynet: root().hasAttribute("data-skynet"),
          }),
        }
      : null,

  // The hero.
  (el, _t, c) =>
    el.matches("#profile .portrait")
      ? {
          name: "#profile .portrait",
          file: "fantome/ui/hero/Hero.tsx",
          data: () => ({
            src: c.portrait,
            alt: attr(el.querySelector("img"), "alt"),
            location: c.profile.location,
            horns: root().hasAttribute("data-skynet"),
          }),
        }
      : null,
  (_el, t, c) =>
    t === "availability"
      ? { name: t, file: "fantome/ui/hero/Hero.tsx", data: () => ({ availability: c.profile.availability }) }
      : null,
  (_el, t, c) =>
    t === "now"
      ? { name: t, file: "fantome/ui/hero/Hero.tsx", data: () => ({ now: c.profile.sections_md.now }) }
      : null,
  (el, t, c) =>
    t === "profile"
      ? {
          name: t,
          file: "fantome/ui/hero/Hero.tsx",
          data: () => {
            // The rates stay hidden until the chat reveals them (Rates.tsx).
            const shown = document.getElementById("rates")?.hidden === false;
            const { rates, ...md } = c.profile.sections_md;
            const profile = { ...c.profile, sections_md: shown ? { ...md, rates } : md };
            return { build: attr(el, "data-build"), portrait: c.portrait, profile };
          },
        }
      : null,

  // The method.
  (el, t, c) => {
    const i = c.method.stages.findIndex((_, n) => t === `method-stage-${n}`);
    if (i < 0) return null;
    return {
      name: t,
      file: "fantome/ui/Method.tsx",
      data: () => ({ index: i, lit: el.classList.contains("lit"), ...c.method.stages[i] }),
    };
  },
  (el, t, c) =>
    t === "method"
      ? {
          name: t,
          file: "fantome/ui/Method.tsx",
          data: () => ({
            title: c.method.title,
            lede: c.method.lede,
            stages: c.method.stages.map((s) => s.word),
            lit: [...el.querySelectorAll(".orb-steps > li")].findIndex((li) => li.classList.contains("lit")),
          }),
        }
      : null,

  // Experience: a project chip in a role, a role, the list, education, extras.
  (el, t, c) => {
    const r = c.roles.find((r) => t.startsWith(`role-${r.key}-project-`));
    const p = r && c.projects.find((p) => t === `role-${r.key}-project-${p.key}`);
    return r && p ? { name: t, file: "fantome/ui/Role.tsx", data: () => ({ role: r.key, project: brief(p) }) } : null;
  },
  (el, t, c) => {
    const r = c.roles.find((r) => t === `role-${r.key}`);
    if (!r) return null;
    return {
      name: t,
      file: "fantome/ui/Role.tsx",
      data: () => ({ expanded: attr(el.querySelector(".rh"), "aria-expanded") === "true", ...r }),
    };
  },
  (_el, t, c) =>
    t === "roles"
      ? {
          name: t,
          file: "fantome/ui/Roles.tsx",
          data: () => ({
            roles: c.roles.map((r) => ({ key: r.key, company: r.company, title: r.title, when: r.when })),
          }),
        }
      : null,
  (_el, t, c) =>
    t === "education" ? { name: t, file: "fantome/ui/Roles.tsx", data: () => ({ education: c.education }) } : null,
  (_el, t, c) =>
    t === "extras" ? { name: t, file: "fantome/ui/Roles.tsx", data: () => ({ extras: c.extras }) } : null,

  // Projects: a row, the index, the open panel.
  (_el, t, c) => {
    const p = c.projects.find((p) => t === `project-${p.key}`);
    if (!p) return null;
    return {
      name: t,
      file: "fantome/ui/Projects.tsx",
      data: () => ({ panelOpen: panelProject(c).project?.key === p.key, ...p }),
    };
  },
  (_el, t, c) =>
    t === "projects"
      ? { name: t, file: "fantome/ui/Projects.tsx", data: () => ({ projects: c.projects.map(brief) }) }
      : null,
  (_el, t, c) => (t === "panel" ? { name: t, file: "fantome/ui/ProjectPanel.tsx", data: () => panelProject(c) } : null),

  // Stack, soft skills, AI.
  (_el, t, c) => {
    const lists = [
      ["stack", c.stack],
      ["ai-skills", c.aiSkills],
    ] as const;
    for (const [prefix, groups] of lists) {
      const i = groups.findIndex((_, n) => t === `${prefix}-${n}`);
      if (i >= 0) return { name: t, file: "fantome/ui/Stack.tsx", data: () => ({ index: i, ...groups[i] }) };
    }
    return null;
  },
  (_el, t, c) => {
    const groups = { stack: c.stack, "soft-skills": c.softSkills, "ai-skills": c.aiSkills }[t];
    return groups ? { name: t, file: "fantome/ui/Stack.tsx", data: () => ({ groups }) } : null;
  },

  // Games.
  (el, t) => {
    if (t !== "game-board") return null;
    const game = el.classList.contains("c4") ? "connect4" : el.classList.contains("nim") ? "nim" : "tictactoe";
    const file = ({ connect4: "fantome/games/boards/Connect4.tsx", nim: "fantome/games/boards/Nim.tsx" } as const)[
      game as "connect4" | "nim"
    ];
    return {
      name: t,
      file: file ?? "fantome/games/boards/TicTacToe.tsx",
      data: () => {
        const moves = [...el.querySelectorAll<HTMLButtonElement>("[data-move]")];
        return {
          game,
          moves: moves.length,
          playable: moves.filter((b) => !b.disabled && b.ariaDisabled !== "true").length,
        };
      },
    };
  },
  (el, t) =>
    t.startsWith("games-tab-")
      ? {
          name: t,
          file: "fantome/games/Games.tsx",
          data: () => ({ game: t.slice("games-tab-".length), selected: attr(el, "aria-selected") === "true" }),
        }
      : null,
  (el, t) =>
    t === "games"
      ? {
          name: t,
          file: "fantome/games/Games.tsx",
          data: () => ({
            shown: attr(el.querySelector('[role="tab"][aria-selected="true"]'), "data-target")?.slice(
              "games-tab-".length,
            ),
            level: (el.querySelector('input[name="games-level"]:checked') as HTMLInputElement | null)?.value ?? null,
          }),
        }
      : null,

  // Contact.
  (el, t) => {
    if (t !== "contact-form" || !(el instanceof HTMLFormElement)) return null;
    return {
      name: t,
      file: "fantome/ui/ContactForm.tsx",
      data: () => {
        const values: Record<string, string | string[]> = {};
        for (const [k, v] of new FormData(el)) {
          if (k === "website" || typeof v !== "string") continue; // the honeypot stays a secret
          const had = values[k];
          values[k] = had === undefined ? v : [...(Array.isArray(had) ? had : [had]), v];
        }
        return values;
      },
    };
  },
  (el, t) => (t === "email" ? { name: t, file: "fantome/ui/CopyEmail.tsx", data: () => ({ email: text(el) }) } : null),
  (el, t) =>
    t === "rates"
      ? {
          name: t,
          file: "fantome/ui/Rates.tsx",
          data: () => ({ revealed: !el.hidden, open: el instanceof HTMLDetailsElement && el.open }),
        }
      : null,
  (el, t, c) =>
    t === "contact" || t === "cv" || t.startsWith("link-")
      ? {
          name: t,
          file: "fantome/ui/Contact.tsx",
          data: () => ({
            links: [...(el.closest("#contact")?.querySelectorAll("a[data-target]") ?? [])].map((a) => ({
              target: attr(a, "data-target"),
              href: attr(a, "href"),
            })),
            cv: c.cv,
          }),
        }
      : null,

  // The fixed header, the menu, the language switch, the footer.
  (el, t) =>
    t === "lang-toggle"
      ? { name: t, file: "fantome/ui/LangToggle.tsx", data: () => ({ href: attr(el, "href"), label: text(el) }) }
      : null,
  (el, t) =>
    t.startsWith("nav-") || t === "menu-drawer"
      ? {
          name: t,
          file: "fantome/ui/Menu.tsx",
          data: () => ({
            open: document.getElementById("menu-drawer")?.classList.contains("open") ?? false,
            href: attr(el, "href"),
            current: attr(el, "aria-current") === "true",
          }),
        }
      : null,
  (el, t, c) =>
    t === "menu-toggle" || el.id === "top"
      ? {
          name: t || "#top",
          file: "fantome/ui/Header.tsx",
          data: () => ({
            name: c.profile.name,
            menuOpen: attr(document.getElementById("menu-toggle"), "aria-expanded") === "true",
          }),
        }
      : null,
  (el, _t, c) =>
    el.tagName === "FOOTER"
      ? {
          name: "footer",
          file: "fantome/ui/Footer.tsx",
          data: () => ({ name: c.profile.name, location: c.profile.location }),
        }
      : null,
];

/**
 * The closest pickable component around `start`: walks up its ancestors and
 * returns the first one an entry knows (`role-x-section-2` resolves to `role-x`).
 */
export function resolve(start: Element | null, content: SiteContent): Hit | null {
  for (let el = start; el; el = el.parentElement) {
    if (!(el instanceof HTMLElement)) continue;
    const target = el.dataset.target ?? "";
    for (const entry of ENTRIES) {
      const m = entry(el, target, content);
      if (m) return { el, ...m };
    }
  }
  return null;
}
