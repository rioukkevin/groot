/**
 * Performs a tour: each goal goes through the planner (snapshot → plan →
 * steps), each gesture through the engine. The chat only hears what to show
 * (say, phase). Client only.
 */
import { find, textOf } from "./dom";
import { plan, ref, type Goal, type Ref, type Step } from "./plan";
import { menuOpen, snapshot } from "./snapshot";

import { REVEAL_RATES_EVENT } from "../events";
import { MENU_CLOSE_MS } from "../ui/motion";

import type { Gestures } from "./engine";
import type { Script } from "./tours";

export interface Stage {
  say(text: string): void;
  phase(n: number): void;
  /** Project keys in page order (to tell which one the panel shows). */
  projects: string[];
  /** In a hurry (TL;DR): scroll straight to far sections, no menu. */
  rush?: boolean;
}

async function step(g: Gestures, s: Step) {
  if (s.op === "route") return; // the planner's note on how it got there
  if (s.op === "wait") return s.real ? g.pause(s.ms) : g.wait(s.ms);
  if (s.op === "close-menu") return closeMenu(g);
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
  return g.click(el);
}

/** The drawer is still open (the click did not close it, or the visitor opened it): close it with its toggle. */
async function closeMenu(g: Gestures) {
  const toggle = find(ref("menu-toggle"));
  if (!toggle || !menuOpen()) return;
  await g.move(toggle);
  await g.click(toggle);
  await g.pause(MENU_CLOSE_MS);
}

/** Plan the route to a goal from the page as it is now, and walk it. */
export async function reach(g: Gestures, goal: Goal, stage: Stage) {
  // A section this page does not have (yet): skip it rather than open the menu for nothing.
  if (goal.kind === "page" && !find(ref(goal.ref.target))) return;
  const steps = plan(goal, snapshot(goal, { instant: g.instant, projects: stage.projects, rush: stage.rush }));
  let opened = false;
  try {
    for (const s of steps) {
      g.check();
      await step(g, s);
      if (s.op === "click" && s.ref.target === "menu-toggle") opened = true;
    }
  } catch (e) {
    // Taken back mid-route: a drawer the cursor opened would leave the page locked.
    if (opened && menuOpen()) find(ref("menu-toggle"))?.click();
    throw e;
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
  for (const a of script) {
    g.check();
    switch (a.do) {
      case "reach":
        await reach(g, a.goal, stage);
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
      case "say":
        stage.say(a.text);
        break;
      case "wait":
        await g.wait(a.ms);
        break;
    }
  }
}
