import { Role, type RoleProject } from "./Role";
import { ScrollFill } from "./ScrollFill";

import { optimized } from "../lib/images";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";

/** Experience, most recent first, every section visible; education below. */
export function Roles({ content, t }: { content: SiteContent; t: Strings }) {
  // The projects each role lists, with a small thumbnail (README: role-<key>-project-<projectKey>).
  const linked = (keys: string[] = []): RoleProject[] =>
    keys.flatMap((k) => {
      const p = content.projects.find((x) => x.key === k);
      return p ? [{ key: p.key, name: p.name, thumb: p.images[0] ? optimized(p.images[0], 256, "96px") : undefined }] : [];
    });

  return (
    <section id="roles" data-target="roles">
      <div className="wrap">
        <ScrollFill as="h2">{t.h.roles}</ScrollFill>
        <div className="roles">
          {content.roles.map((r) => (
            <Role key={r.key} role={r} projects={linked(r.projects)} projectsLabel={t.roleProjects} />
          ))}
        </div>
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
