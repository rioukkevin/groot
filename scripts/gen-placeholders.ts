/**
 * Writes content/images.json: for every project image (and video, from its
 * poster `<name>.poster.jpg`), its size and a tiny
 * blurred preview (a ~16px WebP as a data URL, a few hundred bytes). The
 * gallery reserves each shot's box from the size (no jump while it loads) and
 * shows the preview, blurred, until the real image arrives.
 *
 * Run after adding or changing images in public/projects: `bun run placeholders`.
 * tests/images.test.ts fails when an image in the content has no entry.
 */
import { readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";

const ROOT = join(import.meta.dir, "..");
const DIR = join(ROOT, "public/projects");
const OUT = join(ROOT, "content/images.json");
/** Width of the preview: enough for a blur that hints at the layout, small enough to inline everywhere. */
const PREVIEW_W = 16;

const out: Record<string, { w: number; h: number; blur: string }> = {};
for (const project of readdirSync(DIR).sort()) {
  for (const file of readdirSync(join(DIR, project)).sort()) {
    if (!/\.(jpe?g|png|gif|webp|mp4)$/i.test(file) || file.includes(".poster.")) continue;
    const path = join(DIR, project, file.replace(/\.mp4$/i, ".poster.jpg"));
    const { width, height } = await sharp(path).metadata();
    if (!width || !height) throw new Error(`No size for ${path}`);
    const buf = await sharp(path)
      .resize(PREVIEW_W)
      .webp({ quality: 70 })
      .toBuffer();
    out[`/projects/${project}/${file}`] = {
      w: width,
      h: height,
      blur: `data:image/webp;base64,${buf.toString("base64")}`,
    };
  }
}

writeFileSync(OUT, JSON.stringify(out, null, 1) + "\n");
const bytes = Object.values(out).reduce((n, v) => n + v.blur.length, 0);
console.log(
  `${Object.keys(out).length} images → content/images.json (previews: ${(bytes / 1024).toFixed(1)} KB)`,
);
