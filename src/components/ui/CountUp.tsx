"use client";

import { useEffect, useRef, useState } from "react";

/**
 * A numeral that counts up the first time it is seen. The server renders the
 * final value, so the number is correct without JavaScript, in print, and for
 * anyone who asked for reduced motion; only then does it animate from zero.
 */
export function CountUp({ value, className = "" }: { value: string; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(value);
  const numeric = /^\d+$/.test(value);

  useEffect(() => {
    const el = ref.current;
    if (!el || !numeric) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top > window.innerHeight) {
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          run(Number(value), setShown);
        },
        { rootMargin: "0px 0px -10% 0px" },
      );
      observer.observe(el);
      return () => observer.disconnect();
    }
    return;
  }, [numeric, value]);

  return (
    <span ref={ref} className={className}>
      {shown}
    </span>
  );
}

function run(target: number, set: (value: string) => void) {
  if (target === 0) {
    set("0");
    return;
  }
  const start = performance.now();
  const duration = 900;
  const tick = (now: number) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    set(String(Math.round(target * eased)));
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
