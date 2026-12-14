"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import { preloadIntent } from "@/shared/llm/intent";
import { upgradeWhenIdle } from "@/shared/llm/model-tiers";
import { understand, type Understanding } from "@/shared/llm/understand";

import { Loop } from "./Loop";
import { respond, type Reply } from "./respond";
import { SPEEDS, getServerSpeed, getSpeed, setSpeed, subscribeSpeed } from "./speed";
import { suggestions } from "./suggestions";

import { getGhost, register } from "../ghost/api";
import { Bubble } from "../ghost/bubble";
import { resetMarks } from "../ghost/dom";
import { Engine } from "../ghost/engine";
import { GhostLayer } from "../ghost/GhostLayer";
import { play, type Stage } from "../ghost/player";
import { guided, type Last } from "../ghost/tours";
import { strings } from "../i18n";

import "./chat.css";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

/** Carries a line across the language switch (the other page says it on arrival). */
const ARRIVE = "fantome.arrive";
/** Set once the AI has greeted the visitor: once per visit. */
const WELCOMED = "fantome.welcomed";
/** After the entrance, the page settles this long before the welcome. */
const WELCOME_MS = 1200;

const metaOf = (u: Understanding, notSure: string) =>
  [u.intent, u.project ?? u.role, u.confidence.toFixed(2), u.tier, u.unsure ? notSure : null].filter(Boolean).join(" · ");

/**
 * The chat bar: a question goes to the model (shared/llm), the reply is a line
 * in the cursor's speech bubble, with suggestions, or a tour the AI cursor
 * performs on the page. Owns the engine and the bubble; everything it shows
 * comes from fantome/i18n.ts or the content.
 */
