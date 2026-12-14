"use client";

import { useId } from "react";

/**
 * One row of chips: a labelled group of real radios (or checkboxes when
 * `multiple`), visually hidden behind pill labels. A div with a group role
 * rather than a fieldset, whose legend refuses to sit in a grid column.
 * Arrow keys move within a radio group, Space toggles, Tab leaves: the
 * browser's own behaviour, nothing re-implemented.
 * Every chip carries `data-target="<target>-<value>"` so the AI cursor can
 * click it like a visitor would.
 */
export function ChoiceGroup<V extends string>({
  name,
  legend,
  note,
  options,
  multiple = false,
  value,
  onChange,
  target,
  error,
  hint,
}: {
  name: string;
  legend: string;
  /** A muted word after the legend, e.g. "several allowed". */
  note?: string;
  options: readonly { value: V; label: string }[];
  multiple?: boolean;
  /** The checked value(s): one key for radios, a list for checkboxes. */
  value: V | null | readonly V[];
  onChange: (next: V | V[]) => void;
  target: string;
  error?: string;
  /** A line under the chips, e.g. what the chosen subject implies. */
  hint?: string;
}) {
  const id = useId();
  const picked = (v: V) => (Array.isArray(value) ? value.includes(v) : value === v);
  const describedBy = [error && `${id}-err`, hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;

  const toggle = (v: V) => {
    if (!multiple) return onChange(v);
    const list = Array.isArray(value) ? (value as V[]) : [];
    onChange(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  };

  return (
    <div
      className="crow"
      role={multiple ? "group" : "radiogroup"}
      aria-labelledby={`${id}-label`}
      aria-describedby={describedBy}
      aria-invalid={error && !multiple ? true : undefined}
      data-target={target}
    >
      <p className="clabel" id={`${id}-label`}>
        {legend}
        {note && <span className="cnote">{note}</span>}
      </p>
      <div className="cbody">
        <div className="chipset">
          {options.map((o) => (
            <label key={o.value} className="chip" data-target={`${target}-${o.value}`}>
              <input
                className="vh"
                type={multiple ? "checkbox" : "radio"}
                name={name}
                value={o.value}
                checked={picked(o.value)}
                onChange={() => toggle(o.value)}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </div>
        {hint && (
          <p className="chint" id={`${id}-hint`} key={hint}>
            {hint}
          </p>
        )}
        {error && (
          <p className="cerr" id={`${id}-err`}>
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
