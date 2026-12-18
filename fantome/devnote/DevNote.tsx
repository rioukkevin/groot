"use client";

import { useEffect } from "react";

import { DEV_CODE, devLink } from "./code";

import type { Locale } from "@/shared/content/locale";

const GHOST = String.raw`
   .-""-.
  / o  o \
  |  ..  |
  |      |
  '^'^^'^'
`;

const WORDS = {
  fr: {
    hello: " Tu inspectes ? On devrait parler. ",
    body: `Le formulaire de contact a une option cachée pour toi. Code : ${DEV_CODE}`,
  },
  en: {
    hello: " Inspecting? We should talk. ",
    body: `The contact form has a hidden option for you. Code: ${DEV_CODE}`,
  },
} satisfies Record<Locale, { hello: string; body: string }>;

/** A token resolved to a colour the console understands (rgb), whatever `light-dark()` or mode set it. */
function tone(token: string, fallback: string): string {
  const probe = document.createElement("i");
  probe.style.cssText = `position:absolute;visibility:hidden;color:var(${token}, ${fallback})`;
  document.body.append(probe);
  const color = getComputedStyle(probe).color;
  probe.remove();
  return color || fallback;
}

// Once per page load, even when React runs the effect twice in development.
let logged = false;

/**
 * The developer easter egg, first half: a note in the browser console for the
 * curious, in the site's accent of the moment (Skynet's red included), with a
 * link to the contact form that carries the code (see useDevCode). Renders nothing.
 */
export function DevNote({ locale }: { locale: Locale }) {
  useEffect(() => {
    if (logged) return;
    logged = true;
    const accent = tone("--accent", "#d4f53c");
    const onAccent = tone("--on-accent", "#1a2000");
    const w = WORDS[locale];
    const mono = "font-family: ui-monospace, Menlo, monospace;";
    console.log(
      `%c${GHOST}%c\n%c${w.hello}%c\n\n${w.body}\n${devLink(window.location.origin, locale)}`,
      `${mono} color: ${accent}; background: ${onAccent}; line-height: 1.2; font-size: 13px;`,
      "",
      `${mono} color: ${onAccent}; background: ${accent}; font-size: 16px; font-weight: 600; padding: 6px 4px; border-radius: 4px;`,
      "font-size: 12px;",
    );
  }, [locale]);
  return null;
}
