"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { clamp, prefersReducedMotion, throughProgress, track } from "@/lib/scroll";

export type SceneCase = {
  kicker: string;
  title: string;
  body: string;
  stats: [string, string][];
  tags: string;
  href: string;
  action: string;
  image: string;
  alt: string;
  credit: string;
  accent: string;
};

/**
 * The reference stacks its case studies: each new panel rises over the last
 * while the outgoing one settles back and dims. Three panels here, driven by one
 * scroll position; with reduced motion they simply sit one after another.
 */
export function StickyCases({ items }: { items: SceneCase[] }) {
  const wrapper = useRef<HTMLDivElement>(null);
  const panels = useRef<(HTMLDivElement | null)[]>([]);
  const [flat, setFlat] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setFlat(true);
      return;
    }
    const el = wrapper.current;
    if (!el) return;

    const update = () => {
      const total = Math.max(items.length - 1, 1);
      const local = throughProgress(el) * total;
      panels.current.forEach((panel, index) => {
        if (!panel) return;
        const d = index - local;
        const y = d > 0 ? d * 104 : 0;
        const settle = d < 0 ? clamp(1 + d * 0.12, 0.88, 1) : 1;
        panel.style.transform = `translate3d(0, ${y}%, 0) scale(${settle})`;
        panel.style.opacity = d < 0 ? String(clamp(1 + d * 0.9, 0.25, 1)) : "1";
        // Later panels always sit on top: that is what makes it a stack.
        panel.style.zIndex = String(index + 1);
        panel.style.visibility = d > 1.02 || d < -1.02 ? "hidden" : "visible";
      });
    };

    return track(update);
  }, [items.length]);

  if (flat) {
    return (
      <ul className="grid gap-10">
        {items.map((item) => (
          <li key={item.title}>
            <Panel item={item} index={items.indexOf(item)} staticPanel />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div ref={wrapper} className="relative" style={{ height: `${items.length * 100}svh` }}>
      <div className="sticky top-0 h-svh overflow-hidden bg-[#0a0a0b]">
        {items.map((item, index) => (
          <div
            key={item.title}
            ref={(node) => {
              panels.current[index] = node;
            }}
            className="absolute inset-0 will-change-transform"
            style={{ transform: index === 0 ? "translate3d(0, 0, 0)" : "translate3d(0, 104%, 0)" }}
          >
            <Panel item={item} index={index} />
          </div>
        ))}
      </div>
    </div>
  );
}

function Panel({ item, index, staticPanel = false }: { item: SceneCase; index: number; staticPanel?: boolean }) {
  return (
    <article
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0a0a0b] ${
        staticPanel ? "rounded-[20px] border border-[#242427]" : ""
      } ${index === 0 ? "" : "border-t border-[#242427]"}`}
    >
      <div className="flex items-start justify-between gap-6 px-5 pt-20 sm:px-8 sm:pt-24">
        <div className="max-w-[34ch]">
          <p className="f3-label">{item.kicker}</p>
          <h3 className="studio-display mt-4 text-[clamp(1.7rem,3.6vw,3.1rem)] font-normal text-white">{item.title}</h3>
          <p className="mt-4 max-w-[42ch] text-sm leading-relaxed text-[#8b8b90]">{item.body}</p>
        </div>
        <span
          className="hidden shrink-0 rounded-full px-4 py-2 text-[12px] font-medium text-[#0a0a0b] sm:block"
          style={{ backgroundColor: item.accent }}
        >
          {item.kicker}
        </span>
      </div>

      <div className="relative mx-5 mt-6 min-h-0 flex-1 overflow-hidden rounded-[18px] sm:mx-8">
        <Image src={item.image} alt={item.alt} fill sizes="(max-width: 1024px) 92vw, 70vw" quality={60} className="object-cover" />
        <span className="absolute bottom-2 left-3 text-[11px] text-white/70">{item.credit}</span>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-5 py-6 sm:px-8">
        <dl className="flex flex-wrap gap-x-14 gap-y-4">
          {item.stats.map(([value, label]) => (
            <div key={label}>
              <dt className="f3-stat text-[clamp(1.6rem,3.4vw,2.6rem)] text-white">{value}</dt>
              <dd className="mt-1 max-w-[24ch] text-[12px] leading-5 text-[#8b8b90]">{label}</dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col items-start gap-3 sm:items-end">
          <span className="text-[12px] text-[#7c7c82]">{item.tags}</span>
          <Link
            href={item.href}
            className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#3a3a3d] px-4 text-[13px] text-white transition-colors hover:border-white"
          >
            {item.action}
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </div>
    </article>
  );
}
