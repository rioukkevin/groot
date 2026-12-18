/**
 * Reads the page into the planner's Snapshot: the only place where geometry
 * and open/closed state are taken from the DOM. Client only.
 */
import { bandOf, find, pageBand, spanOf } from "./dom";
import { ref, refKey, refsFor, type Goal, type Snapshot } from "./plan";

/** The project the open panel shows: the one before its "next project". */
function openProject(projects: string[]): { open: string | null; next: string | null } {
  if (!document.getElementById("drawer")?.classList.contains("open")) return { open: null, next: null };
  const next = find(ref("panel-next"))?.dataset.project ?? null;
  const i = next ? projects.indexOf(next) : -1;
  return { open: i >= 0 ? projects[(i - 1 + projects.length) % projects.length] : null, next };
}

/** The gallery's "i / n" counter, 0-based. */
function galleryIndex(): number {
  const counter = find(ref("panel"))?.querySelector(".gctl .meta")?.textContent ?? "";
  const i = parseInt(counter, 10);
  return Number.isFinite(i) && i > 0 ? i - 1 : 0;
}

function roleStates(): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  document.querySelectorAll<HTMLElement>('[data-target^="role-"][data-target$="-toggle"]').forEach((el) => {
    const key = el.dataset.target!.slice("role-".length, -"-toggle".length);
    out[key] = el.getAttribute("aria-expanded") !== "false";
  });
  return out;
}

/** The menu drawer, by its toggle's aria-expanded. */
export const menuOpen = (): boolean => find(ref("menu-toggle"))?.getAttribute("aria-expanded") === "true";

export function snapshot(
  goal: Goal,
  { instant, projects, rush }: { instant: boolean; projects: string[]; rush?: boolean },
): Snapshot {
  const rects: Snapshot["rects"] = {};
  for (const r of refsFor(goal)) rects[refKey(r)] = spanOf(find(r));
  const rates = find(ref("rates")) as HTMLDetailsElement | null;
  const panelEl = find(ref("panel"));
  return {
    viewportHeight: innerHeight,
    band: pageBand(),
    rects,
    panel: { ...openProject(projects), band: panelEl ? bandOf(panelEl) : pageBand() },
    roles: roleStates(),
    rates: { revealed: !!rates && !rates.hidden, open: !!rates?.open },
    menu: { open: menuOpen() },
    galleryIndex: galleryIndex(),
    instant,
    rush,
  };
}
