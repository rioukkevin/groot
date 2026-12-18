/**
 * The Konami code, pure: ↑ ↑ ↓ ↓ ← → ← → B A (no Start). Keys are compared as
 * `KeyboardEvent.key` lowercased, so B and A are letters wherever they sit on
 * the keyboard (AZERTY included).
 */
export const CODE = [
  "arrowup",
  "arrowup",
  "arrowdown",
  "arrowdown",
  "arrowleft",
  "arrowright",
  "arrowleft",
  "arrowright",
  "b",
  "a",
] as const;

/** Correct keys in a row before the progress shows above the chat bar. */
export const SHOW_FROM = 5;

/** Hesitation mid-way before the hint shows (ms). */
export const HINT_AFTER_MS = 4000;

/** How a key is drawn on its key cap. */
export const CAP: Record<string, string> = {
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
  b: "B",
  a: "A",
};

/**
 * The progress after `key`, given `progress` correct keys so far. A wrong key
 * falls back to the longest run of the last keys that still starts the code
 * (↑ ↑ ↑ keeps two), so a stutter never forces a full restart.
 */
export function step(progress: number, key: string, code: readonly string[] = CODE): number {
  const k = key.toLowerCase();
  if (progress < code.length && code[progress] === k) return progress + 1;
  const typed = [...code.slice(0, Math.min(progress, code.length)), k];
  for (let n = Math.min(typed.length, code.length - 1); n > 0; n--) {
    const tail = typed.slice(typed.length - n);
    if (tail.every((t, i) => t === code[i])) return n;
  }
  return 0;
}

/** True once the whole code has been typed. */
export const complete = (progress: number, code: readonly string[] = CODE) => progress >= code.length;
