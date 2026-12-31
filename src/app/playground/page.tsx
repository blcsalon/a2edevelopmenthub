"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, AudioLines, ChevronDown, Film, Image as ImageIcon, Layers3, Search, Sparkles, WandSparkles, X, RotateCcw, Plus } from "lucide-react";
import { MODELS, getDef, normalizeParams, portMax, visiblePorts } from "@/lib/registry";
import { rv } from "@/lib/registry/helpers";
import type { Field, Params } from "@/lib/types";
import { enhanceText } from "@/lib/enhance";
import { auth, featurePricing, uploadFile, apiGatewayLabel, type PriceTable } from "@/lib/api";
import { estimateModelUsd } from "@/lib/modelSwitch";
import { formatUsd, usdEstimateBasis } from "@/lib/usdPricing";
import { makeNode, useStore } from "@/lib/store";
import { runNode } from "@/lib/engine";

const FILTERS = ["All", "Video", "Image", "Audio", "Tools"] as const;
type Filter = (typeof FILTERS)[number];
const EXAMPLE_PROMPT = "A colossal creature emerges through a wall of morning mist. The camera holds low and still as the first heavy footstep presses into the wet earth.";

function referenceFileKind(file: File): "image" | "video" | "audio" | "" {
  const mime = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (mime.startsWith("image/") || /\.(png|jpe?g|webp|gif|avif|heic|heif)$/.test(name)) return "image";
  if (mime.startsWith("video/") || /\.(mp4|mov|m4v|webm|mkv|avi)$/.test(name)) return "video";
  if (mime.startsWith("audio/") || /\.(mp3|wav|m4a|aac|ogg|flac)$/.test(name)) return "audio";
  return "";
}

function allowedReferenceKinds(model: ReturnType<typeof getDef>, params: Params): string[] {
  if (!model) return [];
  if (model.id === "a2e-video") {
    const mode = String(params.gmode ?? "");
    if (mode === "text-to-video") return [];
    if (mode === "image-to-video" || mode === "first-last-frame") return ["image"];
    if (mode === "reference-to-video") return ["image", "video"];
    if (mode === "extend-video") return ["video"];
  }
  if (params.omni_reference_task_type === "edit" || params.omni_reference_task_type === "extend") return ["video"];
  if (params.mode === "text-to-video") return [];
  if (params.mode === "image-to-video" || params.mode === "first-last-frames") return ["image"];
  if (params.mode === "video-edit" || params.mode === "video-extend") return ["video"];
  return ["image", "video", "audio"];
}

function ReferenceThumbnail({ file, onRemove }: { file: File; onRemove: () => void }) {
  const [previewUrl, setPreviewUrl] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const isImage = file.type.startsWith("image/");
  const isVideo = file.type.startsWith("video/");
  return <div className="group relative aspect-square w-[88px] shrink-0 overflow-hidden rounded-xl border border-white/[.12] bg-[#08090b]">
    {previewUrl && isImage ? <img src={previewUrl} alt={file.name} className="h-full w-full object-cover"/> : null}
    {previewUrl && isVideo ? <video src={previewUrl} muted playsInline preload="metadata" className="h-full w-full object-cover"/> : null}
    {!isImage && !isVideo ? <div className="flex h-full w-full flex-col items-center justify-center gap-2 text-white/45"><AudioLines size={22}/><span className="text-[8px] uppercase tracking-wider">Audio</span></div> : null}
    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-1.5 pb-1.5 pt-5">
      <p className="truncate text-[8px] font-medium text-white/85" title={file.name}>{file.name}</p>
    </div>
    <button type="button" aria-label={`Remove ${file.name}`} onClick={onRemove} className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full border border-white/20 bg-black/75 text-white/80 opacity-100 transition hover:bg-black sm:opacity-0 sm:group-hover:opacity-100"><X size={11}/></button>
  </div>;
}

