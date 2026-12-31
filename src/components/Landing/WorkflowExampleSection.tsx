"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Check, Layers, Pause, Play, Sparkles, Wallet } from "lucide-react";
import { SmartShowcaseVideo } from "@/components/Landing/SmartShowcaseVideo";

type Step = {
  num: string;
  label: string;
  title: string;
  summary: string;
  nodeType: string;
  model: string;
  input: string;
  output: string;
  cost: string;
  status: string;
};

const STEPS: Step[] = [
  {
    num: "01",
    label: "Brief",
    title: "Start from one sentence.",
    summary: "Drop a reference photo and write the creative direction once. A2EFlow passes typed handles downstream automatically.",
    nodeType: "Prompt + Reference",
    model: "Input Node",
    input: "1 reference image · 1 brief",
    output: "Typed text + image handles",
    cost: "0 credits",
    status: "Ready",
  },
  {
    num: "02",
    label: "Image",
    title: "Lock the hero frame first.",
    summary: "Generate a clean studio frame before paying for video seconds. Branch the same brief across models to compare.",
    nodeType: "Image Generation",
    model: "Flux 3 Klein · 1K",
    input: "Connected from 01 Brief",
    output: "1024×1024 studio frame",
    cost: "12 credits",
    status: "Estimated",
  },
  {
    num: "03",
    label: "Video",
    title: "Animate only the frame you pick.",
    summary: "Wire the approved image straight into a video node. Set duration and resolution before spending a token.",
    nodeType: "Image to Video",
    model: "PixVerse V7 · 720p · 5s",
    input: "Connected from 02 Image",
    output: "5s silent 720p clip",
    cost: "200 credits",
    status: "Estimated",
  },
  {
    num: "04",
    label: "Run",
    title: "See the total. Run when ready.",
    summary: "Every supported node shows its exact estimate before you press Run. Unmatched requests stay unpriced instead of guessed.",
    nodeType: "Workflow Total",
    model: "Example Campaign · 3 Nodes",
    input: "Brief → Image → Video",
    output: "1 frame + 1 clip in shelf",
    cost: "212 credits total",
    status: "Before you run",
  },
];

