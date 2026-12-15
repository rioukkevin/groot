"use client";

import { strings } from "../i18n";

import type { Shot } from "../lib/images";
import type { Project } from "@/content";
import type { Locale } from "@/shared/content/locale";

/** A project with its gallery's shots (optimised URLs, sizes, previews). */
export type PanelProject = Project & {
  shots: Shot[];
  /** The role it was built in (derived from `Role.projects`), for the "built at" link. */
  role?: { key: string; company: string };
};

/** "Line\n- item\n- item" → paragraphs and lists, every text run highlightable. */
function Paragraph({ text }: { text: string }) {
  const blocks: ({ p: string } | { ul: string[] })[] = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("- ")) {
      const last = blocks.at(-1);
      if (last && "ul" in last) last.ul.push(line.slice(2).trim());
      else blocks.push({ ul: [line.slice(2).trim()] });
    } else if (line.trim()) blocks.push({ p: line.trim() });
  }
  return blocks.map((b, i) =>
    "p" in b ? (
      <p key={i}>
        <span className="t">{b.p}</span>
      </p>
    ) : (
      <ul key={i}>
        {b.ul.map((x) => (
          <li key={x}>
            <span className="t">{x}</span>
          </li>
        ))}
      </ul>
    ),
  );
}

/** The content of the project sheet; PanelHost owns opening and closing. */
export function ProjectPanel({
  locale,
  project: p,
  position,
  next,
  onClose,
  gallery,
}: {
  locale: Locale;
  project: PanelProject;
  position: string;
  next: Project;
  onClose: () => void;
  gallery: React.ReactNode;
}) {
  const t = strings(locale);
  const meta = [p.year === "—" ? "" : p.year, p.status].filter(Boolean).join(" · ");

  // Keyed by project in PanelHost, so a new project re-runs the staggered entrance (.dwc in globals.css).
  return (
    <div className="dwc">
      <div className="dwbar">
        <button className="btn" type="button" data-target="panel-close" onClick={onClose}>
          ← {t.close}
        </button>
        <span className="meta">{position}</span>
      </div>
      <h2 id="dw-name">{p.name}</h2>
      <p className="meta">{meta}</p>
      {p.role && (
        // PanelHost's delegated `[data-goto-role]` click closes the panel, then scrolls to and opens the role.
        <button className="dwrole" type="button" data-goto-role={p.role.key} data-target="panel-role">
          <span className="meta">{t.builtAt}</span>
          <span className="co">{p.role.company}</span>
          <span aria-hidden="true">↙</span>
        </button>
      )}
      <p className="what">
        <span className="t">{p.what}</span>
      </p>
      {gallery}
      <div className="body">
        {p.paragraphs.map((text, i) => (
          <div key={i} data-target={`panel-section-${i}`}>
            <Paragraph text={text} />
          </div>
        ))}
      </div>
      {p.bullets.length > 0 && (
        <ul className="bul">
          {p.bullets.map((b) => (
            <li key={b}>
              <span className="t">{b}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="chips2">
        {p.stack.map((s) => (
          <span key={s}>{s}</span>
        ))}
      </div>
      {p.links.length > 0 && (
        <div className="links">
          {p.links.map((l) =>
            l.url ? (
              <a key={l.label} className="btn" href={l.url} target="_blank" rel="noopener">
                {l.label} ↗
              </a>
            ) : (
              <span key={l.label} className="meta">
                {l.label}
              </span>
            ),
          )}
        </div>
      )}
      {/* Full width, down to the bottom of the screen, under the chat bar; label top-left. */}
      <button className="dwnext" type="button" data-project={next.key} data-target="panel-next">
        <span className="meta">{t.nextProject}</span>
        <span className="nx-name">
          {next.name} <span aria-hidden="true">→</span>
        </span>
        <span className="nx-what">{next.what}</span>
      </button>
    </div>
  );
}
