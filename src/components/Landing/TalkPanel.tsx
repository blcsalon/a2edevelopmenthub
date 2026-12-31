"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const FIELDS = [
  ["Canvas", "Free", "No card, no access code"],
  ["Providers", "Cheap.dev · A2E.ai", "Token stays in your browser"],
  ["Estimates", "Before the run", "Unpriced when unmatched"],
] as const;

/**
 * The reference ends on one saturated panel that rises over the page with its
 * live city clocks. Same move here: a violet block with the close, and the three
 * facts a visitor actually needs before they click, plus the local time.
 */
export function TalkPanel({ authEnabled }: { authEnabled: boolean }) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const tick = () =>
      setTime(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZoneName: "short" }).format(new Date()));
    tick();
    const timer = window.setInterval(tick, 20_000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <section data-light-section className="f3-rise relative z-10 -mt-6 overflow-hidden rounded-t-[28px] bg-[#6f6ee7] text-white">
      <div className="mx-auto w-full max-w-[1320px] px-5 pb-10 pt-16 sm:px-8 sm:pt-20">
        <div className="flex items-baseline justify-between">
          <span className="text-[13px] text-white/70">Let&apos;s talk</span>
          <span className="hidden text-[13px] text-white/70 sm:inline">A2EFlow · 2026</span>
        </div>

        <h2 className="studio-display mt-14 max-w-[24ch] text-[clamp(2.2rem,6.4vw,5.4rem)] font-normal text-white">
          Bring the idea. We&apos;ll bring the canvas.
        </h2>

        <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
          <Link
            href="/demo"
            className="inline-flex min-h-12 items-center gap-3 rounded-full bg-white pl-6 pr-5 text-sm font-medium text-[#0a0a0b] transition-colors hover:bg-[#ecebff]"
          >
            Open the demo
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </Link>
          <Link
            href="/dashboard"
            className="text-sm text-white/80 underline decoration-white/40 underline-offset-[6px] transition-colors hover:text-white hover:decoration-white"
          >
            {authEnabled ? "Sign in to dashboard" : "Open dashboard"}
          </Link>
        </div>

        <dl className="mt-20 grid gap-x-8 gap-y-6 border-t border-white/25 pt-5 sm:grid-cols-2 lg:grid-cols-4">
          {FIELDS.map(([name, value, note]) => (
            <div key={name}>
              <dt className="text-[12px] uppercase tracking-[0.08em] text-white/60">{name}</dt>
              <dd className="mt-1 text-[15px] text-white">{value}</dd>
              <dd className="mt-0.5 text-[12px] text-white/60">{note}</dd>
            </div>
          ))}
          <div>
            <dt className="text-[12px] uppercase tracking-[0.08em] text-white/60">Your local time</dt>
            <dd className="studio-nums mt-1 text-[15px] text-white">{time ?? "—"}</dd>
            <dd className="mt-0.5 text-[12px] text-white/60">Live, from this browser</dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
