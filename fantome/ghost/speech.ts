/**
 * What the AI says in its speech bubble, and when. Pure (no DOM): bubble.ts
 * shows the lines, this decides which ones may be shown.
 *
 * - "answer": the chat's reply. One per visitor request, replacing whatever
 *   is shown; a guided tour (a script with several `say` steps, opened with
 *   `request(true)`) may speak once per step.
 * - "comment": the games' remarks. Never over an answer still being read.
 * - "welcome": once, before the visitor has asked anything, over nothing.
 */
export type SpeechKind = "answer" | "comment" | "welcome";

const RANK: Record<SpeechKind, number> = { welcome: 0, comment: 1, answer: 2 };

/** How long a line stays once typed: a reading time by length (ms). */
export const readMs = (text: string): number => Math.round(Math.min(12000, Math.max(3200, 1500 + text.length * 55)));

/** How long the line takes to type in: quick, whatever its length (ms). */
export const typeMs = (text: string): number => Math.min(900, text.length * 14);

export interface Line {
  text: string;
  kind: SpeechKind;
}

export class Speech {
  private req = 0;
  private spoke = false;
  private multi = false;
  private welcomed = false;
  /** The line on screen, or null. */
  shown: Line | null = null;

  /** The visitor asked something: what was shown goes, the next answer may speak. */
  request(multi = false) {
    this.req++;
    this.spoke = false;
    this.multi = multi;
    this.shown = null;
  }

  /** The line to show for `text`, or null when the rules refuse it. Records it when shown. */
  say(text: string, kind: SpeechKind): Line | null {
    if (!text.trim()) return null;
    if (kind === "answer") {
      if (this.spoke && !this.multi) return null;
      this.spoke = true;
    } else {
      if (this.shown && RANK[this.shown.kind] > RANK[kind]) return null;
      if (kind === "welcome") {
        if (this.welcomed || this.req > 0 || this.shown) return null;
        this.welcomed = true;
      }
    }
    this.shown = { text, kind };
    return this.shown;
  }

  /** The line left the screen (read, dismissed, taken back). */
  clear() {
    this.shown = null;
  }
}
