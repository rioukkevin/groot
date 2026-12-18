/**
 * TL;DR, the express visit for a busy recruiter: a chip (or "tl;dr", "fais
 * court", "en 10 secondes"…) and the cursor runs through what matters in
 * about ten seconds: availability, stack, one flagship project, the email.
 * The chat times it and says the time at the end. Pure.
 */
import { ref, type SectionId } from "../ghost/plan";
import { aiProjects, type Action, type Script, type TourCtx } from "../ghost/tours";

import { norm } from "@/shared/llm/slots";

import type { Locale } from "@/shared/content/locale";

const RUSHED = [
  /(^| )tl ?dr( |$)/,
  /(^| )too long( |$)/,
  /(^| )(en|in) 10 (s|sec|secondes|seconds)( |$)/,
  /(^| )(en|in) dix secondes( |$)/,
  /(^| )in ten seconds( |$)/,
  /(^| )(pas|plus) le temps( |$)/,
  /(^| )no time( |$)/,
  /(^| )fais court( |$)/,
  /(^| )make it (short|quick)( |$)/,
];

/** Whether a question asks for the short version ("tl;dr", "en 10 secondes", "pas le temps"…). */
export const rushed = (q: string): boolean => RUSHED.some((r) => r.test(norm(q)));

/** The time budget the visit claims, in seconds. */
export const BUDGET_S = 10;

const reach = (target: string, section: SectionId, sel?: string): Action => ({
  do: "reach",
  goal: { kind: "page", ref: ref(target, sel), section },
});

/** The express visit: four stops, short holds, one line each. `avoid`: a project not to show (Skynet's rival). */
export function express({ content, locale }: TourCtx, avoid?: string): Script {
  const fr = locale === "fr";
  const star = [...aiProjects(content), ...content.projects].find((p) => p.key !== avoid) ?? content.projects[0];
  return [
    { do: "say", text: fr ? "TL;DR, chrono lancé. Dix secondes." : "TL;DR, clock's running. Ten seconds." },
    reach("availability", "profile"),
    { do: "mark", ref: ref("availability") },
    { do: "say", text: fr ? "La stack." : "The stack." },
    reach("stack", "stack", "h3"),
    { do: "hover", ref: ref("stack", "h3"), ms: 250 },
    { do: "say", text: fr ? `Le projet phare : ${star.name}.` : `Flagship: ${star.name}.` },
    reach(`project-${star.key}`, "projects"),
    { do: "hover", ref: ref(`project-${star.key}`), ms: 300 },
    { do: "say", text: fr ? "Et l'email." : "And the email." },
    reach("email", "contact"),
    { do: "mark", ref: ref("email") },
  ];
}

/** The last line, with the time it really took. */
export function finish(locale: Locale, seconds: number): string {
  const s = seconds.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (locale === "fr")
    return seconds <= BUDGET_S
      ? `${s} s. Vous pouvez reprendre votre café.`
      : `${s} s. Pardon, j'ai flâné. Le café est encore chaud ?`;
  return seconds <= BUDGET_S
    ? `${s} s. You can get back to your coffee.`
    : `${s} s. Sorry, I dawdled. Is the coffee still warm?`;
}
