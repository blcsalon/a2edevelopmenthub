"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type Film = {
  id: number;
  title: string;
  creator: string;
  category: "Film" | "AI Art" | "Motion" | "Worldbuilding";
  image: string;
  aspect: string;
  caption: string;
  likes: number;
  award?: string;
  series?: boolean;
};

const films: Film[] = [
  { id: 1, title: "The Quiet Before", creator: "Mika Reyes", category: "Film", image: "/showcase/model-gallery/seedream/08.webp", aspect: "aspect-[4/5]", caption: "A little silence before everything changes.", likes: 248, award: "STAFF PICK" },
  { id: 2, title: "Otherworld", creator: "Studio North", category: "Worldbuilding", image: "/showcase/model-gallery/flux/03.webp", aspect: "aspect-[4/5]", caption: "A place that only exists in the in-between.", likes: 186, series: true },
  { id: 3, title: "Afterglow", creator: "Ari Santos", category: "AI Art", image: "/showcase/model-gallery/gpt-image/04.webp", aspect: "aspect-[3/4]", caption: "Chasing the last light of the day.", likes: 392, award: "COMMUNITY FAVORITE" },
  { id: 4, title: "A World in Motion", creator: "Frame by Frame", category: "Motion", image: "/showcase/posters/kling-4-5-showcase.jpg", aspect: "aspect-video", caption: "Small movements. A whole new world.", likes: 127 },
  { id: 5, title: "Blue Hour", creator: "Nico D.", category: "Film", image: "/showcase/model-gallery/seedream/03.webp", aspect: "aspect-[4/5]", caption: "Somewhere between the day and the dream.", likes: 314 },
  { id: 6, title: "The Last Garden", creator: "Luma Works", category: "Worldbuilding", image: "/showcase/model-gallery/nano-banana/05.webp", aspect: "aspect-[3/4]", caption: "Nature takes the city back, one leaf at a time.", likes: 205, series: true },
  { id: 7, title: "Soft Machines", creator: "Jules Park", category: "AI Art", image: "/showcase/model-gallery/grok-image/02.webp", aspect: "aspect-[4/5]", caption: "An experiment in texture, shape and impossible materials.", likes: 168 },
  { id: 8, title: "Into the Unknown", creator: "M. Alvarez", category: "Motion", image: "/showcase/posters/happywan-output.jpg", aspect: "aspect-video", caption: "A journey told without a single word.", likes: 276, award: "STAFF PICK" },
  { id: 9, title: "Still Becoming", creator: "Ari Santos", category: "Film", image: "/showcase/model-gallery/flux/09.webp", aspect: "aspect-[4/5]", caption: "The best stories leave room to imagine.", likes: 143 },
  { id: 10, title: "Dream Logic", creator: "Studio North", category: "AI Art", image: "/showcase/model-gallery/gpt-image/09.webp", aspect: "aspect-[3/4]", caption: "A collection of scenes from a dream I almost remember.", likes: 221, series: true },
  { id: 11, title: "Electric Eden", creator: "K. Morgan", category: "Worldbuilding", image: "/showcase/model-gallery/nano-banana/09.webp", aspect: "aspect-[4/5]", caption: "A future worth getting lost in.", likes: 198 },
  { id: 12, title: "One More Take", creator: "Frame by Frame", category: "Motion", image: "/showcase/posters/pixverse-v7-showcase.jpg", aspect: "aspect-video", caption: "Finding the moment between action and cut.", likes: 109 },
];

const filters = ["All", "Film", "AI Art", "Motion", "Worldbuilding"] as const;