function PlaygroundSetting({ field, params, value, onChange }: { field: Field; params: Params; value: any; onChange: (value: any) => void }) {
  const options = rv(field.options, params) ?? [];
  const min = rv(field.min, params) ?? 0;
  const max = rv(field.max, params) ?? 100;
  const hint = rv(field.hint, params);
  const disabled = !!rv(field.disabled, params);
  const displayValue = disabled && field.disabledValue !== undefined ? field.disabledValue : value;
  const label = <label className="mb-2 block text-[10px] font-semibold text-white/60">{field.label}</label>;
  const controlClass = "h-9 w-full rounded-lg border border-white/[.1] bg-[#08090b] px-3 text-[11px] text-white outline-none transition focus:border-[#d9f94e]/50";
  return <div className={field.full ? "sm:col-span-2" : ""}>
    {field.type === "toggle" ? <label className={`flex min-h-9 min-w-0 items-center justify-between gap-2 rounded-lg border border-white/[.08] bg-[#08090b] px-3 py-1.5 ${disabled ? "cursor-not-allowed opacity-45" : "cursor-pointer"}`} title={hint || undefined}><span className="min-w-0 flex-1 text-[9px] font-medium leading-tight text-white/65 [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:2] overflow-hidden">{field.label}{disabled && hint ? <span className="ml-1 text-[8px] text-white/40">({hint})</span> : null}</span><input type="checkbox" checked={!!displayValue} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="h-3.5 w-3.5 shrink-0 accent-[#d9f94e] disabled:cursor-not-allowed"/></label> : <>
      {label}
      {field.type === "select" ? <select className={controlClass} value={String(value ?? field.def ?? "")} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
      : field.type === "slider" ? <div className="flex h-9 items-center gap-3 rounded-lg border border-white/[.1] bg-[#08090b] px-3"><input type="range" min={options.length ? 0 : min} max={options.length ? options.length - 1 : max} step={options.length ? 1 : field.step ?? 1} value={options.length ? Math.max(0, options.findIndex((option) => String(option.value) === String(value ?? field.def ?? ""))) : Number(value ?? field.def ?? min)} onChange={(e) => onChange(options.length ? options[Number(e.target.value)]?.value ?? value : Number(e.target.value))} className="min-w-0 flex-1 accent-[#d9f94e]"/><span className="min-w-10 text-right font-mono text-[10px] text-[#d9f94e]">{options.length ? options.find((option) => String(option.value) === String(value ?? field.def ?? ""))?.label ?? options[0]?.label : `${value ?? field.def ?? min}${field.unit ?? ""}`}</span></div>
      : field.type === "textarea" ? <textarea className={controlClass + " min-h-20 resize-y py-2"} value={String(value ?? "")} placeholder={field.placeholder} onChange={(e) => onChange(e.target.value)}/>
      : <input className={controlClass} type={field.type === "number" ? "number" : "text"} value={String(value ?? "")} placeholder={field.placeholder} min={field.type === "number" ? min : undefined} max={field.type === "number" ? max : undefined} step={field.step} onChange={(e) => onChange(field.type === "number" ? Number(e.target.value) : e.target.value)}/>}
    </>}
    {hint && <p className="mt-1.5 text-[9px] leading-4 text-white/30">{hint}</p>}
  </div>;
}

