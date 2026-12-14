"use client";

import { useEffect, useState } from "react";

import { REVEAL_RATES_EVENT } from "../events";

import type { Pair } from "@/shared/content/derive";

/**
 * Day rates: hidden until the chat dispatches REVEAL_RATES_EVENT, then a
 * collapsed <details> whose summary is the toggle.
 */
export function Rates({ title, rates }: { title: string; rates: Pair[] }) {
  const [revealed, setRevealed] = useState(false);

  useEffect(() => {
    const reveal = () => setRevealed(true);
    window.addEventListener(REVEAL_RATES_EVENT, reveal);
    return () => window.removeEventListener(REVEAL_RATES_EVENT, reveal);
  }, []);

  return (
    <details id="rates" hidden={!revealed} data-target="rates">
      <summary data-target="rates-toggle">
        <span>{title}</span>
      </summary>
      <ul>
        {rates.map((r) => (
          <li key={r.label}>
            <span className="t">
              <strong>{r.label}</strong> · {r.value}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
}
