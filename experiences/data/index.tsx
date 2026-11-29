import { ComingSoon } from "../coming-soon";

import type { ExperienceProps } from "../registry";

/** Placeholder until the data experience is designed. */
export function DataExperience({ locale }: ExperienceProps) {
  return <ComingSoon slug="data" locale={locale} />;
}
