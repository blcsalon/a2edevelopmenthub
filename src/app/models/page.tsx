"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search, Sparkles, Film, Image as ImageIcon, Headphones, Wrench, RefreshCw, Layers3, Code2 } from "lucide-react";
import { MODELS } from "@/lib/registry";
import { groupModels } from "@/lib/order";
import { featurePricing, isCheapDevBaseUrl, type PriceTable } from "@/lib/api";
import { estimateLowestModelUsd } from "@/lib/modelSwitch";
import { formatUsd } from "@/lib/usdPricing";
import { useStore } from "@/lib/store";

const KIND_ICON = { video: Film, image: ImageIcon, audio: Headphones, tool: Wrench } as const;
const FILTERS = ["All models", "Video", "Image", "Audio", "Tools"] as const;
type Filter = typeof FILTERS[number];

function displayModelPrice(kind: string, quote: ReturnType<typeof estimateLowestModelUsd>, catalogLoaded: boolean) {
  if (!quote) return catalogLoaded ? "No catalog price" : "Pricing unavailable";
  if (quote.rateOnly) return `${formatUsd(quote.unitUsd)} / ${quote.unit === "per_minute" ? "min" : quote.unit === "per_10_seconds" ? "10 sec" : "sec"}`;
  if (kind === "video" && quote.unit === "per_second") return `${formatUsd(quote.unitUsd)} / sec`;
  return formatUsd(quote.totalUsd);
}

function displayPriceLabel(kind: string, quote: ReturnType<typeof estimateLowestModelUsd>) {
  if (kind === "video" && quote?.unit === "per_second") return "Lowest video rate";
  if (quote?.rateOnly) return "Published unit rate";
  return "Lowest Cheap.dev price";
}


