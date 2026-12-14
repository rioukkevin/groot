/**
 * The AI's speech bubble: one line at a time, next to the cursor. speech.ts
 * decides what may be said, perch.ts where the bubble sits; this shows it.
 *
 * - It follows the cursor smoothly (a short ease toward its perch each frame),
 *   keeping clear of the element the cursor points at, the header, the pilot
 *   banner and the chat bar.
 * - The text types in quickly; its reading time starts once typed, and not
 *   before the run that said it is over (a tour says its line first, then moves).
 * - A click on it, Esc, a take-back or a new question makes it go.
 * - Screen readers get every line, whole, through a polite live region.
 * - Reduced motion or instant speed: no typing, no travel, a fade.
 *
 * Client only; created by the chat next to the engine, `dispose()` with it.
 */
import { perch, type Box, type Size } from "./perch";
import { Speech, readMs, typeMs, type SpeechKind } from "./speech";

import type { Engine } from "./engine";

export interface SayOptions {
  /** "answer" (the chat's reply), "comment" (a game's remark), "welcome". Default "comment". */
  kind?: SpeechKind;
  /** An element to keep clear of besides the one the cursor points at (a game's board). */
  near?: Element | null;
}

/** Things this big are not "the element pointed at": the bubble only avoids the cursor then. */
const MAX_AVOID = 0.6;
/** Once read, the line still waits this long after the run that said it ends. */
const AFTER_RUN_MS = 2500;
/** The leave transition (bubble.css). */
const OUT_MS = 220;
/** The tail stays this far inside the bubble's rounded corners. */
const TAIL_MIN = 22;

export class Bubble {
  private speech = new Speech();
  private said: HTMLElement;
  private unsaid: HTMLElement;
  private near: Element | null = null;
  private size: Size = { w: 0, h: 0 };
  private pos: { x: number; y: number } | null = null;
  private raf = 0;
  private last = 0;
  private timers: ReturnType<typeof setTimeout>[] = [];
  private typing = 0;
  private liveTimer: ReturnType<typeof setTimeout> | undefined;
  private off: (() => void)[] = [];

