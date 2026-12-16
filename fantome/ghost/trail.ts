/**
 * The cursor's trail: a tapering, fading stroke behind the cursor, drawn on a
 * full-screen canvas. As thick as WIDTH right at the cursor, thinning to 0px
 * and fading to transparent further back; samples expire with age, so when
 * the cursor stops the tail retracts into it on its own.
 *
 * The shape is a strip of quads sharing their edges (one fill each, its own
 * alpha): no round caps overlapping, so no darker beads at the joints.
 * The rAF loop runs only while there is something to draw. Client only.
 */

interface Sample {
  x: number;
  y: number;
  t: number;
}

/** How long a sample stays in the tail (ms). */
const LIFE = 420;
/** The tail never gets longer than this (px). */
const MAX_LENGTH = 320;
/** Opacity right at the cursor. */
const ALPHA = 0.6;

export class Trail {
  /** Stroke width at the cursor, px (the circle on touch gets a wider one). */
  width = 1.5;
  private pts: Sample[] = [];
  private raf = 0;
  private color = "";
  private ctx: CanvasRenderingContext2D | null;
  private dpr = 1;
  private dark = matchMedia("(prefers-color-scheme: dark)");

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext("2d");
    this.resize();
    addEventListener("resize", this.resize);
    this.dark.addEventListener("change", this.recolor);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    removeEventListener("resize", this.resize);
    this.dark.removeEventListener("change", this.recolor);
    this.pts = [];
  }

  /** The cursor is now at (x, y). */
  push(x: number, y: number) {
    const last = this.pts[this.pts.length - 1];
    if (last && Math.hypot(x - last.x, y - last.y) < 0.75) return;
    this.pts.push({ x, y, t: performance.now() });
    if (!this.raf) {
      if (!this.color) this.recolor();
      this.raf = requestAnimationFrame(this.frame);
    }
  }

  /** A jump (teleport, reduced motion): no stroke across the screen. */
  clear() {
    this.pts = [];
  }

  /** Reads the accent again (the theme changed, or the page took another accent). */
  recolor = () => {
    this.color = getComputedStyle(this.canvas).color;
  };

  private resize = () => {
    this.dpr = Math.min(devicePixelRatio || 1, 3);
    this.canvas.width = Math.round(innerWidth * this.dpr);
    this.canvas.height = Math.round(innerHeight * this.dpr);
  };

  private frame = (now: number) => {
    const { ctx, canvas } = this;
    this.raf = 0;
    if (!ctx) return;
    // Expire by age, then by length (walking back from the head).
    while (this.pts.length && now - this.pts[0].t > LIFE) this.pts.shift();
    const pts = this.pts;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (pts.length < 2) {
      if (pts.length) this.raf = requestAnimationFrame(this.frame);
      return;
    }
    // Distance from the head of each sample.
    const d = new Array<number>(pts.length);
    d[pts.length - 1] = 0;
    let first = 0;
    for (let i = pts.length - 2; i >= 0; i--) {
      d[i] = d[i + 1] + Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
      if (d[i] > MAX_LENGTH) {
        first = i + 1;
        break;
      }
    }
    if (first > 0) {
      pts.splice(0, first);
      d.splice(0, first);
    }
    const total = d[0] || 1;
    // Left and right edges: the width tapers from the head to 0 at the tail.
    const lx: number[] = [];
    const ly: number[] = [];
    const rx: number[] = [];
    const ry: number[] = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(n - 1, i + 1)];
      let nx = -(b.y - a.y);
      let ny = b.x - a.x;
      const len = Math.hypot(nx, ny) || 1;
      nx /= len;
      ny /= len;
      const half = (this.width / 2) * (1 - d[i] / total);
      lx.push(pts[i].x + nx * half);
      ly.push(pts[i].y + ny * half);
      rx.push(pts[i].x - nx * half);
      ry.push(pts[i].y - ny * half);
    }
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.fillStyle = this.color;
    for (let i = 0; i < n - 1; i++) {
      const u = (d[i] + d[i + 1]) / 2 / total;
      ctx.globalAlpha = ALPHA * (1 - u) ** 1.3;
      ctx.beginPath();
      ctx.moveTo(lx[i], ly[i]);
      ctx.lineTo(lx[i + 1], ly[i + 1]);
      ctx.lineTo(rx[i + 1], ry[i + 1]);
      ctx.lineTo(rx[i], ry[i]);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    this.raf = requestAnimationFrame(this.frame);
  };
}
