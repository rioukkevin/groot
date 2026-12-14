"use client";

import { useState } from "react";

import type { Optimized } from "../lib/images";
import type { Role as RoleData } from "@/content";

/** A project built in this role, as the role's body shows it. */
export interface RoleProject {
  key: string;
  name: string;
  thumb?: Optimized;
}

/**
 * One experience: a header row that expands/collapses its sections (open by
 * default). The body folds by height and its sections fade in turn, both ways,
 * within ROLE_MS (motion.ts); closed, it is inert rather than hidden so the
 * fold can animate.
 */
export function Role({
  role,
  projects = [],
  projectsLabel = "",
}: {
  role: RoleData;
  /** The projects built here (chips); none when omitted. */
  projects?: RoleProject[];
  projectsLabel?: string;
}) {
  const [open, setOpen] = useState(true);
  const bodyId = `role-${role.key}-body`;

  return (
    <article className={open ? "role" : "role shut"} id={`role-${role.key}`} data-target={`role-${role.key}`}>
      <button
        className="rh"
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        data-target={`role-${role.key}-toggle`}
        onClick={() => setOpen((o) => !o)}
      >
        <span className="when meta">{role.when}</span>
        <span className="co">{role.company || role.title}</span>
        <span className="ti">{role.company ? role.title : ""}</span>
        <span className="wh meta">
          {role.where}
          <span className="tg" aria-hidden="true" />
        </span>
      </button>
      <div className="rb" id={bodyId} inert={!open}>
        <div className="rb-in">
          <dl>
            {role.sections.map((s, i) => (
              <div key={i} data-target={`role-${role.key}-section-${i}`} style={{ "--i": i } as React.CSSProperties}>
                {s.label && <dt>{s.label}</dt>}
                <dd>
                  <span className="t">{s.text}</span>
                  {s.items && s.items.length > 0 && (
                    <ul>
                      {s.items.map((x) => (
                        <li key={x}>{x}</li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          {projects.length > 0 && (
            // Each chip opens the project panel through PanelHost's delegated `[data-project]` click.
            <div className="rpl" style={{ "--i": role.sections.length } as React.CSSProperties}>
              <span className="meta">{projectsLabel}</span>
              <ul>
                {projects.map((p) => (
                  <li key={p.key}>
                    <button
                      className="rpj"
                      type="button"
                      aria-haspopup="dialog"
                      data-project={p.key}
                      data-target={`role-${role.key}-project-${p.key}`}
                    >
                      {p.thumb && (
                        // eslint-disable-next-line @next/next/no-img-element -- URLs come from getImageProps
                        <img src={p.thumb.src} srcSet={p.thumb.srcSet} sizes="96px" alt="" loading="lazy" decoding="async" />
                      )}
                      <span>{p.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
