/**
 * The build itself: what the AI cursor does to lay the hero out, and the
 * finished state it settles to. Paint only: every piece is already in its
 * final box; the build moves it with CSS variables (--dx, --dy, --rot, --s)
 * read by its transform, and reveals it with opacity and clips. Client only.
 */
import type { Field } from "./field";
import type { HeroStrings } from "./strings";
import type { Gestures } from "../../ghost/api";

export interface Parts {
  root: HTMLElement;
  stage: HTMLElement;
  canvas: HTMLCanvasElement;
  slots: HTMLElement[];
  slot: (name: string) => HTMLElement | null;
  ink: HTMLElement;
  card: HTMLElement;
  guide: HTMLElement | null;
}

export function partsOf(root: HTMLElement): Parts | null {
  const stage = root.querySelector<HTMLElement>(".hb-stage");
  const canvas = root.querySelector<HTMLCanvasElement>("canvas.hb-dots");
  const ink = root.querySelector<HTMLElement>(".hb-ink");
  const card = root.querySelector<HTMLElement>(".hb-card");
  if (!stage || !canvas || !ink || !card) return null;
  const slots = [...root.querySelectorAll<HTMLElement>(".hb-slot")];
  const slot = (name: string) => root.querySelector<HTMLElement>(`.hb-slot[data-slot="${name}"]`);
  return { root, stage, canvas, slots, slot, ink, card, guide: root.querySelector<HTMLElement>(".hb-guide") };
}

const POSE_VARS = ["--dx", "--dy", "--rot", "--s"];
const PIECE_CLASSES = ["hb-held", "hb-drop", "grab", "drop"];

/** The finished hero, at once. */
export function settle(p: Parts) {
  p.root.dataset.build = "done";
  for (const s of p.slots) {
    s.classList.remove("sel", "typing", "sizing");
    const piece = s.firstElementChild as HTMLElement | null;
    piece?.classList.remove(...PIECE_CLASSES);
    POSE_VARS.forEach((v) => piece?.style.removeProperty(v));
  }
  p.guide?.classList.remove("on");
  document.getElementById("ghost")?.classList.remove("down");
}

/*
 * The build speaks in page coordinates (an anchored run, fantome/ghost/engine.ts):
 * the visitor may scroll while it plays, and the cursor keeps building the
 * hero, off screen if need be.
 */

/** Where the AI cursor's tip is, on the page. */
function ghostAt(): { x: number; y: number } | null {
  const g = document.getElementById("ghost");
  if (!g) return null;
  const r = g.getBoundingClientRect();
  return { x: r.left + scrollX, y: r.top + scrollY };
}

/** An element's box on the page. */
function pageRect(el: Element): DOMRect {
  const r = el.getBoundingClientRect();
  return new DOMRect(r.left + scrollX, r.top + scrollY, r.width, r.height);
}

/** Run `fn` every frame until the returned stop is called. */
function everyFrame(fn: () => void): () => void {
  let raf = requestAnimationFrame(function tick() {
    fn();
    raf = requestAnimationFrame(tick);
  });
  return () => cancelAnimationFrame(raf);
}

const pressed = (on: boolean) => document.getElementById("ghost")?.classList.toggle("down", on);

/** Selection box with handles and the slot's size, like a design tool. */
function select(p: Parts, el: HTMLElement | null) {
  for (const s of p.slots) s.classList.toggle("sel", s === el);
  if (!el) return;
  const r = el.getBoundingClientRect();
  el.dataset.size = `${Math.round(r.width)} × ${Math.round(r.height)}`;
}

/** A piece lands: it shows, its box flashes, the grid rings from its centre. */
function land(el: HTMLElement | null, field: Field) {
  if (!el) return;
  el.classList.remove("sel", "snap");
  void el.offsetWidth;
  el.classList.add("in", "snap");
  const r = el.getBoundingClientRect();
  field.ripple(r.left + r.width / 2, r.top + r.height / 2);
}

interface Pose {
  x: number;
  y: number;
  rot: number;
  s: number;
}

/** A piece's offset from its final box, written to its CSS variables. */
function poseOf(el: HTMLElement, start: Partial<Pose> = {}) {
  const cur: Pose = { x: 0, y: 0, rot: 0, s: 1, ...start };
  const set = () => {
    el.style.setProperty("--dx", `${cur.x.toFixed(1)}px`);
    el.style.setProperty("--dy", `${cur.y.toFixed(1)}px`);
    el.style.setProperty("--rot", `${cur.rot.toFixed(2)}deg`);
    el.style.setProperty("--s", cur.s.toFixed(3));
  };
  set();
  return { cur, set };
}

