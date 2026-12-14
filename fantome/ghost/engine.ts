/**
 * The AI cursor's mechanics, ported from the prototype's ghost.js. It knows
 * how to move, scroll, hover, click and mark; it knows nothing about the
 * portfolio (tours.ts) nor about routes (plan.ts).
 *
 * - Moves follow a Bézier that bends like a wrist, with a little tremor, a
 *   slight overshoot and a long deceleration before the target.
 * - While it scrolls, the arrow becomes a small mouse whose wheel rolls in the
 *   scroll direction (on touch: the circle shows a dot sliding the same way).
 * - Humans always win: Esc, wheel, touch, a key or a click outside the chat
 *   cancels the run, which then parks above the chat bar.
 * - Reduced motion or instant speed: no travel, no trail, no ripple.
 *
 * Client only; create it in an effect and `dispose()` it in the cleanup.
 */
import { bandOf, isChrome, scrollerOf } from "./dom";
import { distance } from "./plan";

export class Cancelled extends Error {}

export interface Labels {
  look: string;
  click: string;
  mark: string;
  scroll: string;
  idle: string;
}

export interface Hooks {
  /** A run starts (the chat shows the pilot banner). */
  onStart(): void;
  /** The run is over; `byUser` when a person took the controls back. */
  onEnd(byUser: boolean): void;
}

interface Run {
  cancelled: boolean;
  parking: boolean;
}