export default function ModelsCataloguePage() {
  const [active, setActive] = useState(0);
  const [featuredHovered, setFeaturedHovered] = useState(false);
  const [filter, setFilter] = useState<Filter>("All models");
  const [search, setSearch] = useState("");
  const [priceTable, setPriceTable] = useState<PriceTable | null>(null);
  const [pricingLoading, setPricingLoading] = useState(true);
  const [pricingError, setPricingError] = useState("");
  const baseUrl = useStore((s) => s.baseUrl);

  useEffect(() => {
    let live = true;
    if (!isCheapDevBaseUrl(baseUrl)) {
      setPriceTable(null);
      setPricingError("Switch the API gateway to Cheap.dev to view its live USD catalogue.");
      setPricingLoading(false);
      return () => { live = false; };
    }
    setPricingLoading(true);
    featurePricing().then((table) => {
      if (live) { setPriceTable(table); setPricingError(""); }
    }).catch((error: any) => {
      if (live) { setPriceTable(null); setPricingError(error?.message ?? "Cheap.dev pricing is temporarily unavailable."); }
    }).finally(() => { if (live) setPricingLoading(false); });
    return () => { live = false; };
  }, [baseUrl]);

  useEffect(() => {
    if (featuredHovered || MODELS.length < 2) return;
    const timer = window.setInterval(() => setActive((n) => (n + 1) % MODELS.length), 2000);
    return () => window.clearInterval(timer);
  }, [featuredHovered]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return MODELS.filter((m) => {
      const matchesFilter = filter === "All models" ||
        (filter === "Video" && m.kind === "video") ||
        (filter === "Image" && m.kind === "image") ||
        (filter === "Audio" && m.kind === "audio") ||
        (filter === "Tools" && m.kind === "tool");
      return matchesFilter && (!q || `${m.name} ${m.group} ${m.desc}`.toLowerCase().includes(q));
    });
  }, [filter, search]);
  const featured = MODELS[active % Math.max(1, MODELS.length)];
  const featuredQuote = featured ? estimateLowestModelUsd(featured, priceTable) : null;
  const groups = useMemo(() => groupModels(visible), [visible]);
  const featuredTabs = MODELS.slice(0, Math.min(8, MODELS.length));

  return <main className="min-h-screen overflow-hidden bg-[#050607] text-[#f5f6f2] selection:bg-[#d4ff4f] selection:text-black">
    

    <section className="relative mx-auto flex min-h-[calc(100svh-3rem)] max-w-[1440px] flex-col justify-center px-5 py-8 lg:px-10 lg:py-10">
      <div className="pointer-events-none absolute -right-40 top-0 h-[620px] w-[760px] rounded-full bg-[#d4ff4f]/[0.055] blur-[120px]"/>
      <div className="relative grid items-center gap-9 lg:grid-cols-[1.05fr_.95fr] lg:gap-12">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d4ff4f]/25 bg-[#d4ff4f]/[0.06] px-3 py-1.5 text-[10px] font-bold uppercase tracking-[.2em] text-[#d4ff4f]"><span className="h-1.5 w-1.5 rounded-full bg-[#d4ff4f]"/> A growing universe of creative models.</div>
          <h1 className="max-w-[760px] text-[clamp(3.5rem,6.2vw,6.8rem)] font-semibold leading-[.91] tracking-[-.075em]">Pick a model.<br/><span className="text-[#d4ff4f]">Make something.</span></h1>
          <p className="mt-7 max-w-xl text-base leading-7 text-white/55 sm:text-lg sm:leading-7">Explore video, image, audio and creative tools in one place. Compare model capabilities and live Cheap.dev estimates.</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a href="#models" className="inline-flex items-center gap-2 rounded-full bg-[#d4ff4f] px-6 py-3 text-sm font-bold text-black transition hover:bg-[#e2ff83]">Explore models <ArrowRight size={16}/></a>

          </div>
          <div className="mt-10 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/10 pt-6 text-[11px] uppercase tracking-[.14em] text-white/35"><span>{MODELS.length} registered models</span><span>Live provider pricing</span><span>One-click launch</span></div>
        </div>

        <div className="relative" onMouseEnter={() => setFeaturedHovered(true)} onMouseLeave={() => setFeaturedHovered(false)}>
          <div className="relative min-h-[420px] overflow-hidden rounded-[28px] border border-white/10 bg-[#0c1010] p-6 sm:min-h-[460px] sm:p-8">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_28%,rgba(212,255,79,.18),transparent_38%),radial-gradient(ellipse_at_20%_100%,rgba(69,90,72,.25),transparent_50%)]"/>
            <div className="absolute inset-0 opacity-20" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)",backgroundSize:"42px 42px"}}/>
            <div className="relative flex items-center justify-between"><span className="text-[10px] font-semibold uppercase tracking-[.2em] text-white/45">Featured model / {String(active + 1).padStart(2,"0")}</span></div>
            <div className="relative flex min-h-[310px] flex-col justify-end py-8 sm:min-h-[340px]">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#d4ff4f]/25 bg-[#d4ff4f]/10 text-[#d4ff4f]">{featured && (() => { const Icon = KIND_ICON[featured.kind]; return <Icon size={25}/>; })()}</div>
              <div className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#d4ff4f]">{featured?.group ?? "Model"}</div>
              <h2 className="mt-2 max-w-xl text-4xl font-semibold tracking-[-.055em] sm:text-5xl">{featured?.name ?? "Explore models"}</h2>
              <p className="mt-3 max-w-lg text-sm leading-6 text-white/55">{featured?.desc}</p>
              <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
                <div><div className="text-[9px] uppercase tracking-[.18em] text-white/35">{displayPriceLabel(featured?.kind ?? "tool", featuredQuote)}</div><div className="mt-1 text-2xl font-semibold tracking-tight">{pricingLoading ? "Loading…" : displayModelPrice(featured?.kind ?? "tool", featuredQuote, !!priceTable)}</div><div className="mt-1 max-w-[260px] text-[10px] text-white/35">{featuredQuote?.basisNote ?? (pricingError || "Lowest valid catalog-backed configuration; no guessed rates.")}</div></div>

              </div>
            </div>
            <div className="relative flex gap-1.5">{MODELS.slice(0, 24).map((m, i) => <button key={m.id} aria-label={`Feature ${m.name}`} onClick={() => setActive(i)} className={`h-1 flex-1 rounded-full transition ${i === active ? "bg-[#d4ff4f]" : "bg-white/15 hover:bg-white/35"}`}/>)}</div>
          </div>
          <div className="absolute -bottom-4 -left-4 hidden rounded-2xl border border-white/10 bg-[#101413] px-4 py-3 shadow-2xl sm:block"><div className="text-[9px] uppercase tracking-[.16em] text-white/35">Price source</div><div className="mt-1 flex items-center gap-2 text-xs font-semibold"><span className="h-1.5 w-1.5 rounded-full bg-[#d4ff4f]"/> Cheap.dev live catalog</div></div>
        </div>
      </div>
      <div className="mt-8 flex flex-wrap gap-2">
        {featuredTabs.map((m, i) => <button key={m.id} onClick={() => setActive(i)} className={`rounded-full border px-3.5 py-2 text-[11px] transition ${active === i ? "border-[#d4ff4f]/50 bg-[#d4ff4f]/10 text-[#d4ff4f]" : "border-white/10 text-white/45 hover:border-white/30 hover:text-white"}`}>{m.name}</button>)}
      </div>
    </section>

    <section id="models" className="scroll-mt-24 border-t border-white/10 bg-[#090b0b] px-5 py-16 lg:px-10 lg:py-24">
      <div className="mx-auto max-w-[1440px]">
        <div className="flex flex-col justify-between gap-7 md:flex-row md:items-end">
          <div><div className="mb-3 text-[10px] font-bold uppercase tracking-[.22em] text-[#d4ff4f]">The catalogue</div><h2 className="text-4xl font-semibold tracking-[-.06em] sm:text-6xl">The right model<br/>for the next idea.</h2><p className="mt-4 max-w-xl text-sm leading-6 text-white/45">Browse the models currently registered in A2EFlow. Each model displays its lowest supported price or published unit rate from Cheap.dev&apos;s live USD catalog. Input-duration jobs show a rate until source media is measured.</p></div>
          <div className="flex w-full flex-col gap-3 md:max-w-sm">
            <label className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[.035] px-4 py-3"><Search size={15} className="text-white/35"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search models or providers…" className="w-full bg-transparent text-sm outline-none placeholder:text-white/30"/></label>
            <div className="flex flex-wrap gap-1.5">{FILTERS.map((f) => <button key={f} onClick={() => setFilter(f)} className={`rounded-full px-3 py-1.5 text-[10px] font-semibold transition ${filter === f ? "bg-[#d4ff4f] text-black" : "border border-white/10 text-white/45 hover:text-white"}`}>{f}</button>)}</div>
          </div>
        </div>

        <div className="mt-10 flex items-center justify-between border-b border-white/10 pb-4 text-[10px] uppercase tracking-[.16em] text-white/35"><span>{visible.length} models available</span><span className="hidden sm:block">Live Cheap.dev estimate · USD</span></div>
        {groups.length === 0 ? <div className="py-20 text-center text-sm text-white/40">No models match this search.</div> : groups.map((group) => <div key={group.group} className="pt-9">
          <div className="mb-4 flex items-center justify-between"><h3 className="text-sm font-semibold text-white/75">{group.group}</h3><span className="font-mono text-[10px] text-white/30">{String(group.models.length).padStart(2,"0")}</span></div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{group.models.map((m) => {
            const Icon = KIND_ICON[m.kind];
            const quote = estimateLowestModelUsd(m, priceTable);
            return <Link key={m.id} href={`/playground?model=${encodeURIComponent(m.id)}`} aria-label={`Open ${m.name} in Playground`} className="group flex min-h-[235px] flex-col rounded-2xl border border-white/[.09] bg-[#101313] p-5 transition duration-300 hover:-translate-y-1 hover:border-[#d4ff4f]/35 hover:bg-[#121716] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#d4ff4f]">
              <div className="flex items-start justify-between"><div className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 bg-white/[.035] text-[#d4ff4f]"><Icon size={18}/></div>{m.badge && <span className="rounded-full border border-white/10 px-2 py-1 text-[9px] text-white/45">{m.badge}</span>}</div>
              <div className="mt-5 text-[9px] font-semibold uppercase tracking-[.18em] text-[#d4ff4f]/75">{m.group} · {m.kind}</div>
              <h4 className="mt-1 text-lg font-semibold tracking-tight">{m.name}</h4>
              <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-white/40">{m.desc}</p>
              <div className="mt-auto flex items-end justify-between gap-3 border-t border-white/[.08] pt-4">
                <div><div className="text-[9px] uppercase tracking-[.15em] text-white/30">{displayPriceLabel(m.kind, quote)}</div><div className="mt-1 text-base font-semibold">{pricingLoading ? "…" : displayModelPrice(m.kind, quote, !!priceTable)}</div><div className="mt-0.5 max-w-[210px] text-[9px] text-white/30">{quote?.basisNote ?? "Cheapest supported configuration · no guessed rate"}</div></div>

              </div>
            </Link>;
          })}</div>
        </div>)}
        <div className="mt-8 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-white/[.025] p-5"><RefreshCw size={15} className={pricingLoading ? "animate-spin text-[#d4ff4f]" : "text-white/35"}/><div><div className="text-xs font-semibold">Pricing stays connected to Cheap.dev</div><div className="mt-1 text-[10px] text-white/35">{pricingError || "No static reference prices are substituted. Unsupported model configurations remain unpriced."}</div></div></div>
      </div>
    </section>

    <section className="relative overflow-hidden px-5 py-20 lg:px-10 lg:py-28">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_100%,rgba(212,255,79,.10),transparent_55%)]"/>
      <div className="relative mx-auto max-w-[1440px] rounded-[28px] border border-white/10 bg-[#0d1110] px-7 py-14 text-center sm:px-12 sm:py-20">
        <div className="mb-4 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.22em] text-[#d4ff4f]"><Sparkles size={13}/> Your next frame starts here</div>
        <h2 className="mx-auto max-w-4xl text-5xl font-semibold leading-[.95] tracking-[-.07em] sm:text-7xl">Roll your idea<br/><span className="text-[#d4ff4f]">into motion.</span></h2>
        <p className="mx-auto mt-6 max-w-lg text-sm leading-6 text-white/45">Explore the catalogue and compare real provider pricing before choosing the right model for your next project.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3"><a href="#models" className="inline-flex items-center gap-2 rounded-full bg-[#d4ff4f] px-6 py-3 text-sm font-bold text-black hover:bg-[#e2ff83]">Explore catalogue <ArrowRight size={15}/></a><Link href="/docs" className="inline-flex items-center gap-2 rounded-full border border-white/15 px-6 py-3 text-sm font-semibold text-white/70 hover:border-white/40 hover:text-white"><Code2 size={14}/> Read the docs</Link></div>
      </div>
    </section>

    <section aria-label="Live pricing catalogue status" className="border-t border-white/10 bg-[#090b0b] px-5 py-10 lg:px-10">
      <div className="mx-auto grid max-w-[1440px] gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
          <div className="text-[9px] font-semibold uppercase tracking-[.18em] text-white/35">Live price rows</div>
          <div className="mt-2 text-2xl font-semibold tracking-tight text-[#d4ff4f]">{priceTable ? Object.keys(priceTable.usdPrices ?? {}).length : pricingLoading ? "…" : "Unavailable"}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
          <div className="text-[9px] font-semibold uppercase tracking-[.18em] text-white/35">Catalog version</div>
          <div className="mt-2 break-all font-mono text-sm font-semibold text-white/80">{priceTable?.version ?? (pricingLoading ? "Loading…" : "Unavailable")}</div>
        </div>
        <div className="rounded-2xl border border-white/10 bg-white/[.025] p-5">
          <div className="text-[9px] font-semibold uppercase tracking-[.18em] text-white/35">Last synced</div>
          <div className="mt-2 text-sm font-semibold text-white/80">{priceTable?.fetchedAt ? new Date(priceTable.fetchedAt).toLocaleString(undefined, { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" }) : pricingLoading ? "Loading…" : "Unavailable"}</div>
        </div>
      </div>
    </section>

    <footer className="border-t border-white/10 px-5 py-8 text-xs text-white/35 lg:px-10"><div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4"><Link href="/" className="font-semibold text-white/70">A2EFlow</Link><span>Model catalogue · Estimates are provider-specific and request-dependent.</span><div className="flex gap-5"><Link href="/docs" className="hover:text-white">Docs</Link><Link href="/terms" className="hover:text-white">Terms</Link></div></div></footer>
  </main>;
}
