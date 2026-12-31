"use client";

import { useCallback, useEffect, useState } from "react";

type Principle = {
  claim: string;
  support: string;
  stats: [string, string][];
};

const PRINCIPLES: Principle[] = [
  {
    claim: "Every price on the canvas comes from a catalog, not from a guess.",
    support: "Cheap.dev prices match its live USD catalog exactly. A2E prices use published credits for requests it supports. Anything else is shown as unpriced — and stays that way.",
    stats: [
      ["0", "prices invented to fill a gap"],
      ["90", "model variants read from one registry"],
      ["2", "providers, one estimate view"],
    ],
  },
  {
    claim: "Every image is labelled with the model that made it.",
    support: "Fifty-three showcase images carry their model in the caption. The seven clips below are real generated outputs. Illustrative frames say so on the frame.",
    stats: [
      ["53", "showcase images, model named"],
      ["7", "clips that are real model output"],
      ["4", "still credited as illustrative"],
    ],
  },
  {
    claim: "The demo runs before you sign in, and costs nothing.",
    support: "Setup runs are simulated end to end: the graph, the comparison and the estimates all work without an account, an access code or a card.",
    stats: [
      ["6", "editable recipes to start from"],
      ["0", "API calls while you explore"],
      ["0", "cards required"],
    ],
  },
];

export function StatementCarousel() {
  const [index, setIndex] = useState(0);
  const total = PRINCIPLES.length;
  const item = PRINCIPLES[index];

  const go = useCallback(
    (delta: number) => setIndex((current) => (current + delta + total) % total),
    [total],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowLeft") go(-1);
      if (event.key === "ArrowRight") go(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  return (
    <div className="border-t border-[#242427] pt-6">
      <div className="flex items-baseline justify-between gap-6">
        <span className="f3-label">Stated plainly<sup>({total})</sup></span>
        <div className="flex items-center gap-4">
          <span className="studio-nums text-[13px] text-[#8b8b90]">
            {String(index + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => go(-1)}
              className="grid h-9 w-9 place-items-center rounded-full border border-[#3a3a3d] text-white transition-colors hover:border-[#c6a566]"
              aria-label="Previous principle"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d="M20 12H5M11 6l-6 6 6 6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              className="grid h-9 w-9 place-items-center rounded-full border border-[#3a3a3d] text-white transition-colors hover:border-[#c6a566]"
              aria-label="Next principle"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
                <path d="M4 12h15M13 6l6 6-6 6" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div aria-live="polite" className="mt-10">
        <p key={index} className="f3-in studio-display max-w-[26ch] text-[clamp(1.6rem,3.6vw,3rem)] font-normal text-white">
          {item.claim}
        </p>
        <div className="mt-8 grid gap-8 border-t border-[#242427] pt-6 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] sm:gap-16">
          <p className="max-w-[52ch] text-sm leading-relaxed text-[#8b8b90]">{item.support}</p>
          <dl className="grid grid-cols-3 gap-4">
            {item.stats.map(([value, label]) => (
              <div key={label}>
                <dt className="f3-stat text-[clamp(1.5rem,2.6vw,2.2rem)] text-white">{value}</dt>
                <dd className="mt-1 text-[12px] leading-5 text-[#8b8b90]">{label}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </div>
  );
}