const inOut = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2);
/** Quick start, long human deceleration before the target. */
const reach = (p: number) => {
  const a = p * p;
  const b = 1 - (1 - p) ** 4;
  return a + (b - a) * p;
};
const bez = (t: number, a: number, b: number, c: number, e: number) =>
  (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b + 3 * (1 - t) * t * t * c + t ** 3 * e;
const NAV_KEYS = new Set(["PageDown", "PageUp", "ArrowDown", "ArrowUp", " ", "Home", "End", "Tab"]);

export class Engine {
  /** 1, 2, or 0 for instant. */
  speed = 1;
  private run: Run | null = null;
  private pos = { x: -100, y: -100 };
  private trailLen = 0;
  private trailFade: ReturnType<typeof setTimeout> | undefined;
  private reduce = matchMedia("(prefers-reduced-motion: reduce)");
  private coarse = matchMedia("(pointer: coarse)");
  private off: (() => void)[] = [];

  constructor(
    private ghost: HTMLElement,
    private pill: HTMLElement,
    private trail: SVGPathElement,
    private labels: Labels,
    private hooks: Hooks,
  ) {
    const setCoarse = () => ghost.classList.toggle("coarse", this.coarse.matches);
    setCoarse();
    this.listen(this.coarse, "change", setCoarse);

    // Humans always win.
    const takeBack = (e: Event) => {
      if (e.target instanceof Element && e.target.closest("#dock, #pilot")) return;
      this.cancel(true);
    };
    this.listen(window, "wheel", takeBack, { passive: true });
    this.listen(window, "touchstart", takeBack, { passive: true });
    this.listen(window, "pointerdown", (e) => {
      if (e.isTrusted && (e as PointerEvent).pointerType !== "touch") takeBack(e);
    }, true);
    this.listen(window, "keydown", (e) => {
      const k = e as KeyboardEvent;
      if (k.key === "Escape" && this.busy) {
        // Before the panel's own Esc handler: this Esc only takes the controls back.
        this.cancel(true);
        k.stopImmediatePropagation();
        return;
      }
      const inField = k.target instanceof Element && k.target.closest("input, textarea, select");
      if (NAV_KEYS.has(k.key) && !inField) takeBack(k);
    }, true);
    this.listen(window, "resize", () => {
      if (!this.run) this.place(this.parkPoint());
    });
  }

  private listen(t: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions | boolean) {
    t.addEventListener(type, fn, opts);
    this.off.push(() => t.removeEventListener(type, fn, opts));
  }

  dispose() {
    this.cancel(false);
    this.off.forEach((f) => f());
    this.off = [];
    clearTimeout(this.trailFade);
  }

  get busy(): boolean {
    return !!this.run && !this.run.parking;
  }

  get instant(): boolean {
    return this.reduce.matches || this.speed === 0;
  }

  private dur(ms: number) {
    return this.instant ? 0 : ms / this.speed;
  }

  private place({ x, y }: { x: number; y: number }) {
    this.pos = { x, y };
    this.ghost.style.transform = `translate3d(${x}px,${y}px,0)`;
  }

  /** Runs a choreography. Resolves true when it finished, false when cancelled. */
  async start(fn: (g: Gestures) => Promise<void>): Promise<boolean> {
    if (this.run) this.run.cancelled = true; // a new question replaces the old tour silently
    const r: Run = { cancelled: false, parking: false };
    this.run = r;
    this.clearHover();
    this.ghost.classList.add("show");
    this.ghost.classList.remove("idle");
    this.hooks.onStart();
    try {
      await fn(new Gestures(this, r));
      return true;
    } catch (e) {
      if (!(e instanceof Cancelled)) console.error(e);
      return false;
    } finally {
      if (this.run === r) {
        this.run = null;
        this.end(false);
      }
    }
  }

  /** Stops the current run; `byUser` reports it as a take-back. */
  cancel(byUser: boolean) {
    const r = this.run;
    if (!r) return;
    r.cancelled = true;
    this.run = null;
    if (!r.parking) this.end(byUser);
  }

  private end(byUser: boolean) {
    this.ghost.classList.remove("down", "wheel");
    this.clearHover();
    this.fadeTrail();
    this.hooks.onEnd(byUser);
    void this.park();
  }

  private clearHover() {
    document.querySelectorAll(".ai-hover").forEach((n) => n.classList.remove("ai-hover"));
  }

  private parkPoint() {
    const d = document.getElementById("dock")?.getBoundingClientRect();
    return d ? { x: d.left + 30, y: d.top - 40 } : { x: innerWidth / 2, y: innerHeight - 80 };
  }

  /** Rests above the chat bar, dimmed: the controls are the visitor's. */
  async park() {
    this.pill.textContent = this.labels.idle;
    this.ghost.classList.add("show", "idle");
    const p = this.parkPoint();
    if (this.instant || this.pos.x < 0) {
      this.place(p);
      return;
    }
    const r: Run = { cancelled: false, parking: true };
    this.run = r;
    try {
      await new Gestures(this, r).moveTo(p.x, p.y);
    } catch {
      /* interrupted */
    }
    if (this.run === r) this.run = null;
  }

  // ── primitives shared with Gestures ──────────────────────────────────────

  /** @internal rAF tween; rejects with Cancelled when `ok()` turns false. */
  tween(ms: number, f: (p: number) => void, ok: () => boolean): Promise<void> {
    return new Promise((res, rej) => {
      if (!ms) {
        f(1);
        return res();
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        if (!ok()) return rej(new Cancelled());
        const p = Math.min(1, (now - t0) / ms);
        f(p);
        if (p < 1) requestAnimationFrame(tick);
        else res();
      };
      requestAnimationFrame(tick);
    });
  }

  /** @internal */
  sleep(ms: number, ok: () => boolean): Promise<void> {
    const d = this.dur(ms);
    return new Promise((res, rej) => setTimeout(() => (ok() ? res() : rej(new Cancelled())), d));
  }

  /** @internal */
  label(text: string) {
    this.pill.textContent = text;
  }

  /** @internal Wheel look: the arrow becomes a mouse rolling `dir`. */
  wheel(dir: "up" | "down" | null) {
    if (dir && !this.instant) {
      this.ghost.dataset.dir = dir;
      this.ghost.classList.add("wheel");
      this.label(this.labels.scroll);
    } else this.ghost.classList.remove("wheel");
  }

  /** @internal */
  down(on: boolean) {
    this.ghost.classList.toggle("down", on);
    if (on && !this.instant) {
      const s = document.createElement("span");
      s.className = "ripple";
      s.style.setProperty("--p", `translate(${this.pos.x}px,${this.pos.y}px)`);
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 700);
    }
  }

  /** @internal */
  get at() {
    return this.pos;
  }

  /** @internal */
  setAt(p: { x: number; y: number }) {
    this.place(p);
  }

  /** @internal */
  drawTrail(d: string) {
    if (this.instant) return;
    clearTimeout(this.trailFade);
    this.trail.style.transition = "none";
    this.trail.style.opacity = "";
    this.trail.setAttribute("d", d);
    this.trailLen = this.trail.getTotalLength();
    this.trail.style.strokeDasharray = `${this.trailLen}`;
    this.trail.style.strokeDashoffset = `${this.trailLen}`;
  }

  /** @internal */
  traceTrail(e: number) {
    if (this.trailLen) this.trail.style.strokeDashoffset = `${this.trailLen * (1 - e)}`;
  }

  /** @internal */
  fadeTrail() {
    this.trail.style.transition = "";
    this.trail.style.opacity = "0";
    this.trailLen = 0;
    this.trailFade = setTimeout(() => this.trail.setAttribute("d", ""), 600);
  }

  /** @internal */
  get looks(): Labels {
    return this.labels;
  }

  /** @internal */
  alive(r: Run) {
    return () => this.run === r && !r.cancelled;
  }
}

/** What a choreography can do with the cursor during one run. */
export class Gestures {
  private ok: () => boolean;

