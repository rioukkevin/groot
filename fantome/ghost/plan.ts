/**
 * The path planner: given where the cursor must end up and what the page looks
 * like right now, the most direct route a person would take. Pure — no DOM —
 * so every rule below is unit-tested (tests/plan.test.ts).
 *
 * Rules, in order:
 * 1. An open project panel makes the page behind it inert: anything outside
 *    the panel closes it first.
 * 2. On the page: target already in the comfortable band → go straight to it;
 *    within NEAR viewports → roll the wheel, then go; further → the menu, then
 *    fine-scroll, then go. Header items are always on screen. The menu is a
 *    drawer: open it with its toggle (unless open), wait for it to settle,
 *    click the section; the click closes it, and `close-menu` makes sure.
 *    A drawer left open by the visitor is closed before any other route.
 * 3. Inside a closed thing, open it by the shortest visible route:
 *    - project panel: already open on it → stay; open on the project just
 *      before it → "next project"; otherwise close (if open) and click its row,
 *      the row itself reached by rule 2;
 *    - collapsed role → reach its toggle and expand it (never click an
 *      expanded one: that collapses it);
 *    - rates → reveal them (event), reach the summary, open it if closed;
 *    - gallery image n → open the panel, then step with the arrows from the
 *      image currently shown.
 * 4. Reduced motion: no travel and no menu — jump.
 *
 * Steps name elements (data-target refs), not coordinates: the engine resolves
 * positions when it runs a step, because a click can move everything after it.
 */

import { MENU_OPEN_MS, ROLE_MS } from "../ui/motion";

export type SectionId = "profile" | "method" | "roles" | "projects" | "stack" | "games" | "contact";

/** An element of the DOM contract: `[data-target=target]`, or its first `sel` descendant. */
export interface Ref {
  target: string;
  sel?: string;
}

export type Goal =
  /** Something on the page, in a section (or the fixed header). */
  | { kind: "page"; ref: Ref; section: SectionId | "header" }
  /** One section of a role (`role-<key>-section-<i>`). */
  | { kind: "role"; key: string; section: number }
  /** Something inside the panel of a project. */
  | { kind: "panel"; project: string; ref: Ref }
  /** The rates list, revealed and unfolded. */
  | { kind: "rates" }
  /** Image `index` (0-based) of a project's gallery, centred. */
  | { kind: "image"; project: string; index: number };

/** A vertical extent in viewport pixels. */
export interface Span {
  top: number;
  bottom: number;
}

export interface Snapshot {
  viewportHeight: number;
  /** Where a page element is comfortably visible: below the header, above the chat bar. */
  band: Span;
  /** Rects (viewport coordinates) by refKey; missing when absent or not rendered. */
  rects: Record<string, Span | undefined>;
  panel: {
    /** Key of the project shown, or null when the panel is closed. */
    open: string | null;
    /** Key the "next project" button leads to. */
    next: string | null;
    /** The comfortable band inside the panel (below its sticky bar). */
    band: Span;
  };
  /** aria-expanded of each role toggle. */
  roles: Record<string, boolean>;
  rates: { revealed: boolean; open: boolean };
  /** The menu drawer (aria-expanded of its toggle). */
  menu: { open: boolean };
  /** The image the open panel's gallery shows (0-based). */
  galleryIndex: number;
  /** Reduced motion: jump instead of travelling. */
  instant: boolean;
  /** In a hurry (TL;DR): a far section is reached by scrolling straight there, never through the menu. */
  rush?: boolean;
}

export type Via = "here" | "near" | "menu" | "panel" | "jump";

export type Step =
  /** How the next element is reached — for the caption only. */
  | { op: "route"; via: Via }
  /** Glide the cursor onto the element (scrolling a horizontal track if needed). */
  | { op: "move"; ref: Ref }
  /** Roll the wheel until the element sits in its scroller's comfortable band. */
  | { op: "scroll"; ref: Ref }
  /** Instant scroll and placement (reduced motion). */
  | { op: "jump"; ref: Ref }
  | { op: "click"; ref: Ref }
  /** Wait for what the last action set moving (smooth scroll, panel slide, render). */
  | { op: "settle" }
  | { op: "reveal-rates" }
  /** Close the menu drawer if it is still open (decided when the step runs). */
  | { op: "close-menu" }
  /** `real`: the page's own animation, not shortened under reduced motion. */
  | { op: "wait"; ms: number; real?: true };

