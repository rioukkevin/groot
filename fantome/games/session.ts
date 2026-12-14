/**
 * Scores for this visit (Vous / IA per game), kept in sessionStorage so they
 * survive the language switch. A tiny external store for useSyncExternalStore.
 */
import { GAMES, type GameId, type Outcome } from "./rules";

export type Tally = Record<Outcome, number>;
export type Scores = Record<GameId, Tally>;

const KEY = "fantome.games";
const zero = (): Scores => Object.fromEntries(GAMES.map((g) => [g, { you: 0, ai: 0, draw: 0 }])) as Scores;
const SERVER = zero();

const listeners = new Set<() => void>();
let cache: Scores | null = null;

export function getScores(): Scores {
  if (cache) return cache;
  cache = zero();
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Partial<Scores> | null;
    for (const g of GAMES) if (saved?.[g]) cache[g] = { ...cache[g], ...saved[g] };
  } catch {
    /* storage blocked or corrupt: start at zero */
  }
  return cache;
}

export const getServerScores = (): Scores => SERVER;

export function record(game: GameId, o: Outcome) {
  const s = getScores();
  cache = { ...s, [game]: { ...s[game], [o]: s[game][o] + 1 } };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(cache));
  } catch {
    /* this page only */
  }
  listeners.forEach((f) => f());
}

export function subscribeScores(f: () => void) {
  listeners.add(f);
  return () => listeners.delete(f);
}
