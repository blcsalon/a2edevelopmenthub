"use client";

import { useEffect, useState } from "react";
import { prefersReducedMotion } from "@/lib/scroll";

/**
 * The reference's opening: the mark drawn as an outline, then filled, then
 * grown until the letterforms leave the frame and white takes the screen,
 * which is the colour of the section that follows.
 *
 * It runs once, on its own, and it is only ever an extra: with reduced motion
 * or without JavaScript the plate is not rendered at all and the page opens on
 * its own content. No script can trap a visitor behind an intro.
 */
export function MarkIntro() {
  const [phase, setPhase] = useState<"off" | "playing" | "done">("off");
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    // Once per session: a visitor who has already seen it goes straight in.
    try {
      if (window.sessionStorage.getItem("a2e-mark-intro") === "seen") {
        setGone(true);
        return;
      }
      window.sessionStorage.setItem("a2e-mark-intro", "seen");
    } catch {
      /* Private mode: play it, it is only four seconds. */
    }
    setPhase("playing");
    const done = window.setTimeout(() => setPhase("done"), 4200);
    const out = window.setTimeout(() => setGone(true), 4900);
    return () => {
      window.clearTimeout(done);
      window.clearTimeout(out);
    };
  }, []);

  if (gone || phase === "off") return null;

  return (
    <div
      aria-hidden="true"
      data-phase={phase}
      className={`a2e-mark-intro pointer-events-none fixed inset-0 z-[70] grid place-items-center bg-black ${
        phase === "done" ? "a2e-mark-intro-out" : ""
      }`}
    >
      {/* The first frame is a real still, so the plate is never blank. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/brand/mark-intro.webp"
        alt=""
        className="h-full w-full object-cover"
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        {...{ fetchpriority: "high" }}
      />
    </div>
  );
}
