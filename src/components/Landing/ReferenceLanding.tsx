"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { featurePricing } from "@/lib/api";
import { estimateA2eCreditsFromParams } from "@/lib/a2eCreditPricing";
import { estimateModelUsd } from "@/lib/modelSwitch";
import { defaultParams, getDef, normalizeParams } from "@/lib/registry";
import { formatUsd } from "@/lib/usdPricing";
import Link from "next/link";
import { browserSupabaseConfigured, createClient as createSupabaseClient } from "@/lib/supabase/client";

const films = [
  { title: "Pixverse", label: "Pixverse showcase", video: "/showcase/videos/pixverse-v7-showcase.mp4", fallback: "/showcase/videos/pixverse-v7-showcase.mp4", poster: "/showcase/posters/pixverse-v7-showcase.jpg", tone: "from-[#0a1715]" },
  { title: "Happywan", label: "Happywan showcase", video: "/showcase/videos/happywan-output-under-25mb.mp4", fallback: "/showcase/videos/happywan-output-under-25mb.mp4", poster: "/showcase/posters/happywan-output.jpg", tone: "from-[#0a1715]" },
  { title: "Kling 4.5", label: "Kling 4.5 showcase", video: "/showcase/videos/kling-4-5-showcase-under-25mb.mp4", fallback: "/showcase/videos/kling-4-5-showcase-under-25mb.mp4", poster: "/showcase/posters/kling-4-5-showcase.jpg", tone: "from-[#0a1715]" },
];

const cases = [
  { title: "One idea. Many directions.", tag: "MODEL COMPARISON", image: "/showcase/model-gallery/seedream/02.webp", copy: "Send one brief into parallel model paths. Compare the outcomes, then carry the strongest result forward." },
  { title: "A frame becomes a sequence.", tag: "IMAGE → VIDEO", image: "/showcase/a2e-image-v3-output.jpg", copy: "Build a connected chain from a key frame to motion, edits and finishing steps." },
  { title: "Block it before you build it.", tag: "DIRECTOR STUDIO", image: "/showcase/canvas-hero.png", copy: "Explore sets, lenses and camera movement in real 3D before spending on a generation." },
];


const visualAssets = [
  { name: "FLUX / 01", image: "/showcase/model-gallery/flux/01.webp", model: "FLUX" },
  { name: "FLUX / 02", image: "/showcase/model-gallery/flux/02.webp", model: "FLUX" },
  { name: "FLUX / 03", image: "/showcase/model-gallery/flux/03.webp", model: "FLUX" },
  { name: "FLUX / 04", image: "/showcase/model-gallery/flux/04.webp", model: "FLUX" },
  { name: "FLUX / 05", image: "/showcase/model-gallery/flux/05.webp", model: "FLUX" },
  { name: "FLUX / 06", image: "/showcase/model-gallery/flux/06.webp", model: "FLUX" },
  { name: "FLUX / 07", image: "/showcase/model-gallery/flux/07.webp", model: "FLUX" },
  { name: "FLUX / 08", image: "/showcase/model-gallery/flux/08.webp", model: "FLUX" },
  { name: "FLUX / 09", image: "/showcase/model-gallery/flux/09.webp", model: "FLUX" },
  { name: "FLUX / 10", image: "/showcase/model-gallery/flux/10.webp", model: "FLUX" },
  { name: "FLUX / 11", image: "/showcase/model-gallery/flux/11.webp", model: "FLUX" },
  { name: "GPT IMAGE / 12", image: "/showcase/model-gallery/gpt-image/01.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 13", image: "/showcase/model-gallery/gpt-image/02.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 14", image: "/showcase/model-gallery/gpt-image/03.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 15", image: "/showcase/model-gallery/gpt-image/04.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 16", image: "/showcase/model-gallery/gpt-image/05.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 17", image: "/showcase/model-gallery/gpt-image/06.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 18", image: "/showcase/model-gallery/gpt-image/07.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 19", image: "/showcase/model-gallery/gpt-image/08.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 20", image: "/showcase/model-gallery/gpt-image/09.webp", model: "GPT IMAGE" },
  { name: "GPT IMAGE / 21", image: "/showcase/model-gallery/gpt-image/10.webp", model: "GPT IMAGE" },
  { name: "GROK IMAGE / 22", image: "/showcase/model-gallery/grok-image/01.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 23", image: "/showcase/model-gallery/grok-image/02.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 24", image: "/showcase/model-gallery/grok-image/03.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 25", image: "/showcase/model-gallery/grok-image/04.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 26", image: "/showcase/model-gallery/grok-image/05.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 27", image: "/showcase/model-gallery/grok-image/06.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 28", image: "/showcase/model-gallery/grok-image/07.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 29", image: "/showcase/model-gallery/grok-image/08.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 30", image: "/showcase/model-gallery/grok-image/09.webp", model: "GROK IMAGE" },
  { name: "GROK IMAGE / 31", image: "/showcase/model-gallery/grok-image/10.webp", model: "GROK IMAGE" },
  { name: "NANO BANANA / 32", image: "/showcase/model-gallery/nano-banana/01.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 33", image: "/showcase/model-gallery/nano-banana/02.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 34", image: "/showcase/model-gallery/nano-banana/03.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 35", image: "/showcase/model-gallery/nano-banana/04.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 36", image: "/showcase/model-gallery/nano-banana/05.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 37", image: "/showcase/model-gallery/nano-banana/06.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 38", image: "/showcase/model-gallery/nano-banana/07.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 39", image: "/showcase/model-gallery/nano-banana/08.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 40", image: "/showcase/model-gallery/nano-banana/09.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 41", image: "/showcase/model-gallery/nano-banana/10.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 42", image: "/showcase/model-gallery/nano-banana/11.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 43", image: "/showcase/model-gallery/nano-banana/12.webp", model: "NANO BANANA" },
  { name: "NANO BANANA / 44", image: "/showcase/model-gallery/nano-banana/13.webp", model: "NANO BANANA" },
  { name: "SEEDREAM / 45", image: "/showcase/model-gallery/seedream/01.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 46", image: "/showcase/model-gallery/seedream/02.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 47", image: "/showcase/model-gallery/seedream/03.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 48", image: "/showcase/model-gallery/seedream/04.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 49", image: "/showcase/model-gallery/seedream/05.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 50", image: "/showcase/model-gallery/seedream/06.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 51", image: "/showcase/model-gallery/seedream/07.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 52", image: "/showcase/model-gallery/seedream/08.webp", model: "SEEDREAM" },
  { name: "SEEDREAM / 53", image: "/showcase/model-gallery/seedream/09.webp", model: "SEEDREAM" },
  { name: "A2E IMAGE / 54", image: "/showcase/a2e-image-v3-output.jpg", model: "A2E IMAGE" },
  { name: "DIRECTOR STUDIO / 55", image: "/showcase/canvas-hero.png", model: "DIRECTOR STUDIO" },
  { name: "VIDEO POSTER / 56", image: "/showcase/posters/a2e-video-v2-output.jpg", model: "VIDEO POSTER" },
  { name: "HAPPYWAN POSTER / 57", image: "/showcase/posters/happywan-output.jpg", model: "HAPPYWAN POSTER" },
  { name: "KLING POSTER / 58", image: "/showcase/posters/kling-4-5-showcase.jpg", model: "KLING POSTER" },
  { name: "PIXVERSE POSTER / 59", image: "/showcase/posters/pixverse-v7-showcase.jpg", model: "PIXVERSE POSTER" },
  { name: "SEEDANCE POSTER / 60", image: "/showcase/posters/seedance-2-6-showcase.jpg", model: "SEEDANCE POSTER" },
  { name: "SAMPLE OUTPUT / 61", image: "/showcase/sample-1.jpg", model: "SAMPLE OUTPUT" },
  { name: "SAMPLE OUTPUT / 62", image: "/showcase/sample-2.jpg", model: "SAMPLE OUTPUT" },
  { name: "SAMPLE OUTPUT / 63", image: "/showcase/sample-3.jpg", model: "SAMPLE OUTPUT" },
  { name: "SAMPLE OUTPUT / 64", image: "/showcase/sample-4.jpg", model: "SAMPLE OUTPUT" },
];

const integrations = [
  ["01", "Cheap.dev", "Live USD catalog estimates for exact matched requests."],
  ["02", "A2E.ai", "Published credit estimates for exact supported requests."],
  ["03", "Your canvas", "A visual graph that connects the tools and outputs."],
];


function LandingCountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  // The server HTML ships the real number, so the hero is complete without script (and with
  // reduced motion). The count-up only starts once the browser has hydrated and the stat is in
  // view, which is why the animation state starts as null rather than 0.
  const [count, setCount] = useState<number | null>(null);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let started = false;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || started) return;
      started = true;
      const start = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - start) / 1100);
        setCount(Math.round(value * (1 - Math.pow(1 - progress, 4))));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
      observer.disconnect();
    }, { threshold: 0.6 });
    observer.observe(node);
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [value]);
  return <span ref={ref}>{count ?? value}{suffix}</span>;
}