  constructor(
    private el: HTMLElement,
    private live: HTMLElement,
    private engine: Engine,
  ) {
    this.said = el.querySelector(".said") as HTMLElement;
    this.unsaid = el.querySelector(".unsaid") as HTMLElement;
    const dismiss = () => this.hush();
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape" && this.speech.shown) this.hush();
    };
    const resize = () => this.measure();
    el.addEventListener("click", dismiss);
    window.addEventListener("keydown", key);
    window.addEventListener("resize", resize);
    engine.onTakeBack = dismiss;
    // The welcome is for an idle page: any run (a hero's intro, a game) sends it away.
    const unsub = engine.subscribe(() => {
      if (engine.busy && this.speech.shown?.kind === "welcome") this.hush();
    });
    this.off.push(
      () => el.removeEventListener("click", dismiss),
      () => window.removeEventListener("keydown", key),
      () => window.removeEventListener("resize", resize),
      unsub,
      () => (engine.onTakeBack = undefined),
    );
  }

  dispose() {
    this.hush();
    clearTimeout(this.liveTimer);
    this.off.forEach((f) => f());
    this.off = [];
  }

  /** The visitor asked something: the bubble goes, the next answer may speak (`multi`: a tour, once per step). */
  request(multi = false) {
    this.hide();
    this.speech.request(multi);
  }

  /** Shows `text` next to the cursor if the rules allow it (see speech.ts). True when shown. */
  say(text: string, { kind = "comment", near = null }: SayOptions = {}): boolean {
    const line = this.speech.say(text, kind);
    if (!line) return false;
    this.clearTimers();
    this.near = near;
    // The whole line is laid out from the start (the unsaid part invisible): the bubble never resizes while typing.
    this.said.textContent = "";
    this.unsaid.textContent = text;
    this.measure();
    this.announce(text);
    const fresh = !this.el.classList.contains("on");
    if (fresh) this.pos = null;
    this.el.classList.add("on");
    this.el.dataset.kind = kind;
    this.follow();
    this.type(text, () => this.later(() => this.expire(line), readMs(text)));
    return true;
  }

  /** For screen readers only: a line that needs no bubble (the controls are back). */
  announce(text: string) {
    // The whole line at once; emptied first, so the same line twice is still read.
    clearTimeout(this.liveTimer);
    this.live.textContent = "";
    this.liveTimer = setTimeout(() => (this.live.textContent = text), 60);
  }

  /** Dismiss the line now (a click on it, Esc, a take-back). */
  hush() {
    this.speech.clear();
    this.hide();
  }

  private hide() {
    this.clearTimers();
    if (!this.el.classList.contains("on")) return;
    this.el.classList.remove("on");
    this.later(() => {
      if (this.el.classList.contains("on")) return;
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      this.near = null;
    }, OUT_MS);
  }

  /** Read: it goes, unless the run that said it is still on (then a little after it ends). */
  private expire(line: object) {
    if (this.speech.shown !== line) return;
    if (!this.engine.busy) return this.hush();
    const off = this.engine.subscribe(() => {
      if (this.engine.busy) return;
      off();
      this.later(() => {
        if (this.speech.shown === line) this.hush();
      }, AFTER_RUN_MS);
    });
    this.off.push(off);
  }

  private type(text: string, done: () => void) {
    cancelAnimationFrame(this.typing);
    const ms = this.engine.instant ? 0 : typeMs(text);
    if (!ms) {
      this.said.textContent = text;
      this.unsaid.textContent = "";
      return done();
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const n = Math.round(text.length * Math.min(1, (now - t0) / ms));
      this.said.textContent = text.slice(0, n);
      this.unsaid.textContent = text.slice(n);
      if (n < text.length) this.typing = requestAnimationFrame(tick);
      else done();
    };
    this.typing = requestAnimationFrame(tick);
  }

  private measure() {
    this.size = { w: this.el.offsetWidth, h: this.el.offsetHeight };
  }

  /** The free part of the viewport: below the header (and the pilot banner), above the chat bar. */
  private bounds(): Box {
    const pilot = document.getElementById("pilot");
    const dock = document.getElementById("dock")?.getBoundingClientRect();
    const hd = document.getElementById("top")?.getBoundingClientRect().bottom ?? 56;
    const top = pilot?.classList.contains("on") ? pilot.getBoundingClientRect().bottom : hd;
    return { left: 8, top: top + 8, right: innerWidth - 8, bottom: (dock ? dock.top : innerHeight) - 8 };
  }

  /** What not to cover: the board passed in, else the element the cursor points at, if it is not the whole page. */
  private avoid(): Box | null {
    const el = this.near ?? this.engine.aim;
    if (!el?.isConnected) return null;
    const r = el.getBoundingClientRect();
    if (!r.width || r.height > innerHeight * MAX_AVOID) return null;
    return r;
  }

  private follow() {
    if (this.raf) return;
    this.last = performance.now();
    const frame = (now: number) => {
      const dt = Math.min(64, now - this.last);
      this.last = now;
      const at = this.engine.at;
      if (at.x >= 0) {
        const p = perch(at, this.size, this.bounds(), this.avoid());
        const snap = !this.pos || this.engine.instant;
        // An ease toward the perch: smooth on the cursor's heels, never late by much.
        const k = snap ? 1 : 1 - Math.exp(-dt / 70);
        const cur = this.pos ?? p;
        this.pos = { x: cur.x + (p.x - cur.x) * k, y: cur.y + (p.y - cur.y) * k };
        this.el.style.transform = `translate3d(${this.pos.x.toFixed(1)}px,${this.pos.y.toFixed(1)}px,0)`;
        // The tail points at the cursor wherever the bubble is in its ease.
        const tail = Math.max(TAIL_MIN, Math.min(this.size.w - TAIL_MIN, at.x - this.pos.x));
        this.el.style.setProperty("--tail", `${tail.toFixed(1)}px`);
        this.el.dataset.vert = p.vert;
      }
      this.raf = requestAnimationFrame(frame);
    };
    this.raf = requestAnimationFrame(frame);
  }

  private later(fn: () => void, ms: number) {
    this.timers.push(setTimeout(fn, ms));
  }

  private clearTimers() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    cancelAnimationFrame(this.typing);
  }
}
