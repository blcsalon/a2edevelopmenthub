"use client";

import { useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { ENTRANCE } from "@/lib/motionTokens";

/**
 * The reveal every block on the reference uses: as it enters the viewport it
 * fades up out of a blur while it rises, on the same 1.1s expo-out curve as the
 * hero, and blocks in a list follow one another.
 *
 * The server renders the finished state. The hidden state is applied after
 * mount, and only to blocks still below the fold, so the page is complete and
 * legible without JavaScript, in print, and for anyone who asked for reduced
 * motion — the animation is a courtesy, never the way the content is delivered.
 */
export function Reveal({
  children,
  className = "",
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  /** Milliseconds to wait after entering — the stagger between neighbours. */
  delay?: number;
  as?: "div" | "li" | "section" | "span";
}) {
  const ref = useRef<HTMLElement>(null);
  const [state, setState] = useState<"rest" | "armed" | "shown">("rest");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Anything already on screen has been seen: animating it would be a flash.
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;

    setState("armed");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        if (delay) window.setTimeout(() => setState("shown"), delay);
        else setState("shown");
      },
      { rootMargin: ENTRANCE.revealMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [delay]);

  return (
    <Tag
      // The element type is chosen by the caller, so the ref is widened once.
      ref={ref as never}
      data-reveal={state}
      style={delay ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined}
      className={`f3-reveal ${className}`}
    >
      {children}
    </Tag>
  );
}