/** Farther than this many viewports, a person uses the menu. */
export const NEAR = 1.5;
/** Pause between two gallery steps, so each image is seen. */
export const GALLERY_PAUSE = 620;
/** The menu drawer's slide and stagger: its items are in place after this. */
export const MENU_OPEN = MENU_OPEN_MS;
/** A role opening or shutting (height and a staggered fade): its sections are in place after this. */
export const ROLE_OPEN = ROLE_MS;

export const ref = (target: string, sel?: string): Ref => (sel ? { target, sel } : { target });
export const refKey = (r: Ref): string => (r.sel ? `${r.target} ${r.sel}` : r.target);

const NAV = (section: SectionId): Ref => ref(`nav-${section}`);
const MENU_TOGGLE = ref("menu-toggle");
const PANEL_CLOSE = ref("panel-close");
const PANEL_NEXT = ref("panel-next");
const RATES_TOGGLE = ref("rates-toggle");
/** The rates sit right under the CV links: their stand-in while still hidden. */
const RATES_PROXY = ref("cv");
const row = (project: string): Ref => ref(`project-${project}`);
const roleToggle = (key: string): Ref => ref(`role-${key}-toggle`);
const roleSection = (key: string, i: number): Ref => ref(`role-${key}-section-${i}`);
/** What a project goal shows by default: its one-line summary. */
export const PANEL_WHAT = ref("panel", ".what .t");

/** The data-target a goal ends on — what the golden test compares. */
export function goalTarget(goal: Goal): string {
  switch (goal.kind) {
    case "page":
      return goal.ref.target;
    case "role":
      return roleSection(goal.key, goal.section).target;
    case "panel":
      return row(goal.project).target;
    case "rates":
      return "rates";
    case "image":
      return "panel-gallery";
  }
}

/** Every ref the planner may look at for this goal: what the snapshot must measure. */
export function refsFor(goal: Goal): Ref[] {
  const common = [PANEL_CLOSE, PANEL_NEXT, MENU_TOGGLE];
  switch (goal.kind) {
    case "page":
      return [...common, goal.ref, ...(goal.section === "header" ? [] : [NAV(goal.section)])];
    case "role":
      return [...common, NAV("roles"), roleToggle(goal.key), roleSection(goal.key, goal.section)];
    case "panel":
      return [...common, NAV("projects"), row(goal.project), goal.ref];
    case "image":
      return [...common, NAV("projects"), row(goal.project)];
    case "rates":
      return [...common, NAV("contact"), RATES_TOGGLE, RATES_PROXY];
  }
}

/**
 * How far (px) a span sits outside a band; 0 when it is comfortably inside.
 * An element taller than the band counts as visible while it covers the
 * band's upper half (a section you are reading is "here").
 */
export function distance(r: Span | undefined, band: Span): number {
  if (!r) return Infinity;
  const h = r.bottom - r.top;
  const lowest = band.bottom - Math.min(h, 120);
  if (r.top >= band.top && r.top <= lowest) return 0;
  if (r.top < band.top && r.bottom >= band.top + (band.bottom - band.top) / 2) return 0;
  return r.top < band.top ? band.top - r.top : r.top - lowest;
}

/** Scroll (if needed) then move — or one jump. */
function arrive(target: Ref, s: Snapshot): Step[] {
  return s.instant ? [{ op: "jump", ref: target }] : [{ op: "scroll", ref: target }, { op: "move", ref: target }];
}

function closePanel(s: Snapshot): Step[] {
  if (!s.panel.open) return [];
  return [...(s.instant ? [] : [{ op: "move", ref: PANEL_CLOSE } as Step]), { op: "click", ref: PANEL_CLOSE }, { op: "settle" }];
}

