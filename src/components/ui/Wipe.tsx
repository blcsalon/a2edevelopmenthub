"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";

/**
 * Wipes a line of type up into place the first time it enters the viewport,
 * the way an editorial page sets its headline. Server HTML is already in its
 * final readable state: the mask is only applied after mount and only below
 * the fold, so nothing depends on JavaScript to be legible.
 */
export function Wipe({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.95) return;

    setInView(false);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        if (delay) setTimeout(() => setInView(true), delay);
        else setInView(true);
        observer.disconnect();
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [delay]);

  return (
    <div ref={ref} data-in={inView} className={`f3-wipe ${className}`}>
      {children}
    </div>
  );
}
