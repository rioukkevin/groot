import { Role, type RoleProject } from "./Role";
import { ScrollFill } from "./ScrollFill";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";

/** Experience, most recent first, every section visible; what Kévin did alongside, then education, below. */
export function Roles({ content, t }: { content: SiteContent; t: Strings }) {
  // The projects each role lists, each with its colour dot (README: role-<key>-project-<projectKey>).
  const linked = (keys: string[] = []): RoleProject[] =>
    keys.flatMap((k) => {
      const p = content.projects.find((x) => x.key === k);
      return p ? [{ key: p.key, name: p.name, color: p.color }] : [];
    });

  return (
    <section id="roles" data-target="roles">
      <div className="wrap">
        <ScrollFill as="h2">{t.h.roles}</ScrollFill>
        <div className="roles">
          {content.roles.map((r) => (
            <Role
              key={r.key}
              role={r}
              projects={linked(r.projects)}
              projectsLabel={t.roleProjects}
              techLabel={t.roleTech}
              moreLabel={t.roleMore}
              onlyLabel={t.roleOnly}
            />
          ))}
        </div>
        {content.extras.length > 0 && (
          <div id="extras" data-target="extras">
            <ScrollFill as="h3">{t.h.extras}</ScrollFill>
            <div className="edu extras">
              {content.extras.map((x) => (
                <div key={x}>
                  <span className="t">{x}</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <div id="education" data-target="education">
          <ScrollFill as="h3">{t.h.education}</ScrollFill>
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