  constructor(
    private e: Engine,
    private r: Run,
  ) {
    this.ok = e.alive(r);
  }

  get instant() {
    return this.e.instant;
  }

  check() {
    if (!this.ok()) throw new Cancelled();
  }

  label(text: string) {
    this.e.label(text);
  }

  async wait(ms: number) {
    await this.e.sleep(ms, this.ok);
  }

  /** Glide to a point along a wrist-like curve that slows before the target. */
  async moveTo(x: number, y: number) {
    this.check();
    const { x: x0, y: y0 } = this.e.at;
    const dx = x - x0;
    const dy = y - y0;
    const d = Math.hypot(dx, dy);
    if (d < 2) return;
    if (this.e.instant || x0 < 0) {
      this.e.setAt({ x, y });
      return;
    }
    const T = (360 + 150 * Math.log2(1 + d / 50)) / this.e.speed;
    const nx = -dy / d;
    const ny = dx / d;
    const side = Math.random() < 0.5 ? -1 : 1;
    const bend = side * Math.min(140, d * (0.12 + Math.random() * 0.14));
    const c1 = { x: x0 + dx * 0.3 + nx * bend, y: y0 + dy * 0.3 + ny * bend };
    const c2 = { x: x0 + dx * 0.78 + nx * bend * 0.35, y: y0 + dy * 0.78 + ny * bend * 0.35 };
    // A slight overshoot, then back: the hand is never exact.
    const ov = Math.min(9, d * 0.025);
    const tx = x + (dx / d) * ov;
    const ty = y + (dy / d) * ov;
    this.e.drawTrail(`M${x0},${y0} C${c1.x},${c1.y} ${c2.x},${c2.y} ${tx},${ty}`);
    const wob = Math.random() * 6;
    await this.e.tween(
      T,
      (p) => {
        const k = reach(p);
        const j = Math.sin(p * Math.PI) * Math.sin(p * 13 + wob) * 1.4;
        this.e.setAt({ x: bez(k, x0, c1.x, c2.x, tx) + nx * j, y: bez(k, y0, c1.y, c2.y, ty) + ny * j });
        this.e.traceTrail(k);
      },
      this.ok,
    );
    await this.e.tween(
      150 / this.e.speed,
      (p) => {
        const k = 1 - (1 - p) ** 2;
        this.e.setAt({ x: tx + (x - tx) * k, y: ty + (y - ty) * k });
      },
      this.ok,
    );
    this.e.fadeTrail();
  }

  /** A human point on the element: near its left, inside its visible part. */
  private pointOn(el: Element) {
    const b = el.getBoundingClientRect();
    const band = isChrome(el) ? { top: 0, bottom: innerHeight } : bandOf(el);
    const top = Math.max(b.top, band.top);
    const bottom = Math.min(b.bottom, band.bottom);
    const h = Math.max(0, bottom - top);
    return {
      x: b.left + Math.min(b.width * 0.5, 26 + Math.random() * 30),
      y: (h ? top : b.top) + Math.min(h || b.height, 80) * (0.5 + (Math.random() - 0.5) * 0.2),
    };
  }

  /** Horizontal tracks (the menu on a phone, the gallery): bring the element in. */
  private async scrollX(el: Element) {
    const track = el.parentElement?.closest<HTMLElement>("[data-sx]");
    if (!track) return;
    const r = el.getBoundingClientRect();
    const b = track.getBoundingClientRect();
    if (r.left >= b.left + 8 && r.right <= b.right - 8) return;
    const from = track.scrollLeft;
    const to = Math.max(0, Math.min(track.scrollWidth - track.clientWidth, from + r.left - b.left - 24));
    this.e.label(this.e.looks.scroll);
    await this.e.tween(this.e.instant ? 0 : Math.min(900, 300 + Math.abs(to - from) * 0.4) / this.e.speed, (p) => (track.scrollLeft = from + (to - from) * inOut(p)), this.ok);
  }

  /** Eased vertical scroll of the element's scroller, the arrow turned into a rolling mouse wheel. */
  private async scrollY(box: HTMLElement | null, y: number) {
    const root = document.documentElement;
    const from = box ? box.scrollTop : window.scrollY;
    const max = box ? box.scrollHeight - box.clientHeight : root.scrollHeight - innerHeight;
    const to = Math.max(0, Math.min(max, y));
    const d = Math.abs(to - from);
    if (d < 2) return;
    const set = (v: number) => (box ? (box.scrollTop = v) : window.scrollTo(0, v));
    const ms = this.e.instant ? 0 : Math.min(1500, 450 + d * 0.32) / this.e.speed;
    this.e.wheel(to > from ? "down" : "up");
    try {
      await this.e.tween(ms, (p) => set(from + (to - from) * inOut(p)), this.ok);
    } finally {
      this.e.wheel(null);
    }
  }

