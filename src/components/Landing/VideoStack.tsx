"use client";

import { useEffect, useRef, useState } from "react";
import { eased, prefersReducedMotion, throughProgress, track, windowed } from "@/lib/scroll";

export { eased, windowed };

export type FilmClip = {
  src: string;
  poster: string;
  /** What the clip is, named the way the results gallery names it. */
  name: string;
  /** The line under the frame — never more than the product can prove. */
  credit: string;
};

/**
 * The stack of work, arriving as the hero's rotating logo is pushed back
 * above it: each generated clip rises into its own slot, one after another,
 * driven by one scroll position through CSS transforms on a single element
 * per layer and no per-frame React work. There is deliberately no second
 * logo here — the hero's mark is the one that recedes (see A2EMark3D's spin
 * push-back) — and the clips are the page's own generated outputs, muted,
 * and played only while this stack is on screen.
 *
 * Without motion — reduced-motion preference, or no JavaScript — the same
 * section is simply the clips as a plain stack. Nothing is hidden behind an
 * animation.
 */
export function VideoStack({
  clips,
  children,
}: {
  clips: FilmClip[];
  /** The line under the scene; server-rendered, always legible. */
  children?: React.ReactNode;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const rows = useRef<(HTMLDivElement | null)[]>([]);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);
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

      // The stack arrives over the whole scroll: each clip rises into its
      // own slot, one after another, settling into the pile.
      rows.current.forEach((row, index) => {
        if (!row) return;
        const start = 0.06 + index * 0.13;
        const shown = eased(windowed(p, start, start + 0.22));
        row.style.transform =
          `perspective(1400px) translate3d(0, ${((1 - shown) * 22).toFixed(2)}vh, 0) ` +
          `rotateX(${((1 - shown) * 16).toFixed(2)}deg) scale(${(0.9 + shown * 0.1).toFixed(3)})`;
        row.style.opacity = String(shown);
        row.style.visibility = shown < 0.01 ? "hidden" : "visible";
      });
    };

    return track(update);
  }, [clips.length]);

  // Clips play only while the scene is on screen: six 1080p files must not all
  // stream for the whole visit.
  useEffect(() => {
    const el = wrapper.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        videoRefs.current.forEach((video) => {
          if (!video) return;
          if (entry.isIntersecting) void video.play().catch(() => {});
          else video.pause();
        });
      },
      { rootMargin: "200px 0px", threshold: 0.01 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [clips.length]);

  if (flat) {
    return (
      <section className="relative w-full overflow-hidden bg-[#050506] py-20">
        <div className="mx-auto w-full max-w-[1320px] px-5 sm:px-8">
          <div className="grid gap-4 sm:grid-cols-2">
            {clips.map((clip) => (
              <Clip key={clip.src} clip={clip} />
            ))}
          </div>
          {children}
        </div>
      </section>
    );
  }

  return (
    <div ref={wrapper} data-scene="video-stack" className="a2e-video-stack relative w-full" style={{ height: "320svh" }}>
      <div className="sticky top-0 h-svh w-full overflow-hidden">
        {/* The stack of work, arriving as the hero logo recedes above. */}
        <div className="absolute inset-x-0 bottom-0 top-[6%] mx-auto flex w-full max-w-[1320px] flex-col justify-end gap-3 px-5 pb-10 sm:px-8 sm:pb-14">
          {clips.map((clip, index) => (
            <div
              key={clip.src}
              ref={(node) => {
                rows.current[index] = node;
              }}
              className="will-change-transform"
              style={{ opacity: "0", transform: "perspective(1400px) translate3d(0, 22vh, 0) rotateX(16deg) scale(0.9)" }}
            >
              <Clip
                clip={clip}
                videoRef={(node) => {
                  videoRefs.current[index] = node;
                }}
              />
            </div>
          ))}
          {children}
        </div>
      </div>
    </div>
  );
}

function Clip({
  clip,
  videoRef,
}: {
  clip: FilmClip;
  videoRef?: (node: HTMLVideoElement | null) => void;
}) {
  return (
    <figure className="relative w-full overflow-hidden rounded-[14px] border border-[#1c1c20] bg-black">
      <video
        ref={videoRef}
        src={clip.src}
        poster={clip.poster}
        muted
        loop
        playsInline
        preload="none"
        aria-label={`${clip.name} — ${clip.credit}`}
        className="h-[22svh] w-full object-cover sm:h-[26svh]"
      />
      <figcaption className="pointer-events-none absolute inset-x-0 bottom-0 flex items-baseline justify-between gap-4 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.72))] px-4 py-2.5">
        <span className="text-[13px] text-white">{clip.name}</span>
        <span className="text-[11px] text-white/70">{clip.credit}</span>
      </figcaption>
    </figure>
  );
}