/** Rule 2: an element of the page, the panel already closed. */
function onPage(target: Ref, section: SectionId | "header", s: Snapshot, rect = s.rects[refKey(target)]): Step[] {
  if (section === "header") return s.instant ? [{ op: "jump", ref: target }] : [{ op: "route", via: "here" }, { op: "move", ref: target }];
  if (s.instant) return [{ op: "route", via: "jump" }, { op: "jump", ref: target }];
  const d = distance(rect, s.band);
  if (d === 0) return [{ op: "route", via: "here" }, { op: "move", ref: target }];
  if (d < NEAR * s.viewportHeight || s.rush) return [{ op: "route", via: "near" }, { op: "scroll", ref: target }, { op: "move", ref: target }];
  const nav = NAV(section);
  const open: Step[] = s.menu.open
    ? []
    : [{ op: "move", ref: MENU_TOGGLE }, { op: "click", ref: MENU_TOGGLE }, { op: "wait", ms: MENU_OPEN, real: true }];
  return [
    { op: "route", via: "menu" },
    ...open,
    { op: "move", ref: nav },
    { op: "click", ref: nav },
    { op: "close-menu" },
    { op: "settle" },
    { op: "scroll", ref: target },
    { op: "move", ref: target },
  ];
}

/** Rule 3, panels: get the panel open on `project`. */
function openPanel(project: string, s: Snapshot): Step[] {
  if (s.panel.open === project) return [];
  if (s.panel.open && s.panel.next === project) {
    return [{ op: "route", via: "panel" }, ...arrive(PANEL_NEXT, s), { op: "click", ref: PANEL_NEXT }, { op: "settle" }];
  }
  return [...closePanel(s), ...onPage(row(project), "projects", s), { op: "click", ref: row(project) }, { op: "settle" }];
}

/** Inside an open panel: the panel's own scroller and band. */
function inPanel(target: Ref, s: Snapshot, measured: boolean): Step[] {
  if (s.instant) return [{ op: "jump", ref: target }];
  if (measured && distance(s.rects[refKey(target)], s.panel.band) === 0) return [{ op: "move", ref: target }];
  return [{ op: "scroll", ref: target }, { op: "move", ref: target }];
}

export function plan(goal: Goal, s: Snapshot): Step[] {
  const steps = route(goal, s);
  // A drawer the visitor left open covers the page: closed first, unless the route goes through it.
  const viaMenu = steps.some((x) => x.op === "click" && x.ref.target.startsWith("nav-"));
  return s.menu.open && !viaMenu ? [{ op: "close-menu" }, ...steps] : steps;
}

function route(goal: Goal, s: Snapshot): Step[] {
  switch (goal.kind) {
    case "page":
      return [...closePanel(s), ...onPage(goal.ref, goal.section, s)];

    case "role": {
      const sec = roleSection(goal.key, goal.section);
      if (s.roles[goal.key] !== false) return [...closePanel(s), ...onPage(sec, "roles", s)];
      const toggle = roleToggle(goal.key);
      return [...closePanel(s), ...onPage(toggle, "roles", s), { op: "click", ref: toggle }, { op: "wait", ms: ROLE_OPEN, real: true }, { op: "settle" }, ...arrive(sec, s)];
    }

    case "panel": {
      const already = s.panel.open === goal.project;
      return [...openPanel(goal.project, s), ...inPanel(goal.ref, s, already)];
    }

    case "image": {
      const already = s.panel.open === goal.project;
      const from = already ? s.galleryIndex : 0;
      const by = goal.index - from;
      if (by === 0) return [...openPanel(goal.project, s), ...inPanel(ref("panel-gallery"), s, already)];
      const arrow = ref(by > 0 ? "panel-gallery-next" : "panel-gallery-prev");
      const clicks: Step[] = [];
      for (let i = 0; i < Math.abs(by); i++) clicks.push({ op: "click", ref: arrow }, { op: "wait", ms: GALLERY_PAUSE });
      return [...openPanel(goal.project, s), ...inPanel(arrow, s, already), ...clicks];
    }

    case "rates": {
      const steps: Step[] = [...closePanel(s)];
      if (!s.rates.revealed) steps.push({ op: "reveal-rates" }, { op: "settle" });
      // Until revealed the summary has no box: the CV links just above stand in.
      const rect = s.rates.revealed ? s.rects[refKey(RATES_TOGGLE)] : s.rects[refKey(RATES_PROXY)];
      steps.push(...onPage(RATES_TOGGLE, "contact", s, rect));
      if (!s.rates.open) steps.push({ op: "click", ref: RATES_TOGGLE }, { op: "settle" });
      return steps;
    }
  }
}
