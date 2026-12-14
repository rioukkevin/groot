import { Role } from "./Role";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";

/** Experience, most recent first, every section visible; education below. */
export function Roles({ content, t }: { content: SiteContent; t: Strings }) {
  return (
    <section id="roles" data-target="roles">
      <div className="wrap">
        <h2>{t.h.roles}</h2>
        <div className="roles">
          {content.roles.map((r) => (
            <Role key={r.key} role={r} />
          ))}
        </div>
        <div id="education" data-target="education">
          <h3>{t.h.education}</h3>
          <div className="edu">
            {content.education.map((e) => (
              <div key={e.what}>
                <span className="meta">{e.when}</span>
                <span>
                  <span className="t">{e.what}</span>
                </span>
                <span className="meta">{e.where}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
