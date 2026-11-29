/**
 * Content shapes that outlive any one experience.
 *
 * These three travel with the content itself rather than with the terminal
 * that first rendered it: `DiffRow` is how the CMS stores the availability
 * rows, and `Theme` and `Voice` name palettes and tones the CMS carries copy
 * for (`themeHints`, `voiceHints`, `voiced`). Everything else about how a
 * transcript looks belongs to the experience drawing it.
 */

/** One row of a diff-shaped list: a line number, a sign, the text. */
export interface DiffRow {
  num: number;
  sign: string;
  text: string;
  /** Set when this row carries the fact an answer just claimed. */
  hl?: boolean;
}

/** The palettes defined in `app/globals.css`. */
export type Theme =
  | "green"
  | "ember"
  | "ice"
  | "plum"
  | "mono"
  | "paper"
  | "white"
  | "linen";

/** The tone a spoken answer is written in; the CMS carries all three. */
export type Voice = "warm" | "brief" | "terse";
