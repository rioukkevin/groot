"use client";

import { useEffect, useRef, useState } from "react";

/**
 * The method's rail: it draws once a quarter of it is on screen, then the dot
 * starts travelling (CSS; reduced motion shows the end state at once).
 */
export function MethodLoop({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={inView ? "loopviz in" : "loopviz"}>
      {children}
    </div>
  );
}
