import { classify } from "./intent";
import { findGame, findOrdinal, findProject, findRole, projectByOrdinal, roleByOrdinal } from "./slots";

import type { Tier } from "./intent";
import type { Game } from "./slots";
import type { SiteContent } from "@/content";
import type { Locale } from "@/shared/content/locale";

/**
 * The one entry the page needs: what a question is about, and which project
 * or role it names. The intent comes from the best model on duty (the full
 * tier once it has arrived, the light one before); the names come from the
 * content. Nothing here writes a word — the page shows its own content.
 */

/** Below either floor the model is guessing; the trainer reports its eval
 *  through the same gate (`gate()` in ml/train_chat.py). */
export const MIN_CONFIDENCE = 0.5;
export const MIN_MARGIN = 0.15;

export interface Understanding {
  intent: string;
  confidence: number;
  /** Probability of the second-placed intent. */
  runnerUp: number;
  tier: Tier;
  /** True when the intent is "unknown" or the model is under its floors:
   *  offer suggestions instead of acting. */
  unsure: boolean;
  project?: string;
  role?: string;
  /** For `play_game`: the game named, if one is. */
  game?: Game;
}

/** The intents a project or a role is looked for in. Elsewhere a name is
 *  incidental ("does this site work on chrome" is not about Britch), and a
 *  bare "portfolio" is this site rather than the Portfolio project. */
const ABOUT_PROJECT = new Set(["get_project", "get_photos", "list_projects"]);
const ABOUT_ROLE = new Set(["get_role", "list_roles"]);

export async function understand(
  question: string,
  locale: Locale,
  content: SiteContent,
): Promise<Understanding> {
  const p = await classify(question, locale);
  if (!p) {
    return { intent: "unknown", confidence: 0, runnerUp: 0, tier: "light", unsure: true };
  }
  let { intent } = p;
  // "unknown" is its own kind of unsure: either way the page offers
  // suggestions rather than moving the cursor.
  const unsure =
    intent === "unknown" || p.confidence < MIN_CONFIDENCE || p.confidence - p.runnerUp < MIN_MARGIN;

  let project = ABOUT_PROJECT.has(intent) ? findProject(question, content, true) : undefined;
  let role = ABOUT_ROLE.has(intent) ? findRole(question, content, true) : undefined;

  // A named thing narrows a list to that thing.
  if (intent === "list_projects" && project) intent = "get_project";
  if (intent === "list_roles" && role) intent = "get_role";

  const game = intent === "play_game" ? findGame(question) : undefined;

  const ordinal = findOrdinal(question);
  if (ordinal && intent === "get_project" && !project) project = projectByOrdinal(ordinal, content);
  if (ordinal && intent === "get_role" && !role) role = roleByOrdinal(ordinal, content);

  return {
    intent,
    confidence: p.confidence,
    runnerUp: p.runnerUp,
    tier: p.tier,
    unsure,
    ...(project ? { project } : {}),
    ...(role ? { role } : {}),
    ...(game ? { game } : {}),
  };
}