  /** Roll the wheel until the element sits in the comfortable band of its scroller (no-op when it does). */
  async scroll(el: Element, frac = 0.22) {
    this.check();
    await this.scrollX(el);
    if (isChrome(el)) return;
    const band = bandOf(el);
    const r = el.getBoundingClientRect();
    if (distance({ top: r.top, bottom: r.bottom }, band) === 0) return;
    const box = scrollerOf(el);
    const want = band.top + (band.bottom - band.top) * frac;
    await this.scrollY(box, (box ? box.scrollTop : window.scrollY) + r.top - want);
    await this.wait(80);
  }

  /** Go to an element (horizontal track first), the label saying "looking". */
  async move(el: Element) {
    this.check();
    this.e.label(this.e.looks.look);
    await this.scrollX(el);
    const p = this.pointOn(el);
    await this.moveTo(p.x, p.y);
  }

  /** Reduced motion: be there at once. */
  async jump(el: Element) {
    this.check();
    const box = scrollerOf(el);
    if (!isChrome(el)) {
      const band = bandOf(el);
      const r = el.getBoundingClientRect();
      if (distance({ top: r.top, bottom: r.bottom }, band) > 0) {
        const y = (box ? box.scrollTop : window.scrollY) + r.top - (band.top + (band.bottom - band.top) * 0.22);
        if (box) box.scrollTop = y;
        else window.scrollTo(0, y);
      }
    }
    this.e.setAt(this.pointOn(el));
  }

  async hover(el: Element, ms = 380) {
    this.check();
    el.classList.add("ai-hover");
    hoverEvent(el, this.e.at);
    try {
      await this.wait(ms);
    } finally {
      el.classList.remove("ai-hover");
      hoverEvent(document.body, this.e.at);
    }
  }

  /** Press, ripple, and a real `el.click()`: the same path a visitor's click takes. */
  async click(el: HTMLElement) {
    this.check();
    this.e.label(this.e.looks.click);
    el.classList.add("ai-hover");
    await this.wait(160);
    this.e.down(true);
    await this.wait(90);
    try {
      el.click();
    } finally {
      this.e.down(false);
      el.classList.remove("ai-hover");
    }
    await this.wait(140);
  }

  /**
   * Wait for what a click set in motion (smooth scroll, panel slide, a render)
   * to come to rest. The cursor rides a native scroll with the wheel look.
   */
  async settle() {
    this.check();
    const probe = () => {
      const panel = document.querySelector<HTMLElement>('[data-target="panel"]');
      const rates = document.querySelector('[data-target="rates"]')?.getBoundingClientRect();
      return [window.scrollY, panel?.scrollTop ?? 0, panel?.getBoundingClientRect().left ?? 0, rates?.height ?? 0];
    };
    const t0 = performance.now();
    let last = probe();
    let still = t0;
    await new Promise<void>((res, rej) => {
      const tick = (now: number) => {
        if (!this.ok()) return rej(new Cancelled());
        const cur = probe();
        if (cur.some((v, i) => Math.abs(v - last[i]) > 0.5)) {
          if (cur[0] !== last[0]) this.e.wheel(cur[0] > last[0] ? "down" : "up");
          still = now;
          last = cur;
        }
        if ((now - still > 140 && now - t0 > 160) || now - t0 > 2500) return res();
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    }).finally(() => this.e.wheel(null));
  }

  /** Marker: the cursor drags across the text while the highlight draws itself. */
  async mark(el: HTMLElement) {
    this.check();
    await this.scroll(el, 0.3);
    this.e.label(this.e.looks.mark);
    const rects = el.getClientRects();
    const a = rects[0];
    const z = rects[rects.length - 1];
    if (!a) return;
    const t = this.e.instant ? 0 : Math.min(1100, 420 + a.width * 0.9) / this.e.speed;
    document.documentElement.style.setProperty("--mk", `${t}ms`);
    await this.moveTo(a.left + 2, a.bottom - 4);
    el.classList.add("hl");
    void el.offsetWidth;
    el.classList.add("on");
    if (t) {
      const { x: x0, y: y0 } = this.e.at;
      await this.e.tween(
        t,
        (p) => {
          const k = inOut(p);
          this.e.setAt({ x: x0 + (a.right - 2 - x0) * k, y: y0 + (rects.length > 1 ? (z.bottom - 4 - y0) * k * k : 0) });
        },
        this.ok,
      );
    }
    await this.wait(160);
  }
}

/** Mirror the cursor's hover to listeners that follow a mouse (the project thumbnail). */
function hoverEvent(el: Element, at: { x: number; y: number }) {
  el.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerType: "mouse", clientX: at.x, clientY: at.y }));
}
