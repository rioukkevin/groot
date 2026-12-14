/**
 * Driving the AI cursor from another module (the games, for instance).
 *
 * The chat owns the engine and registers it here; anyone else asks for it at
 * call time with `getGhost()` (null before the chat has mounted, and the
 * engine is recreated when the language changes, so never keep the object).
 * See "Driving the cursor from another module" in fantome/README.md.
 *
 * Every call is one run of the engine: a person's wheel, touch, click outside
 * the chat, Esc or navigation key cancels it, and so does a question asked in
 * the chat (it replaces any run). A cancelled run resolves `false`.
 * Client only.
 */
import { useSyncExternalStore } from "react";

import type { Bubble, SayOptions } from "./bubble";
import type { Engine, Gestures, RunOptions } from "./engine";
import type { SpeechKind } from "./speech";

export type { Gestures, RunOptions, SayOptions, SpeechKind };

export interface PlayOptions extends RunOptions {
  /** What the pill says while the cursor heads there (e.g. "joue" / "plays"). */
  label?: string;
  /** Pause on the element before clicking (ms, default 220). */
  hoverMs?: number;
}

export interface GhostApi {
  /** True while a run is on (a chat tour, or another module's). */
  readonly busy: boolean;
  /** Resolves as soon as no run is on (at once if none). */
  whenIdle(): Promise<void>;
  /** Any choreography as one run; the gestures throw when cancelled, let them. */
  drive(fn: (g: Gestures) => Promise<void>, opts?: RunOptions): Promise<boolean>;
  /** Scroll the element into its comfortable band if needed, then glide onto it. */
  moveTo(el: Element, opts?: PlayOptions): Promise<boolean>;
  /** Press, ripple and a real `el.click()` (untrusted event), where the cursor is now on `el`. */
  click(el: HTMLElement, opts?: PlayOptions): Promise<boolean>;
  /** Move, hover briefly, click: one run, so the cursor does not park in between. */
  play(el: HTMLElement, opts?: PlayOptions): Promise<boolean>;
  /** Fly back above the chat bar, dimmed (no-op while a run is on). */
  park(): Promise<void>;
  /** Stop the current run, whoever started it (not reported as a take-back). */
  cancel(): void;
  /**
   * One line in the speech bubble next to the cursor (and the screen readers'
   * live region). Default kind "comment": never over the chat's answer, and
   * at most one at a time; see fantome/ghost/speech.ts. True when shown.
   */
  say(text: string, opts?: SayOptions): boolean;
  /** Take the bubble away now. */
  hush(): void;
  /**
   * A waving hand instead of the arrow (`#ghost.wave`, see ghost.css): only
   * while no run is on and no answer is being read; a run starting takes it
   * away, and it does not come back by itself. `wave(false)` takes it away.
   */
  wave(on: boolean): void;
}

let engine: Engine | null = null;
let bubble: Bubble | null = null;
let api: GhostApi | null = null;
const listeners = new Set<() => void>();
let unsub: (() => void) | undefined;
const emit = () => listeners.forEach((f) => f());

/** The cursor's element (GhostLayer.tsx), found by id like the engine does. */
const ghostEl = () => document.getElementById("ghost");
const setWave = (on: boolean) => ghostEl()?.classList.toggle("wave", on);
/** The chat's answer is in the speech bubble (bubble.ts sets these). */
const answering = () => !!document.querySelector('#bubble.on[data-kind="answer"]');

/** Other modules default to quiet runs that rest where they end. */
const runOpts = ({ quiet = true, park = false, anchored = false }: RunOptions = {}): RunOptions => ({ quiet, park, anchored });

function wrap(e: Engine, b: Bubble | null): GhostApi {
  const drive = (fn: (g: Gestures) => Promise<void>, o?: RunOptions) => e.start(fn, runOpts(o));
  const go = async (g: Gestures, el: Element, label?: string) => {
    await g.scroll(el);
    await g.move(el);
    if (label) g.label(label);
  };
  return {
    get busy() {
      return e.busy;
    },
    whenIdle: () =>
      new Promise<void>((res) => {
        if (!e.busy) return res();
        const off = e.subscribe(() => {
          if (e.busy) return;
          off();
          res();
        });
      }),
    drive,
    moveTo: (el, o = {}) => drive((g) => go(g, el, o.label), o),
    click: (el, o = {}) =>
      drive(async (g) => {
        if (o.label) g.label(o.label);
        await g.click(el);
      }, o),
    play: (el, o = {}) =>
      drive(async (g) => {
        await go(g, el, o.label);
        await g.hover(el, o.hoverMs ?? 220);
        await g.click(el);
      }, o),
    park: () => e.park(),
    cancel: () => e.cancel(false),
    say: (text, o) => b?.say(text, o) ?? false,
    hush: () => b?.hush(),
    wave: (on) => setWave(on && !e.busy && !answering()),
  };
}

/** @internal The chat registers its engine and speech bubble (null on unmount). */
export function register(e: Engine | null, b: Bubble | null = null) {
  unsub?.();
  unsub = e?.subscribe(() => {
    if (e.busy) setWave(false); // a run starts: back to the arrow
    emit();
  });
  if (!e) setWave(false);
  engine = e;
  bubble = e ? b : null;
  api = e ? wrap(e, bubble) : null;
  emit();
}

/** The cursor, or null before the chat has mounted. Ask at call time. */
export const getGhost = (): GhostApi | null => api;

/** Called when the cursor appears, goes, starts or ends a run. Returns the unsubscribe. */
export function subscribeGhost(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const getBusy = () => !!engine?.busy;
const getApi = () => api;

/** React: `{ ghost, busy }`, re-rendering when either changes. `ghost` is null until ready. */
export function useGhost(): { ghost: GhostApi | null; busy: boolean } {
  const ghost = useSyncExternalStore(subscribeGhost, getApi, () => null);
  const busy = useSyncExternalStore(subscribeGhost, getBusy, () => false);
  return { ghost, busy };
}
