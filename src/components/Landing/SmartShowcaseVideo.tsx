"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

type SmartShowcaseVideoProps = {
  src: string;
  ariaLabel: string;
  className?: string;
};

/**
 * Viewport-gated looping video with a minimal mute/unmute toggle.
 * Defers playback until the card enters the viewport and pauses automatically
 * when scrolled away so multiple large showcase clips never starve bandwidth.
 */
export function SmartShowcaseVideo({ src, ariaLabel, className = "" }: SmartShowcaseVideoProps) {
  const ref = useRef<HTMLVideoElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setShouldLoad(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShouldLoad(true);
            void el.play().catch(() => {});
          } else {
            el.pause();
          }
        }
      },
      { rootMargin: "150px 0px", threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const toggleAudio = () => {
    const next = !muted;
    setMuted(next);
    if (ref.current) {
      ref.current.muted = next;
      void ref.current.play().catch(() => {});
    }
  };

  return (
    <>
      <video
        ref={ref}
        src={src}
        aria-label={ariaLabel}
        muted={muted}
        loop
        playsInline
        preload={shouldLoad ? "auto" : "none"}
        className={className}
      />
      <button
        type="button"
        onClick={toggleAudio}
        aria-label={muted ? "Unmute video" : "Mute video"}
        aria-pressed={!muted}
        className="absolute bottom-2.5 right-2.5 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-white/15 bg-black/65 text-[#f0f0f0] transition hover:border-[#c8a96e] hover:text-[#c8a96e]"
      >
        {muted ? <VolumeX size={13} aria-hidden="true" /> : <Volume2 size={13} aria-hidden="true" />}
      </button>
    </>
  );
}
