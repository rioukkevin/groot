import { MethodLoop } from "./MethodLoop";
import { RING_R, ringAt } from "./methodRing";
import { ScrollFill } from "./ScrollFill";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";

import "./method.css";

/** The stage about AI: its station and word wear the accent. */
const AI_STAGE = 2;
const nn = (i: number) => String(i + 1).padStart(2, "0");

/**
 * Human → need → AI → development, and back: "Orbite". A ring pinned beside
 * the stages; scrolling through them draws the arc from person to code, and
 * the back line closes the circle, dotted, onto the person again.
 * MethodLoop (client) drives the ring and the stage in front; this stays static.
 */
export function Method({ content, t }: { content: SiteContent; t: Strings }) {
  const M = content.method;
  const projectName = (key: string) => content.projects.find((p) => p.key === key)?.name ?? key;
  const roleName = (key: string) => {
    const r = content.roles.find((x) => x.key === key);
    return r?.company || r?.title || key;
  };
  const ai = (i: number) => (i === AI_STAGE ? " ai" : "");
  const circle = { cx: 100, cy: 100, r: RING_R, pathLength: 100, transform: "rotate(-90 100 100)" };

  return (
    <section id="method" data-target="method" className="orbit">
      <div className="wrap">
        <ScrollFill as="h2">{M.title}</ScrollFill>
        <p className="lede">{M.lede}</p>
        <MethodLoop>
          <div className="orb-dial" aria-hidden="true">
            <div className="orb-ring">
              <svg viewBox="0 0 200 200">
                <defs>
                  <mask id="orb-back-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="200">
                    <circle className="orb-maskarc" {...circle} />
                  </mask>
                </defs>
                <circle className="orb-track" cx="100" cy="100" r={RING_R} />
                <circle className="orb-arc" {...circle} />
                <circle className="orb-back" {...circle} mask="url(#orb-back-mask)" />
                {M.stages.map((st, i) => {
                  const p = ringAt(i);
                  return <circle key={st.word} data-node="" className={`orb-node${ai(i)}`} cx={p.x} cy={p.y} r="5.5" />;
                })}
                <circle className="orb-runner" cx="100" cy={100 - RING_R} r="3" />
              </svg>
              {M.stages.map((st, i) => (
                <span key={st.word} data-i={i} className={`orb-lab l${i}${ai(i)}`}>
                  {st.word}
                </span>
              ))}
              <span className="orb-mid">
                <span className="orb-num">
                  {M.stages.map((st, i) => (
                    <span key={st.word} data-i={i}>
                      {nn(i)}
                    </span>
                  ))}
                </span>
                <span className="meta">/ {nn(M.stages.length - 1)}</span>
              </span>
            </div>
            <span className="orb-now">
              {M.stages.map((st, i) => (
                <span key={st.word} data-i={i}>
                  {st.word}
                </span>
              ))}
            </span>
          </div>

          <div className="orb-flow">
            <ol className="orb-steps">
              {M.stages.map((st, i) => (
                <li key={st.word} data-target={`method-stage-${i}`} data-i={i} className={ai(i).trim() || undefined}>
                  <span className="meta orb-n">{nn(i)}</span>
                  <span className="word">{st.word}</span>
                  <h3>{st.h}</h3>
                  <p>
                    <span className="t">{st.p}</span>
                  </p>
                  <div className="orb-ex">
                    <span className="meta">{t.seenIn}</span>
                    {st.ex.map((x) =>
                      "project" in x ? (
                        <button key={x.project} type="button" data-project={x.project}>
                          {projectName(x.project)} ↗
                        </button>
                      ) : (
                        <button key={x.role} type="button" data-goto-role={x.role}>
                          {roleName(x.role)}
                        </button>
                      ),
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <p className="ret">
              <span className="orb-loop" aria-hidden="true">
                ↺
              </span>
              <span className="t">{M.back}</span>
            </p>
          </div>
        </MethodLoop>
      </div>
    </section>
  );
}
