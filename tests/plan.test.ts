/**
 * The path planner (fantome/ghost/plan.ts): the most direct human route to a
 * target, decided from geometry and open/closed state alone.
 *
 *   bun test tests/plan.test.ts
 */
import { describe, expect, test } from "bun:test";

import { MENU_OPEN, NEAR, ROLE_OPEN, distance, plan, ref, type Snapshot, type Span, type Step } from "@/fantome/ghost/plan";

const VH = 800;
const band: Span = { top: 72, bottom: 620 };
const at = (top: number, h = 40): Span => ({ top, bottom: top + h });

function snap(over: Partial<Snapshot> = {}): Snapshot {
  return {
    viewportHeight: VH,
    band,
    rects: {},
    panel: { open: null, next: null, band: { top: 140, bottom: 620 } },
    roles: {},
    rates: { revealed: false, open: false },
    menu: { open: false },
    galleryIndex: 0,
    instant: false,
    ...over,
  };
}

/** Steps without the caption annotations, as "op target" strings. */
const ops = (steps: Step[]) =>
  steps
    .filter((s) => s.op !== "route")
    .map((s) => ("ref" in s ? `${s.op} ${s.ref.target}${s.ref.sel ? ` ${s.ref.sel}` : ""}` : s.op === "wait" ? `wait ${s.ms}` : s.op));
/** Opening the menu drawer, as planned. */
const OPEN_MENU = ["move menu-toggle", "click menu-toggle", `wait ${MENU_OPEN}`];
const via = (steps: Step[]) => steps.filter((s) => s.op === "route").map((s) => (s as { via: string }).via);

describe("distance", () => {
  test("0 inside the band, positive outside, Infinity when not rendered", () => {
    expect(distance(at(300), band)).toBe(0);
    expect(distance(at(1000), band)).toBeGreaterThan(0);
    expect(distance(at(-500), band)).toBeGreaterThan(0);
    expect(distance(undefined, band)).toBe(Infinity);
  });
  test("a tall element covering the band counts as visible", () => {
    expect(distance({ top: 56, bottom: 2000 }, band)).toBe(0);
  });
});

describe("page targets", () => {
  const goal = { kind: "page", ref: ref("availability"), section: "profile" } as const;

  test("visible: straight to it, no menu, no scroll", () => {
    const steps = plan(goal, snap({ rects: { availability: at(200) } }));
    expect(via(steps)).toEqual(["here"]);
    expect(ops(steps)).toEqual(["move availability"]);
  });

  test("near (within 1.5 viewports): a short scroll, then go", () => {
    const steps = plan(goal, snap({ rects: { availability: at(620 + VH) } }));
    expect(via(steps)).toEqual(["near"]);
    expect(ops(steps)).toEqual(["scroll availability", "move availability"]);
  });

  test("far: open the drawer, the section, then a fine scroll, then go", () => {
    const steps = plan(goal, snap({ rects: { availability: at(620 + NEAR * VH + 200) } }));
    expect(via(steps)).toEqual(["menu"]);
    expect(ops(steps)).toEqual([
      ...OPEN_MENU,
      "move nav-profile",
      "click nav-profile",
      "close-menu",
      "settle",
      "scroll availability",
      "move availability",
    ]);
  });

  test("far, the drawer already open: not reopened", () => {
    const steps = plan(goal, snap({ menu: { open: true }, rects: { availability: at(5000) } }));
    expect(ops(steps)).toEqual([
      "move nav-profile",
      "click nav-profile",
      "close-menu",
      "settle",
      "scroll availability",
      "move availability",
    ]);
  });

  test("the drawer waits for the page's animation, not the cursor's timing", () => {
    const steps = plan(goal, snap({ rects: { availability: at(5000) } }));
    expect(steps.find((s) => s.op === "wait")).toEqual({ op: "wait", ms: MENU_OPEN, real: true });
  });

  test("visible or near with the drawer open: close it, then go direct", () => {
    expect(ops(plan(goal, snap({ menu: { open: true }, rects: { availability: at(200) } })))).toEqual([
      "close-menu",
      "move availability",
    ]);
    expect(ops(plan(goal, snap({ menu: { open: true }, rects: { availability: at(620 + VH) } })))).toEqual([
      "close-menu",
      "scroll availability",
      "move availability",
    ]);
  });

  test("the games section has its own menu item", () => {
    const steps = plan({ kind: "page", ref: ref("game-board"), section: "games" }, snap({ rects: { "game-board": at(4000) } }));
    expect(ops(steps)).toContain("click nav-games");
  });

  test("far above counts too", () => {
    const steps = plan(goal, snap({ rects: { availability: at(-3000) } }));
    expect(via(steps)).toEqual(["menu"]);
  });

  test("header items are always on screen", () => {
    const steps = plan({ kind: "page", ref: ref("lang-toggle"), section: "header" }, snap());
    expect(ops(steps)).toEqual(["move lang-toggle"]);
  });

  test("an open panel is closed first", () => {
    const steps = plan(goal, snap({ rects: { availability: at(200) }, panel: { ...snap().panel, open: "pandora", next: "muscintime" } }));
    expect(ops(steps)).toEqual(["move panel-close", "click panel-close", "settle", "move availability"]);
  });
});

