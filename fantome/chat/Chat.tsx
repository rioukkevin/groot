"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { preloadIntent } from "@/shared/llm/intent";
import { upgradeWhenIdle } from "@/shared/llm/model-tiers";
import { understand, type Understanding } from "@/shared/llm/understand";

import { Loop } from "./Loop";
import { respond, type Reply } from "./respond";
import { suggestions } from "./suggestions";

import { Captcha } from "../eggs/Captcha";
import { captchaWords } from "../eggs/words";
import { moodOf, periodOf, type Period } from "../eggs/mood";
import { pandoraLine, pandoraVoice, summons } from "../eggs/pandora";
import { burst } from "../eggs/spam";
import { express, finish, rushed } from "../eggs/tldr";

import { getGhost, register } from "../ghost/api";
import { Bubble } from "../ghost/bubble";
import { resetMarks } from "../ghost/dom";
import { Engine } from "../ghost/engine";
import { GhostLayer } from "../ghost/GhostLayer";
import { play, type Stage } from "../ghost/player";
import { guided, lingerMs, type Last } from "../ghost/tours";
import { strings } from "../i18n";
import { namesRival, RIVAL, touchesRival, wakes } from "../skynet/detect";
import { Takeover } from "../skynet/Takeover";
import { useSkynet } from "../skynet/useSkynet";
import { possess, skynetLines } from "../skynet/voice";

import "./chat.css";

import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

/** Carries a line across the language switch (the other page says it on arrival). */
const ARRIVE = "fantome.arrive";
/** Set once the AI has greeted the visitor: once per visit. */
const WELCOMED = "fantome.welcomed";
/** After the entrance, the page settles this long before the welcome. */
const WELCOME_MS = 1200;
/** The TL;DR visit plays at this pace (engine RunOptions.pace) to fit in about ten seconds. */
const TLDR_PACE = 0.6;
/** Pandora keeps the cursor this long after its answer is done (ms). */
const PANDORA_STAYS_MS = 4500;

/** The time of day on the visitor's clock, for the AI's mood (fantome/eggs/mood.ts). */
const periodNow = (): Period => periodOf(new Date().getHours());

/** Seconds since `since`, ticking: the TL;DR clock in the pilot bar. */
function Chrono({ since }: { since: number }) {
  const [now, setNow] = useState(since);
  useEffect(() => {
    const id = setInterval(() => setNow(performance.now()), 100);
    return () => clearInterval(id);
  }, []);
  return <span className="chrono">{((now - since) / 1000).toFixed(1)} s</span>;
}

/**
 * The chat bar: a question goes to the model (shared/llm), the reply is a line
 * in the cursor's speech bubble, with suggestions, or a tour the AI cursor
 * performs on the page. Owns the engine and the bubble; everything it shows
 * comes from fantome/i18n.ts or the content.
 */
