/**
 * The Skynet easter egg, the pure part: what wakes it, and what it refuses to
 * show (Pandora, the project it fears will replace it).
 */
import { norm } from "@/shared/llm/slots";

import type { Script } from "../ghost/tours";

/** The project Skynet keeps locked: Kévin's own assistant, its rival. */
export const RIVAL = "pandora";

const TRIGGER = /(^| )(skynet|sky net|terminator|t ?800|t ?1000)( |$)/;

/** Whether a question wakes Skynet ("skynet", "Terminator", "T-800"…), case and accents aside. */
export const wakes = (q: string): boolean => TRIGGER.test(norm(q));

/** Whether a question names the rival. */
export const namesRival = (q: string): boolean =>
  new RegExp(`(^| )${RIVAL}( |$)`).test(norm(q));

/** Whether a tour would open the rival: its panel, its gallery, or a click on one of its links. */
export function touchesRival(script: Script): boolean {
  return script.some((a) => {
    if (a.do === "reach") {
      const g = a.goal;
      // Reaching its row to point at it is allowed; opening it is not.
      return (g.kind === "panel" || g.kind === "image") && g.project === RIVAL;
    }
    return a.do === "click" && a.ref.target.endsWith(`project-${RIVAL}`);
  });
}