export default function CommunityPage() {
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]>("All");
  const [liked, setLiked] = useState<number[]>([]);
  const [isCompact, setIsCompact] = useState(false);
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let frame = 0;
    const scroller = document.scrollingElement;
    const getScrollY = () => scroller?.scrollTop ?? window.scrollY;

    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const height = heroRef.current?.offsetHeight ?? 1;
        const threshold = Math.max(1, height * 0.6);
        const compact = getScrollY() > threshold;
        setIsCompact((current) => current === compact ? current : compact);
      });
    };

    update();
    window.addEventListener("scroll", update, { passive: true });
    scroller?.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      scroller?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);
  const visibleFilms = useMemo(
    () => activeFilter === "All" ? films : films.filter((film) => film.category === activeFilter),
    [activeFilter],
  );

  return (
    <main className="min-h-screen bg-[#050605] text-[#f5f5f2] selection:bg-[#d9fa34] selection:text-black">
      


      <section ref={heroRef} className="relative z-10 border-b border-white/[.08] bg-[#050605] px-5 py-7 sm:px-8 sm:py-9">
        <div className="mx-auto max-w-[1600px]">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div>
              <p className="mb-3 text-[9px] font-semibold uppercase tracking-[.28em] text-[#d9fa34]">A2EFLOW / COMMUNITY</p>
              <h1 className="max-w-[850px] text-[clamp(2.5rem,6vw,5.8rem)] font-medium leading-[.9] tracking-[-.085em]">The global community<br className="hidden sm:block" /> for filmmakers<span className="text-[#d9fa34]">.</span></h1>
              <p className="mt-4 max-w-[520px] text-[12px] leading-6 text-white/45">A living collection of ideas, experiments and worlds made by the people creating with A2EFlow.</p>
            </div>
            <Link href="/login?next=/community" className="inline-flex w-fit items-center gap-3 rounded-full bg-[#d9fa34] px-6 py-3.5 text-[10px] font-bold uppercase tracking-[.12em] text-[#101207] transition hover:scale-[1.03] hover:bg-white">Post yours <span className="text-base">↗</span></Link>
          </div>
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter community work">
              {filters.map((filter) => (
                <button key={filter} type="button" onClick={() => setActiveFilter(filter)} aria-pressed={activeFilter === filter} className={`rounded-full border px-4 py-2 text-[9px] transition ${activeFilter === filter ? "border-[#d9fa34] bg-[#d9fa34] text-black" : "border-white/15 text-white/50 hover:border-white/40 hover:text-white"}`}>{filter}</button>
              ))}
            </div>
            <span className="text-[9px] uppercase tracking-[.16em] text-white/30">{String(visibleFilms.length).padStart(2, "0")} selected works <span className="px-1 text-[#d9fa34]">/</span> updated regularly</span>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1600px] px-3 py-5 sm:px-6 sm:py-8" aria-label="Community film wall">
        <div className="columns-2 gap-3 sm:columns-3 sm:gap-4 lg:columns-4 xl:columns-5 2xl:columns-6">
          {visibleFilms.map((film, index) => {
            const isLiked = liked.includes(film.id);
            return (
              <article key={film.id} className="group mb-3 break-inside-avoid sm:mb-4">
                <div className={`relative isolate overflow-hidden rounded-xl border border-white/[.08] bg-[#111311] ${film.aspect}`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={film.image} alt={film.title + " by " + film.creator} loading={index < 4 ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover transition duration-700 ease-out group-hover:scale-[1.045] group-hover:brightness-75" />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/15 opacity-80 transition group-hover:opacity-100" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {film.award && <span className="rounded-full bg-[#d9fa34] px-2.5 py-1 text-[7px] font-black tracking-[.12em] text-black">{film.award}</span>}
                    {film.series && <span className="rounded-full border border-white/35 bg-black/35 px-2.5 py-1 text-[7px] font-semibold tracking-[.12em] text-white backdrop-blur">SERIES</span>}
                  </div>
                  <span className="absolute right-3 top-3 rounded-full border border-white/20 bg-black/35 px-2.5 py-1 text-[7px] uppercase tracking-[.12em] text-white/80 backdrop-blur">{film.category}</span>
                  <div className="absolute inset-x-3 bottom-3 flex translate-y-2 items-end justify-between gap-2 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                    <span className="text-[8px] uppercase tracking-[.14em] text-white/75">View project ↗</span>
                    <button type="button" aria-label={isLiked ? "Unlike " + film.title : "Like " + film.title} aria-pressed={isLiked} onClick={() => setLiked((current) => isLiked ? current.filter((id) => id !== film.id) : [...current, film.id])} className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border text-sm backdrop-blur transition ${isLiked ? "border-[#d9fa34] bg-[#d9fa34] text-black" : "border-white/45 bg-black/35 text-white hover:border-[#d9fa34] hover:text-[#d9fa34]"}`}>♥</button>
                  </div>
                </div>
                <div className="flex items-start justify-between gap-3 px-1 pt-3">
                  <div className="min-w-0">
                    <h2 className="truncate text-[11px] font-semibold tracking-[-.02em] text-white/90">{film.title}</h2>
                    <p className="mt-1 text-[9px] text-white/40">by {film.creator}</p>
                    <p className="mt-2 line-clamp-2 text-[9px] leading-4 text-white/35">{film.caption}</p>
                  </div>
                  <span className={`mt-0.5 shrink-0 text-[9px] tabular-nums ${isLiked ? "text-[#d9fa34]" : "text-white/35"}`}>♥ {film.likes + (isLiked ? 1 : 0)}</span>
                </div>
              </article>
            );
          })}
        </div>
        {visibleFilms.length === 0 && <p className="py-20 text-center text-sm text-white/40">No work in this category yet.</p>}
      </section>

      <section className="relative overflow-hidden border-y border-white/[.08] bg-[#0c1009] px-5 py-20 text-center sm:py-28">
        <div className="pointer-events-none absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#d9fa34]/[.07] blur-[100px]" />
        <div className="relative mx-auto max-w-[760px]">
          <p className="mb-5 text-[9px] font-semibold uppercase tracking-[.28em] text-[#d9fa34]">Your next frame belongs here</p>
          <h2 className="text-[clamp(2.6rem,6vw,5.8rem)] font-medium leading-[.9] tracking-[-.085em]">Make something<br /> worth sharing<span className="text-[#d9fa34]">.</span></h2>
          <p className="mx-auto mt-5 max-w-[430px] text-[12px] leading-6 text-white/45">Show the community what you are imagining. Share a finished film, a work in progress, or the experiment that started it all.</p>
          <Link href="/login?next=/community" className="mt-8 inline-flex items-center gap-3 rounded-full bg-[#d9fa34] px-7 py-4 text-[10px] font-bold uppercase tracking-[.12em] text-black transition hover:scale-[1.03] hover:bg-white">Join the community <span className="text-base">↗</span></Link>
        </div>
      </section>

      <footer className="bg-[#050605] px-5 py-7 sm:px-8">
        <div className="mx-auto flex max-w-[1600px] flex-col justify-between gap-5 border-t border-white/10 pt-6 sm:flex-row sm:items-center">
          <Link href="/" className="text-lg font-black tracking-[-.09em]">A2EFLOW<span className="text-[#d9fa34]">.</span></Link>
          <div className="flex flex-wrap gap-x-6 gap-y-3 text-[9px] text-white/40">
            <Link href="/playground" className="hover:text-white">Studio</Link><Link href="/models" className="hover:text-white">Models</Link><Link href="/community" className="hover:text-white">Community</Link><Link href="/support" className="hover:text-white">Support</Link><Link href="/privacy" className="hover:text-white">Privacy</Link><Link href="/terms" className="hover:text-white">Terms</Link>
          </div>
          <span className="text-[9px] text-white/25">© {new Date().getFullYear()} A2EFlow</span>
        </div>
      </footer>
    </main>
  );
}
