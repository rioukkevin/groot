import { parseBlocks, wrapInline } from "@/shared/markdown/parse";

import { L } from "./format";

import type { Line } from "./types";

export type LineStyle = "h1" | "h2" | "h3" | "quote" | "rule";

/**
 * A markdown document laid out as transcript lines for the scrolling views:
 * glyphs in the key column, inline markdown in the text, a style for the
 * few block kinds the renderer must draw differently.
 */
export function toLines(src: string, cols: number): Line[] {
  const out: Line[] = [];
  const md = (text: string, color: string, k = "", kcolor = "var(--accent)", style?: LineStyle): Line => ({
    ...L(text, color, k, kcolor),
    md: true,
    ...(style ? { style } : {}),
  });
  const width = Math.max(8, cols);
  for (const b of parseBlocks(src)) {
    switch (b.t) {
      case "h": {
        const mark = "#".repeat(b.level) + " ";
        const style = (`h${b.level}` as LineStyle);
        for (const [i, l] of wrapInline(b.text, width - mark.length).entries()) {
          out.push(md(l, "var(--fg)", i === 0 ? mark : " ".repeat(mark.length), "var(--faint)", style));
        }
        if (b.level === 1) out.push({ ...L("━".repeat(width), "var(--hair)"), style: "rule" });
        break;
      }
      case "hr":
        out.push({ ...L("─".repeat(width), "var(--faint)"), style: "rule" });
        break;
      case "quote":
        for (const q of b.lines) {
          for (const l of wrapInline(q, width - 2)) out.push(md(l, "var(--dim)", "▎ ", "var(--accent)", "quote"));
        }
        break;
      case "list":
        for (const it of b.items) {
          const indent = "  ".repeat(it.level);
          const glyph = b.ordered ? `${it.n}.`.padStart(3) + " " : it.level > 0 ? "◦ " : "• ";
          const kcolor = it.level > 0 && !b.ordered ? "var(--dim)" : "var(--accent)";
          const lines = wrapInline(it.text, width - indent.length - glyph.length);
          for (const [i, l] of lines.entries()) {
            out.push(md(l, it.level > 0 ? "var(--dim)" : "var(--fg)", indent + (i === 0 ? glyph : " ".repeat(glyph.length)), kcolor));
          }
        }
        break;
      case "p":
        for (const p of b.lines) for (const l of wrapInline(p, width)) out.push(md(l, "var(--dim)"));
        break;
    }
    out.push(L(""));
  }
  return out;
}
