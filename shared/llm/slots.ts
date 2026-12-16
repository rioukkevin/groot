import type { SiteContent } from "@/content";

/**
 * Slot filling: the named things inside a question.
 *
 * The classifier says a question is about a project or a role; it does not
 * say which. That part is a lookup against the content itself — the project
 * keys and names, the companies — plus the handful of aliases people actually
 * use ("the vscode extension", "the chrome extension", "ooof.dev").
 * Deterministic by design: a name either is in the content or it is not.
 */

/** Lowercase, accent-free, one space between words. */
export const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mn}/gu, "")
    .replace(/[^\p{L}\p{N}]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

const words = (s: string): string[] => norm(s).split(" ").filter(Boolean);

/**
 * Whether `w` is `name` or a typo of it: one letter added, dropped or changed,
 * or two side by side swapped ("pandroa", "tecnhis", "triskallia"). Only for
 * names of six letters or more, where one slip cannot make another word.
 */
export function near(w: string, name: string): boolean {
  if (w === name) return true;
  if (w.length < 6 || name.length < 6 || Math.abs(w.length - name.length) > 1) return false;
  // Optimal string alignment distance, stopped as soon as it passes 1.
  const prev2: number[] = [];
  let prev = Array.from({ length: name.length + 1 }, (_, j) => j);
  for (let i = 1; i <= w.length; i++) {
    const row = [i];
    for (let j = 1; j <= name.length; j++) {
      const cost = w[i - 1] === name[j - 1] ? 0 : 1;
      let d = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && w[i - 1] === name[j - 2] && w[i - 2] === name[j - 1]) d = Math.min(d, prev2[j - 2] + 1);
      row.push(d);
    }
    if (Math.min(...row) > 1) return false;
    prev2.splice(0, prev2.length, ...prev);
    prev = row;
  }
  return prev[name.length] <= 1;
}

/** Words a typo of a name would collide with: real words, not slips. */
const NOT_TYPOS = new Set(["technos", "technique", "techniques"]);
const sameName = (w: string, own: Set<string>) => !NOT_TYPOS.has(w) && [...own].some((n) => near(w, n));

/** Words too generic to name a project on their own, even when they sit in
 *  one's name: "commit", "counter", "mcp" (a technology before a project). */
const GENERIC = new Set([
  "project", "projet", "site", "web", "app", "extension", "version",
  "commit", "counter", "mcp", "twitch", "portfolio", "interface", "analysis",
]);

// ── projects ──────────────────────────────────────────────────────────────

/** Alias word → project key: the ways people name them without the name. */
const PROJECT_ALIAS: Record<string, string> = {
  overlay: "overlitch",
  overlays: "overlitch",
  obs: "overlitch",
  vocal: "pandora",
  voice: "pandora",
  shopify: "muscintime",
  commerce: "muscintime",
  ecommerce: "muscintime",
  gantt: "gantt-mcp",
  localhost: "aliases",
  alias: "aliases",
  aliases: "aliases",
  vscode: "vscode-commit",
  jarvis: "pandora",
  brightness: "britch",
  luminosite: "britch",
  contrast: "britch",
  contraste: "britch",
  chrome: "britch",
  outrans: "outrans-counter",
  compteur: "outrans-counter",
  ffa: "athle-equipements",
  athletisme: "athle-equipements",
  athletics: "athle-equipements",
  montage: "montagemagic",
  vod: "montagemagic",
  flooring: "smart-flooring",
};

/**
 * Words that name a project only when the question is already about a
 * project: "portfolio" is the Portfolio project in "tell me about your
 * portfolio project", and this very site in "how does this portfolio work".
 */
const WEAK_PROJECT: Record<string, string> = {
  portfolio: "portfolio",
  portfolios: "portfolio",
};

/**
 * The one project a question names, or undefined — also when it names two,
 * which is a request for the list rather than for either. `weak` lets the
 * words in WEAK_PROJECT count.
 */
export function findProject(question: string, c: SiteContent, weak = false): string | undefined {
  const ws = words(question);
  const keys = new Set(c.projects.map((p) => p.key));
  const hits = new Set<string>();
  for (const p of c.projects) {
    const own = new Set([...words(p.key.replace(/-/g, " ")), ...words(p.name)]);
    for (const w of ws) {
      if (w.length >= 4 && !GENERIC.has(w) && (own.has(w) || sameName(w, own))) hits.add(p.key);
    }
  }
  for (const w of ws) {
    const key = PROJECT_ALIAS[w] ?? (weak ? WEAK_PROJECT[w] : undefined);
    if (key && keys.has(key)) hits.add(key);
  }
  // "vs code" arrives as two words.
  if (` ${ws.join(" ")} `.includes(" vs code ") && keys.has("vscode-commit")) hits.add("vscode-commit");
  return hits.size === 1 ? [...hits][0] : undefined;
}

// ── roles ─────────────────────────────────────────────────────────────────

const ROLE_ALIAS: Record<string, string> = {
  alpha: "alpha8",
  cdg: "cdg29",
  brioche: "pasquier",
  eureden: "triskalia",
  cooperative: "triskalia",
  ooof: "nareli",
  ceo: "nareli",
};

/** Words that name a role only when the question is about roles: "are you
 *  freelance?" is about today, "your freelance years" about Nareli, which carries that work. */
