import { ScrollFill } from "./ScrollFill";

import type { Strings } from "../i18n";
import type { Group, SiteContent } from "@/content";

import "./stack.css";

function Rows({ groups, prefix }: { groups: Group[]; prefix?: string }) {
  return (
    <dl className="rows">
      {groups.map((g, i) => (
        <div key={g.group} data-target={prefix ? `${prefix}-${i}` : undefined}>
          <dt>{g.group}</dt>
          <dd>
            <span className="t">{g.items.join(" · ")}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Soft skills with AI below them (its own table, in the AI colour), then the stack. */
export function Stack({ content, t }: { content: SiteContent; t: Strings }) {
  return (
    <section id="stack">
      <div className="wrap grid2">
        <div className="stack-col">
          <div data-target="soft-skills">
            <ScrollFill as="h3">{t.h.soft}</ScrollFill>
            <Rows groups={content.softSkills} />
          </div>
          <div className="ai-table" data-target="ai-skills">
            <ScrollFill as="h3">{t.h.ai}</ScrollFill>
            <Rows groups={content.aiSkills} prefix="ai-skills" />
          </div>
        </div>
        <div data-target="stack">
          <ScrollFill as="h3">{t.h.stack}</ScrollFill>
          <Rows groups={content.stack} prefix="stack" />
        </div>
      </div>
    </section>
  );
}
