/**
 * The hero's dot grid: a design-tool canvas the AI builds on. Dots near the
 * AI's cursor (and the visitor's pointer) light up lime and lean away; a
 * piece snapping into place sends a ring through the grid. Canvas 2D, a few
 * thousand dots, drawn only while something moves and the hero is on screen.
 * Reduced motion: drawn once, still. Client only; `dispose()` in the cleanup.
 */
import { getGhost, subscribeGhost } from "../../ghost/api";

interface Ripple {
  x: number;
  y: number;
  t: number;
}

const RADIUS = 150;
const RING_MS = 1100;
const RING_SPEED = 0.85; // px per ms

export class Field {
  private ctx: CanvasRenderingContext2D | null;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private xs = new Float32Array(0);
  private ys = new Float32Array(0);
  private ripples: Ripple[] = [];
  /** How present the grid is: 1 while it is a wireframe, lower once built. */
  private level = 1;
  private target = 1;
  private glow = 0;
  private ptr: { x: number; y: number } | null = null;
  private raf = 0;
  private onScreen = true;
  private colors = { base: "#888", hi: "#d4f53c" };
  private off: (() => void)[] = [];
  private ghostEl: HTMLElement | null = null;
  /** Where the lights were last frame: a frame that changes nothing ends the loop. */
  private lastKey = "";

  constructor(
    private canvas: HTMLCanvasElement,
    private host: HTMLElement,
    private still: boolean,
  ) {
    this.ctx = canvas.getContext("2d");
    const ro = new ResizeObserver(() => this.resize());
    ro.observe(host);
    this.off.push(() => ro.disconnect());
    const io = new IntersectionObserver(([e]) => {
      this.onScreen = e.isIntersecting;
      if (this.onScreen) this.wake();
    });
    io.observe(host);
    this.off.push(() => io.disconnect());
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const recolor = () => {
      this.readColors();
      this.wake(true);
    };
    scheme.addEventListener("change", recolor);
    this.off.push(() => scheme.removeEventListener("change", recolor));
    const mo = new MutationObserver(recolor);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    this.off.push(() => mo.disconnect());
    if (!still) {
      const move = (e: PointerEvent) => {
        const r = host.getBoundingClientRect();
        const inside = e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
        this.ptr = inside && e.isTrusted ? { x: e.clientX - r.left, y: e.clientY - r.top } : null;
        if (inside) this.wake();
      };
      const leave = () => (this.ptr = null);
      addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      this.off.push(() => removeEventListener("pointermove", move));
      this.off.push(() => document.documentElement.removeEventListener("pointerleave", leave));
      this.off.push(subscribeGhost(() => this.wake()));
    }
    this.readColors();
    this.resize();
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.off.forEach((f) => f());
    this.off = [];
  }

  /** The wireframe look: a bright grid. */
  draft() {
    this.target = 1;
    this.wake();
  }

  /** The built look: a faint grid (at once when `now`). */
  calm(now = false) {
    this.target = 0.4;
    if (now || this.still) this.level = this.target;
    this.wake(true);
  }

  /** A ring from a point of the viewport. */
  ripple(clientX: number, clientY: number) {
    if (this.still) return;
    const r = this.host.getBoundingClientRect();
    this.ripples.push({ x: clientX - r.left, y: clientY - r.top, t: performance.now() });
    this.wake();
  }

  private readColors() {
    const cs = getComputedStyle(this.canvas);
    this.colors = { base: cs.outlineColor, hi: cs.color };
  }