function LandingShowcaseVideo({
  sources,
  poster,
  label,
  className,
  active = true,
}: {
  sources: string[];
  poster: string;
  label: string;
  className: string;
  active?: boolean;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isBuffering, setIsBuffering] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const source = sources[sourceIndex];

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const playWhenVisible = () => {
      if (!active || document.visibilityState === "hidden") {
        video.pause();
        return;
      }
      video.play().catch(() => setIsPlaying(false));
    };

    if (!("IntersectionObserver" in window)) {
      if (active) playWhenVisible();
      return () => video.pause();
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && active) playWhenVisible();
      else video.pause();
    }, { threshold: 0.05, rootMargin: "120px 0px" });

    observer.observe(video);
    return () => {
      observer.disconnect();
      video.pause();
    };
  }, [active, sourceIndex]);

  const togglePlayback = async () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      try {
        await video.play();
      } catch {
        setIsPlaying(false);
      }
    } else {
      video.pause();
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  return (
    <>
      <video
        ref={videoRef}
        src={source}
        className={className + (hasLoaded ? " a2e-video-loaded" : " a2e-video-loading")}
        onLoadedMetadata={() => setHasLoaded(true)}
        onLoadedData={() => { setHasLoaded(true); setIsBuffering(false); }}
        onCanPlay={() => { setHasLoaded(true); setIsBuffering(false); }}
        onError={() => {
          setIsBuffering(false);
          setSourceIndex((index) => {
            if (index < sources.length - 1) {
              setHasLoaded(false);
              return index + 1;
            }
            // Keep the poster visible instead of leaving a permanent loading skeleton.
            setHasLoaded(true);
            return index;
          });
        }}
        muted
        loop
        playsInline
        preload={active ? "auto" : "none"}
        poster={poster}
        aria-label={label}
        onPlay={() => { setIsPlaying(true); setIsBuffering(false); }}
        onPause={() => setIsPlaying(false)}
        onWaiting={() => setIsBuffering(true)}
        onVolumeChange={(event) => setIsMuted(event.currentTarget.muted)}
      />
      <div className="absolute right-4 top-4 z-30 flex items-center gap-1.5">
        <button
          type="button"
          onClick={togglePlayback}
          aria-label={isPlaying ? "Pause video" : "Play video"}
          title={isPlaying ? "Pause" : "Play"}
          className="grid h-8 w-8 place-items-center rounded-full border border-white/30 bg-black/55 text-xs text-white shadow-lg backdrop-blur-md transition hover:border-[#d4ff4f] hover:bg-[#d4ff4f] hover:text-black"
        >
          {isPlaying ? "Ⅱ" : "▶"}
        </button>
        <button
          type="button"
          onClick={toggleMute}
          aria-label={isMuted ? "Unmute video" : "Mute video"}
          title={isMuted ? "Unmute" : "Mute"}
          className="grid h-8 w-8 place-items-center rounded-full border border-white/30 bg-black/55 text-xs text-white shadow-lg backdrop-blur-md transition hover:border-[#d4ff4f] hover:bg-[#d4ff4f] hover:text-black"
        >
          {isMuted ? "◖×" : "◖)"}
        </button>
      </div>
    </>
  );
}

