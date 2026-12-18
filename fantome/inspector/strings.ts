import type { Locale } from "@/shared/content/locale";

/** The inspector's interface strings (never content about Kévin). No em dash. */
const STRINGS = {
  fr: {
    keys: "Code secret",
    hint: "Indice : la suite est grisée",
    mode: "Mode inspection",
    pick: "Survolez un élément, cliquez pour voir son code",
    esc: "Échap pour quitter",
    quit: "Quitter",
    drawer: "Inspecteur de composant",
    close: "Fermer",
    code: "Code du composant",
    data: "Données en direct",
    lines: "lignes",
  },
  en: {
    keys: "Secret code",
    hint: "Hint: what comes next is greyed",
    mode: "Inspect mode",
    pick: "Hover an element, click to see its code",
    esc: "Esc to leave",
    quit: "Leave",
    drawer: "Component inspector",
    close: "Close",
    code: "Component code",
    data: "Live data",
    lines: "lines",
  },
} as const;

export type InspectorStrings = (typeof STRINGS)[Locale];
export const inspectorStrings = (locale: Locale): InspectorStrings => STRINGS[locale];