const WEAK_ROLE: Record<string, string> = {
  freelance: "nareli",
  freelancer: "nareli",
  independant: "nareli",
  independent: "nareli",
};

/**
 * The one role a question names, or undefined. A company, an alias for it,
 * or a year that falls inside exactly one role ("in 2019"; "between 2020 and
 * 2022" is two roles and so nothing).
 */
export function findRole(question: string, c: SiteContent, weak = false): string | undefined {
  const ws = words(question);
  const keys = new Set(c.roles.map((r) => r.key));
  const hits = new Set<string>();
  for (const r of c.roles) {
    const own = new Set([...words(r.key), ...words(r.company)]);
    for (const w of ws) if (w.length >= 4 && !(w in WEAK_ROLE) && (own.has(w) || sameName(w, own))) hits.add(r.key);
  }
  for (const w of ws) {
    const alias = Object.keys(ROLE_ALIAS).find((a) => a.length >= 6 && near(w, a));
    const key = ROLE_ALIAS[w] ?? (alias ? ROLE_ALIAS[alias] : undefined) ?? (weak ? WEAK_ROLE[w] : undefined);
    if (key && keys.has(key)) hits.add(key);
  }
  // "alpha 8", "cdg 29" arrive as two words.
  const joined = ` ${ws.join(" ")} `;
  if (joined.includes(" alpha 8 ") && keys.has("alpha8")) hits.add("alpha8");
  if (joined.includes(" cdg 29 ") && keys.has("cdg29")) hits.add("cdg29");
  if (hits.size) return hits.size === 1 ? [...hits][0] : undefined;

  // Years narrow the field — unless they open a span to today, which is the
  // whole history.
  const years = ws.filter((w) => /^(19|20)\d\d$/.test(w)).map(Number);
  const span = /\b(aujourd|today|since|depuis|until|jusqu|now|maintenant)\b/.test(joined);
  if (years.length < 1 || years.length > 2 || span) return undefined;
  const now = new Date().getFullYear();
  const inside = c.roles.filter((r) => {
    const [a, b] = r.when.match(/\d{4}/g) ?? [];
    const from = Number(a);
    const to = b ? Number(b) : now;
    return from && years.every((y) => y >= from && y <= to);
  });
  return inside.length === 1 ? inside[0].key : undefined;
}

// ── games ─────────────────────────────────────────────────────────────────

export type Game = "tictactoe" | "connect4" | "nim";

/** Every name a game goes by, matched on whole words of the normalised
 *  question ("tic-tac-toe" arrives as "tic tac toe", "puissance 4" as two
 *  words). Typos of the longer names are caught by a prefix. */
const GAMES: [RegExp, Game][] = [
  [/ (tic ?tac ?toe?|tictactoe|morpi?o?n|morpoin|oxo|noughts and crosses|xs and os|x and o|croix et ronds?) /, "tictactoe"],
  [/ (puiss?ance (4|quatre)|p ?4|conn?ect ?(4|four)|connect four|aligne 4|4 in a row|four in a row) /, "connect4"],
  [/ (nim+|all?ume?ttes?|allumette|matches|matchsticks?|matchstick|batons|sticks) /, "nim"],
];

const GAME_NAMES = ["morpion", "puissance", "allumette", "allumettes", "tictactoe"];

/** The one game a question names, or undefined — also when it names two. */
export function findGame(question: string): Game | undefined {
  // The longer names are matched through their typos too ("mopion", "puissace").
  const typo = (w: string) => GAME_NAMES.find((n) => near(w, n)) ?? w;
  const q = ` ${words(question).map(typo).join(" ")} `.replace(/(\d)/g, " $1 ").replace(/\s+/g, " ");
  const hits = new Set(GAMES.filter(([re]) => re.test(q)).map(([, g]) => g));
  return hits.size === 1 ? [...hits][0] : undefined;
}

// ── ordinals ──────────────────────────────────────────────────────────────

/** "the latest / the first" — a superlative standing in for a name. */
export function findOrdinal(question: string): "latest" | "first" | undefined {
  const q = ` ${norm(question)} `;
  if (/ (dernier|derniere|latest|last|newest|recent|recente|current|actuel|actuelle|actuellement|now|maintenant|today|aujourd hui|en ce moment) /.test(q)) return "latest";
  if (/ (first|premier|premiere|oldest|earliest|plus ancien|plus ancienne) /.test(q)) return "first";
  return undefined;
}

/** The project a superlative points at: the newest or oldest by year, ties
 *  in content order (which is newest first). */
export function projectByOrdinal(ordinal: "latest" | "first", c: SiteContent): string | undefined {
  const dated = c.projects
    .map((p) => ({ key: p.key, year: Number((p.year.match(/\d{4}/) ?? [NaN])[0]) }))
    .filter((p) => Number.isFinite(p.year));
  if (!dated.length) return c.projects[0]?.key;
  const pick = dated.reduce((best, p) =>
    ordinal === "latest" ? (p.year > best.year ? p : best) : p.year < best.year ? p : best,
  );
  return pick.key;
}

/** Roles are stored newest first. */
export function roleByOrdinal(ordinal: "latest" | "first", c: SiteContent): string | undefined {
  const r = ordinal === "latest" ? c.roles[0] : c.roles[c.roles.length - 1];
  return r?.key;
}
