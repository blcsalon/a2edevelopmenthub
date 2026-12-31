"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { clamp, prefersReducedMotion, throughProgress, track, windowed } from "@/lib/scroll";

export type MarkStill = { src: string; alt: string; credit: string };

/** Where each still floats, as a share of the frame, and how far it drifts. */
export const STILL_SLOTS = [
  { left: 5, top: 4, width: 22, drift: -0.18 },
  { left: 35, top: 38, width: 19, drift: 0.14 },
  { left: 67, top: 6, width: 21, drift: -0.12 },
  { left: 73, top: 42, width: 17, drift: 0.16 },
  { left: 16, top: 44, width: 16, drift: 0.1 },
] as const;

/**
 * The reference's "who we are" moment: the name set so large that it runs off
 * both edges of the screen and slides past as you scroll, while stills float
 * over the letterforms — each drifting at its own rate, each brightening in the
 * middle of its own window — and then the plain copy arrives underneath. The
 * word and stills live in their own band between the top labels and the copy:
 * the band clips them, so nothing spills over the text below.
 *
 * One scroll position drives all of it. Without motion (reduced-motion
 * preference, or no JavaScript) the same section is the word set large, the
 * stills in a row, and the copy: nothing is hidden behind an animation.
 */
export function WhoBlock({
  stills,
  lines,
  kicker = "Who we are",
  side = "One pipeline, no handoffs",
  action,
}: {
  stills: MarkStill[];
  /** The copy, line by line — the reference sets one sentence per line. */
  lines: string[];
  kicker?: string;
  side?: string;
  action?: { href: string; label: string };
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  const photos = useRef<(HTMLDivElement | null)[]>([]);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setFlat(true);
      return;
    }
    const el = wrapper.current;
    if (!el) return;

    const update = () => {
      const p = throughProgress(el);

      // The word slides a full third of its width across the pin.
      if (word.current) {
        word.current.style.transform = `translate3d(${(-18 + p * 34).toFixed(2)}%, 0, 0)`;
      }

      photos.current.forEach((photo, index) => {
        if (!photo) return;
        const slot = STILL_SLOTS[index % STILL_SLOTS.length];
        // Each still brightens and drifts inside its own window of the pin.
        const start = index * 0.12;
        const shown = windowed(p, start, start + 0.24) * (1 - windowed(p, 0.86, 1));
        photo.style.opacity = String(clamp(shown * 1.15));
        photo.style.transform =
          `translate3d(0, ${(p * slot.drift * 18).toFixed(2)}vh, 0) scale(${(0.94 + shown * 0.06).toFixed(3)})`;
        photo.style.filter = `blur(${((1 - shown) * 6).toFixed(2)}px)`;
      });
    };

    return track(update);
  }, [stills.length]);

  const shownStills = stills.slice(0, STILL_SLOTS.length);

  return (
    <div ref={wrapper} className="relative bg-[#fcfbfc] text-[#0a0a0b]" style={{ height: flat ? "auto" : "260svh" }}>
      <div className={`${flat ? "relative" : "sticky top-0"} flex h-svh flex-col justify-between overflow-hidden px-5 py-16 sm:px-8 sm:py-20`}>
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] text-[#6f6f75]">
            {kicker}
            <sup className="ml-0.5 text-[11px] text-[#6f6ee7]">(2)</sup>
          </span>
          <span className="hidden text-[13px] text-[#6f6f75] sm:inline">{side}</span>
        </div>

        {/* The name, so large it runs off both edges. */}
        <div className="relative flex min-h-0 flex-1 items-center overflow-hidden">
          <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
            {shownStills.map((still, index) => {
              const slot = STILL_SLOTS[index % STILL_SLOTS.length];
              return (
                <div
                  key={still.src}
                  ref={(node) => {
                    photos.current[index] = node;
                  }}
                  className="absolute overflow-hidden rounded-[4px] shadow-[0_36px_90px_-34px_rgb(10_10_11/0.6)] will-change-transform"
                  style={{
                    left: `${slot.left}%`,
                    top: `${slot.top}%`,
                    width: `${slot.width}%`,
                    aspectRatio: "16 / 10",
                    opacity: flat ? 1 : 0,
                  }}
                >
                  <Image src={still.src} alt={still.alt} fill sizes="26vw" quality={60} className="object-cover grayscale" />
                  <span className="absolute bottom-1.5 left-2 text-[10px] text-white/80">{still.credit}</span>
                </div>
              );
            })}
          </div>

          <div ref={word} className="w-full will-change-transform">
            <p
              aria-hidden="true"
              className="studio-display select-none whitespace-nowrap text-center text-[clamp(3.5rem,20vw,20rem)] font-medium leading-[0.78] tracking-[-0.045em] text-[#0a0a0b]"
            >
              A2EFLOW
            </p>
          </div>
          <span className="sr-only">Who we are — A2EFlow</span>
        </div>

        {/* The copy, the way the reference sets it: one sentence per line.
            It sits above the word band's spill zone (same ground colour), so
            the text is never swallowed by a letterform or a still. */}
        <div className="relative z-20 mt-2">
          <div className="max-w-[46ch]">
            {lines.map((line) => (
              <p key={line} className="mb-4 text-[clamp(1rem,1.4vw,1.25rem)] leading-snug tracking-[-0.015em] text-[#0a0a0b] last:mb-0">
                {line}
              </p>
            ))}
            {action ? (
              <a
                href={action.href}
                className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-[#c9c6c1] px-5 text-[14px] text-[#0a0a0b] transition-colors hover:border-[#0a0a0b]"
              >
                {action.label} →
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