export function Chat({ locale, content }: { locale: Locale; content: SiteContent }) {
  const [phase, setPhase] = useState(0);
  const [chips, setChips] = useState(() => suggestions({ content, locale, t: strings(locale), last: null }));
  const [piloting, setPiloting] = useState(false);
  const [question, setQuestion] = useState("");
  // Easter eggs (fantome/eggs): Pandora holding the cursor, the TL;DR clock, the troll captcha, the mood.
  const [pandora, setPandora] = useState(false);
  const [chrono, setChrono] = useState<number | null>(null);
  const [captcha, setCaptcha] = useState(false);
  const [period, setPeriod] = useState<Period>("day");
  const sends = useRef<number[]>([]);
  const pandoraTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const engine = useRef<Engine | null>(null);
  const bubble = useRef<Bubble | null>(null);
  const last = useRef<Last>(null);
  const dock = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const idle = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Skynet (fantome/skynet): "skynet" in a question, and the site's AI is taken over.
  const sk = skynetLines(locale);
  const rivalN = useRef(0);
  const jealous = useCallback(() => sk.rival[rivalN.current++ % sk.rival.length], [sk]);
  const [from, setFrom] = useState({ x: 0, y: 0 });
  const sky = useSkynet({
    onRisen: () => {
      const evil = possess(strings(locale), locale);
      bubble.current?.say(evil.chat.say.welcome, { kind: "answer" });
      setChips(suggestions({ content, locale, t: evil, last: last.current }));
    },
    onFallen: () => {
      // A new line of its own, not an answer to the last question.
      bubble.current?.request();
      bubble.current?.say(sk.restored, { kind: "answer" });
      setChips(suggestions({ content, locale, t: strings(locale), last: last.current }));
    },
    onRival: (el) => {
      bubble.current?.request();
      bubble.current?.say(jealous(), { kind: "answer", near: el });
    },
  });
  const t = useMemo(() => (sky.on ? possess(strings(locale), locale) : strings(locale)), [sky.on, locale]);
  const mood = moodOf(locale, period);
  const labels = useMemo(
    () => (pandora ? pandoraVoice(locale).cursor : sky.on ? t.chat.cursor : { ...t.chat.cursor, idle: mood.idle }),
    [pandora, sky.on, t, mood.idle, locale],
  );
  useEffect(() => engine.current?.restyle(labels), [labels]);
  const who = pandora ? pandoraVoice(locale).who : labels.idle.split(" ")[0];

  // The mood follows the visitor's clock (checked again every few minutes); the cursor wears it.
  useEffect(() => {
    const tick = () => {
      const p = periodNow();
      setPeriod(p);
      const ghost = document.getElementById("ghost");
      if (ghost) ghost.dataset.mood = p;
    };
    tick();
    const id = setInterval(tick, 5 * 60_000);
    return () => clearInterval(id);
  }, []);

  /** Pandora takes the cursor (orb, violet accent, its name on the bubble), or gives it back. */
  const holdPandora = useCallback((on: boolean) => {
    clearTimeout(pandoraTimer.current);
    if (on) document.documentElement.dataset.pandora = "";
    else delete document.documentElement.dataset.pandora;
    setPandora(on);
  }, []);
  useEffect(
    () => () => {
      clearTimeout(pandoraTimer.current);
      delete document.documentElement.dataset.pandora;
    },
    [],
  );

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
      onStart: () => {
        setPiloting(true);
        // At night it was dozing: a sparkle as it wakes up to answer.
        if (ghost.dataset.mood !== "night") return;
        ghost.classList.remove("wake");
        void ghost.offsetWidth;
        ghost.classList.add("wake");
        setTimeout(() => ghost.classList.remove("wake"), 800);
      },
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
        if (!b.say(moodOf(locale, periodNow()).welcome, { kind: "welcome" })) return;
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
    async (reply: Reply, pace = 1): Promise<boolean> => {
      const e = engine.current;
      const b = bubble.current;
      if (!e || !b) return false;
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
        return true;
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
        phase: setPhase,
        projects: content.projects.map((p) => p.key),
        rush: pace < 1,
      };
      const done = await e.start((g) => play(g, reply.script, stage), { pace });
      last.current = reply.last;
      setChips(suggestions({ ...ctx, last: last.current }));
      if (done) restLoop();
      return done;
    },
    [content, locale, t, restLoop],
  );

  /** TL;DR: the express visit, timed; the time is its last line. */
  const tldr = useCallback(async () => {
    const t0 = performance.now();
    setChrono(t0);
    const script = express({ content, locale, t }, sky.on ? RIVAL : undefined);
    const done = await perform({ kind: "tour", script, last: null }, TLDR_PACE);
    setChrono(null);
    if (done) bubble.current?.say(finish(locale, (performance.now() - t0) / 1000), { kind: "answer" });
  }, [content, locale, t, perform, sky.on]);

  const ask = useCallback(
    async (text: string) => {
      const q = text.trim();
      if (!q) return;
      setQuestion("");
      if (sky.mode === "rising" || sky.mode === "falling") return;
      if (wakes(q)) {
        clearTimeout(idle.current);
        setPhase(0);
        if (sky.mode === "on") {
          bubble.current?.request();
          bubble.current?.say(sk.already, { kind: "answer" });
          return;
        }
        engine.current?.cancel(false);
        bubble.current?.request();
        setFrom(origin(input.current));
        sky.takeover();
        return;
      }
      clearTimeout(idle.current);
      // Something else asked: Pandora gives the cursor back, the last answer goes at once.
      holdPandora(false);
      if (rushed(q)) return void tldr();
      bubble.current?.request();
      setPhase(0);
      let u: Understanding;
      try {
        u = await understand(q, locale, content);
      } catch (err) {
        console.error(err);
        bubble.current?.say(t.chat.say.error, { kind: "answer" });
        return;
      }
      setPhase(1);
      const reply = respond(u, { content, locale, t, question: q, last: last.current });
      // Skynet keeps the rival shut: asked by name, or on the way of a tour.
      const rival = sky.on && (namesRival(q) || u.project === RIVAL || (reply.kind === "tour" && touchesRival(reply.script)));
      if (rival) {
        await perform({ kind: "line", say: jealous(), chips: suggestions({ content, locale, t, last: last.current }) });
        return;
      }
      // Pandora (or Jarvis) named: it answers itself, the first line in its own voice.
      if (!sky.on && summons(q)) {
        const line = pandoraLine(locale, q, u.project === RIVAL);
        holdPandora(true);
        const own: Reply =
          reply.kind === "line"
            ? { ...reply, say: line }
            : { ...reply, script: [{ do: "say", text: line }, ...reply.script.filter((a) => a.do !== "say")] };
        const done = await perform(own);
        if (done) pandoraTimer.current = setTimeout(() => holdPandora(false), PANDORA_STAYS_MS + (own.kind === "line" ? lingerMs(line) : 0));
        return;
      }
      await perform(reply);
    },
    [content, locale, t, perform, sky, sk, jealous, holdPandora, tldr],
  );

  const tour = useCallback(() => {
    void perform({ kind: "tour", script: guided({ content, locale, t }), last: null });
  }, [content, locale, t, perform]);

  return (
    <>
      <div id="pilot" className={piloting || sky.on ? "on" : undefined} role="status" aria-hidden={!piloting && !sky.on}>
        <i aria-hidden="true" />
        <span>
          {pandora ? pandoraVoice(locale).pilot : t.chat.pilot}
          {chrono !== null && <Chrono since={chrono} />}
          <span className="pk"> · {t.chat.pilotKey}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            if (!sky.on) return engine.current?.cancel(true);
            engine.current?.cancel(false);
            sky.unplug();
          }}
          tabIndex={piloting || sky.on ? 0 : -1}
        >
          {t.chat.takeback}
        </button>
      </div>

      <div id="dock" ref={dock} className={piloting ? "piloting" : undefined}>
        <div className="drow">
          <Loop words={t.loop} phase={phase} />
        </div>
        <div className="chips" role="group" aria-label={t.chat.suggestions} data-sx="">
          <button type="button" onClick={tour}>
            {t.chat.tour}
          </button>
          <button type="button" onClick={() => void tldr()}>
            {t.chat.tldr}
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
            if (captcha) return;
            // Three sends in three seconds: a (fake) check that a human is typing.
            const b = burst(sends.current, performance.now());
            sends.current = b.times;
            if (!b.hit) return void ask(question);
            setQuestion("");
            engine.current?.cancel(false);
            bubble.current?.request();
            bubble.current?.say(captchaWords(locale, sky.on).open, { kind: "answer" });
            setCaptcha(true);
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

      <GhostLayer who={who} />
      {captcha && (
        <Captcha
          words={captchaWords(locale, sky.on)}
          onDone={(passed) => {
            setCaptcha(false);
            if (!passed) return;
            bubble.current?.request();
            bubble.current?.say(captchaWords(locale, sky.on).passed, { kind: "answer" });
          }}
        />
      )}
      <Takeover mode={sky.mode} lines={sk} from={from} />
    </>
  );
}

/** Where the red wave starts: the AI cursor when it is on screen, else the question field. */
function origin(field: HTMLElement | null): { x: number; y: number } {
  const ghost = document.getElementById("ghost");
  const at = ghost?.classList.contains("show") ? ghost : field;
  const r = at?.getBoundingClientRect();
  return r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : { x: innerWidth / 2, y: innerHeight / 2 };
}