export function WorkflowExampleSection() {
  const [active, setActive] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [hovered, setHovered] = useState(false);
  const step = STEPS[active] ?? STEPS[0];

  useEffect(() => {
    if (!autoPlay || hovered) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 4500);
    return () => window.clearInterval(id);
  }, [autoPlay, hovered]);

  const handleSelect = (idx: number) => {
    setActive(idx);
    setAutoPlay(false);
  };

  return (
    <section
      id="workflow-example"
      aria-labelledby="workflow-example-title"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative z-10 w-full max-w-[1440px] scroll-mt-20 rounded-3xl border border-[#1f1f1f] bg-[#080808] p-6 sm:p-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#1f1f1f] pb-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#c8a96e]">
            Workflow Tutorial · Interactive
          </p>
          <h2 id="workflow-example-title" className="studio-display mt-1.5 text-2xl font-light text-[#f0f0f0] sm:text-4xl">
            Watch one brief become a video.
          </h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoPlay((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#1f1f1f] bg-[#111111] px-3 font-mono text-xs uppercase tracking-[0.1em] text-[#f0f0f0] transition hover:border-[#c8a96e]/60"
          >
            {autoPlay ? <Pause size={11} aria-hidden="true" /> : <Play size={11} aria-hidden="true" />}
            {autoPlay ? "Playing" : "Auto-play"}
          </button>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1f1f1f] bg-[#111111] px-3 py-1.5 font-mono text-xs uppercase tracking-[0.12em] text-[#888888]">
            Illustration: example project and numbers
          </span>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
        {/* Step selector rail */}
        <div className="flex flex-row gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible lg:pb-0" role="tablist" aria-label="Workflow tutorial steps">
          {STEPS.map((item, idx) => {
            const isSelected = idx === active;
            const isDone = idx < active;
            return (
              <button
                key={item.num}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelect(idx)}
                className={`flex min-w-[140px] items-center gap-3 rounded-xl border px-3.5 py-3 text-left transition lg:min-w-0 ${
                  isSelected
                    ? "border-[#c8a96e] bg-[#111111] text-[#f0f0f0] shadow-[0_0_24px_-12px_#c8a96e66]"
                    : "border-[#1f1f1f] bg-transparent text-[#888888] hover:border-[#c8a96e]/40 hover:text-[#f0f0f0]"
                }`}
              >
                <span className={`font-mono text-xs tabular-nums ${isSelected || isDone ? "text-[#c8a96e]" : "text-[#888888]"}`}>
                  {item.num}
                </span>
                <span className="text-xs font-medium">{item.label}</span>
                {(isSelected || isDone) && <Check size={13} className="ml-auto text-[#c8a96e]" aria-hidden="true" />}
              </button>
            );
          })}
        </div>

        {/* Active step stage with real media */}
        <div key={step.num} className="lux-step-enter flex flex-col justify-between gap-5 rounded-2xl border border-[#1f1f1f] bg-[#111111] p-5 sm:p-7">
          <div className="h-0.5 w-full overflow-hidden rounded-full bg-[#1f1f1f]" aria-hidden="true">
            <div
              className="h-full rounded-full bg-[#c8a96e] transition-all duration-300 ease-out"
              style={{ width: `${((active + 1) / STEPS.length) * 100}%` }}
            />
          </div>

          {/* Visual Stage */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-[#1f1f1f] bg-[#080808]">
            {active === 0 && (
              <div className="grid h-full grid-cols-1 sm:grid-cols-[0.9fr_1.1fr]">
                <div className="relative min-h-[140px]">
                  <Image src="/showcase/a2e-image-v3-output.jpg" alt="Example reference frame" fill className="object-cover" sizes="(max-width: 640px) 100vw, 40vw" />
                  <span className="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#c8a96e]">
                    Ref frame
                  </span>
                </div>
                <div className="flex flex-col justify-center gap-2 p-5">
                  <span className="font-mono text-[9px] uppercase tracking-[0.16em] text-[#888888]">Prompt</span>
                  <p className="font-mono text-xs leading-relaxed text-[#f0f0f0]">
                    &ldquo;Editorial studio shot, warm directional key light, slow camera dolly forward, crisp fabric texture.&rdquo;
                  </p>
                  <span className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#1f1f1f] bg-[#111111] px-2.5 py-0.5 font-mono text-[9px] text-[#c8a96e]">
                    Typed outputs: text + image
                  </span>
                </div>
              </div>
            )}

            {active === 1 && (
              <>
                <Image src="/showcase/a2e-image-v3-output.jpg" alt="Example generated image output" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 60vw" />
                <span className="absolute left-3 top-3 rounded-full border border-[#c8a96e]/40 bg-black/75 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#c8a96e]">
                  Flux 3 Klein · 1K · 12 credits
                </span>
              </>
            )}

            {active === 2 && (
              <>
                <SmartShowcaseVideo
                  src="/showcase/kling-4-5-showcase.mp4"
                  ariaLabel="Example generated video clip"
                  className="absolute inset-0 h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full border border-[#c8a96e]/40 bg-black/75 px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.12em] text-[#c8a96e]">
                  Sample clip · PixVerse V7 est. 200 credits
                </span>
              </>
            )}

            {active === 3 && (
              <div className="flex h-full flex-col items-center justify-center gap-5 p-6">
                <div className="flex w-full max-w-lg items-center justify-between gap-2">
                  {[
                    { label: "01 Brief", sub: "0 cr" },
                    { label: "02 Image", sub: "12 cr" },
                    { label: "03 Video", sub: "200 cr" },
                  ].map((node, i) => (
                    <div key={node.label} className="flex flex-1 items-center gap-2">
                      <div className="w-full rounded-xl border border-[#c8a96e]/50 bg-[#111111] px-3 py-3 text-center">
                        <p className="font-mono text-xs text-[#f0f0f0]">{node.label}</p>
                        <p className="mt-1 font-mono text-xs tabular-nums text-[#c8a96e]">{node.sub}</p>
                      </div>
                      {i < 2 && <span className="h-px w-5 shrink-0 bg-[#c8a96e]" aria-hidden="true" />}
                    </div>
                  ))}
                </div>
                <div className="rounded-full border border-[#c8a96e]/60 bg-[#111111] px-5 py-2 font-mono text-xs tabular-nums text-[#c8a96e]">
                  Total before Run: 212 credits
                </div>
              </div>
            )}
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.16em] text-[#c8a96e]">
                {active === 0 && <Sparkles size={12} aria-hidden="true" />}
                {active === 1 && <Layers size={12} aria-hidden="true" />}
                {active === 2 && <Play size={12} aria-hidden="true" />}
                {active === 3 && <Wallet size={12} aria-hidden="true" />}
                {step.nodeType}
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#c8a96e]">
                {step.cost}
              </span>
            </div>
            <h3 className="studio-display mt-2 text-xl font-light text-[#f0f0f0] sm:text-2xl">
              {step.title}
            </h3>
            <p className="mt-1.5 max-w-[58ch] text-xs leading-relaxed text-[#888888] sm:text-sm">
              {step.summary}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#1f1f1f] pt-4">
            <span className="font-mono text-xs text-[#888888]">{step.input}</span>
            <Link
              href="/demo?setup=text-image-video-sample"
              className="lux-btn-gold inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-medium uppercase tracking-[0.12em]"
            >
              Open the demo <ArrowRight size={13} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
