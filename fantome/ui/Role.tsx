"use client";

import { useState } from "react";

import type { Role as RoleData } from "@/content";

import "./role.css";

/** A project built in this role, as the role's body shows it. */
export interface RoleProject {
  key: string;
  name: string;
  /** The project's colour, shown as a dot before its name. */
  color: string;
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
  techLabel = "",
  moreLabel = "",
  onlyLabel = "",
}: {
  role: RoleData;
  /** The projects built here (chips); none when omitted. */
  projects?: RoleProject[];
  projectsLabel?: string;
  techLabel?: string;
  /** The pill shown after the chips, or alone, when `role.confidential`. */
  moreLabel?: string;
  onlyLabel?: string;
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
          {role.technologies.length > 0 && (
            // Tags, not pressable: the same grey pills as a project's stack (.chips2).
            <div className="rpl rtech" data-target={`role-${role.key}-tech`} style={{ "--i": role.sections.length } as React.CSSProperties}>
              <span className="meta">{techLabel}</span>
              <div className="chips2">
                {role.technologies.map((x) => (
                  <span key={x}>{x}</span>
                ))}
              </div>
            </div>
          )}
          {(projects.length > 0 || role.confidential) && (
            // Each chip opens the project panel through PanelHost's delegated `[data-project]` click.
            <div className="rpl" style={{ "--i": role.sections.length + 1 } as React.CSSProperties}>
              <span className="meta">{projectsLabel}</span>
              <ul>
                {projects.map((p) => (
                  <li key={p.key}>
                    <button
                      className="rpj dotted"
                      type="button"
                      aria-haspopup="dialog"
                      data-project={p.key}
                      data-target={`role-${role.key}-project-${p.key}`}
                    >
                      <span className="pdot" style={{ "--dot": p.color } as React.CSSProperties} aria-hidden="true" />
                      <span>{p.name}</span>
                    </button>
                  </li>
                ))}
                {role.confidential && (
                  <li className="rmore" data-target={`role-${role.key}-more`}>
                    {projects.length > 0 ? moreLabel : onlyLabel}
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
