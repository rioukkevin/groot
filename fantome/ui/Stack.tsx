import type { Strings } from "../i18n";
import type { Group, SiteContent } from "@/content";

function Rows({ groups, prefix }: { groups: Group[]; prefix?: string }) {
  return (
    <dl className="rows">
      {groups.map((g, i) => (
        <div
          key={g.group}
          className={/^(ia|ai)$/i.test(g.group) ? "ai-row" : undefined}
          data-target={prefix ? `${prefix}-${i}` : undefined}
        >
          <dt>{g.group}</dt>
          <dd>
            <span className="t">{g.items.join(" · ")}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The stack (AI has its own line, in the AI colour) and soft skills. */
export function Stack({ content, t }: { content: SiteContent; t: Strings }) {
  return (
    <section id="stack">
      <div className="wrap grid2">
        <div data-target="stack">
          <h3>{t.h.stack}</h3>
          <Rows groups={content.stack} prefix="stack" />
        </div>
        <div data-target="soft-skills">
          <h3>{t.h.soft}</h3>
          <Rows groups={content.softSkills} />
        </div>
      </div>
    </section>
  );
}
