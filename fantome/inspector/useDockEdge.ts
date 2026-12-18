"use client";

import { useEffect, useState } from "react";

/**
 * How far the chat bar's top edge is from the bottom of the window (px), kept
 * up to date as the bar grows or the window resizes; null until measured or
 * without a chat bar. Its centre needs no measure: the bar is centred.
 */
export function useDockEdge(): number | null {
  const [bottom, setBottom] = useState<number | null>(null);
  useEffect(() => {
    const dock = document.getElementById("dock");
    if (!dock) return;
    const measure = () => setBottom(innerHeight - dock.getBoundingClientRect().top);
    const ro = new ResizeObserver(measure);
    ro.observe(dock);
    addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      removeEventListener("resize", measure);
    };
  }, []);
  return bottom;
}
