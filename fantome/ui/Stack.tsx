import { ScrollFill } from "./ScrollFill";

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

/** Soft skills, then the stack (AI has its own line, in the AI colour). */
export function Stack({ content, t }: { content: SiteContent; t: Strings }) {
  return (
    <section id="stack">
      <div className="wrap grid2">
        <div data-target="soft-skills">
          <ScrollFill as="h3">{t.h.soft}</ScrollFill>
          <Rows groups={content.softSkills} />
        </div>
        <div data-target="stack">
          <ScrollFill as="h3">{t.h.stack}</ScrollFill>
          <Rows groups={content.stack} prefix="stack" />
        </div>
      </div>
    </section>
  );
}
