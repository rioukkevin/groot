/**
 * Renders the share card with sample copy, to look at it:
 *
 *   bun scripts/preview-og.tsx [out.png]
 */
import { writeFile } from "node:fs/promises";

import { loadCardAssets } from "@/shared/seo/og/assets";
import { renderCard } from "@/shared/seo/og/card";

const out = process.argv[2] ?? "og-preview.png";
const res = renderCard(
  {
    name: "Kévin Riou",
    tagline: "Problem solver through software and AI",
    banner: "À la recherche d'un CDI, dès janvier 2027.",
    location: "Paris, France",
    host: "kevin.riou.pro",
  },
  await loadCardAssets(),
);
await writeFile(out, Buffer.from(await res.arrayBuffer()));
console.log(`→ ${out}`);