/**
 * The piece follows the cursor, held at `grip` (a point of its own box), a
 * little late and leaning with the speed, like something carried.
 */
function follow(el: HTMLElement, base: DOMRect, grip: { x: number; y: number }, pose: ReturnType<typeof poseOf>, lean = 0.7) {
  let prevX: number | null = null;
  return everyFrame(() => {
    const at = ghostAt();
    if (!at) return;
    const vx = prevX === null ? 0 : at.x - prevX;
    prevX = at.x;
    const { cur } = pose;
    cur.x += (at.x - base.left - grip.x - cur.x) * 0.4;
    cur.y += (at.y - base.top - grip.y - cur.y) * 0.4;
    cur.rot += (Math.max(-10, Math.min(10, vx * lean)) - cur.rot) * 0.18;
    pose.set();
  });
}

/** Let go: the slot shows for good and the piece springs home. */
function release(slot: HTMLElement, el: HTMLElement, pose: ReturnType<typeof poseOf>, field: Field) {
  pressed(false);
  land(slot, field);
  el.classList.remove("hb-held");
  el.classList.add("hb-drop");
  Object.assign(pose.cur, { x: 0, y: 0, rot: 0, s: 1 });
  pose.set();
}

/**
 * The choreography, about nine seconds at ×1, each piece placed by hand:
 * the status fetched from off screen, the name typed (the cursor is the
 * caret), the photo dragged into its frame, the tagline pulled out of the
 * chat bar, the "now" block pasted askew then aligned on a guide, the call
 * to action stretched by its handle. Gestures throw when the run is
 * cancelled (a visitor's input, a chat question): let them.
 */
export async function build(g: Gestures, p: Parts, s: HeroStrings, field: Field) {
  const stops: (() => void)[] = [];
  try {
    await steps(g, p, s, field, stops);
  } finally {
    stops.forEach((f) => f());
  }
}

