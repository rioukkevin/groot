/**
 * Copies the source of the components the Konami inspector can show
 * (fantome/inspector/files.ts) into fantome/inspector/sources.gen.json, a
 * chunk the page loads only once the code is typed. Runs before `dev` and
 * `build`; the output is committed so a clean checkout type-checks.
 *
 *   bun scripts/gen-inspector-sources.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { FILES } from "../fantome/inspector/files";

const root = join(import.meta.dir, "..");
const out = join(root, "fantome/inspector/sources.gen.json");

const sources = Object.fromEntries(FILES.map((f) => [f, readFileSync(join(root, f), "utf8")]));
const json = `${JSON.stringify(sources, null, 1)}\n`;

let before = "";
try {
  before = readFileSync(out, "utf8");
} catch {}
if (before !== json) writeFileSync(out, json);
console.log(`inspector: ${FILES.length} sources${before === json ? ", unchanged" : " written"}`);