describe("project panel", () => {
  const goal = { kind: "panel", project: "muscintime", ref: ref("panel", ".what .t") } as const;

  test("row on screen: clicked directly, no menu", () => {
    const steps = plan(goal, snap({ rects: { "project-muscintime": at(300) } }));
    expect(via(steps)).toEqual(["here"]);
    expect(ops(steps)).toEqual([
      "move project-muscintime",
      "click project-muscintime",
      "settle",
      "scroll panel .what .t",
      "move panel .what .t",
    ]);
  });

  test("row far away: menu, then the row", () => {
    const steps = plan(goal, snap({ rects: { "project-muscintime": at(5000) } }));
    expect(ops(steps).slice(0, 7)).toEqual([...OPEN_MENU, "move nav-projects", "click nav-projects", "close-menu", "settle"]);
    expect(ops(steps)).toContain("click project-muscintime");
  });

  test("panel already open on the same project: not reopened", () => {
    const steps = plan(
      goal,
      snap({
        panel: { open: "muscintime", next: "gantt-mcp", band: { top: 140, bottom: 620 } },
        rects: { "panel .what .t": at(300) },
      }),
    );
    expect(ops(steps)).toEqual(["move panel .what .t"]);
  });

  test("same project, target below the fold of the panel: scroll inside it", () => {
    const steps = plan(
      { kind: "panel", project: "muscintime", ref: ref("panel-section-2") },
      snap({ panel: { open: "muscintime", next: "gantt-mcp", band: { top: 140, bottom: 620 } }, rects: { "panel-section-2": at(1400) } }),
    );
    expect(ops(steps)).toEqual(["scroll panel-section-2", "move panel-section-2"]);
  });

  test("open on the previous project: 'next project' is the cheapest", () => {
    const steps = plan(goal, snap({ panel: { open: "pandora", next: "muscintime", band: { top: 140, bottom: 620 } } }));
    expect(via(steps)[0]).toBe("panel");
    expect(ops(steps)).toEqual([
      "scroll panel-next",
      "move panel-next",
      "click panel-next",
      "settle",
      "scroll panel .what .t",
      "move panel .what .t",
    ]);
  });

  test("open on another project: close, then the row (visible → direct)", () => {
    const steps = plan(
      goal,
      snap({ panel: { open: "overlitch", next: "pandora", band: { top: 140, bottom: 620 } }, rects: { "project-muscintime": at(400) } }),
    );
    expect(ops(steps)).toEqual([
      "move panel-close",
      "click panel-close",
      "settle",
      "move project-muscintime",
      "click project-muscintime",
      "settle",
      "scroll panel .what .t",
      "move panel .what .t",
    ]);
  });
});

describe("closed things", () => {
  test("collapsed role: reach its toggle, expand it, then the section", () => {
    const steps = plan(
      { kind: "role", key: "technis", section: 3 },
      snap({ roles: { technis: false }, rects: { "role-technis-toggle": at(300) } }),
    );
    expect(ops(steps)).toEqual([
      "move role-technis-toggle",
      "click role-technis-toggle",
      `wait ${ROLE_OPEN}`,
      "settle",
      "scroll role-technis-section-3",
      "move role-technis-section-3",
    ]);
  });

  test("expanded role: the toggle is never clicked", () => {
    const steps = plan(
      { kind: "role", key: "technis", section: 3 },
      snap({ roles: { technis: true }, rects: { "role-technis-section-3": at(1000) } }),
    );
    expect(ops(steps)).toEqual(["scroll role-technis-section-3", "move role-technis-section-3"]);
    expect(ops(steps).some((s) => s.includes("toggle"))).toBe(false);
  });

  test("hidden rates: reveal, reach the summary, unfold it", () => {
    const steps = plan({ kind: "rates" }, snap({ rects: { cv: at(5000) } }));
    expect(ops(steps)).toEqual([
      "reveal-rates",
      "settle",
      ...OPEN_MENU,
      "move nav-contact",
      "click nav-contact",
      "close-menu",
      "settle",
      "scroll rates-toggle",
      "move rates-toggle",
      "click rates-toggle",
      "settle",
    ]);
  });

  test("rates already revealed and open, on screen: just go", () => {
    const steps = plan({ kind: "rates" }, snap({ rates: { revealed: true, open: true }, rects: { "rates-toggle": at(300) } }));
    expect(ops(steps)).toEqual(["move rates-toggle"]);
  });

  test("gallery image n: open the panel, then n steps of 'next'", () => {
    const steps = plan({ kind: "image", project: "muscintime", index: 3 }, snap({ rects: { "project-muscintime": at(300) } }));
    expect(ops(steps)).toEqual([
      "move project-muscintime",
      "click project-muscintime",
      "settle",
      "scroll panel-gallery-next",
      "move panel-gallery-next",
      "click panel-gallery-next",
      "wait 620",
      "click panel-gallery-next",
      "wait 620",
      "click panel-gallery-next",
      "wait 620",
    ]);
  });

  test("gallery already open further along: steps back from where it is", () => {
    const steps = plan(
      { kind: "image", project: "muscintime", index: 1 },
      snap({
        panel: { open: "muscintime", next: "gantt-mcp", band: { top: 140, bottom: 620 } },
        galleryIndex: 3,
        rects: {},
      }),
    );
    expect(ops(steps).filter((s) => s.startsWith("click"))).toEqual(["click panel-gallery-prev", "click panel-gallery-prev"]);
  });
});

describe("reduced motion", () => {
  test("no travel, no menu: a jump", () => {
    const steps = plan(
      { kind: "page", ref: ref("email"), section: "contact" },
      snap({ instant: true, rects: { email: at(6000) } }),
    );
    expect(ops(steps)).toEqual(["jump email"]);
  });

  test("things still open by clicking, without travelling", () => {
    const steps = plan(
      { kind: "panel", project: "pandora", ref: ref("panel", ".what .t") },
      snap({ instant: true, rects: { "project-pandora": at(6000) } }),
    );
    expect(ops(steps)).toEqual(["jump project-pandora", "click project-pandora", "settle", "jump panel .what .t"]);
    expect(ops(steps).some((s) => s.includes("nav-"))).toBe(false);
  });
});