  private resize() {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.dpr = Math.min(2, devicePixelRatio || 1);
    this.w = w;
    this.h = h;
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    const gap = w < 600 ? 22 : 28;
    const cols = Math.floor(w / gap);
    const rows = Math.floor(h / gap);
    const ox = (w - (cols - 1) * gap) / 2;
    const oy = gap / 2;
    const n = cols * rows;
    this.xs = new Float32Array(n);
    this.ys = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      this.xs[i] = ox + (i % cols) * gap;
      this.ys[i] = oy + Math.floor(i / cols) * gap;
    }
    this.wake(true);
  }

  /** Start drawing; `force` draws one frame even when nothing moves. */
  private wake(force = false) {
    if (this.raf || !this.ctx) return;
    if (!this.onScreen && !force) return;
    this.raf = requestAnimationFrame((t) => this.frame(t));
  }

  /** The AI cursor in canvas coordinates, with how lit it is (0 when hidden). */
  private ghost(): { x: number; y: number; k: number } | null {
    this.ghostEl ??= document.getElementById("ghost");
    const g = this.ghostEl;
    if (!g || !g.classList.contains("show")) return null;
    const gr = g.getBoundingClientRect();
    const hr = this.host.getBoundingClientRect();
    return { x: gr.left - hr.left, y: gr.top - hr.top, k: g.classList.contains("idle") ? 0.35 : 1 };
  }

  private frame(now: number) {
    this.raf = 0;
    const ctx = this.ctx;
    if (!ctx) return;
    const still = this.still;
    // Ease the grid's presence toward its target.
    this.level += (this.target - this.level) * (still ? 1 : 0.08);
    if (Math.abs(this.target - this.level) < 0.005) this.level = this.target;
    this.ripples = this.ripples.filter((r) => now - r.t < RING_MS);

    const gh = still ? null : this.ghost();
    const inHost = gh && gh.x > -RADIUS && gh.y > -RADIUS && gh.x < this.w + RADIUS && gh.y < this.h + RADIUS;
    const lights: { x: number; y: number; k: number }[] = [];
    if (inHost) lights.push(gh);
    if (this.ptr) lights.push({ ...this.ptr, k: 0.6 });
    // The glow fades in and out rather than popping.
    const glowTo = lights.length ? 1 : 0;
    this.glow += (glowTo - this.glow) * 0.15;
    if (Math.abs(glowTo - this.glow) < 0.01) this.glow = glowTo;
    const key = lights.map((l) => `${l.x | 0},${l.y | 0},${l.k}`).join(";");
    const lightsMoved = key !== this.lastKey;
    this.lastKey = key;

    const { dpr, xs, ys } = this;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, this.w, this.h);
    const baseA = 0.32 + 0.38 * this.level;
    const size = 1.6;
    ctx.fillStyle = this.colors.base;
    ctx.globalAlpha = baseA;
    // First pass: plain dots; lit ones are kept for the second.
    const lit: number[] = [];
    const amt: number[] = [];
    const dx: number[] = [];
    const dy: number[] = [];
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      const y = ys[i];
      let hi = 0;
      let px = 0;
      let py = 0;
      for (const l of lights) {
        const ex = x - l.x;
        const ey = y - l.y;
        const d = Math.hypot(ex, ey);
        if (d < RADIUS) {
          const f = (1 - d / RADIUS) ** 2 * l.k * this.glow;
          hi = Math.max(hi, f);
          if (d > 0.1) {
            px += (ex / d) * f * 7;
            py += (ey / d) * f * 7;
          }
        }
      }
      for (const r of this.ripples) {
        const age = now - r.t;
        const ring = age * RING_SPEED;
        const ex = x - r.x;
        const ey = y - r.y;
        const d = Math.hypot(ex, ey);
        const f = Math.exp(-(((d - ring) / 26) ** 2)) * (1 - age / RING_MS);
        if (f > 0.02) {
          hi = Math.max(hi, f);
          if (d > 0.1) {
            px += (ex / d) * f * 5;
            py += (ey / d) * f * 5;
          }
        }
      }
      if (hi > 0.04) {
        lit.push(i);
        amt.push(hi);
        dx.push(px);
        dy.push(py);
      } else ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.fillStyle = this.colors.hi;
    for (let j = 0; j < lit.length; j++) {
      const i = lit[j];
      const a = Math.min(1, amt[j]);
      const s = size + a * 1.8;
      ctx.globalAlpha = Math.max(baseA, a);
      ctx.fillRect(xs[i] + dx[j] - s / 2, ys[i] + dy[j] - s / 2, s, s);
    }
    ctx.globalAlpha = 1;

    // A resting cursor keeps its glow drawn; only change needs frames.
    const moving = this.level !== this.target || this.ripples.length > 0 || this.glow !== glowTo || lightsMoved || !!getGhost()?.busy;
    if (!still && this.onScreen && moving) this.raf = requestAnimationFrame((t) => this.frame(t));
  }
}
