/**
 * Performs a tour: each goal goes through the planner (snapshot → plan →
 * steps), each gesture through the engine. The chat only hears what to show
 * (say, trace, phase). Client only.
 */
import { find, textOf } from "./dom";
import { plan, type Goal, type Ref, type Step } from "./plan";
import { snapshot } from "./snapshot";

import { REVEAL_RATES_EVENT } from "../events";

import type { Gestures } from "./engine";
import type { Script } from "./tours";

export interface Stage {
  say(text: string): void;
  trace(text: string): void;
  phase(n: number): void;
  /** Captions for the routes ("on screen", "short scroll"). */
  routes: { here: string; near: string };
  /** Project keys in page order (to tell which one the panel shows). */
  projects: string[];
}

async function step(g: Gestures, s: Step, stage: Stage, quiet: boolean) {
  if (s.op === "route") {
    if (!quiet && (s.via === "here" || s.via === "near")) stage.trace(stage.routes[s.via]);
    return;
  }
  if (s.op === "wait") return g.wait(s.ms);
  if (s.op === "settle") return g.settle();
  if (s.op === "reveal-rates") {
    window.dispatchEvent(new Event(REVEAL_RATES_EVENT));
    return;
  }
  const el = find(s.ref);
  if (!el) return; // not on this page: skip rather than stall
  if (s.op === "move") return g.move(el);
  if (s.op === "scroll") return g.scroll(el);
  if (s.op === "jump") return g.jump(el);
  if (s.ref.target.startsWith("nav-")) stage.trace(el.textContent ?? "");
  return g.click(el);
}

/** Plan the route to a goal from the page as it is now, and walk it. `quiet`: no route caption. */
export async function reach(g: Gestures, goal: Goal, stage: Stage, quiet = false) {
  const steps = plan(goal, snapshot(goal, { instant: g.instant, projects: stage.projects }));
  for (const s of steps) {
    g.check();
    await step(g, s, stage, quiet);
  }
}

/** Bring an element into view and put the cursor on it. */
async function onto(g: Gestures, r: Ref): Promise<HTMLElement | null> {
  const el = find(r);
  if (!el) return null;
  if (g.instant) await g.jump(el);
  else {
    await g.scroll(el);
    await g.move(el);
  }
  return el;
}

export async function play(g: Gestures, script: Script, stage: Stage) {
  let reached = 0;
  for (const a of script) {
    g.check();
    switch (a.do) {
      case "reach":
        // "on screen" / "short scroll" tells how the answer was found: said once per tour.
        await reach(g, a.goal, stage, reached++ > 0);
        break;
      case "mark": {
        const el = find(a.ref);
        const t = el && textOf(el);
        if (t) await g.mark(t);
        break;
      }
      case "markAll":
        for (const t of find(a.ref)?.querySelectorAll<HTMLElement>(".t") ?? []) await g.mark(t);
        break;
      case "hover": {
        const el = await onto(g, a.ref);
        if (el) await g.hover(el, a.ms);
        break;
      }
      case "click": {
        const el = await onto(g, a.ref);
        if (el) await g.click(el);
        break;
      }
      case "lit":
        find(a.ref)?.classList.add("lit");
        break;
      case "phase":
        stage.phase(a.n);
        break;
      case "trace":
        stage.trace(a.text);
        break;
      case "say":
        stage.say(a.text);
        break;
      case "wait":
        await g.wait(a.ms);
        break;
    }
  }
}
