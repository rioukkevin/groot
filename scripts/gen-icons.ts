/**
 * Draws the site's icons and the share card's portrait.
 *
 * The mark is a "K" in Geist, dark on the acid-lime accent, the same pair as
 * the page's lime pills and buttons. The letter is an outline (taken from
 * Geist at weight 600), so app/icon.svg needs no font and every raster is
 * drawn from the one SVG.
 *
 *   bun run icons
 *
 * Writes app/icon.svg, app/favicon.ico, app/apple-icon.png and
 * assets/og/portrait.jpg (the hero photo, sized for the card). Re-run after
 * changing the accent or the portrait.
 */
import sharp from "sharp";

/** globals.css's --accent and --on-accent. */
const ACCENT = "#d4f53c";
const ON_ACCENT = "#1a2000";

/** Geist SemiBold's "K", in font units (cap height 710, advance 672): heavier than the page's 500 so it holds at 16px. */
const K = "M80 0V710H210V385.8L488.2 710H642.4L376 398.4L659.4 0H509.6L290 309.2L210 218.2V0Z";
const K_WIDTH = 672;
const CAP = 710;

/** The drawing's unit square; every output is a multiple of it. */
const UNIT = 512;

/** The mark as an SVG. `corner` rounds the tile (0 for iOS, which masks its own). */
function mark({ corner, cap }: { corner: number; cap: number }): string {
  const s = (UNIT * cap) / CAP;
  const x = (UNIT - K_WIDTH * s) / 2;
  const y = (UNIT + CAP * s) / 2;
  const n = (v: number) => Math.round(v * 1000) / 1000;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${UNIT} ${UNIT}"><title>Kévin Riou</title>` +
    `<rect width="${UNIT}" height="${UNIT}" rx="${n(UNIT * corner)}" fill="${ACCENT}"/>` +
    `<path transform="translate(${n(x)} ${n(y)}) scale(${n(s)} ${n(-s)})" d="${K}" fill="${ON_ACCENT}"/></svg>`
  );
}

const png = (svg: string, size: number) => sharp(Buffer.from(svg)).resize(size, size).png().toBuffer();

/** An ICO is a small directory in front of PNGs; every browser reads it. */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(1, 2); // type: icon
  head.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4); // colour planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([head, ...entries, ...images.map((i) => i.data)]);
}

// Tabs: a rounded tile, the letter a touch larger in the ICO so it holds at 16px.
const tab = mark({ corner: 0.22, cap: 0.5 });
const small = mark({ corner: 0.22, cap: 0.56 });
// iOS masks the corners itself and adds no margin.
const apple = mark({ corner: 0, cap: 0.46 });

await Bun.write("app/icon.svg", tab);
await Bun.write(
  "app/favicon.ico",
  ico([
    { size: 16, data: await png(small, 16) },
    { size: 32, data: await png(small, 32) },
    { size: 48, data: await png(tab, 48) },
  ]),
);
await Bun.write("app/apple-icon.png", await png(apple, 180));
// The card shows the photo at 376×502; twice that keeps it sharp.
await Bun.write(
  "assets/og/portrait.jpg",
  await sharp("public/me.jpg").resize(752, 1004, { fit: "cover" }).jpeg({ quality: 82, mozjpeg: true }).toBuffer(),
);
console.log("→ app/icon.svg, app/favicon.ico, app/apple-icon.png, assets/og/portrait.jpg");
