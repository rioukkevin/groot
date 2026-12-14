import { MethodLoop } from "./MethodLoop";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";

/** Human → need → AI → development, and back: the validated "Méthode" section. */
export function Method({ content, t }: { content: SiteContent; t: Strings }) {
  const M = content.method;
  const projectName = (key: string) => content.projects.find((p) => p.key === key)?.name ?? key;
  const roleName = (key: string) => {
    const r = content.roles.find((x) => x.key === key);
    return r?.company || r?.title || key;
  };

  return (
    <section id="method" data-target="method">
      <div className="wrap">
        <h2>{M.title}</h2>
        <p className="lede">{M.lede}</p>
        <MethodLoop>
          <div className="rail" aria-hidden="true">
            <i className="dot" />
          </div>
          <ol className="stages">
            {M.stages.map((st, i) => (
              <li key={st.word} className="st" data-target={`method-stage-${i}`}>
                <span className="word">{st.word}</span>
                <h3>{st.h}</h3>
                <p>
                  <span className="t">{st.p}</span>
                </p>
                <div className="ex">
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
          <div className="back" aria-hidden="true">
            <svg viewBox="0 0 100 24" preserveAspectRatio="none">
              <path d="M87.5 0 C 87.5 22, 12.5 22, 12.5 0" vectorEffect="non-scaling-stroke" />
            </svg>
          </div>
          <p className="ret">
            <span className="t">{M.back}</span>
          </p>
        </MethodLoop>
      </div>
    </section>
  );
}
