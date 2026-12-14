import { Peek } from "./Peek";
import { ScrollFill } from "./ScrollFill";

import { PEEK_SIZES, optimized } from "../lib/images";

import type { Strings } from "../i18n";
import type { SiteContent } from "@/content";

/** The projects index; a row opens the project panel (see PanelHost). */
export function Projects({ content, t }: { content: SiteContent; t: Strings }) {
  const thumbs = Object.fromEntries(
    content.projects.filter((p) => p.images[0]).map((p) => [p.key, optimized(p.images[0], 640, PEEK_SIZES)]),
  );

  return (
    <section id="projects" data-target="projects">
      <div className="wrap">
        <ScrollFill as="h2">{t.h.projects}</ScrollFill>
        <ul className="plist">
          {content.projects.map((p) => (
            <li key={p.key}>
              <button
                className="pr"
                type="button"
                aria-haspopup="dialog"
                data-project={p.key}
                data-target={`project-${p.key}`}
              >
                <span className="pn">{p.name}</span>
                <span className="pw">{p.what}</span>
                <span className="py meta">{p.year === "—" ? "" : p.year}</span>
                <span className="ps meta">{p.status}</span>
              </button>
            </li>
          ))}
        </ul>
        <Peek thumbs={thumbs} />
      </div>
    </section>
  );
}