export function ReferenceLanding() {
  const [seconds, setSeconds] = useState(30);
  const pricingModels = [
    { id: "pixverse-v7", name: "PixVerse V7", max: 60 },
    { id: "kling-4.0", name: "Kling 4.0", max: 30 },
    { id: "kling-4.5", name: "Kling 4.5 Preview", max: 45 },
    { id: "kling-omni", name: "Kling 3.0 Omni", max: 15 },
    { id: "wan-3.0", name: "Wan 3.0", max: 30 },
    { id: "wan-2.7", name: "Wan 2.7", max: 15 },
    { id: "wan-spicy", name: "Wan Spicy", max: 15 },
    { id: "happyhorse", name: "HappyHorse", max: 15 },
    { id: "happy-wan", name: "HappyWan", max: 45 },
    { id: "grok-video", name: "Grok Imagine Video", max: 10 },
    { id: "minimax-h3", name: "MiniMax H3", max: 15 },
    { id: "a2e-video", name: "A2E Video", max: 20 },
    { id: "wan-2.6-r2v", name: "Wan 2.6 R2V", max: 15 },
    { id: "seedance-2.5", name: "Seedance 2.5", max: 30 },
    { id: "seedance-2.6", name: "Seedance 2.6", max: 30 },
    { id: "seedance-2.6-flash", name: "Seedance 2.6 Flash", max: 30 },
    { id: "seedance-2.5-flash", name: "Seedance 2.5 Flash", max: 30 },
    { id: "seedance-2.0", name: "Seedance 2.0", max: 15 },
    { id: "wan-2.6", name: "Wan 2.6", max: 15 },
    { id: "wan-2.5", name: "Wan 2.5", max: 10 },
  ];
  const [pricingModel, setPricingModel] = useState("seedance-2.5");
  const pricingSelectedModel = pricingModels.find((model) => model.id === pricingModel);
  const pricingMax = pricingSelectedModel?.max ?? 15;
  const pricingMin = pricingModel === "pixverse-v7" ? 3 : pricingModel === "happy-wan" ? 2 : 3;
  const [pricingResolution, setPricingResolution] = useState("");
  const [livePriceTable, setLivePriceTable] = useState<Awaited<ReturnType<typeof featurePricing>> | null>(null);
  const [livePriceError, setLivePriceError] = useState(false);

  useEffect(() => {
    let active = true;
    featurePricing()
      .then((table) => {
        if (!active) return;
        setLivePriceTable(table);
        setLivePriceError(false);
      })
      .catch(() => {
        if (!active) return;
        setLivePriceTable(null);
        setLivePriceError(true);
      });
    return () => { active = false; };
  }, []);

  const pricingDef = getDef(pricingModel);
  const pricingParams = pricingDef ? defaultParams(pricingDef) : {};
  const pricingDurationField = pricingDef?.fields.find((field) =>
    ["duration", "duration_s", "video_time", "video_time_ext", "video_time_sel"].includes(field.key)
    && (!field.show || field.show(pricingParams))
  );
  if (pricingDurationField) {
    (pricingParams as Record<string, any>)[pricingDurationField.key] =
      pricingDurationField.type === "select" ? String(seconds) : Number(seconds);
  }
  const pricingResolutionField = pricingDef?.fields.find((field) =>
    ["resolution", "quality"].includes(field.key)
    && (!field.show || field.show(pricingParams))
  );
  const pricingResolutionOptions = pricingResolutionField
    ? (typeof pricingResolutionField.options === "function"
      ? pricingResolutionField.options(pricingParams)
      : pricingResolutionField.options ?? [])
    : [];
  if (pricingResolutionField && pricingResolution) {
    (pricingParams as Record<string, any>)[pricingResolutionField.key] = pricingResolution;
  }
  const normalizedPricingParams = pricingDef ? normalizeParams(pricingDef, pricingParams) : pricingParams;
  const pricingEffectiveSeconds = pricingDurationField
    ? Number((normalizedPricingParams as Record<string, any>)[pricingDurationField.key])
    : seconds;
  const pricingUsdEstimate = pricingDef && livePriceTable
    ? estimateModelUsd(pricingDef, normalizedPricingParams, livePriceTable)
    : null;
  const pricingCreditEstimate = pricingDef
    ? estimateA2eCreditsFromParams(pricingDef, normalizedPricingParams)
    : null;
  const pricingMode = String(
    (normalizedPricingParams as Record<string, any>).mode
    ?? (normalizedPricingParams as Record<string, any>).gmode
    ?? (normalizedPricingParams as Record<string, any>).task_type
    ?? "default"
  ).replace(/[-_]/g, " ");
  const pricingResolutionLabel = pricingResolutionField
    ? String((normalizedPricingParams as Record<string, any>)[pricingResolutionField.key] ?? "default")
    : "model default";

  const [isSignedIn, setIsSignedIn] = useState<boolean | null>(null);
  const [creditBalance, setCreditBalance] = useState<number | null>(null);
  const [activeCase, setActiveCase] = useState(0);
  const [activeFilm, setActiveFilm] = useState(0);
  const [showcasePaused, setShowcasePaused] = useState(false);
  const showcaseRef = useRef<HTMLElement>(null);
  const [wallPaused, setWallPaused] = useState(false);
  const filmRailRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef({ x: 0, left: 0, lastX: 0, velocity: 0, dragging: false });
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    let active = true;
    // Local/dev deployments may not have Supabase credentials configured yet.
    // Avoid throwing during homepage render; auth-dependent UI stays signed out.
    if (!browserSupabaseConfigured()) {
      setIsSignedIn(false);
      setCreditBalance(null);
      return () => { active = false; };
    }
    const supabase = createSupabaseClient();

    const loadWallet = async (signedIn: boolean) => {
      if (!active) return;
      setIsSignedIn(signedIn);
      if (!signedIn) {
        setCreditBalance(null);
        return;
      }
      try {
        const response = await fetch("/api/wallets", { cache: "no-store" });
        if (!response.ok) throw new Error("Wallet unavailable");
        const payload = await response.json();
        if (active) {
          const credits = Number(payload?.a2eflow?.credits);
          setCreditBalance(Number.isFinite(credits) ? Math.max(0, credits) : null);
        }
      } catch {
        if (active) setCreditBalance(null);
      }
    };

    void supabase.auth.getSession().then(({ data }) => {
      void loadWallet(Boolean(data.session?.user));
    });
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      void loadWallet(Boolean(session?.user));
    });

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const moveFilm = (next: number) => {
    const rail = filmRailRef.current;
    if (!rail) return;
    const target = rail.children.item(next) as HTMLElement | null;
    if (!target) return;
    setActiveFilm(next);
    rail.scrollTo({ left: target.offsetLeft - (rail.clientWidth - target.clientWidth) / 2, behavior: "smooth" });
  };

  useEffect(() => {
    const section = showcaseRef.current;
    if (!section) return;
    let frame = 0;
    const updateZoom = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const rect = section.getBoundingClientRect();
        const travel = Math.max(1, section.offsetHeight - window.innerHeight);
        const progress = Math.max(0, Math.min(1, -rect.top / travel));
        section.style.setProperty("--showcase-progress", String(progress));
      });
    };
    updateZoom();
    window.addEventListener("scroll", updateZoom, { passive: true });
    window.addEventListener("resize", updateZoom);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateZoom);
      window.removeEventListener("resize", updateZoom);
    };
  }, []);

  // Keep the film rail advancing on a fixed rhythm. Manual input briefly
  // takes priority, but hover/focus alone must never disable autoplay.
  useEffect(() => {
    let lastInteractionAt = 0;
    const noteInteraction = () => { lastInteractionAt = Date.now(); };
    const cycleTimer = window.setInterval(() => {
      const rail = filmRailRef.current;
      if (!rail || showcasePaused || document.visibilityState !== "visible" || dragRef.current.dragging) return;
      if (Date.now() - lastInteractionAt < 2500) return;
      setActiveFilm((current) => {
        const next = (current + 1) % films.length;
        const target = rail.children.item(next) as HTMLElement | null;
        if (target) {
          rail.scrollTo({
            left: target.offsetLeft - (rail.clientWidth - target.clientWidth) / 2,
            behavior: "smooth",
          });
        }
        return next;
      });
    }, 6000);
    window.addEventListener("pointerdown", noteInteraction, { passive: true });
    window.addEventListener("keydown", noteInteraction);
    return () => {
      window.clearInterval(cycleTimer);
      window.removeEventListener("pointerdown", noteInteraction);
      window.removeEventListener("keydown", noteInteraction);
    };
  }, [showcasePaused]);

  // The smaller editorial carousel follows the same six-second rhythm.
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") setActiveCase((current) => (current + 1) % cases.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingOut, setIsLoadingOut] = useState(false);

  useEffect(() => {
    const root = document.querySelector(".a2e-film");
    if (!root || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const targets = Array.from(root.querySelectorAll<HTMLElement>("section > .mx-auto, section > div > .mx-auto, section > .relative.mx-auto"));
    let lastScrollY = window.scrollY;
    let direction: "down" | "up" = "down";
    const onScroll = () => { const y = window.scrollY; direction = y >= lastScrollY ? "down" : "up"; lastScrollY = y; };
    window.addEventListener("scroll", onScroll, { passive: true });
    targets.forEach((target, index) => {
      if (index === 0 || index === targets.length - 1) return;
      target.classList.add("a2e-scroll-reveal", "a2e-scene");
      target.querySelectorAll<HTMLElement>("h2").forEach((heading) => heading.classList.add("a2e-headline-mask"));
    });
    if (!("IntersectionObserver" in window)) {
      targets.forEach((target) => target.classList.add("is-visible"));
      return () => window.removeEventListener("scroll", onScroll);
    }
    const observer = new IntersectionObserver((entries) => entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const target = entry.target as HTMLElement;
      target.dataset.direction = direction;
      target.classList.add("is-visible");
      Array.from(target.children).forEach((child, index) => {
        (child as HTMLElement).style.setProperty("--scene-delay", Math.min(index * 95, 380) + "ms");
        (child as HTMLElement).classList.add("a2e-scene-child");
      });
      target.querySelectorAll<HTMLElement>(".a2e-headline-mask").forEach((heading) => heading.dataset.revealed = "true");
      observer.unobserve(target);
    }), { threshold: 0.15, rootMargin: "0px 0px -8% 0px" });
    targets.forEach((target) => { if (target.classList.contains("a2e-scroll-reveal")) observer.observe(target); });
    return () => { observer.disconnect(); window.removeEventListener("scroll", onScroll); };
  }, []);

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const progress = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)));
        hero.style.setProperty("--hero-scroll-opacity", String(1 - progress * 0.48));
      });
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
    return () => { window.removeEventListener("scroll", update); cancelAnimationFrame(frame); };
  }, []);

  useEffect(() => {
    let revealTimer: ReturnType<typeof setTimeout> | undefined;
    let hideTimer: ReturnType<typeof setTimeout> | undefined;
    let revealed = false;
    const reveal = () => {
      if (revealed) return;
      revealed = true;
      revealTimer = setTimeout(() => {
        setIsLoadingOut(true);
        hideTimer = setTimeout(() => setIsLoading(false), 500);
      }, 900);
    };
    if (document.readyState === "complete") reveal();
    else window.addEventListener("load", reveal, { once: true });
    const fallbackTimer = setTimeout(reveal, 8000);
    return () => {
      window.removeEventListener("load", reveal);
      if (revealTimer) clearTimeout(revealTimer);
      if (hideTimer) clearTimeout(hideTimer);
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  }, []);

  return (
    <main className="a2e-film min-h-screen overflow-x-clip bg-[#0b0b0c] text-white selection:bg-[#d4ff4f] selection:text-black" aria-busy={isLoading}>
      {isLoading && (
        <div
          role="status"
          aria-live="polite"
          aria-label="Loading A2EFlow"
          className={`fixed inset-0 z-[100] flex min-h-[100svh] items-center justify-center bg-[#0b0b0c] transition-opacity duration-500 ease-out ${isLoadingOut ? "pointer-events-none opacity-0" : "opacity-100"}`}
        >
          <div className="a2e-ambient-glow absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(212,255,79,.12),transparent_52%)]" />
          <div className="relative flex w-full max-w-sm flex-col items-center px-8 text-center">
            <div className="grid h-14 w-14 place-items-center rounded-xl bg-[#d4ff4f] text-lg font-black tracking-[-.12em] text-black shadow-[0_0_55px_rgba(212,255,79,.22)]">A2</div>
            <p className="mt-5 text-[17px] font-semibold tracking-[-.07em]">A2EFLOW</p>
            <p className="mt-3 text-[9px] uppercase tracking-[.28em] text-white/40">Preparing your creative studio</p>
            <div className="mt-10 h-[2px] w-56 overflow-hidden rounded-full bg-white/10">
              <div className="a2e-loading-sweep h-full w-2/5 rounded-full bg-[#d4ff4f] shadow-[0_0_14px_rgba(212,255,79,.8)]" />
            </div>
            <p className="mt-4 text-[9px] tracking-[.16em] text-white/30">LOADING EXPERIENCE</p>
          </div>
        </div>
      )}
      <style jsx global>{`
        @keyframes a2e-drift { 0%,100% { transform:scale(1.04) translate3d(0,0,0) } 50% { transform:scale(1.12) translate3d(-1.2%,1%,0) } }
        @keyframes a2e-rise { from { opacity:0; transform:translate3d(0,34px,0) } to { opacity:1; transform:translate3d(0,0,0) } }
        @keyframes a2e-float { 0%,100% { transform:translateY(0) rotate(-3deg) } 50% { transform:translateY(-13px) rotate(3deg) } }
        @keyframes a2e-orbit { from { transform:rotate(0deg) translateX(132px) rotate(0deg) } to { transform:rotate(360deg) translateX(132px) rotate(-360deg) } }
        @keyframes a2e-marquee { from { transform:translateX(0) } to { transform:translateX(-50%) } }
        @keyframes a2e-pulse { 0%,100% { opacity:.35; transform:scale(.94) } 50% { opacity:.8; transform:scale(1.08) } }
        @keyframes a2e-loading-sweep { 0% { transform:translateX(-150%); opacity:.45 } 50% { opacity:1 } 100% { transform:translateX(350%); opacity:.45 } }
        .a2e-loading-sweep { animation:a2e-loading-sweep 1.35s ease-in-out infinite }
        .a2e-rise { animation:a2e-rise .9s cubic-bezier(.2,.75,.2,1) both }
        .a2e-orbit-item { animation:a2e-orbit 24s linear infinite; transform-origin:center }
        .a2e-orbit-item:nth-child(2) { animation-delay:-4s }
        .a2e-orbit-item:nth-child(3) { animation-delay:-8s }
        .a2e-orbit-item:nth-child(4) { animation-delay:-12s }
        .a2e-orbit-item:nth-child(5) { animation-delay:-16s }
        .a2e-orbit-item:nth-child(6) { animation-delay:-20s }
        .a2e-marquee-track { animation:a2e-marquee 36s linear infinite }
        .a2e-marquee-track:hover { animation-play-state:paused }
        @keyframes a2e-glow { 0%,100% { opacity:.28; transform:translate3d(0,0,0) scale(1) } 50% { opacity:.58; transform:translate3d(2%, -1%, 0) scale(1.08) } }
        @keyframes a2e-image-enter { from { opacity:.35; transform:scale(1.045); filter:blur(8px) } to { opacity:1; transform:scale(1); filter:blur(0) } }
        @keyframes a2e-sheen { from { transform:translateX(-130%) skewX(-18deg) } to { transform:translateX(230%) skewX(-18deg) } }
        .a2e-film { scroll-behavior:smooth; position:relative; }
        .a2e-film::after { content:""; position:fixed; inset:0; z-index:45; pointer-events:none; opacity:.035; background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 180 180' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='.35'/%3E%3C/svg%3E"); }
        @keyframes a2e-shimmer { from { transform:translateX(-100%); } to { transform:translateX(100%); } }
        .a2e-skeleton-shimmer { background:linear-gradient(100deg,transparent 20%,rgba(255,255,255,.08) 45%,transparent 70%); animation:a2e-shimmer 1.5s ease-in-out infinite; }
        .a2e-video-loading { opacity:1; filter:none; }
        .a2e-video-loaded { opacity:1; filter:blur(0); transition:filter .7s cubic-bezier(.2,.7,.2,1); }
        .a2e-film section { isolation:isolate }
        .a2e-scroll-reveal { opacity:0; transform:translate3d(0,32px,0) scale(.97); filter:blur(4px); transition:opacity .6s cubic-bezier(.2,.7,.2,1), transform .6s cubic-bezier(.2,.7,.2,1), filter .6s cubic-bezier(.2,.7,.2,1) }
        .a2e-scroll-reveal.is-visible { opacity:1; transform:translate3d(0,0,0); filter:blur(0) }
        .a2e-film-card { transition:transform .7s cubic-bezier(.2,.7,.2,1), opacity .7s cubic-bezier(.2,.7,.2,1), filter .7s ease, border-color .5s ease, box-shadow .7s ease; transform:scale(.94); opacity:.45; filter:saturate(.72); }
        .a2e-film-card.is-active { transform:scale(var(--slide-scale,1)); opacity:var(--slide-opacity,1); filter:blur(var(--slide-blur,0px)); border-color:rgba(212,255,79,.28); box-shadow:0 30px 90px rgba(0,0,0,.48); }
        .a2e-film-card.is-inactive:hover { opacity:.72; }
        
        .a2e-film-card:hover { opacity:1; filter:none; transform:translateY(-4px) scale(1.015); box-shadow:0 30px 85px rgba(0,0,0,.55); }
        .a2e-film-card video { transform:scale(1.015); filter:blur(var(--video-blur,0px)); transition:filter .7s cubic-bezier(.2,.7,.2,1), transform 1s cubic-bezier(.2,.7,.2,1); }
        .a2e-film-card:hover video { transform:scale(1.07) }
        .a2e-nav-link { position:relative; }
        .a2e-nav-link::after { content:""; position:absolute; left:0; bottom:-7px; width:100%; height:1px; background:#d4ff4f; transform:scaleX(0); transform-origin:left; transition:transform .35s cubic-bezier(.2,.7,.2,1); }
        .a2e-nav-link:hover::after, .a2e-nav-link:focus-visible::after { transform:scaleX(1); }
        .a2e-hero-video { opacity:0; animation:a2e-video-in 1.2s .15s ease-out forwards; transform-origin:center; }
        @keyframes a2e-video-in { to { opacity:1; transform:scale(1.05); } }
        .a2e-hero-content { opacity:var(--hero-scroll-opacity,1); transition:opacity .15s linear; }
        .a2e-cta { box-shadow:0 0 0 0 rgba(212,255,79,0); transition:transform .25s cubic-bezier(.2,.7,.2,1), box-shadow .35s ease; animation:a2e-cta-pulse 1.2s 1.1s 1 both; }
        @keyframes a2e-cta-pulse { 0% { box-shadow:0 0 0 0 rgba(212,255,79,0); } 45% { box-shadow:0 0 0 9px rgba(212,255,79,.13),0 0 30px rgba(212,255,79,.22); } 100% { box-shadow:0 0 0 15px rgba(212,255,79,0); } }
        .a2e-cta:hover { box-shadow:0 0 28px rgba(212,255,79,.28); }
        .a2e-cta:active { transform:scale(.97); }
        .a2e-hero-glow { position:absolute; width:260px; height:260px; border-radius:50%; background:rgba(212,255,79,.1); filter:blur(65px); pointer-events:none; transform:translate(-50%,-50%); opacity:0; transition:opacity .3s ease; }
        .a2e-hero-heading:hover .a2e-hero-glow { opacity:1; }
        .a2e-film section h1, .a2e-film section h2 { text-wrap:balance }
        .a2e-film section { scroll-margin-top:84px }
        @media (min-width:1024px) { .a2e-film-card.is-active { transform:scale(1.035) } }
        @media (max-width:767px) { .a2e-film-card { opacity:1; filter:none; transform:none } }
        .a2e-film-card:hover { transform:translateY(-10px) scale(1.015); border-color:rgba(212,255,79,.45); box-shadow:0 28px 80px rgba(0,0,0,.38) }
        .a2e-film-card::after { content:""; position:absolute; inset:0; z-index:2; pointer-events:none; background:linear-gradient(110deg,transparent 25%,rgba(255,255,255,.12) 48%,transparent 68%); transform:translateX(-130%) skewX(-18deg); opacity:0; transition:opacity .35s ease }
        .a2e-film-card:hover::after { opacity:1; animation:a2e-sheen 1.1s cubic-bezier(.2,.7,.2,1) both }
        .a2e-film-card video { transition:transform 1.2s cubic-bezier(.2,.7,.2,1), filter .8s ease }
        .a2e-film-card:hover video { filter:saturate(1.12) contrast(1.04) }
        .a2e-film-card .a2e-card-scrim { transition:opacity .5s cubic-bezier(.2,.7,.2,1); }
        .a2e-film-card:hover .a2e-card-scrim { opacity:1; }
        .a2e-film img { transition:transform .9s cubic-bezier(.2,.7,.2,1), filter .7s ease }
        .a2e-film a:hover img { filter:saturate(1.12) contrast(1.04) }
        .a2e-film button, .a2e-film a { -webkit-tap-highlight-color:transparent }
        .a2e-film button:focus-visible, .a2e-film a:focus-visible { outline:2px solid #d4ff4f; outline-offset:4px }
        .a2e-reveal { animation:a2e-rise .8s cubic-bezier(.2,.75,.2,1) both }
        .a2e-case-image { animation:a2e-image-enter .75s cubic-bezier(.2,.7,.2,1) both }
        .a2e-ambient-glow { animation:a2e-glow 12s ease-in-out infinite; pointer-events:none }
        .a2e-marquee-track { will-change:transform }
        @media (prefers-reduced-motion:reduce) { .a2e-scroll-reveal { opacity:1; transform:none; filter:none } .a2e-film-card, .a2e-film-card:hover, .a2e-hero-video { transform:none !important; filter:none !important; } .a2e-hero-video { opacity:1; animation:none; } .a2e-hero-content { opacity:1 !important; } .a2e-hero-glow { display:none; } .a2e-film::after { display:none; } .a2e-wall-track { animation:none !important; transform:none !important; } .a2e-skeleton-shimmer { animation:none; } .a2e-cta { animation:none; } }
        @media (prefers-reduced-motion:reduce) { .a2e-film *, .a2e-film *::before, .a2e-film *::after { animation-duration:.01ms !important; animation-iteration-count:1 !important; scroll-behavior:auto !important; transition-duration:.01ms !important } }
         :root {
           --ease:cubic-bezier(.2317,.1498,.2573,1);
           --e-move:cubic-bezier(.31,.21,.2,1);
           --a2e-ease:var(--ease);
           --a2e-motion:600ms;
           --a2e-fast-expo:cubic-bezier(.16,1,.3,1);
           --a2e-color-ease:cubic-bezier(.3,0,.2,1);
         }
         .a2e-film section { position:relative; }
         .a2e-film section:not(:first-of-type)::before { content:""; position:absolute; z-index:0; top:0; left:50%; width:min(70vw,900px); height:1px; transform:translateX(-50%); background:linear-gradient(90deg,transparent,rgba(212,255,79,.18),transparent); pointer-events:none; }
          .a2e-scroll-reveal { opacity:.001; transform:translateY(50px); filter:none; transition:opacity .6s ease, transform .6s ease; }
         
         .a2e-scroll-reveal.is-visible { opacity:1; transform:none; filter:none; }
         .a2e-scene-child { transition:opacity .6s ease var(--scene-delay,0ms), transform .6s ease var(--scene-delay,0ms); }
         .a2e-headline-mask { clip-path:inset(0 0 100% 0); transform:translate3d(0,.16em,0); transition:clip-path 1.1s var(--a2e-fast-expo) 90ms, transform 1.1s var(--a2e-fast-expo) 90ms; }
         .a2e-headline-mask[data-revealed="true"] { clip-path:inset(-12% -2% -14% -2%); transform:translate3d(0,0,0); }
         .a2e-wall-track { animation:a2e-wall-drift 48s linear infinite; will-change:transform; }
         .a2e-wall-track[style*="right"] { animation-direction:reverse; }
         .a2e-wall-track.is-paused { animation-play-state:paused; }
         .a2e-wall-viewport:hover .a2e-wall-track { animation-duration:160s; }
         @keyframes a2e-wall-drift { from { transform:translateX(0); } to { transform:translateX(-50%); } }
         .a2e-model-tile { --pointer-x:50%; --pointer-y:50%; opacity:1; transform:none; animation:a2e-tile-arrive .6s ease var(--tile-delay,0ms) both; transition:transform .5s var(--ease), background-color .25s ease, border-color .25s ease, box-shadow .5s var(--ease); transform-origin:center bottom; }
         @keyframes a2e-tile-arrive { to { opacity:1; transform:translate3d(0,0,0) rotateX(0); } }
         .a2e-model-tile::after { content:""; position:absolute; inset:0; z-index:2; pointer-events:none; opacity:0; background:radial-gradient(260px circle at var(--pointer-x) var(--pointer-y),rgba(212,255,79,.17),transparent 68%); transition:opacity 350ms ease; }
         .a2e-model-tile:hover { z-index:3; transform:translate3d(0,-3px,0); background-color:#262628; border-color:rgba(212,255,79,.32); box-shadow:0 18px 55px rgba(0,0,0,.3); }
         .a2e-model-tile:hover::after { opacity:1; }
         .a2e-zoom-showcase { min-height:185svh; --showcase-progress:0; }
         .a2e-zoom-sticky { min-height:100svh; }
         .a2e-zoom-slide { transform:scale(calc(1.18 - (var(--showcase-progress) * .18))); opacity:calc(.72 + (var(--showcase-progress) * .28)); transition:transform .12s linear, opacity .25s ease, border-color .3s ease; }
         .a2e-zoom-slide.is-current { border-color:rgba(212,255,79,.42); }
         .a2e-zoom-inner { transform:scale(calc(1.16 - (var(--showcase-progress) * .16))); transform-origin:center; transition:transform .12s linear; }
         .a2e-zoom-corner { position:absolute; z-index:4; width:24px; height:24px; border-color:#d4ff4f; opacity:calc(var(--showcase-progress) * 1); transition:opacity .2s ease; }
         .a2e-zoom-corner.tl { top:14px; left:14px; border-top:2px solid; border-left:2px solid; }
         .a2e-zoom-corner.tr { top:14px; right:14px; border-top:2px solid; border-right:2px solid; }
         .a2e-zoom-corner.bl { bottom:14px; left:14px; border-bottom:2px solid; border-left:2px solid; }
         .a2e-zoom-corner.br { bottom:14px; right:14px; border-bottom:2px solid; border-right:2px solid; }
         @media (max-width:767px) { .a2e-zoom-showcase { min-height:165svh; } .a2e-zoom-slide { height:58svh; width:84vw; } .a2e-zoom-inner { transform:none; } }
         @media (prefers-reduced-motion:reduce) { .a2e-zoom-showcase { min-height:100svh; } .a2e-zoom-showcase > div:last-child { display:none; } .a2e-zoom-slide,.a2e-zoom-inner { transform:none; transition:none; } .a2e-zoom-corner { opacity:1; } }
         .a2e-film-card { transition:transform .5s ease, opacity .5s ease, filter .5s ease, border-color .5s ease, box-shadow .5s ease; }\n         .a2e-film-card:hover { transform:translateY(-4px); background-color:#262628; }\n         .a2e-film-card .a2e-card-arrow { transition:transform .25s ease; }\n         .a2e-film-card:hover .a2e-card-arrow { transform:translateX(3px); }\n         .a2e-film-card .a2e-card-scrim { transition:opacity .6s cubic-bezier(.3,0,.2,1); }\n         .a2e-cta { animation:a2e-cta-pulse 1.2s 1.1s 1 both; }\n         .a2e-closing-section { min-height:145svh; }
         .a2e-closing-stage { isolation:isolate; }
          .a2e-closing-stage h2 { animation:a2e-closing-copy linear both; animation-timeline:view(); animation-range:entry 5% cover 55%; }\n         .a2e-closing-word { display:inline-block; opacity:0; transform:translate3d(0,.32em,0); animation:a2e-closing-word-in .8s ease both; animation-timeline:view(); animation-range:entry 5% cover 55%; animation-delay:calc(var(--word-index) * .12s); }\n         @keyframes a2e-closing-word-in { to { opacity:1; transform:none; } }
         @keyframes a2e-closing-copy { from { opacity:.35; transform:translate3d(0,6vh,0) scale(.97); letter-spacing:-.065em; } to { opacity:1; transform:none; letter-spacing:-.09em; } }
         .a2e-cta { animation:a2e-cta-pulse 1.2s 1.1s 1 both, a2e-cta-idle 4.8s 3s ease-in-out infinite; }
         @keyframes a2e-cta-idle { 0%,100% { box-shadow:0 0 0 0 rgba(212,255,79,0); } 50% { box-shadow:0 0 24px rgba(212,255,79,.12); } }
         @media (prefers-reduced-motion:reduce) { .a2e-model-tile { opacity:1; transform:none; animation:none; } .a2e-headline-mask { clip-path:none; transform:none; transition:none; } .a2e-closing-section { min-height:85svh; } .a2e-closing-stage { position:relative; top:auto; min-height:85svh; } .a2e-closing-stage h2 { animation:none; } }
      `}
      </style>


      {/* 00 — Pinned film opening: footage moves, title and action stay anchored. */}
      <section ref={heroRef} className="relative isolate flex min-h-[100svh] items-end overflow-hidden bg-[#0b0b0c]">
        <LandingShowcaseVideo
          className="a2e-hero-video absolute inset-0 h-full w-full object-cover"
          poster="/showcase/posters/pixverse-v7-showcase.jpg"
          label="Cinematic AI-generated film footage"
          sources={["/showcase/videos/pixverse-v7-showcase.mp4", "/showcase/videos/Pixverse-web.mp4"]}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0c] via-[#080909]/20 to-black/15" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/45 via-transparent to-transparent" />
        <div className="absolute inset-x-0 top-[68px] h-px bg-white/10" />
        <div className="a2e-hero-content relative mx-auto w-full max-w-[1600px] px-5 pb-8 pt-40 sm:px-8 sm:pb-12">
          <div className="a2e-rise mb-5 flex items-center gap-3 text-[9px] font-semibold uppercase tracking-[.25em] text-[#e2ff8b]">
            <span className="h-px w-8 bg-[#d4ff4f]" /> Your AI film studio, connected
          </div>
          <h1 className="a2e-hero-heading relative max-w-[1000px] text-[clamp(3.5rem,9.4vw,9.4rem)] font-extrabold leading-[.82] tracking-[-.075em]" onPointerMove={(event) => { const rect = event.currentTarget.getBoundingClientRect(); const glow = event.currentTarget.querySelector<HTMLElement>(".a2e-hero-glow"); if (glow) { glow.style.left = (event.clientX - rect.left) + "px"; glow.style.top = (event.clientY - rect.top) + "px"; } }}>
            <span className="a2e-hero-glow" aria-hidden="true" />
            <span className="a2e-rise relative block" style={{ animationDelay: "100ms" }}>Make anything.</span>
            <span className="a2e-rise relative block text-[#d4ff4f]" style={{ animationDelay: "260ms" }}>Make it real<span className="inline-block" style={{ animation: "a2e-rise .45s .48s both" }}>.</span></span>
          </h1>
          <div className="mt-8 flex flex-col gap-7 md:flex-row md:items-end md:justify-between">
            <div className="a2e-rise max-w-[490px]" style={{ animationDelay: "220ms" }}>
              <p className="text-[15px] leading-7 text-white/80 sm:text-[17px]">Other tools make outputs. A2EFlow connects the entire creative process. Explore models, build workflows, and turn one idea into finished work.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link href="/playground" className="a2e-cta rounded-full bg-[#d4ff4f] px-6 py-3.5 text-[11px] font-bold text-[#11140a] hover:bg-white">Try the demo ↗</Link>
                <Link href="/models" className="rounded-full border border-white/35 bg-black/20 px-6 py-3.5 text-[11px] font-semibold backdrop-blur transition hover:border-white">Explore models</Link>
                <Link href="/previz" className="rounded-full border border-white/35 bg-black/20 px-6 py-3.5 text-[11px] font-semibold backdrop-blur transition hover:border-white">Open Previz Studio</Link>
              </div>
              <p className="mt-4 text-[10px] text-white/45">Demo runs are simulated. Real generations are billed by your selected provider.</p>
            </div>
            <div className="hidden items-center gap-7 text-[10px] uppercase tracking-[.15em] text-white/55 md:flex">
              <span><b className="mr-1.5 text-xl font-medium tracking-normal text-white"><LandingCountUp value={90} suffix="+" /></b> models</span>
              <span><b className="mr-1.5 text-xl font-medium tracking-normal text-white"><LandingCountUp value={2} /></b> providers</span>
              <span><b className="mr-1.5 text-xl font-medium tracking-normal text-white"><LandingCountUp value={6} /></b> recipes</span>
              <span className="ml-5 text-white/40">Scroll to explore ↓</span>
            </div>
          </div>
        </div>
        <div className="pointer-events-none absolute right-7 top-1/2 hidden -translate-y-1/2 text-[9px] uppercase tracking-[.3em] text-white/50 [writing-mode:vertical-rl] lg:block">A2EFLOW — THE CREATIVE PIPELINE</div>
      </section>

      {/* 01 — Editorial statement and product reveal. */}
      <section className="relative bg-[#0b0b0c] px-5 py-24 sm:px-8 sm:py-36">
        <div className="mx-auto grid max-w-[1450px] gap-14 lg:grid-cols-[.95fr_1.05fr] lg:items-center">
          <div>
            <p className="mb-6 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">Your idea, in motion</p>
            <h2 className="max-w-[760px] text-[clamp(2.8rem,6vw,6.3rem)] font-medium leading-[.91] tracking-[-.08em]">Other models make clips.<br /><span className="text-white/35">A2EFlow makes pipelines.</span></h2>
            <p className="mt-7 max-w-[430px] text-[14px] leading-7 text-white/55">A complete creative toolkit for every generation: compare, refine, previsualize and move the best result forward.</p>
          </div>
          <div className="relative min-h-[340px] overflow-hidden rounded-2xl border border-white/10 bg-[#111512] p-5 sm:min-h-[450px] sm:p-8">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(212,255,79,.14),transparent_60%)]" />
            <div className="relative flex items-center justify-between text-[9px] uppercase tracking-[.18em] text-white/40"><span>Workflow / 001</span><span className="text-[#d4ff4f]">Live canvas concept</span></div>
            <div className="relative mt-12 grid grid-cols-[1fr_34px_1fr] items-center gap-2 sm:mt-16 sm:gap-4">
              <div className="space-y-3">
                {["Prompt", "Reference image", "Direction"].map((x, i) => <div key={x} className="rounded-lg border border-white/10 bg-[#1a201b] p-3 text-[10px] text-white/75 shadow-xl" style={{ transform: `translateX(${i * 5}px)` }}><span className="mr-2 text-[#d4ff4f]">✳</span>{x}</div>)}
              </div>
              <div className="text-center text-[#d4ff4f]">⟶</div>
              <div className="space-y-3">
                <div className="rounded-lg border border-[#d4ff4f]/30 bg-[#263019] p-4 text-[11px] text-white">Model router <span className="float-right text-[#d4ff4f]">●</span></div>
                <div className="grid grid-cols-2 gap-2"><div className="rounded-lg border border-white/10 bg-[#1a201b] p-3 text-[9px] text-white/65">Image output</div><div className="rounded-lg border border-white/10 bg-[#1a201b] p-3 text-[9px] text-white/65">Video output</div></div>
              </div>
            </div>
            <div className="relative mt-8 flex items-center justify-between border-t border-white/10 pt-4 text-[9px] text-white/40"><span>Branch · Compare · Continue</span><span>01 / 04</span></div>
          </div>
        </div>
      </section>

      {/* 02 — Orbiting ecosystem around a central result. */}
      <section className="relative overflow-hidden border-y border-white/[.07] bg-[#0d100e] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto grid max-w-[1450px] gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-center">
          <div>
            <p className="mb-5 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">The tools you use. Together.</p>
            <h2 className="max-w-[520px] text-[clamp(2.8rem,5.5vw,5.5rem)] font-medium leading-[.92] tracking-[-.08em]">One canvas.<br /><span className="text-white/35">Every next step.</span></h2>
            <p className="mt-7 max-w-[390px] text-[14px] leading-7 text-white/55">Bring image, video, audio and utility tools into a single graph. Outputs become inputs. Your creative process stays connected.</p>
            <Link href="/playground" className="mt-7 inline-flex border-b border-[#d4ff4f]/50 pb-2 text-[11px] text-[#e2ff8b]">Build your first flow ↗</Link>
          </div>
          <div className="relative mx-auto flex aspect-square w-full max-w-[560px] items-center justify-center">
            <div className="absolute h-[82%] w-[82%] rounded-full border border-dashed border-white/10" />
            <div className="absolute h-[58%] w-[58%] rounded-full border border-white/[.07]" />
            <div className="absolute h-[38%] w-[38%] rounded-full bg-[#d4ff4f]/10 blur-3xl" />
            <div className="relative z-10 w-[38%] overflow-hidden rounded-2xl border border-white/20 bg-[#171c18] p-2 shadow-2xl shadow-black/60" style={{ animation: "a2e-float 6s ease-in-out infinite" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/showcase/posters/seedance-2-6-showcase.jpg" alt="AI-generated video output preview" className="aspect-[3/4] w-full rounded-lg object-cover" />
              <div className="px-2 pb-2 pt-3"><p className="text-[9px] font-semibold">Your next frame</p><p className="mt-1 text-[8px] text-white/40">Generated · ready to continue</p></div>
            </div>
            {["✳", "▣", "♫", "◈", "▶", "⌘"].map((icon, i) => <div key={i} className="a2e-orbit-item absolute left-1/2 top-1/2 grid h-10 w-10 place-items-center rounded-xl border border-white/15 bg-[#1b211c] text-sm text-[#e2ff8b] shadow-xl sm:h-12 sm:w-12" style={{ marginLeft: -20, marginTop: -20 }}>{icon}</div>)}
          </div>
        </div>
      </section>


      {/* Model ecosystem strip — compact 5 × 2 capability index. */}
      <section className="border-y border-white/[.07] bg-[#0b0b0c] px-5 py-20 sm:px-8 sm:py-24">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div><p className="mb-3 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">One creative toolkit. A deep model bench.</p><h2 className="text-3xl font-bold tracking-[-.06em] sm:text-5xl">The tools behind the work<span className="text-[#d4ff4f]">.</span></h2></div>
            <p className="max-w-[300px] text-[11px] leading-6 text-white/45">Explore image and video engines, then connect the right model to the next step.</p>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
            {["FLUX","GPT IMAGE","GROK IMAGE","NANO BANANA","SEEDREAM","PIXVERSE","HAPPYWAN","KLING 4.5","SEEDANCE","A2E IMAGE"].map((name, index) => <Link key={name} href="/models" className="group flex min-h-[76px] items-center justify-between rounded-xl border border-white/[.09] bg-[#151517] px-4 transition duration-300 hover:-translate-y-1 hover:border-[#d4ff4f]/50 hover:bg-[#1b1d17]"><span className="text-[11px] font-semibold tracking-[.04em] text-white/75 transition group-hover:text-white">{name}</span><span className="text-[9px] text-white/25 transition group-hover:text-[#d4ff4f]">0{index+1}</span></Link>)}
          </div>
        </div>
      </section>

      {/* 03 — Model-aware film pricing planner. */}
      <section id="prices" className="bg-[#0b0b0c] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1150px]">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div><p className="mb-5 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">Know before you run</p><h2 id="prices-title" className="max-w-[720px] text-[clamp(2.7rem,5.8vw,5.8rem)] font-medium leading-[.93] tracking-[-.08em]">Your film’s exact price.<br /><span className="text-white/35">Told before you pay.</span></h2></div>
            <p className="max-w-[280px] text-[12px] leading-6 text-white/45">Choose a video model and film length. The duration control follows that model’s registered maximum. <Link href="/pricing" className="text-[#e2ff8b] underline underline-offset-4">View pricing</Link></p>
          </div>
          <div className="mt-12 rounded-2xl border border-white/10 bg-[#111412] p-5 sm:p-9">
            <div className="grid gap-6 md:grid-cols-[1fr_1fr_1fr]">
              <label className="block"><span className="mb-2 block text-[12px] font-medium">Video model</span><select value={pricingModel} onChange={(event) => { const next=event.target.value; setPricingModel(next); setPricingResolution(""); const max=pricingModels.find((model)=>model.id===next)?.max ?? 15; setSeconds((current)=>Math.min(current,max)); }} className="w-full rounded-lg border border-white/15 bg-[#090b0a] px-4 py-3 text-sm text-white outline-none focus:border-[#d4ff4f]">{pricingModels.map((model)=><option key={model.id} value={model.id}>{model.name} · up to {model.max}s</option>)}</select><span className="mt-2 block text-[10px] text-white/40">Maximum supported output: {pricingMax}s</span></label>
              <label className="block"><span className="mb-2 block text-[12px] font-medium">Resolution / quality</span><select disabled={!pricingResolutionOptions.length} value={pricingResolutionField ? String((normalizedPricingParams as Record<string, any>)[pricingResolutionField.key] ?? "") : ""} onChange={(event) => setPricingResolution(event.target.value)} className="w-full rounded-lg border border-white/15 bg-[#090b0a] px-4 py-3 text-sm text-white outline-none focus:border-[#d4ff4f] disabled:opacity-60">{pricingResolutionOptions.length ? pricingResolutionOptions.map((option: any) => <option key={String(option.value)} value={String(option.value)}>{option.label ?? option.value}</option>) : <option value="">Model default</option>}</select><span className="mt-2 block text-[10px] text-white/40">Price uses this setting and the model’s default mode.</span></label>
              <div><div className="flex items-center justify-between gap-4"><label htmlFor="pricing-duration" className="text-[12px] font-medium">Film length</label><span className="text-3xl font-medium tracking-[-.06em] text-[#d4ff4f]">{seconds}<small className="ml-1 text-xs text-white/50">sec</small></span></div><input id="pricing-duration" aria-label="Film length in seconds" type="range" min={pricingMin} max={pricingMax} step="1" value={seconds} onChange={(event)=>setSeconds(Math.min(pricingMax,Math.max(pricingMin,Number(event.target.value))))} className="mt-5 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/15 accent-[#d4ff4f]" /><div className="mt-3 flex justify-between text-[10px] text-white/40"><span>{pricingMin}s</span><span>{pricingMax}s maximum</span></div></div>
            </div>
            <div className="mt-8 rounded-lg border border-white/[.07] bg-black/25 p-4" aria-live="polite">
              <div className="mb-3 flex items-center justify-between gap-4 text-[9px] uppercase tracking-[.16em] text-white/40"><span>Selected configuration</span><span className="text-[#e2ff8b]">{pricingSelectedModel?.name ?? "Video model"}</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#d4ff4f] shadow-[0_0_18px_rgba(212,255,79,.35)] transition-[width] duration-300" style={{ width: ((seconds / pricingMax) * 100) + "%" }} /></div>
              <p className="mt-3 text-[11px] leading-5 text-white/55">Price estimate for {pricingEffectiveSeconds || seconds} seconds · {pricingMax}-second model limit · {pricingResolutionLabel} · {pricingMode}.</p>
            </div>
            <div className="mt-9 grid gap-3 md:grid-cols-2">
              <div className="rounded-xl border border-white/10 bg-[#090b0a] p-5"><p className="text-[9px] uppercase tracking-[.17em] text-white/40">Cheap.dev · USD</p><p className="mt-4 text-2xl font-medium tabular-nums">{livePriceTable ? (pricingUsdEstimate ? formatUsd(pricingUsdEstimate.totalUsd) : "No live match") : (livePriceError ? "Unavailable" : "Loading…")}</p><p className="mt-2 text-[10px] leading-5 text-white/45">{pricingUsdEstimate ? `Live catalog · ${pricingUsdEstimate.unitUsd === pricingUsdEstimate.totalUsd ? "flat rate" : pricingUsdEstimate.unit + " × " + pricingUsdEstimate.unitCount} · ${pricingUsdEstimate.key}` : livePriceError ? "Could not load Cheap.dev’s live USD catalog." : "Checking the live USD catalog for this model and configuration."}</p><Link href="/playground" className="mt-5 inline-flex rounded-full bg-[#d4ff4f]/10 px-3 py-1.5 text-[9px] text-[#e2ff8b]">Open in canvas ↗</Link></div>
              <div className="rounded-xl border border-white/10 bg-[#090b0a] p-5"><p className="text-[9px] uppercase tracking-[.17em] text-white/40">A2E.ai · Credits</p><p className="mt-4 text-2xl font-medium tabular-nums">{pricingCreditEstimate ? `${pricingCreditEstimate.credits.toLocaleString()} credits` : "No verified rate"}</p><p className="mt-2 text-[10px] leading-5 text-white/45">{pricingCreditEstimate ? pricingCreditEstimate.basis : "A2E has no verified published credit rate for this model’s default request mode."}</p><Link href="/playground" className="mt-5 inline-flex rounded-full bg-white/10 px-3 py-1.5 text-[9px] text-white/70">Open in canvas ↗</Link></div>
            </div>
            <p className="mt-5 border-t border-white/10 pt-5 text-[10px] text-white/35">Estimate for {pricingEffectiveSeconds || seconds}s of {pricingSelectedModel?.name ?? "the selected model"}. Quotes use the selected resolution and the model’s default mode; reference inputs, audio options and other advanced settings can change the final price. USD values come from Cheap.dev’s live catalog; A2E values are shown in provider credits.</p>
          </div>
        </div>
      </section>

      {/* 04 — Sticky scroll-zoom film showcase. */}
      <section id="showcase" ref={showcaseRef} className="a2e-zoom-showcase relative border-y border-white/[.07] bg-[#0d100e]">
        <div className="a2e-zoom-sticky sticky top-0 flex min-h-[100svh] flex-col justify-center overflow-hidden px-4 py-16 sm:px-8">
          <div className="mx-auto mb-7 flex w-full max-w-[1500px] items-end justify-between gap-6">
            <div><p className="mb-3 text-[10px] uppercase tracking-[.24em] text-[#d4ff4f]">Made with models. Connected by flow.</p><h2 id="films-title" className="text-[clamp(2.5rem,5.6vw,5.5rem)] font-medium leading-none tracking-[-.08em]">Film after film.</h2></div>
            <Link href="/models" className="hidden text-xs text-white/60 hover:text-white sm:block">Explore model directory ↗</Link>
          </div>
          <div ref={filmRailRef} role="region" aria-roledescription="carousel" aria-label="Film showcase carousel" tabIndex={0} onKeyDown={(event) => { if (event.key === "ArrowRight") { event.preventDefault(); moveFilm((activeFilm + 1) % films.length); } if (event.key === "ArrowLeft") { event.preventDefault(); moveFilm((activeFilm + films.length - 1) % films.length); } }} onScroll={(event) => { const rail=event.currentTarget; const center=rail.scrollLeft+rail.clientWidth/2; let nearest=0, distance=Infinity; Array.from(rail.children).forEach((child,index)=>{const el=child as HTMLElement;const d=Math.abs(center-(el.offsetLeft+el.offsetWidth/2));if(d<distance){distance=d;nearest=index;}});setActiveFilm(nearest); }} className="a2e-zoom-track mx-auto flex w-full max-w-[1500px] items-center gap-4 overflow-x-auto px-[5vw] pb-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {films.map((film, i) => <article key={film.title} aria-label={film.title} className={"a2e-zoom-slide relative h-[min(62svh,560px)] w-[min(82vw,900px)] shrink-0 overflow-hidden rounded-[18px] border border-white/15 bg-[#111613] shadow-[0_30px_100px_rgba(0,0,0,.55)] " + (activeFilm === i ? "is-current" : "is-next")}>
              <div className="a2e-zoom-inner absolute inset-0 overflow-hidden rounded-[inherit]"><LandingShowcaseVideo className="absolute inset-0 h-full w-full object-cover" poster={film.poster} label={film.title + " video showcase"} active={activeFilm === i && !showcasePaused} sources={[film.video, film.fallback, "/showcase/videos/happywan-output-under-25mb.mp4"]}/><div aria-hidden="true" className={"absolute inset-0 bg-gradient-to-t " + film.tone + " via-black/10 to-black/80"}/></div>
              <i aria-hidden="true" className="a2e-zoom-corner tl"/><i aria-hidden="true" className="a2e-zoom-corner tr"/><i aria-hidden="true" className="a2e-zoom-corner bl"/><i aria-hidden="true" className="a2e-zoom-corner br"/>
              <div className="pointer-events-none absolute inset-x-6 top-6 flex items-center justify-between text-[10px] uppercase tracking-[.2em] text-white/70"><span>{film.label}</span><span>0{i + 1} / 03</span></div>
              <div className="absolute inset-x-6 bottom-6 flex items-end justify-between gap-4 sm:inset-x-9 sm:bottom-9"><div><p className="mb-2 text-[10px] uppercase tracking-[.18em] text-[#d4ff4f]">Featured film · Placeholder details</p><h3 className="text-[clamp(2rem,5vw,4.8rem)] font-medium leading-none tracking-[-.07em]">{i === 0 ? "SPEAK" : i === 1 ? "THE NEXT FRAME" : "A WORLD IN MOTION"}</h3><p className="mt-3 max-w-lg text-xs text-white/70 sm:text-sm">{i === 0 ? "Every dog on earth starts telling the truth." : i === 1 ? "A story shaped one frame, one decision, and one generation at a time." : "Explore what becomes possible when creative tools work as one."}</p><p className="mt-2 text-[10px] text-white/50">{i === 0 ? "Short film · 13 min 33 s" : "Short film · Runtime to be added"}</p></div><Link href="/playground" className="pointer-events-auto grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/60 text-lg transition hover:border-[#d4ff4f] hover:bg-[#d4ff4f] hover:text-black" aria-label={"Open " + film.title + " in playground"}>↗</Link></div>
            </article>)}
          </div>
          <div className="mx-auto flex w-full max-w-[1500px] items-center gap-3 px-2"><span className="mr-auto text-[11px] tabular-nums text-white/60">{String(activeFilm + 1).padStart(2, "0")} <span className="text-white/30">/ 03</span></span><button type="button" aria-label={showcasePaused ? "Play showcase" : "Pause showcase"} aria-pressed={showcasePaused} onClick={() => setShowcasePaused(v => !v)} className="mr-2 grid h-10 w-10 place-items-center rounded-full border border-white/25 text-sm text-white/80 hover:border-[#d4ff4f] hover:text-[#d4ff4f]">{showcasePaused ? "▶" : "Ⅱ"}</button><button type="button" aria-label="Previous film" onClick={() => moveFilm((activeFilm + films.length - 1) % films.length)} className="grid h-10 w-10 place-items-center rounded-full border border-white/25 text-white/80 hover:border-[#d4ff4f] hover:bg-[#d4ff4f] hover:text-black">←</button><button type="button" aria-label="Next film" onClick={() => moveFilm((activeFilm + 1) % films.length)} className="grid h-10 w-10 place-items-center rounded-full border border-white/25 text-white/80 hover:border-[#d4ff4f] hover:bg-[#d4ff4f] hover:text-black">→</button></div>
          <p className="mx-auto mt-4 w-full max-w-[1500px] px-2 text-[10px] text-white/40">Film titles, descriptions and runtimes are editable placeholders. Existing showcase videos remain connected.</p>
        </div>
        <div className="h-[85svh]" aria-hidden="true"/>
      </section>



      {/* 04A — Existing image outputs become an editorial moving gallery. */}
      <section className="overflow-hidden bg-[#0b0b0c] py-20 sm:py-28">
        <div className="mx-auto mb-9 flex max-w-[1500px] items-end justify-between gap-6 px-5 sm:px-8">
          <div><p className="mb-4 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">A wider look at the model library</p><h2 className="text-[clamp(2.5rem,5vw,5rem)] font-medium leading-none tracking-[-.08em]">Many models. Many looks.</h2></div>
          <Link href="/models" className="hidden text-[10px] text-white/50 hover:text-white sm:block">Explore all models ↗</Link>
        </div>
        <div className="mb-4 flex justify-end px-5 sm:px-8"><button type="button" onClick={() => setWallPaused((paused) => !paused)} aria-pressed={wallPaused} className="rounded-full border border-white/15 px-4 py-2 text-[9px] uppercase tracking-[.16em] text-white/55 transition hover:border-[#d4ff4f] hover:text-[#d4ff4f]">{wallPaused ? "Resume wall" : "Pause wall"}</button></div>
        <div className="a2e-wall-viewport overflow-hidden py-1"><div className={`a2e-wall-track flex w-max gap-3 px-1 sm:gap-4 ${wallPaused ? "is-paused" : ""} `} style={{ "--wall-direction": "left" } as CSSProperties}>{[...visualAssets.slice(0, 32), ...visualAssets.slice(0, 32)].map((asset, index) => <Link href="/models" key={asset.name + "-" + index} onPointerMove={(event) => { const rect = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--pointer-x", ((event.clientX - rect.left) / rect.width * 100) + "%"); event.currentTarget.style.setProperty("--pointer-y", ((event.clientY - rect.top) / rect.height * 100) + "%"); }} className="a2e-model-tile group relative aspect-[4/5] w-[42vw] max-w-[230px] shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#171b18] sm:w-[20vw] lg:w-[14vw]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={asset.image} alt={asset.name + " model output"} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" /><div className="absolute inset-x-4 bottom-4"><p className="text-[8px] tracking-[.18em] text-[#e2ff8b]">{asset.model}</p><p className="mt-1 text-sm font-medium">{asset.name}</p></div></Link>)}</div></div>
        <div className="a2e-wall-viewport overflow-hidden py-1"><div className={`a2e-wall-track flex w-max gap-3 px-1 sm:gap-4 ${wallPaused ? "is-paused" : ""} `} style={{ "--wall-direction": "right" } as CSSProperties}>{[...visualAssets.slice(32), ...visualAssets.slice(32)].map((asset, index) => <Link href="/models" key={asset.name + "-" + index} onPointerMove={(event) => { const rect = event.currentTarget.getBoundingClientRect(); event.currentTarget.style.setProperty("--pointer-x", ((event.clientX - rect.left) / rect.width * 100) + "%"); event.currentTarget.style.setProperty("--pointer-y", ((event.clientY - rect.top) / rect.height * 100) + "%"); }} className="a2e-model-tile group relative aspect-[4/5] w-[42vw] max-w-[230px] shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#171b18] sm:w-[20vw] lg:w-[14vw]">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={asset.image} alt={asset.name + " model output"} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-110" /><div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/10" /><div className="absolute inset-x-4 bottom-4"><p className="text-[8px] tracking-[.18em] text-[#e2ff8b]">{asset.model}</p><p className="mt-1 text-sm font-medium">{asset.name}</p></div></Link>)}</div></div>
        <p className="mx-auto mt-3 max-w-[1500px] px-5 text-[9px] text-white/30 sm:px-8">A rotating selection from the existing Flux, GPT Image, Grok Image, Nano Banana and Seedream output libraries.</p>
      </section>

      {/* 05 — Editorial case-study carousel. */}
      <section className="bg-[#0b0b0c] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1450px]">
          <div className="mb-10 flex items-end justify-between gap-6"><div><p className="mb-4 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">One idea. Many ways to make.</p><h2 className="text-[clamp(2.8rem,5.5vw,5.5rem)] font-medium leading-none tracking-[-.08em]">The work, connected.</h2></div><div className="flex gap-2"><button aria-label="Previous story" onClick={() => setActiveCase((activeCase + cases.length - 1) % cases.length)} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition hover:bg-white hover:text-black">←</button><button aria-label="Next story" onClick={() => setActiveCase((activeCase + 1) % cases.length)} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition hover:bg-white hover:text-black">→</button></div></div>
          <div className="grid overflow-hidden rounded-2xl border border-white/10 bg-[#101311] lg:grid-cols-[.9fr_1.1fr]">
            <div className="flex flex-col justify-between p-7 sm:p-12"><div><p className="text-[9px] tracking-[.2em] text-[#d4ff4f]">{cases[activeCase].tag}</p><h3 className="mt-8 max-w-[500px] text-[clamp(2.5rem,4.8vw,4.8rem)] font-medium leading-[.94] tracking-[-.075em]">{cases[activeCase].title}</h3><p className="mt-6 max-w-[400px] text-[13px] leading-7 text-white/50">{cases[activeCase].copy}</p></div><div className="mt-12 flex items-center justify-between"><Link href={activeCase === 2 ? "/canvas?studio=previz" : "/demo"} className="border-b border-[#d4ff4f]/50 pb-2 text-[10px] text-[#e2ff8b]">Explore this workflow ↗</Link><span className="text-[10px] text-white/35">0{activeCase + 1} / 03</span></div></div>
            <div className="relative min-h-[320px] overflow-hidden bg-[#171b18] sm:min-h-[500px]">{/* eslint-disable-next-line @next/next/no-img-element */}<img key={cases[activeCase].image} src={cases[activeCase].image} alt={cases[activeCase].title} className="a2e-case-image absolute inset-0 h-full w-full object-cover" /><div className="absolute inset-0 bg-gradient-to-t from-black/25 to-transparent" /></div>
          </div>
          <div className="mt-4 flex gap-2">{cases.map((item, i) => <button key={item.tag} aria-label={`Show story ${i + 1}`} onClick={() => setActiveCase(i)} className={`h-1 flex-1 rounded-full transition ${activeCase === i ? "bg-[#d4ff4f]" : "bg-white/15"}`} />)}</div>
        </div>
      </section>

      {/* 06 — Capabilities in an image-led grid, then API/provider reveal. */}
      <section id="workflow" className="bg-[#101311] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1450px]">
          <div className="mb-12 grid gap-6 md:grid-cols-[1fr_.65fr] md:items-end"><div><p className="mb-4 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">Built for the entire process</p><h2 className="text-[clamp(2.8rem,5.8vw,5.8rem)] font-medium leading-[.92] tracking-[-.08em]">More than a model.<br /><span className="text-white/35">A way to make.</span></h2></div><p className="max-w-[360px] text-[13px] leading-7 text-white/50">From a first prompt to a sequence of finished media, A2EFlow keeps the creative decisions and the technical steps in one place.</p></div>
          <div className="grid gap-3 md:grid-cols-3">
            <Link href="/playground" className="group relative min-h-[370px] overflow-hidden rounded-xl border border-white/10 bg-[#171b18]"><img src="/showcase/canvas-hero.png" alt="A2EFlow workflow canvas" className="absolute inset-0 h-full w-full object-cover opacity-65 transition duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" /><div className="absolute bottom-0 p-6"><p className="text-[9px] text-[#e2ff8b]">01 / CANVAS</p><h3 className="mt-2 text-2xl font-medium">One MCP.<br />A whole film studio.</h3><p className="mt-3 max-w-[250px] text-[11px] leading-5 text-white/55">Connect nodes, prompts, models and media into a reusable graph.</p></div></Link>
            <Link href="/canvas?studio=previz" className="group relative min-h-[370px] overflow-hidden rounded-xl border border-white/10 bg-[#171b18]"><img src="/showcase/model-gallery/seedream/08.webp" alt="Director Studio visual reference" className="absolute inset-0 h-full w-full object-cover opacity-65 transition duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" /><div className="absolute bottom-0 p-6"><p className="text-[9px] text-[#e2ff8b]">02 / PREVIZ STUDIO</p><h3 className="mt-2 text-2xl font-medium">Hard shots,<br />rehearsed in 3D.</h3><p className="mt-3 max-w-[250px] text-[11px] leading-5 text-white/55">Block scenes, explore cameras and capture storyboards without model calls.</p></div></Link>
            <Link href="/models" className="group relative min-h-[370px] overflow-hidden rounded-xl border border-white/10 bg-[#171b18]"><img src="/showcase/model-gallery/flux/03.webp" alt="Model output showcase" className="absolute inset-0 h-full w-full object-cover opacity-65 transition duration-700 group-hover:scale-105" /><div className="absolute inset-0 bg-gradient-to-t from-black via-black/10 to-transparent" /><div className="absolute bottom-0 p-6"><p className="text-[9px] text-[#e2ff8b]">03 / MODEL DIRECTORY</p><h3 className="mt-2 text-2xl font-medium">More models.<br />One place to compare.</h3><p className="mt-3 max-w-[250px] text-[11px] leading-5 text-white/55">Explore registered models and route a workflow to the one you need.</p></div></Link>
          </div>
        </div>
      </section>

      <section id="connect" className="bg-[#0b0b0c] px-5 py-24 sm:px-8 sm:py-32">
        <div className="mx-auto max-w-[1450px]">
          <p className="mb-5 text-[9px] uppercase tracking-[.24em] text-[#d4ff4f]">Two provider routes. One workflow.</p>
          <div className="grid gap-12 lg:grid-cols-[.8fr_1.2fr] lg:items-start"><h2 className="text-[clamp(2.8rem,5.8vw,5.8rem)] font-medium leading-[.92] tracking-[-.08em]">Your tools.<br /><span className="text-white/35">Your API access.</span></h2><div className="divide-y divide-white/10 border-y border-white/10">{integrations.map(([n, title, body]) => <div key={n} className="grid gap-3 py-6 sm:grid-cols-[50px_1fr_1.2fr] sm:items-center"><span className="text-[10px] text-[#d4ff4f]">{n}</span><h3 className="text-xl font-medium tracking-[-.04em]">{title}</h3><p className="max-w-[390px] text-[11px] leading-6 text-white/45">{body}</p></div>)}</div></div>
        </div>
      </section>

      {/* 07 — Full-width cinematic close, oversized statement overlays the film. */}
      <section className="a2e-closing-section relative isolate h-[100svh] min-h-0 max-h-[100svh] overflow-hidden bg-[#171b18]">
        <LandingShowcaseVideo
          className="absolute inset-0 h-full w-full object-cover"
          poster="/showcase/posters/kling-4-5-showcase.jpg"
          label="Cinematic closing film"
          sources={["/showcase/videos/kling-4-5-showcase-under-25mb.mp4", "/showcase/videos/Kling-4.5-web.mp4", "/showcase/videos/happywan-output-under-25mb.mp4"]}
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0b0b0c] via-black/20 to-black/10" />
        <div className="a2e-closing-stage relative mx-auto flex h-full min-h-0 w-full max-w-[1600px] flex-col justify-end px-5 pb-[clamp(20px,4svh,48px)] pt-8 sm:px-8">
          <p className="mb-5 text-[9px] uppercase tracking-[.24em] text-[#e2ff8b]">A bigger canvas for your ideas</p>
          <h2 className="max-w-[1100px] text-[clamp(2.4rem,min(9vw,14svh),9rem)] font-medium leading-[.84] tracking-[-.09em]"><span className="inline-block whitespace-nowrap">{["Billions","of","ideas."].map((word, index) => <span key={word} className="a2e-closing-word mr-[.22em]" style={{ "--word-index": index } as CSSProperties}>{word}</span>)}</span><br /><span className="text-[#d4ff4f] inline-block whitespace-nowrap">{["One","connected","flow."].map((word, index) => <span key={word} className="a2e-closing-word mr-[.22em]" style={{ "--word-index": index + 3 } as CSSProperties}>{word}</span>)}</span></h2>
          <div className="mt-9 flex flex-col justify-between gap-7 sm:flex-row sm:items-end"><p className="max-w-[390px] text-[13px] leading-6 text-white/65">Beyond the first frame. Build the sequence, connect the tools, and keep creating.</p><Link href="/playground" className="w-fit rounded-full bg-[#d4ff4f] px-7 py-4 text-[11px] font-bold text-[#11140a] transition hover:scale-[1.04] hover:bg-white">Enter A2EFlow ↗</Link></div>
        </div>
      </section>

    </main>
  );
}