export default function PlaygroundPage() {
  const [modelId, setModelId] = useState("");
  const [prompt, setPrompt] = useState("");
  const [filter, setFilter] = useState<Filter>("All");
  const [modelMenu, setModelMenu] = useState(false);
  const [search, setSearch] = useState("");
  const [enhancing, setEnhancing] = useState(false);
  const [originalPrompt, setOriginalPrompt] = useState<string | null>(null);
  const [enhanceError, setEnhanceError] = useState("");
  const [params, setParams] = useState<Params>({});
  const [genericReferences, setGenericReferences] = useState<File[]>([]);
  const [frameReferences, setFrameReferences] = useState<Record<string, File>>({});
  const [referenceVideoDurations, setReferenceVideoDurations] = useState<number[]>([]);
  const [priceTable, setPriceTable] = useState<PriceTable | null>(null);
  const [priceLoading, setPriceLoading] = useState(true);
  const [priceError, setPriceError] = useState("");
  const [activeRunId, setActiveRunId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generationError, setGenerationError] = useState("");
  const runtime = useStore((state) => activeRunId ? state.runtime[activeRunId] : undefined);
  const referenceInput = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("model");
    if (requested && getDef(requested)) setModelId(requested);
    else if (getDef("seedance-2.6")) setModelId("seedance-2.6");
    else if (MODELS.length) setModelId(MODELS[0].id);
  }, []);

  const selected = getDef(modelId);
  const currentPorts = selected ? visiblePorts(selected, normalizeParams(selected, params)) : [];
  // Most models expose firstFrame / lastFrame ports. A2E names the same
  // two inputs image / endImage, so normalize those ids for the shared two-slot UI.
  const firstFramePort = currentPorts.find((port) => port.id === "firstFrame")
    ?? (selected?.id === "a2e-video" && params.gmode === "first-last-frame" ? currentPorts.find((port) => port.id === "image") : undefined);
  const lastFramePort = currentPorts.find((port) => port.id === "lastFrame")
    ?? (selected?.id === "a2e-video" && params.gmode === "first-last-frame" ? currentPorts.find((port) => port.id === "endImage") : undefined);
  const isFirstLastFrameMode = !!firstFramePort && !!lastFramePort;
  // Keep each frame independently in the active reference set. A missing end frame
  // must not hide an uploaded start frame (or accidentally shift a last frame into slot 1).
  const frameReferenceEntries = useMemo(() => isFirstLastFrameMode
    ? [
        ...(firstFramePort && frameReferences[firstFramePort.id] ? [{ portId: firstFramePort.id, file: frameReferences[firstFramePort.id] }] : []),
        ...(lastFramePort && frameReferences[lastFramePort.id] ? [{ portId: lastFramePort.id, file: frameReferences[lastFramePort.id] }] : []),
      ]
    : [], [isFirstLastFrameMode, firstFramePort?.id, lastFramePort?.id, frameReferences]);
  const references = useMemo(
    () => isFirstLastFrameMode ? frameReferenceEntries.map((entry) => entry.file) : genericReferences,
    [isFirstLastFrameMode, frameReferenceEntries, genericReferences],
  );

  useEffect(() => {
    const videoFiles = references.filter((file) => file.type.startsWith("video/"));
    if (!videoFiles.length) { setReferenceVideoDurations([]); return; }
    let active = true;
    const objectUrls: string[] = [];
    Promise.all(videoFiles.map((file) => new Promise<number>((resolve) => {
      const url = URL.createObjectURL(file);
      objectUrls.push(url);
      const video = document.createElement("video");
      video.preload = "metadata";
      video.onloadedmetadata = () => resolve(Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0);
      video.onerror = () => resolve(0);
      video.src = url;
    }))).then((durations) => { if (active) setReferenceVideoDurations(durations); });
    return () => { active = false; objectUrls.forEach((url) => URL.revokeObjectURL(url)); };
  }, [references]);

  const referenceQuoteInputs = useMemo(() => {
    const counts: Record<string, number> = {};
    const kinds: Record<string, string[]> = {};
    const used: Record<string, number> = {};
    let mapped = 0;
    let missingRequired = false;
    if (!selected) return { counts, kinds, mapped, missingRequired };
    const normalized = normalizeParams(selected, params);
    const allowedKinds = allowedReferenceKinds(selected, normalized);
    const ports = visiblePorts(selected, normalized).filter((port) => {
      const types = Array.isArray(port.type) ? port.type : [port.type];
      return types.some((type) => allowedKinds.includes(type));
    });
    const assigned = isFirstLastFrameMode
      ? frameReferenceEntries.map(({ portId, file }) => ({ port: ports.find((candidate) => candidate.id === portId), file }))
      : references.map((file) => {
          const kind = referenceFileKind(file);
          const port = ports.find((candidate) => {
            const types = Array.isArray(candidate.type) ? candidate.type : [candidate.type];
            return !!kind && types.includes(kind) && (used[candidate.id] ?? 0) < portMax(candidate, normalized);
          });
          if (port) used[port.id] = (used[port.id] ?? 0) + 1;
          return { port, file };
        });
    for (const { port, file } of assigned) {
      if (!port) continue;
      const kind = referenceFileKind(file);
      counts[port.id] = (counts[port.id] ?? 0) + 1;
      (kinds[port.id] ??= []).push(kind);
      if (isFirstLastFrameMode) used[port.id] = (used[port.id] ?? 0) + 1;
      mapped++;
    }
    for (const port of ports) {
      const required = typeof port.min === "function" ? port.min(normalized) : port.min ?? 0;
      if (required > 0 && (used[port.id] ?? 0) < required) missingRequired = true;
    }
    return { counts, kinds, mapped, missingRequired };
  }, [selected?.id, params, references, isFirstLastFrameMode, frameReferenceEntries]);

  const measuredVideoSeconds = referenceVideoDurations.length && referenceVideoDurations.every((duration) => duration > 0)
    ? referenceVideoDurations.reduce((sum, duration) => sum + duration, 0)
    : undefined;
  useEffect(() => {
    let active = true;
    featurePricing().then((table) => {
      if (!active) return;
      setPriceTable(table);
      setPriceError("");
    }).catch((error) => {
      if (!active) return;
      setPriceError(error instanceof Error ? error.message : "Could not load the live price catalogue.");
    }).finally(() => {
      if (active) setPriceLoading(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!selected) return;
    const defaults: Params = {};
    for (const field of selected.fields) defaults[field.key] = typeof field.def === "function" ? field.def({}) : field.def;
    setParams(defaults);
  }, [selected?.id]);

  const visibleFields = (selected?.fields ?? []).filter((field) => !field.show || field.show(params));
  const basicFields = visibleFields.filter((field) => !field.adv);
  const advancedFields = visibleFields.filter((field) => field.adv);
  const filtered = useMemo(() => MODELS.filter((m) => {
    const matches = filter === "All" || (filter === "Tools" ? m.kind === "tool" : m.kind === filter.toLowerCase());
    return matches && (!search || `${m.name} ${m.group} ${m.desc}`.toLowerCase().includes(search.toLowerCase()));
  }).sort((a, b) => {
    const a2ePriority = (model: typeof a) => /a2e/i.test(`${model.id} ${model.name} ${model.group}`) ? 0 : 1;
    return a2ePriority(a) - a2ePriority(b);
  }), [filter, search]);
  const pickerVideos = filtered.filter((m) => m.kind === "video");
  const pickerImages = filtered.filter((m) => m.kind === "image");
  const pickerAudio = filtered.filter((m) => m.kind === "audio");
  const pickerTools = filtered.filter((m) => m.kind === "tool");

  const priceEstimate = useMemo(
    () => selected && priceTable ? estimateModelUsd(selected, params, priceTable, {
      referenceInputCounts: referenceQuoteInputs.counts,
      referenceInputKinds: referenceQuoteInputs.kinds,
      inputVideoSeconds: measuredVideoSeconds,
      inputVideoSecondsMeasured: measuredVideoSeconds !== undefined,
      inputVideoDurations: referenceVideoDurations.length && referenceVideoDurations.every((duration) => duration > 0) ? referenceVideoDurations : undefined,
    }) : null,
    [selected?.id, params, priceTable, referenceQuoteInputs, measuredVideoSeconds, referenceVideoDurations],
  );
  const quoteIsIncomplete = referenceQuoteInputs.missingRequired || (references.length > 0 && (referenceQuoteInputs.mapped !== references.length || !priceEstimate));
  const spendText = priceLoading
    ? "Loading…"
    : priceError
      ? "Unavailable"
      : !priceEstimate
        ? "No exact quote"
        : priceEstimate.rateOnly
          ? "Rate only"
          : quoteIsIncomplete
            ? "No exact quote"
            : formatUsd(priceEstimate.totalUsd);
  const spendBasis = priceLoading
    ? "Fetching current Cheap.dev USD prices."
    : priceError
      ? "Live pricing could not be loaded. No fallback price is shown."
      : quoteIsIncomplete
        ? "Upload the required source media, or check that its type and duration are supported. No base-only estimate is shown."
        : !priceEstimate
          ? "No matching published price for this configuration."
          : references.length > 0
            ? `Includes ${references.length} selected reference file${references.length === 1 ? "" : "s"}. ${usdEstimateBasis(priceEstimate)}`
            : usdEstimateBasis(priceEstimate);
  const canEnhance = selected?.kind === "image" || selected?.kind === "video";
  // The enhancer endpoint only knows the two visual kinds; audio and tool nodes
  // send no `type` at all rather than an enum value the provider does not publish.
  const enhanceKind = selected?.kind === "video" || selected?.kind === "image" ? selected.kind : undefined;
  const promptRequired = selected?.id !== "upscale";
  const missingUpscaleSource = selected?.id === "upscale" && references.length === 0;
  const requiredUploadPortIds = currentPorts.filter((port) => {
    const required = typeof port.min === "function" ? port.min(normalizeParams(selected!, params)) : port.min ?? 0;
    return required > (referenceQuoteInputs.counts[port.id] ?? 0);
  }).map((port) => port.id);
  const requiredUploadMissing = quoteIsIncomplete && (requiredUploadPortIds.length > 0 || missingUpscaleSource);
  const outputLabel = selected?.kind === "image" ? "Image" : selected?.kind === "audio" ? "Audio" : selected?.kind === "tool" ? "Tool" : "Video";

  const handleEnhance = async () => {
    if (!prompt.trim() || enhancing) return;
    if (!useStore.getState().apiKeySet || !auth.apiKey) {
      useStore.getState().set({ modal: "key" });
      return;
    }
    setEnhancing(true);
    setEnhanceError("");
    try {
      const improved = await enhanceText(prompt, enhanceKind);
      setOriginalPrompt(prompt);
      setPrompt(improved);
      requestAnimationFrame(() => {
        if (textareaRef.current) textareaRef.current.style.height = "auto";
        if (textareaRef.current) textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
      });
    } catch (error) {
      setEnhanceError(error instanceof Error ? error.message : "Could not enhance this prompt. Please try again.");
    } finally {
      setEnhancing(false);
    }
  };


  const getReferenceCompatibility = (nextParams: Params, files: File[]) => {
    if (!selected) return { accepted: [] as File[], rejected: files };
    const normalized = normalizeParams(selected, nextParams);
    const ports = visiblePorts(selected, normalized).filter((port) => {
      const types = Array.isArray(port.type) ? port.type : [port.type];
      return types.some((type) => ["image", "video", "audio"].includes(type));
    });
    const used: Record<string, number> = {};
    const accepted: File[] = [];
    const rejected: File[] = [];
    for (const file of files) {
      const kind = referenceFileKind(file);
      const port = ports.find((candidate) => {
        const types = Array.isArray(candidate.type) ? candidate.type : [candidate.type];
        return !!kind && types.includes(kind) && (used[candidate.id] ?? 0) < portMax(candidate, normalized);
      });
      if (!port) { rejected.push(file); continue; }
      accepted.push(file);
      used[port.id] = (used[port.id] ?? 0) + 1;
    }
    return { accepted, rejected };
  };

  const updateField = (key: string, value: any) => {
    if (key === "mode" || key === "gmode" || key === "task_type" || key === "generation_mode") {
      const next = { ...params, [key]: value };
      const check = getReferenceCompatibility(next, references);
      if (check.rejected.length) {
        setGenerationError("Mode change blocked: remove incompatible reference uploads before switching modes.");
        return;
      }
      setGenerationError("");
    }
    setParams((current) => ({ ...current, [key]: value }));
  };

  const handleGenerate = async () => {
    if (!selected || (promptRequired && !prompt.trim()) || missingUpscaleSource || generating) return;
    if (!useStore.getState().apiKeySet || !auth.apiKey) {
      useStore.getState().set({ modal: "key" });
      return;
    }
    setGenerating(true);
    setGenerationError("");
    setActiveRunId(null);
    try {
      const normalized = normalizeParams(selected, params);
      for (const port of selected.ports) {
        if (port.textKey) normalized[port.textKey] = prompt.trim();
      }
      if (!selected.ports.some((port) => port.textKey) && promptRequired) normalized.prompt = prompt.trim();

      const manual: Record<string, string> = {};
      if (references.length) {
        const allowedKinds = allowedReferenceKinds(selected, normalized);
        const ports = visiblePorts(selected, normalized).filter((port) => {
          const types = Array.isArray(port.type) ? port.type : [port.type];
          return types.some((type) => allowedKinds.includes(type));
        });
        const used: Record<string, number> = {};
        const assignments = isFirstLastFrameMode
          ? frameReferenceEntries.map(({ portId, file }) => ({ port: ports.find((candidate) => candidate.id === portId), file }))
          : references.map((file) => {
              const kind = referenceFileKind(file);
              const port = ports.find((candidate) => {
                const types = Array.isArray(candidate.type) ? candidate.type : [candidate.type];
                return kind && types.includes(kind) && (used[candidate.id] ?? 0) < portMax(candidate, normalized);
              });
              if (port) used[port.id] = (used[port.id] ?? 0) + 1;
              return { port, file };
            });
        for (const { port, file } of assignments) {
          const kind = referenceFileKind(file);
          if (!port) throw new Error(`This model has no available ${kind || "media"} reference input for "${file.name}".`);
          const url = await uploadFile(file);
          manual[port.id] = [manual[port.id], url].filter(Boolean).join(" ");
          if (isFirstLastFrameMode) used[port.id] = (used[port.id] ?? 0) + 1;
        }
      }

      const node = makeNode("model", { x: 0, y: 0 }, { modelId: selected.id });
      useStore.getState().addNode({ ...node, data: { ...node.data, params: normalized, manual, title: selected.name } });
      setActiveRunId(node.id);
      await runNode(node.id);
      const finalState = useStore.getState().runtime[node.id];
      if (finalState?.status === "error") setGenerationError(finalState.error || "Generation failed.");
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : "Could not start generation.");
    } finally {
      setGenerating(false);
    }
  };


  return (
    <main className="min-h-dvh bg-[#020305] text-[#f5f5ef] selection:bg-[#d9f94e] selection:text-black">
      <style>{`@keyframes upload-required-shake{0%,100%{transform:translateX(0)}20%,60%{transform:translateX(-3px)}40%,80%{transform:translateX(3px)}}.upload-required-shake{animation:upload-required-shake .55s ease-in-out infinite}`}</style>
      

      <div className="mx-auto max-w-[1480px] px-4 pb-12 pt-5 sm:px-7 sm:pt-7">
        <section className="relative overflow-hidden rounded-[18px] border border-white/[.12] bg-[linear-gradient(145deg,#111315,#090a0c)] shadow-[0_28px_100px_rgba(0,0,0,.32)]">
          <div className="flex items-center justify-between gap-4 px-5 pt-5 sm:px-7 sm:pt-6">
            <h1 className="text-[clamp(2rem,4vw,3.15rem)] font-semibold leading-none tracking-[-.075em]">Call the shot<span className="text-[#d9f94e]">.</span></h1>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => useStore.getState().set({ modal: "key" })} className="inline-flex h-8 items-center gap-2 rounded-full border border-white/[.12] px-3 text-[10px] font-medium text-white/60 transition hover:border-[#d9f94e]/40 hover:text-[#d9f94e]"><span className="font-mono text-[12px]">&lt;/&gt;</span> API</button>
              <button type="button" onClick={handleEnhance} disabled={!promptRequired || !prompt.trim() || enhancing} className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#d9f94e]/25 bg-[#d9f94e]/[.08] px-3 text-[10px] font-semibold text-[#d9f94e] transition hover:bg-[#d9f94e]/[.14] disabled:opacity-35"><WandSparkles size={12}/>{enhancing ? "Enhancing…" : "Enhance"}</button>
            </div>
          </div>

          {promptRequired && (          <div className="px-5 pb-4 pt-4 sm:px-7 sm:pt-5">
            <label htmlFor="playground-prompt" className="sr-only">Your words</label>
            <textarea ref={textareaRef} id="playground-prompt" rows={2} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={"Who’s in it, what moves, where the camera goes.\nBe picky."} className="min-h-[92px] w-full resize-y rounded-xl border border-white/[.12] bg-black/20 px-4 py-3 text-[14px] leading-[1.65] tracking-[-.012em] text-white outline-none transition placeholder:text-white/35 focus:border-[#d9f94e]/35 sm:min-h-[96px] sm:text-[15px]"/>
            {enhanceError && <p role="alert" className="mb-3 rounded-lg border border-red-400/20 bg-red-400/[.06] px-3 py-2 text-[10px] leading-5 text-red-200/80">{enhanceError}</p>}
            {generationError && <p role="alert" className="mb-3 rounded-lg border border-red-400/20 bg-red-400/[.06] px-3 py-2 text-[10px] leading-5 text-red-200/80">{generationError}</p>}
            {originalPrompt !== null && <div className="mb-3 flex items-center justify-between text-[9px] text-[#d9f94e]/70"><span>Enhanced prompt ready · original saved</span><button type="button" onClick={() => { setPrompt(originalPrompt); setOriginalPrompt(null); }} className="inline-flex items-center gap-1"><RotateCcw size={10}/> Restore original</button></div>}
          </div>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-white/[.09] px-4 py-3 sm:flex-nowrap sm:px-6">
            {isFirstLastFrameMode ? <>
              <input type="file" accept="image/*,.jpg,.jpeg,.png,.webp" className="hidden" id="first-frame-upload" onChange={(event) => { const file = event.target.files?.[0]; if (file && file.type.startsWith("image/")) { setFrameReferences((current) => ({ ...current, [firstFramePort!.id]: file })); setGenerationError(""); } else if (file) setGenerationError("The start frame must be an image."); event.target.value = ""; }}/>
              <input type="file" accept="image/*,.jpg,.jpeg,.png,.webp" className="hidden" id="last-frame-upload" onChange={(event) => { const file = event.target.files?.[0]; if (file && file.type.startsWith("image/")) { setFrameReferences((current) => ({ ...current, [lastFramePort!.id]: file })); setGenerationError(""); } else if (file) setGenerationError("The last frame must be an image."); event.target.value = ""; }}/>
              <div className="flex shrink-0 items-end gap-3 py-0.5">
                {[{ port: firstFramePort!, label: "Start frame", file: frameReferences[firstFramePort!.id], inputId: "first-frame-upload" }, { port: lastFramePort!, label: "Last frame", file: frameReferences[lastFramePort!.id], inputId: "last-frame-upload" }].map((slot) => <div key={slot.port.id} className="w-[112px] shrink-0">
                  <p className="mb-1.5 text-[8px] font-semibold uppercase tracking-[.14em] text-white/45">{slot.label}</p>
                  {slot.file ? <ReferenceThumbnail file={slot.file} onRemove={() => setFrameReferences((current) => { const next = { ...current }; delete next[slot.port.id]; return next; })}/> : <button type="button" onClick={() => document.getElementById(slot.inputId)?.click()} className={`flex aspect-square w-full flex-col items-center justify-center gap-2 rounded-xl border border-dashed bg-black/20 transition ${!slot.file && requiredUploadPortIds.includes(slot.port.id) && requiredUploadMissing ? "upload-required-shake border-red-500 bg-red-500/[.08] text-red-300 shadow-[0_0_18px_rgba(239,68,68,.15)]" : "border-white/20 text-white/45 hover:border-[#d9f94e]/50 hover:text-[#d9f94e]"}`}><Plus size={20}/><span className="text-[8px] font-semibold">Upload image</span></button>}
                </div>)}
              </div>
            </> : <>
              <input ref={referenceInput} type="file" multiple accept="image/*,video/*,.jpg,.jpeg,.png,.webp,.avif,.heic,.heif,.mp4,.mov,.m4v,.webm,.mkv,.avi" className="hidden" onChange={(event) => { const incoming = Array.from(event.target.files ?? []); const check = getReferenceCompatibility(params, [...genericReferences, ...incoming]); const next = check.accepted.slice(0, 10); setGenericReferences(next); if (check.rejected.length) setGenerationError("Rejected incompatible reference file(s): " + check.rejected.map((file) => file.name).join(", ")); else setGenerationError(""); event.target.value = ""; }}/>
              
            </>}
            {!isFirstLastFrameMode && selected && currentPorts.some((port) => { const types = Array.isArray(port.type) ? port.type : [port.type]; return types.some((type) => ["image", "video", "audio"].includes(type)); }) && <button type="button" onClick={() => referenceInput.current?.click()} title="Add a reference" className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition ${requiredUploadMissing ? "upload-required-shake border-red-500 bg-red-500/10 text-red-300 shadow-[0_0_18px_rgba(239,68,68,.18)]" : "border-white/[.13] bg-black/10 text-white/70 hover:border-[#d9f94e]/50 hover:text-[#d9f94e]"}`}><Plus size={16}/></button>}
            <span className="min-w-0 flex-1 truncate text-[9px] text-white/35">{isFirstLastFrameMode ? `${Object.keys(frameReferences).filter((key) => key === firstFramePort?.id || key === lastFramePort?.id).length}/2 frames uploaded` : references.length ? `${references.length} reference file${references.length === 1 ? "" : "s"} selected` : `${selected?.id === "upscale" ? "Upload an image or video to upscale" : `${outputLabel} generation`}`}</span>
            <button type="button" onClick={handleGenerate} disabled={(promptRequired && !prompt.trim()) || missingUpscaleSource || generating || !selected} title={`Generate using ${apiGatewayLabel(auth.baseUrl)}`} className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full bg-[#d9f94e] px-4 text-[10px] font-extrabold text-black transition hover:bg-[#e5ff6a] disabled:cursor-not-allowed disabled:opacity-45"><Sparkles size={12}/> {generating ? "Working…" : "Generate"} <span className="ml-1 border-l border-black/20 pl-2 font-mono">{priceEstimate && !priceEstimate.rateOnly && !priceLoading && !priceError && !quoteIsIncomplete ? formatUsd(priceEstimate.totalUsd) : spendText}</span></button>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-white/[.07] bg-black/[.12] px-5 py-2.5 sm:px-6">
            <span className="text-[8px] font-bold uppercase tracking-[.18em] text-white/35">Estimated spend</span>
            <strong className="font-mono text-[15px] font-semibold tracking-[-.03em] text-[#d9f94e]">{spendText}{!priceLoading && !priceError && priceEstimate && !priceEstimate.rateOnly ? " USD" : ""}</strong>
            <span className="min-w-0 flex-1 text-[9px] leading-4 text-white/35">{spendBasis}</span>
          </div>
          {!isFirstLastFrameMode && references.length > 0 && <div className="flex flex-wrap gap-2.5 border-t border-white/[.07] px-5 py-3 sm:px-6">{references.map((file,index) => <ReferenceThumbnail key={`${file.name}-${index}`} file={file} onRemove={() => setGenericReferences((current) => current.filter((_,i) => i !== index))}/>)}</div>}
          <section className="mt-3 overflow-hidden rounded-[16px] border border-white/[.12] bg-[#101215]">
          <div className="grid grid-cols-2 gap-2.5 p-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-3 lg:px-5 lg:py-4">
            <div className="col-span-2 sm:col-span-1">
              <label className="mb-1.5 block text-[9px] font-bold uppercase tracking-[.14em] text-white/40">Model</label>
              <button type="button" onClick={() => setModelMenu(true)} className="flex h-10 w-full items-center justify-between rounded-lg border border-white/[.12] bg-[#08090b] px-3 text-left text-[11px] font-semibold text-white/85 hover:border-[#d9f94e]/35"><span className="truncate">{selected?.name ?? "Choose model"}</span><ChevronDown size={13} className="ml-2 shrink-0 text-white/40"/></button>
            </div>
            {basicFields.map((field) => <div key={field.key} className="min-w-0">
              <PlaygroundSetting field={field} params={params} value={params[field.key]} onChange={(value) => updateField(field.key, value)}/>
            </div>)}
            {visibleFields.length === 0 && <p className="text-[10px] text-white/35">No configurable settings for this model.</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2 border-t border-white/[.08] px-3 py-2.5 lg:px-5">
            {advancedFields.map((field) => <div key={field.key} className="min-w-[150px] flex-1"><PlaygroundSetting field={field} params={params} value={params[field.key]} onChange={(value) => updateField(field.key, value)}/></div>)}
          </div>
        </section>
      {modelMenu && <div className="absolute inset-0 z-[100] flex items-stretch justify-stretch bg-[#202123]" onMouseDown={(event) => { if (event.target === event.currentTarget) setModelMenu(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="model-picker-title" className="flex h-full w-full flex-col overflow-hidden bg-[#202123] p-4 sm:p-6 lg:p-7">
          <div className="mb-3 flex shrink-0 flex-wrap items-center gap-2.5">
            <div className="flex shrink-0 items-center gap-2"><h2 id="model-picker-title" className="text-[20px] font-semibold leading-none tracking-[-.06em] sm:text-[22px]">Pick a model<span className="text-[#d9f94e]">.</span></h2><span className="hidden text-[9px] text-white/35 xl:inline">{filtered.length}</span></div>
            <div className="flex min-w-[150px] flex-1 items-center gap-2 rounded-lg border border-white/[.08] bg-black/20 px-2.5"><Search size={12} className="shrink-0 text-white/35"/><input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search models…" className="h-8 min-w-0 flex-1 bg-transparent text-[10px] outline-none placeholder:text-white/25"/></div>
            <div className="flex max-w-full shrink-0 gap-0.5 overflow-x-auto rounded-lg bg-black/20 p-0.5">{FILTERS.map((f) => <button key={f} type="button" onClick={() => setFilter(f)} className={`shrink-0 rounded-md px-2.5 py-1.5 text-[8px] font-semibold transition ${filter === f ? "bg-white/[.14] text-white" : "text-white/40 hover:text-white/80"}`}>{f}</button>)}</div>
            <button type="button" aria-label="Close model picker" onClick={() => setModelMenu(false)} className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[.06] text-white/65 transition hover:bg-white/[.12] hover:text-white"><X size={15}/></button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <div className="grid h-full min-h-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
              <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] bg-[#2a2b2d] p-3 sm:p-4 xl:col-span-2">
                <div className="sticky top-0 z-30 mb-2 flex shrink-0 items-center justify-between border-b border-white/[.08] bg-[#2a2b2d] pb-3 pt-1"><h3 className="text-[13px] font-bold">Video models <span className="font-normal text-white/35">· {pickerVideos.length}</span></h3><Film size={15} className="text-white/35"/></div>
                {pickerVideos.length ? <div className="min-h-0 flex-1 overflow-y-auto grid content-start gap-x-5 sm:grid-cols-2">{pickerVideos.map((m) => <button key={m.id} type="button" onClick={() => { setModelId(m.id); setModelMenu(false); setSearch(""); setFilter("All"); }} className={`flex min-w-0 items-start gap-2.5 border-b border-white/[.06] py-3 text-left transition hover:bg-white/[.035] ${m.id === modelId ? "text-[#d9f94e]" : "text-white/90"}`}><span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-[#252629]"><Film size={13}/></span><span className="min-w-0 flex-1"><span className="block text-[11px] font-bold leading-4">{m.name}</span><span className="mt-1 block text-[9px] leading-4 text-white/40">{m.badge || m.group}</span></span>{m.id === modelId && <span className="mt-1 text-[9px] text-[#d9f94e]">✓</span>}</button>)}</div> : <p className="py-8 text-center text-[10px] text-white/35">No video models match.</p>}
              </section>

              <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] bg-[#2a2b2d] p-3 sm:p-4">
                <div className="sticky top-0 z-30 mb-2 flex shrink-0 items-center justify-between border-b border-white/[.08] bg-[#2a2b2d] pb-2 pt-1"><h3 className="text-[13px] font-bold">Image models <span className="font-normal text-white/35">· {pickerImages.length}</span></h3><ImageIcon size={15} className="text-white/35"/></div>
                <div className="min-h-0 flex-1 overflow-y-auto">{pickerImages.map((m) => <button key={m.id} type="button" onClick={() => { setModelId(m.id); setModelMenu(false); setSearch(""); setFilter("All"); }} className={`flex w-full items-center gap-2.5 border-b border-white/[.06] py-2.5 text-left last:border-0 ${m.id === modelId ? "text-[#d9f94e]" : "text-white/90"}`}><span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-[#252629]"><ImageIcon size={13}/></span><span className="min-w-0 flex-1 text-[10px] font-bold">{m.name}</span>{m.id === modelId && <span className="text-[9px]">✓</span>}</button>)}</div>
              </section>

              <section className="flex h-full min-h-0 flex-col overflow-hidden rounded-[14px] bg-[#2a2b2d] p-3 sm:p-4">
                <div className="sticky top-0 z-30 mb-2 flex shrink-0 items-center justify-between border-b border-white/[.08] bg-[#2a2b2d] pb-2 pt-1"><h3 className="text-[13px] font-bold">Audio & tools <span className="font-normal text-white/35">· {pickerAudio.length + pickerTools.length}</span></h3><AudioLines size={15} className="text-white/35"/></div>
                <div className="min-h-0 flex-1 overflow-y-auto">{[...pickerAudio, ...pickerTools].map((m) => <button key={m.id} type="button" onClick={() => { setModelId(m.id); setModelMenu(false); setSearch(""); setFilter("All"); }} className={`flex w-full items-center gap-2.5 border-b border-white/[.06] py-2.5 text-left last:border-0 ${m.id === modelId ? "text-[#d9f94e]" : "text-white/90"}`}><span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-white text-[#252629]">{m.kind === "audio" ? <AudioLines size={13}/> : <Sparkles size={13}/>}</span><span className="min-w-0 flex-1 text-[10px] font-bold">{m.name}</span><span className="text-[8px] text-white/35">{m.kind}</span>{m.id === modelId && <span className="text-[9px]">✓</span>}</button>)}</div>
              </section>
            </div>
          </div>
        </section>
      </div>}
        </section>

        <section className="mt-3 overflow-hidden rounded-[16px] border border-white/[.1] bg-[#101114]">
          <div className="grid md:grid-cols-[1.12fr_.88fr]">
            <div className="relative flex min-h-[220px] items-center justify-center overflow-hidden border-b border-white/[.08] bg-[radial-gradient(ellipse_at_52%_42%,rgba(217,249,78,.11),transparent_38%),linear-gradient(145deg,#171a1b,#08090b_68%)] p-8 md:min-h-[300px] md:border-b-0 md:border-r">
              {runtime?.results?.length ? <div className="relative z-10 grid w-full gap-3 sm:grid-cols-2">{runtime.results.map((result, index) => <div key={`${result.url}-${index}`} className="overflow-hidden rounded-xl border border-white/10 bg-black/30">{result.type === "text" ? <pre className="max-h-[360px] overflow-auto whitespace-pre-wrap break-words p-4 text-left text-sm leading-6 text-white/80">{result.text}</pre> : result.type === "video" ? <video src={result.url} poster={result.cover} controls playsInline className="aspect-video w-full bg-black"/> : result.type === "image" ? <img src={result.url} alt="Generated output" className="max-h-[360px] w-full object-contain"/> : result.type === "audio" ? <audio src={result.url} controls className="w-full p-3"/> : result.url ? <a href={result.url} target="_blank" rel="noreferrer" className="block p-4 text-xs text-[#d9f94e]">Open generated result</a> : null}</div>)}</div> : null}
              <div className="absolute inset-0 opacity-[.16]" style={{backgroundImage:"linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)",backgroundSize:"34px 34px"}}/>
              {!runtime?.results?.length && <div className="relative text-center"><div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full border border-[#d9f94e]/25 bg-[#d9f94e]/[.07] text-[#d9f94e]"><Film size={19}/></div><p className="text-[9px] font-bold uppercase tracking-[.22em] text-white/30">{runtime?.status ? `Generation ${runtime.status}` : "Your next scene"}</p><p className="mt-2 text-[12px] font-medium text-white/65">{runtime?.message || (generating ? "Submitting your generation…" : "A prompt is where it begins.")}</p><p className="mt-1 text-[9px] text-white/30">{runtime?.error || (generating ? "The provider is processing your request." : `Connected provider: ${apiGatewayLabel(auth.baseUrl)}.`)}</p></div>}
            </div>
            <div className="flex min-h-[220px] flex-col justify-between p-5 sm:p-7">
              <div><div className="mb-4 text-[9px] font-bold uppercase tracking-[.2em] text-white/30">Example direction</div><p className="text-[13px] leading-6 tracking-[-.01em] text-white/75">{EXAMPLE_PROMPT}</p></div>
              <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[.08] pt-4"><div><p className="text-[10px] font-semibold text-white/75">The first frame is yours.</p><p className="mt-1 text-[9px] text-white/30">Start with a clear subject and a deliberate camera.</p></div><button type="button" onClick={() => { setPrompt(EXAMPLE_PROMPT); window.scrollTo({top:0,behavior:"smooth"}); }} className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border border-white/[.13] px-3 text-[9px] font-semibold text-white/65 transition hover:border-[#d9f94e]/40 hover:text-[#d9f94e]">Use this prompt <ArrowRight size={11}/></button></div>
            </div>
          </div>
        </section>
      </div>


    </main>
  );
}
