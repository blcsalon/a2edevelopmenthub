"use client";

import { useEffect, useRef } from "react";

/**
 * Full-bleed film plate for the landing hero.
 * Uses only A2EFlow's existing showcase footage; the layered clips crossfade
 * slowly while a restrained camera drift and film grain keep the copy legible.
 */
export function HeroFilm() {
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = stage.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        const rect = el.getBoundingClientRect();
        const progress = Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height)));
        el.style.setProperty("--hero-drift", `${progress * 5}%`);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const clips = [
    { src: "/showcase/videos/kling-4-5-showcase-under-25mb.mp4", poster: "/showcase/posters/kling-4-5-showcase.jpg", delay: "0s" },
    { src: "/showcase/videos/pixverse-v7-showcase.mp4", poster: "/showcase/posters/seedance-2-6-showcase.jpg", delay: "-8s" },
    { src: "/showcase/videos/happywan-output-under-25mb.mp4", poster: "/showcase/posters/happywan-output.jpg", delay: "-16s" },
  ];

  return (
    <div ref={stage} aria-hidden="true" className="a2e-hero-film">
      {clips.map((clip, index) => (
        <video
          key={clip.src}
          className={`a2e-hero-film__clip a2e-hero-film__clip--${index + 1}`}
          src={clip.src}
          poster={clip.poster}
          muted
          loop
          autoPlay
          playsInline
          preload={index === 0 ? "auto" : "metadata"}
          tabIndex={-1}
          style={{ animationDelay: clip.delay }}
        />
      ))}
      <div className="a2e-hero-film__shade" />
      <div className="a2e-hero-film__grain" />
      <style jsx global>{`
        .a2e-hero-film {
          --hero-drift: 0%;
          position: absolute;
          z-index: 0;
          inset: 0;
          overflow: hidden;
          background: #08090a;
          pointer-events: none;
          isolation: isolate;
        }
        .a2e-hero-film__clip {
          position: absolute;
          inset: -4%;
          width: 108%;
          height: 108%;
          object-fit: cover;
          opacity: 0;
          filter: saturate(.78) contrast(1.08) brightness(.62);
          transform: scale(1.08) translate3d(0, var(--hero-drift), 0);
          animation: a2e-film-crossfade 24s infinite ease-in-out;
          will-change: opacity, transform;
        }
        .a2e-hero-film__clip--1 { animation-delay: 0s; }
        .a2e-hero-film__clip--2 { animation-delay: -8s; }
        .a2e-hero-film__clip--3 { animation-delay: -16s; }
        .a2e-hero-film__shade {
          position: absolute;
          inset: 0;
          z-index: 2;
          background:
            linear-gradient(90deg, rgb(5 6 7 / .76), rgb(5 6 7 / .24) 48%, rgb(5 6 7 / .72)),
            linear-gradient(0deg, #0a0a0b 0%, rgb(10 10 11 / .12) 34%, rgb(10 10 11 / .25) 70%, #0a0a0b 100%);
        }
        .a2e-hero-film__grain {
          position: absolute;
          z-index: 3;
          inset: -50%;
          opacity: .11;
          pointer-events: none;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.92' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.42'/%3E%3C/svg%3E");
          animation: a2e-grain .24s steps(2) infinite;
        }
        @keyframes a2e-film-crossfade {
          0%, 7% { opacity: 0; }
          12%, 35% { opacity: 1; }
          42%, 100% { opacity: 0; }
        }
        @keyframes a2e-grain {
          0% { transform: translate(0,0); }
          25% { transform: translate(2%,-1%); }
          50% { transform: translate(-1%,2%); }
          75% { transform: translate(1%,1%); }
          100% { transform: translate(-2%,-1%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .a2e-hero-film__clip, .a2e-hero-film__grain { animation: none !important; }
          .a2e-hero-film__clip--1 { opacity: 1; }
          .a2e-hero-film__clip--2, .a2e-hero-film__clip--3 { display: none; }
        }
        @media (max-width: 640px) {
          .a2e-hero-film__shade {
            background: linear-gradient(0deg, #0a0a0b 0%, rgb(10 10 11 / .34) 55%, rgb(10 10 11 / .5) 100%);
          }
        }
      `}</style>
    </div>
  );
}