async function steps(g: Gestures, p: Parts, s: HeroStrings, field: Field, stops: (() => void)[]) {
  field.draft();
  const C = s.cursor;

  // 1 · The status, fetched from beyond the top-left corner and dragged into its slot.
  const avail = p.slot("avail");
  const pill = avail?.querySelector<HTMLElement>(".avail");
  if (avail && pill) {
    g.label(C.fetch);
    const base = pageRect(pill);
    const grip = { x: 18, y: base.height / 2 };
    await g.moveTo(10, 10);
    select(p, avail);
    // Waiting just out of sight, then pulled in by the cursor.
    const pose = poseOf(pill, { x: -base.right - 30, y: -base.bottom - 30 });
    pill.classList.add("hb-held");
    pressed(true);
    const stop = follow(pill, base, grip, pose);
    stops.push(stop);
    await g.pause(200);
    g.label(C.drag);
    await g.moveTo(base.left + grip.x, base.top + grip.y);
    stop();
    release(avail, pill, pose, field);
    await g.wait(80);
  }

  // 2 · The name: the clip follows the cursor, which acts as the caret.
  const name = p.slot("name");
  if (name) {
    g.label(C.name);
    select(p, name);
    name.classList.add("typing");
    const ink = pageRect(p.ink);
    const setX = (x: number) => name.style.setProperty("--x", `${Math.max(0, Math.min(ink.width + 4, x)).toFixed(1)}px`);
    let reached = 0;
    const stop = everyFrame(() => {
      const at = ghostAt();
      if (!at) return;
      // Never un-type: the overshoot back does not erase letters.
      reached = Math.max(reached, at.x - ink.left);
      setX(reached);
    });
    stops.push(stop);
    // One sweep from the status to the end of the name: the ink follows the cursor's x.
    await g.moveTo(ink.right + 8, ink.top + ink.height * 0.55);
    stop();
    setX(ink.width + 4);
    name.classList.remove("typing");
    land(name, field);
  }

  // 3 · The photo: picked up under the cursor, dragged, dropped in its frame.
  const photo = p.slot("photo");
  if (photo) {
    g.label(C.photo);
    select(p, photo);
    const f = pageRect(p.card);
    const scale = Math.min(0.8, 150 / f.width);
    const tw = f.width * scale;
    const th = f.height * scale;
    // The cursor holds the thumbnail near its top-left corner.
    const grip = { x: tw / 2 - 14, y: th / 2 - 14 };
    const cx = f.left + f.width / 2;
    const cy = f.top + f.height / 2;
    const start = ghostAt();
    const pose = poseOf(p.card, { s: 0.2, ...(start && { x: start.x + grip.x - cx, y: start.y + grip.y - cy }) });
    const { cur } = pose;
    let prevX: number | null = null;
    p.card.classList.add("grab");
    pressed(true);
    const stop = everyFrame(() => {
      const at = ghostAt();
      if (!at) return;
      const vx = prevX === null ? 0 : at.x - prevX;
      prevX = at.x;
      cur.x += (at.x + grip.x - cx - cur.x) * 0.4;
      cur.y += (at.y + grip.y - cy - cur.y) * 0.4;
      cur.s += (scale - cur.s) * 0.25;
      cur.rot += (Math.max(-14, Math.min(14, vx * 0.9)) - cur.rot) * 0.18;
      pose.set();
    });
    stops.push(stop);
    await g.wait(120);
    await g.moveTo(cx - grip.x, cy - grip.y);
    stop();
    g.label(C.drop);
    pressed(false);
    // Drop: spring from the thumbnail to the frame.
    p.card.classList.add("drop");
    Object.assign(cur, { x: 0, y: 0, s: 1, rot: 0 });
    pose.set();
    land(photo, field);
    p.slot("loc")?.classList.add("in");
    await g.wait(100);
  }

  // 4 · The tagline, pulled up out of the chat bar.
  const tag = p.slot("tag");
  const line = tag?.firstElementChild as HTMLElement | null;
  const dockEl = document.getElementById("dock");
  const dock = dockEl ? pageRect(dockEl) : null;
  if (tag && line) {
    const base = pageRect(line);
    const grip = { x: 22, y: Math.min(16, base.height / 2) };
    g.label(C.fetch);
    select(p, tag);
    const from = dock ? { x: dock.left + Math.min(120, dock.width / 4), y: dock.top + 6 } : { x: base.left + grip.x, y: scrollY + innerHeight - 40 };
    await g.moveTo(from.x, from.y);
    const pose = poseOf(line, { x: from.x - base.left - grip.x, y: from.y - base.top - grip.y + 30 });
    line.classList.add("hb-held");
    pressed(true);
    const stop = follow(line, base, grip, pose, 0.4);
    stops.push(stop);
    await g.pause(60);
    g.label(C.drag);
    await g.moveTo(base.left + grip.x, base.top + grip.y);
    stop();
    release(tag, line, pose, field);
  }

  // 5 · "Now": pasted a little askew, then dragged until it snaps to the column's guide.
  const now = p.slot("now");
  const list = now?.firstElementChild as HTMLElement | null;
  if (now && list) {
    const base = pageRect(list);
    const askew = { x: Math.min(64, base.width * 0.18), y: 14, rot: -2.5 };
    g.label(C.paste);
    select(p, now);
    const pose = poseOf(list, askew);
    list.classList.add("hb-held");
    field.ripple(base.left + askew.x + base.width / 2 - scrollX, base.top + askew.y + base.height / 2 - scrollY);
    const grip = { x: 24, y: base.height / 2 };
    await g.moveTo(base.left + askew.x + grip.x, base.top + askew.y + grip.y);
    g.label(C.align);
    pressed(true);
    const stop = follow(list, base, grip, pose, 0.3);
    stops.push(stop);
    // The guide lights once the block is within snapping distance.
    const guide = everyFrame(() => p.guide?.classList.toggle("on", Math.abs(pose.cur.x) < 18));
    stops.push(guide);
    await g.moveTo(base.left + grip.x, base.top + grip.y);
    stop();
    release(now, list, pose, field);
    p.guide?.classList.add("on");
    await g.wait(100);
    guide();
    p.guide?.classList.remove("on");
  }

  // 6 · The call to action: born narrow, stretched by its right handle.
  const cta = p.slot("cta");
  const box = cta?.firstElementChild as HTMLElement | null;
  if (cta && box) {
    const base = pageRect(box);
    const min = Math.min(40, base.width);
    const setW = (w: number) => {
      const v = Math.max(min, Math.min(base.width, w));
      cta.style.setProperty("--w", `${v.toFixed(1)}px`);
      cta.dataset.size = `${Math.round(v)} × ${Math.round(base.height)}`;
    };
    setW(min);
    cta.classList.add("sel", "sizing");
    for (const sl of p.slots) if (sl !== cta) sl.classList.remove("sel");
    g.label(C.stretch);
    await g.moveTo(base.left + min, base.top + base.height / 2);
    pressed(true);
    const stop = everyFrame(() => {
      const at = ghostAt();
      if (at) setW(at.x - base.left);
    });
    stops.push(stop);
    await g.moveTo(base.right + 4, base.top + base.height / 2);
    stop();
    pressed(false);
    cta.classList.remove("sizing");
    land(cta, field);
    await g.wait(120);
  }

  // Built: the wireframe clears, the scroll cue shows; the run ends and the cursor parks.
  p.root.classList.add("hb-clean");
  field.calm();
}
