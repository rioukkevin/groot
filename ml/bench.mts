/**
 * The quality report on the visitor prompt set (tests/data/prompts.<lang>.json):
 * overall, per intent, the most frequent confusions, and the misses.
 *
 *   bun run ml:bench            # fr, summary
 *   bun run ml:bench --misses   # and every miss
 *   bun run ml:bench en
 */
import { existsSync } from "node:fs";

import { loadFullModel, pct, promptsPath, readPrompts, score } from "./score";

import type { Locale } from "@/shared/content/locale";

const l = (process.argv.find((a) => a === "fr" || a === "en") ?? "fr") as Locale;
const showMisses = process.argv.includes("--misses");
if (!existsSync(promptsPath(l))) {
  console.log(`${promptsPath(l)}: no prompt set for ${l}`);
  process.exit(0);
}

loadFullModel(l);
const all = readPrompts(l);
const s = await score(
  all.filter((r) => !r.ambiguous),
  l,
);
const amb = await score(
  all.filter((r) => r.ambiguous),
  l,
);
const f = (n: number) => n.toFixed(1).padStart(5);

console.log(
  `${l} · ${s.total} prompts with one clear intent (gated) · ${amb.total} ambiguous, right on ${f(pct(amb.ok, amb.total))}%`,
);
console.log(`  right            ${f(pct(s.ok, s.total))}%  (${s.ok})`);
console.log(`  acts wrongly     ${f(pct(s.wrong, s.total))}%  (${s.wrong})  the cursor goes to the wrong place`);
console.log(`  suggestions      ${f(pct(s.total - s.ok - s.wrong, s.total))}%  offers suggestions instead of acting`);
console.log(
  `  slots            ${f(pct(s.slots.ok, s.slots.total))}%  (${s.slots.ok}/${s.slots.total}) project, role or game picked up`,
);
console.log("\n  intent              right   wrong   rows");
for (const [intent, b] of Object.entries(s.byIntent).sort(
  (a, b) => pct(a[1].ok, a[1].total) - pct(b[1].ok, b[1].total),
)) {
  console.log(
    `  ${intent.padEnd(18)} ${f(pct(b.ok, b.total))}%  ${String(b.wrong).padStart(5)}  ${String(b.total).padStart(5)}`,
  );
}

const pairs = new Map<string, number>();
for (const o of s.outcomes)
  if (!o.ok && o.got !== o.row.intent)
    pairs.set(`${o.row.intent} → ${o.got}`, (pairs.get(`${o.row.intent} → ${o.got}`) ?? 0) + 1);
console.log("\n  most frequent confusions");
for (const [k, n] of [...pairs].sort((a, b) => b[1] - a[1]).slice(0, 15))
  console.log(`  ${String(n).padStart(4)}  ${k}`);

if (showMisses) {
  console.log("\n  misses");
  for (const o of s.outcomes.filter((x) => !x.ok)) {
    const slot = o.slotMiss ? ` (slot: ${o.row.project ?? o.row.role ?? o.row.game})` : "";
    console.log(`  ${o.row.intent} → ${o.got} ${o.confidence.toFixed(2)}${slot} · ${o.row.q}`);
  }
}
