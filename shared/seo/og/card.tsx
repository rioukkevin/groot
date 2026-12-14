import { ImageResponse } from "next/og";

/**
 * The share card, drawn from plain strings: the hero as a link unfurls it.
 *
 * Kept apart from the route: the route reads the content and hands it over,
 * and a script can hand over sample text to look at the card in a viewer.
 * Everything the renderer needs (the font faces and the portrait) comes in as
 * bytes, read by the caller.
 */

export const CARD_SIZE = { width: 1200, height: 630 };

const PAD = 64;
/** The portrait, 3:4 like the hero's. */
const PHOTO = { width: 376, height: 502 };

export interface CardCopy {
  name: string;
  tagline: string;
  /** The availability, in the lime pill. */
  banner: string;
  location: string;
  /** The site's host, shown bottom left. */
  host: string;
}

export interface CardAssets {
  regular: Buffer;
  medium: Buffer;
  mono: Buffer;
  /** The hero photo, as JPEG. */
  portrait: Buffer;
}

/** globals.css's dark theme. */
const THEME = {
  bg: "#0e0e0d",
  ink: "#ecebe6",
  mute: "#9c9a93",
  dots: "#262624",
  accent: "#d4f53c",
  onAccent: "#1a2000",
};

const SANS = "Geist";
const MONO = "Geist Mono";

export function renderCard(copy: CardCopy, assets: CardAssets): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          padding: PAD,
          gap: 56,
          background: THEME.bg,
          backgroundImage: `radial-gradient(circle at 1px 1px, ${THEME.dots} 1.5px, transparent 0)`,
          backgroundSize: "28px 28px",
          color: THEME.ink,
          fontFamily: SANS,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
          {/* The mark, as the tab shows it, and where this is. */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                width: 44,
                height: 44,
                borderRadius: 10,
                background: THEME.accent,
                color: THEME.onAccent,
                fontSize: 26,
                fontWeight: 500,
              }}
            >
              K
            </div>
            <span style={{ fontFamily: MONO, fontSize: 20, color: THEME.mute }}>{copy.host}</span>
          </div>

          <div style={{ display: "flex", flexDirection: "column", marginTop: "auto" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                alignSelf: "flex-start",
                gap: 12,
                padding: "8px 18px",
                borderRadius: 999,
                background: THEME.accent,
                color: THEME.onAccent,
                fontSize: 22,
                fontWeight: 500,
              }}
            >
              <div style={{ width: 10, height: 10, borderRadius: 999, background: THEME.onAccent }} />
              {copy.banner}
            </div>
            <div
              style={{ fontSize: 112, fontWeight: 500, lineHeight: 1, letterSpacing: -5.5, marginTop: 28 }}
            >
              {copy.name}
            </div>
            <div style={{ fontSize: 36, lineHeight: 1.25, letterSpacing: -0.5, marginTop: 22, textWrap: "balance" }}>
              {copy.tagline}
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 14, alignSelf: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- the renderer draws a plain img */}
          <img
            src={`data:image/jpeg;base64,${assets.portrait.toString("base64")}`}
            width={PHOTO.width}
            height={PHOTO.height - 34}
            style={{ borderRadius: 24, objectFit: "cover" }}
            alt=""
          />
          <span style={{ fontFamily: MONO, fontSize: 18, color: THEME.mute }}>{copy.location}</span>
        </div>
      </div>
    ),
    {
      ...CARD_SIZE,
      fonts: [
        { name: SANS, data: assets.regular, weight: 400, style: "normal" },
        { name: SANS, data: assets.medium, weight: 500, style: "normal" },
        { name: MONO, data: assets.mono, weight: 400, style: "normal" },
      ],
    },
  );
}
