import { Terminal } from "./components/Terminal";

import type { ExperienceProps } from "../registry";

/**
 * The terminal experience's page body.
 *
 * The route knows nothing about the shell beyond this component: everything
 * it draws and every command it answers lives under `experiences/terminal`.
 */
export function TerminalExperience({ locale, content }: ExperienceProps) {
  return <Terminal initialLocale={locale} content={content} />;
}
