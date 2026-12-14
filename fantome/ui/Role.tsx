"use client";

import { useState } from "react";

import type { Role as RoleData } from "@/content";

/** One experience: a header row that expands/collapses its sections (open by default). */
export function Role({ role }: { role: RoleData }) {
  const [open, setOpen] = useState(true);
  const bodyId = `role-${role.key}-body`;

  return (
    <article className="role" id={`role-${role.key}`} data-target={`role-${role.key}`}>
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
          <span className="tg" aria-hidden="true">
            {open ? "−" : "+"}
          </span>
        </span>
      </button>
      <div className="rb" id={bodyId} hidden={!open}>
        <dl>
          {role.sections.map((s, i) => (
            <div key={i} data-target={`role-${role.key}-section-${i}`}>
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
      </div>
    </article>
  );
}
