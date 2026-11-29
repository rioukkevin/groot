import { ComingSoon } from "../coming-soon";

import type { ExperienceProps } from "../registry";

/** Placeholder until the ai experience is designed. */
export function AiExperience({ locale }: ExperienceProps) {
  return <ComingSoon slug="ai" locale={locale} />;
}
