/**
 * The cursor's speed (×1, ×2, or 0 for instant), remembered on this device.
 * A tiny external store for useSyncExternalStore.
 */
const KEY = "fantome.speed";
export const SPEEDS = [1, 2, 0] as const;
export type Speed = (typeof SPEEDS)[number];

const listeners = new Set<() => void>();
let chosen: Speed | null = null;

export function getSpeed(): Speed {
  if (chosen !== null) return chosen;
  try {
    const v = localStorage.getItem(KEY);
    if (v !== null && (SPEEDS as readonly number[]).includes(Number(v))) return Number(v) as Speed;
  } catch {
    /* storage blocked */
  }
  return 1;
}

export const getServerSpeed = (): Speed => 1;

export function setSpeed(v: Speed) {
  chosen = v;
  try {
    localStorage.setItem(KEY, String(v));
  } catch {
    /* private mode: this visit only */
  }
  listeners.forEach((f) => f());
}

export function subscribeSpeed(f: () => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}