export function Chat({ locale, content }: { locale: Locale; content: SiteContent }) {
  const t = strings(locale);
  const [meta, setMeta] = useState("");
  const [crumbs, setCrumbs] = useState<string[]>([]);
  const [phase, setPhase] = useState(0);
  const [chips, setChips] = useState(() => suggestions({ content, locale, t, last: null }));
  const [piloting, setPiloting] = useState(false);
  const [question, setQuestion] = useState("");
  const speed = useSyncExternalStore(subscribeSpeed, getSpeed, getServerSpeed);

  const engine = useRef<Engine | null>(null);
  const bubble = useRef<Bubble | null>(null);
  const last = useRef<Last>(null);
  const dock = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The cursor, its bubble, its take-back listeners, the intro and the welcome: once per page.
  useEffect(() => {
    const ghost = document.getElementById("ghost");
    const pill = document.getElementById("pill");
    const trail = document.querySelector<HTMLCanvasElement>("canvas#trail");
    const said = document.getElementById("bubble");
    const live = document.getElementById("bubble-live");
    if (!ghost || !pill || !trail || !said || !live) return;
    const tt = strings(locale);
    // True while the entrance plays: interrupting it is not "taking back".
    let intro = false;
    // The visitor cut the entrance short: they are busy, no welcome. (A hero's intro taking the cursor over is not that.)
    let interrupted = false;
    let gone = false;
    let welcomeTimer: ReturnType<typeof setTimeout> | undefined;
    const e = new Engine(ghost, pill, trail, tt.chat.cursor, {
      onStart: () => setPiloting(true),
      onEnd: (byUser) => {
        setPiloting(false);
        if (byUser && intro) interrupted = true;
        if (byUser && !intro) {
          // The bubble goes with the controls (bubble.ts); screen readers still hear it.
          b.announce(tt.chat.say.cancel);
          setPhase(0);
        }
      },
    });
    const b = new Bubble(said, live, e);
    e.speed = getSpeed();
    engine.current = e;
    bubble.current = b;
    register(e, b);
    preloadIntent(locale);
    upgradeWhenIdle(locale);

    let arrived: string | null = null;
    try {
      arrived = sessionStorage.getItem(ARRIVE);
      sessionStorage.removeItem(ARRIVE);
    } catch {
      /* storage blocked */
    }
    // Opened on a section (a link to #contact, a reload mid-page): no welcome over it.
    const deep = !!location.hash || scrollY > innerHeight;
    // The welcome: once per visit, near the chat bar, only on a calm page.
    const calm = () => {
      if (gone) return false;
      try {
        if (sessionStorage.getItem(WELCOMED)) return false;
      } catch {
        /* storage blocked: the welcome may come again, that is all */
      }
      const q = input.current;
      return !!q && !q.value && document.activeElement !== q;
    };
    const welcome = () => {
      welcomeTimer = setTimeout(async () => {
        const g = getGhost();
        if (!g || !calm()) return;
        // Another module has the cursor (a hero's intro): let it finish, then greet if still calm.
        if (g.busy) {
          await g.whenIdle();
          await new Promise((res) => (welcomeTimer = setTimeout(res, 800)));
        }
        if (!calm() || g.busy) return;
        if (!b.say(tt.chat.say.welcome, { kind: "welcome" })) return;
        try {
          sessionStorage.setItem(WELCOMED, "1");
        } catch {
          /* see calm() */
        }
      }, WELCOME_MS);
    };

    if (arrived) {
      void e.park();
      b.say(arrived, { kind: "answer" });
    } else {
      let entrance = Promise.resolve(true);
      if (e.instant) void e.park();
      else {
        // Entrance: the cursor arrives, points at the question, then waits.
        intro = true;
        entrance = e
          .start(async (g) => {
            await g.wait(500);
            if (input.current) {
              await g.move(input.current);
              await g.hover(input.current, 600);
            }
          })
          .finally(() => (intro = false));
      }
      if (!deep) void entrance.then(() => !interrupted && welcome());
    }
    return () => {
      gone = true;
      clearTimeout(welcomeTimer);
      register(null);
      b.dispose();
      e.dispose();
      engine.current = null;
      bubble.current = null;
    };
  }, [locale]);

  useEffect(() => {
    if (engine.current) engine.current.speed = speed;
  }, [speed]);

  // The page keeps room for the bar, whatever its height.
  useEffect(() => {
    const el = dock.current;
    if (!el) return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty("--dock", `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => () => clearTimeout(idle.current), []);

  const restLoop = useCallback(() => {
    clearTimeout(idle.current);
    idle.current = setTimeout(() => setPhase(0), 900);
  }, []);

  const perform = useCallback(
    async (reply: Reply) => {
      const e = engine.current;
      const b = bubble.current;
      if (!e || !b) return;
      const ctx = { content, locale, t };
      // One bubble per request; a script that says several lines (the guided tour) says one per step.
      b.request(reply.kind === "tour" && reply.script.filter((a) => a.do === "say").length > 1);
      const say = (text: string) => b.say(text, { kind: "answer" });
      if (reply.kind === "line") {
        e.cancel(false);
        say(reply.say);
        setChips(reply.chips);
        if (reply.last !== undefined) last.current = reply.last;
        restLoop();
        return;
      }
      if (reply.to) {
        try {
          sessionStorage.setItem(ARRIVE, strings(reply.to).chat.say.lang);
        } catch {
          /* the other page simply says nothing */
        }
      }
      clearTimeout(idle.current);
      resetMarks();
      setPhase(2);
      const stage: Stage = {
        say,
        // The same crumb twice in a row (a menu item, then the tour's own) is said once.
        trace: (c) => setCrumbs((cs) => (cs[cs.length - 1] === c ? cs : [...cs, c])),
        phase: setPhase,
        routes: t.chat.route,
        projects: content.projects.map((p) => p.key),
      };
      const done = await e.start((g) => play(g, reply.script, stage));
      last.current = reply.last;
      setChips(suggestions({ ...ctx, last: last.current }));
      if (done) restLoop();
    },
    [content, locale, t, restLoop],
  );

  const ask = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q) return;
      setQuestion("");
      clearTimeout(idle.current);
      // Something else asked: the last answer goes at once.
      bubble.current?.request();
      setPhase(0);
      setCrumbs([]);
      setMeta(`« ${q} »`);
      let u: Understanding;
      try {
        u = await understand(q, locale, content);
      } catch (err) {
        console.error(err);
        setMeta("");
        bubble.current?.say(t.chat.say.error, { kind: "answer" });
        return;
      }
      setMeta(metaOf(u, t.chat.notSure));
      setPhase(1);
      await perform(respond(u, { content, locale, t, question: q, last: last.current }));
    },
    [content, locale, t, perform],
  );

  const tour = useCallback(() => {
    setCrumbs([]);
    setMeta(t.chat.tour);
    void perform({ kind: "tour", script: guided({ content, locale, t }), last: null });
  }, [content, locale, t, perform]);

  return (
    <>
      <div id="pilot" className={piloting ? "on" : undefined} role="status" aria-hidden={!piloting}>
        <i aria-hidden="true" />
        <span>{t.chat.pilot}</span>
        <button type="button" onClick={() => engine.current?.cancel(true)} tabIndex={piloting ? 0 : -1}>
          {t.chat.takeback}
        </button>
      </div>

      <div id="dock" ref={dock} className={piloting ? "piloting" : undefined}>
        <div className="drow">
          <Loop words={t.loop} phase={phase} />
          <div className="speed" role="group" aria-label={t.chat.speed}>
            {SPEEDS.map((v) => (
              <button key={v} type="button" aria-pressed={speed === v} onClick={() => setSpeed(v)}>
                {v === 0 ? t.chat.instant : `×${v}`}
              </button>
            ))}
          </div>
        </div>
        <p className="caption" aria-hidden="true">
          {meta}
          {meta && crumbs.length > 0 && "  ·  "}
          {crumbs.map((c, i) => (
            <span key={i}>
              {i > 0 && " › "}
              {i === crumbs.length - 1 ? <b>{c}</b> : c}
            </span>
          ))}
        </p>
        <div className="chips" role="group" aria-label={t.chat.suggestions} data-sx="">
          <button type="button" className="tour" onClick={tour}>
            {t.chat.tour}
          </button>
          {chips.map((c) => (
            <button key={c} type="button" onClick={() => void ask(c)}>
              {c}
            </button>
          ))}
        </div>
        <form
          className="ask"
          autoComplete="off"
          onSubmit={(ev) => {
            ev.preventDefault();
            void ask(question);
          }}
        >
          <input
            ref={input}
            className="q"
            name="q"
            enterKeyHint="send"
            value={question}
            onChange={(ev) => setQuestion(ev.target.value)}
            placeholder={piloting ? t.chat.piloting : t.ask.placeholder}
            aria-label={t.ask.label}
          />
          {/* Styled like the panel's "next project": label top-left, arrow sliding on hover. */}
          <button className="go" type="submit">
            <span>{t.ask.go}</span>
            <span className="arr" aria-hidden="true">
              →
            </span>
          </button>
        </form>
      </div>

      <GhostLayer who={t.chat.cursor.idle} />
    </>
  );
}
