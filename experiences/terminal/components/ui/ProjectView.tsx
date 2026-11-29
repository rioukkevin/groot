"use client";

import { useEffect, useRef, useState } from "react";

import { wrapInline } from "@/shared/markdown/parse";
import { toLines } from "@/experiences/terminal/lib/markdown";

import { Carousel } from "./Carousel";
import { ScrollView } from "./ScrollView";

import type { ShellContent } from "@/shared/content/shell-content";
import type { CarouselSlide, Line } from "@/experiences/terminal/lib/types";

interface ProjectViewProps {
  /** An answer from an earlier turn: read-only, its hint says so. */
  frozen?: boolean;
  /** A touch screen: the write-up shows whole, and nothing mentions keys. */
  touch?: boolean;
  title: string;
  slides: CarouselSlide[];
  meta: Line[];
  paragraphs: string[];
  rows: number;
  /** True when this block owns the keyboard. */
  live: boolean;
  slide: number;
  offset: number;
  onSlide: (i: number) => void;
  onOffset: (i: number) => void;
  onClaim: () => void;
  content: ShellContent;
  /** Forwarded to the carousel: opens the current shot full screen. */
  openSignal?: number;
}

/** Carousel column width: the 520 px shot plus the arrows and padding around
 *  it. Fixed, so the write-up gets everything else. */
const SHOT_W = 580;
/** Narrowest the prose is allowed to get before it stops being readable. */
const MIN_COLS = 34;

/** The write-up's label, without its key hint where there are no keys. */
function writeUpLabel(content: ShellContent, touch: boolean): string {
  const label = content.s("label.writeUp", "WRITE-UP · ↑↓ pgup/pgdn");
  return touch ? label.split(" · ")[0] : label;
}

/**
 * A project: its screenshots beside its write-up.
 *
 * The carousel is a fixed column and the write-up takes the rest, re-wrapping
 * to whatever width it actually gets — measured, not assumed, so the prose
 * fills a wide screen instead of sitting in a 62-column ribbon with empty
 * space beside it.
 *
 * The two panes never compete for the keyboard: ←→ drives the carousel and ↑↓
 * the scroll box, both live at once, so there is no sub-focus to explain.
 */
export function ProjectView({
  title,
  slides,
  meta,
  paragraphs,
  rows,
  live,
  frozen = false,
  touch = false,
  slide,
  offset,
  onSlide,
  onOffset,
  onClaim,
  openSignal = 0,
  content,
}: ProjectViewProps) {
  const hasShots = slides.length > 0;
  const paneRef = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(62);

  // Measure the pane in characters, from a probe in the same font.
  useEffect(() => {
    const pane = paneRef.current;
    if (!pane) return;

    const probe = document.createElement("span");
    probe.style.cssText =
      "position:absolute;visibility:hidden;white-space:pre;pointer-events:none";
    probe.textContent = "0".repeat(40);
    pane.appendChild(probe);

    const measure = () => {
      const cw = probe.getBoundingClientRect().width / 40;
      // Two characters of gutter for the scrollbar column.
      const usable = pane.clientWidth - cw * 3;
      if (cw > 2 && usable > 0) {
        const next = Math.max(MIN_COLS, Math.floor(usable / cw));
        setCols((prev) => (prev === next ? prev : next));
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(pane);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => {
      ro.disconnect();
      probe.remove();
    };
  }, []);

  // Head matter keeps its columns, except the markdown lines (the summary,
  // the links), which wrap to the pane like prose. Each paragraph is a
  // markdown document in its own right — headings, lists, quotes, inline
  // marks — laid out as lines wrapped to the pane.
  const head: Line[] = meta.flatMap((l) =>
    l.md ? wrapInline(l.text, Math.max(8, cols - l.k.length)).map((t, i) => ({ ...l, text: t, k: i === 0 ? l.k : " ".repeat(l.k.length) })) : [l],
  );
  const lines: Line[] = [...head, ...paragraphs.flatMap((para) => toLines(para, cols))];

  return (
    <div className="mb-3" onClick={onClaim}>
      <div className="flex flex-col gap-x-6 gap-y-2 lg:flex-row lg:items-start">
        {hasShots && (
          <div className="w-full lg:flex-none" style={{ maxWidth: SHOT_W }}>
            <Carousel
              title={title}
              slides={slides}
              live={live}
              frozen={frozen}
              index={slide}
              onIndexChange={onSlide}
              onClaim={onClaim}
              openSignal={openSignal}
              content={content}
            />
          </div>
        )}
        <div ref={paneRef} className="min-w-0 flex-1">
          <ScrollView
            title={hasShots ? writeUpLabel(content, touch) : title}
            lines={lines}
            rows={rows}
            live={live}
            frozen={frozen}
            expand={touch}
            offset={offset}
            onOffsetChange={onOffset}
            onClaim={onClaim}
            content={content}
          />
        </div>
      </div>
      {hasShots && (
        <div className="kbd-hint whitespace-pre-wrap pl-5" style={{ color: "var(--faint)" }}>
          {live
            ? "  " + content.s("hint.project", "←→ screenshots · ↑↓ write-up · ↵ open full screen")
            : "  " + (frozen ? content.s("hint.past", "earlier answer · read-only") : content.s("hint.released", "released · click to take the keyboard back"))}
        </div>
      )}
    </div>
  );
}
