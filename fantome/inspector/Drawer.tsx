"use client";

import { useEffect, useMemo, useRef, useState } from "react";

import { highlight, type Token } from "./highlight";
import sources from "./sources.gen.json";

import type { Hit } from "./registry";
import type { InspectorStrings } from "./strings";

/** How often the data card reads the component's data again (ms). */
const REFRESH_MS = 1000;

const SOURCES: Record<string, string> = sources;

function stringify(data: unknown): string {
  try {
    return JSON.stringify(data, null, 2) ?? "null";
  } catch {
    return "null";
  }
}

function Code({ tokens }: { tokens: Token[] }) {
  return (
    <pre tabIndex={0}>
      <code>
        {tokens.map((tk, i) =>
          tk.k === "x" ? (
            tk.s
          ) : (
            <span key={i} className={`ik-${tk.k}`}>
              {tk.s}
            </span>
          ),
        )}
      </code>
    </pre>
  );
}

/** The two cards for one selection; re-keyed on each, so its data starts fresh. */
function Cards({ hit, t }: { hit: Hit; t: InspectorStrings }) {
  const src = SOURCES[hit.file] ?? "";
  const code = useMemo(() => highlight(src, "tsx"), [src]);
  const [json, setJson] = useState(() => stringify(hit.data()));
  useEffect(() => {
    const id = setInterval(() => setJson(stringify(hit.data())), REFRESH_MS);
    return () => clearInterval(id);
  }, [hit]);
  const data = useMemo(() => highlight(json, "json"), [json]);
  const lines = src.split("\n").length;

  return (
    <>
      <div className="ki-card code">
        <div className="ki-cardhead">
          <span className="meta">{t.code}</span>
          <span className="ki-path">
            {hit.file} · {lines} {t.lines}
          </span>
        </div>
        <Code tokens={code} />
      </div>
      <div className="ki-card json">
        <div className="ki-cardhead">
          <span className="meta">{t.data}</span>
          <span className="ki-path">{hit.name}</span>
        </div>
        <Code tokens={data} />
      </div>
    </>
  );
}

/**
 * The drawer from the right: the selected component's source and its live
 * data. The page is pushed left meanwhile (inspector.css, `data-inspector`).
 */
export function Drawer({
  hit,
  n,
  open,
  t,
  onClose,
}: {
  hit: Hit | null;
  n: number;
  open: boolean;
  t: InspectorStrings;
  onClose: () => void;
}) {
  const close = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open) close.current?.focus({ preventScroll: true });
  }, [open, n]);
  const name = hit?.file.slice(hit.file.lastIndexOf("/") + 1).replace(/\.tsx$/, "");

  return (
    <aside className={open ? "ki-ui ki-drawer open" : "ki-ui ki-drawer"} aria-label={t.drawer} inert={!open}>
      <div className="ki-head">
        <div>
          <p className="meta">{t.drawer}</p>
          <h2>{name ? `<${name} />` : ""}</h2>
        </div>
        <button ref={close} type="button" className="btn" onClick={onClose}>
          {t.close}
        </button>
      </div>
      {hit && <Cards key={n} hit={hit} t={t} />}
    </aside>
  );
}
