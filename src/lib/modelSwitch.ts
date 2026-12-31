import type { Edge } from "@xyflow/react";
import type { FlowNode, Media, ModelDef, Params, Port } from "./types";
import { MODELS, defaultParams, getDef, normalizeParams, portMax, portMin, visiblePorts } from "./registry";
import { readCachedPrices, type PriceTable } from "./api";
import { estimateFromUsdCatalog, type UsdCatalogEstimate, type UsdEstimateOptions } from "./usdPricing";

export interface EdgeRemapPlan {
  /** Edges preserved on the same handle id. */
  keep: Edge[];
  /** Edges automatically promoted/remapped to a compatible handle id on the target model. */
  remap: { edge: Edge; fromHandle: string; toHandle: string; label: string }[];
  /** Edges that have no compatible handle on the target model. */
  drop: { edge: Edge; fromHandle: string; reason: string }[];
}

export interface SwitchCandidate {
  def: ModelDef;
  group: "direct" | "remap";
  defaultParams: Params;
  edgePlan: EdgeRemapPlan;
  estimate: UsdCatalogEstimate | null;
  deltaUsd: number | null;
}

const SHARED_PARAM_KEYS = ["duration", "video_time", "resolution", "aspect_ratio", "ratio", "prompt", "negative_prompt", "sound", "generate_audio", "auto_add_audio", "fps", "seed", "cfg_scale"];

/** Map common semantic port roles so e.g. `refImages` promotes cleanly to `image` or `firstFrame`. */
const PORT_ALIASES: string[][] = [
  ["prompt", "text", "script"],
  ["image", "firstFrame", "first_frame", "start_frame", "refImages", "ref_images", "images", "image_url", "image_urls"],
  ["lastFrame", "last_frame", "end_frame", "tail_image"],
  ["video", "refVideos", "ref_videos", "source_video", "input_video", "motion_video"],
  ["audio", "refAudios", "ref_audios", "sound", "voice"],
];

function portTypes(p: Port): Media[] {
  return Array.isArray(p.type) ? p.type : [p.type];
}

function sameAliasGroup(a: string, b: string): boolean {
  const la = a.toLowerCase();
  const lb = b.toLowerCase();
  if (la === lb) return true;
  return PORT_ALIASES.some((g) => g.some((x) => x.toLowerCase() === la) && g.some((x) => x.toLowerCase() === lb));
}

/** Merge shared parameters (duration, resolution, ratio, prompt text, audio flags) onto the target model's defaults. */
export function transferParams(fromDef: ModelDef, fromParams: Params, toDef: ModelDef): Params {
  const next = defaultParams(toDef);
  const src = normalizeParams(fromDef, fromParams);
  const targetFieldKeys = new Set(toDef.fields.map((f) => f.key));
  const targetTextKeys = new Set(toDef.ports.map((p) => p.textKey).filter(Boolean) as string[]);

  for (const key of SHARED_PARAM_KEYS) {
    if (!(key in src)) continue;
    if (targetFieldKeys.has(key) || targetTextKeys.has(key)) {
      next[key] = src[key];
    }
  }
  // Cross-map duration <-> video_time when target uses the other key.
  if ("video_time" in src && !("video_time" in next) && targetFieldKeys.has("duration")) {
    next.duration = src.video_time;
  } else if ("duration" in src && !("duration" in next) && targetFieldKeys.has("video_time")) {
    next.video_time = src.duration;
  }
  // Copy inline prompt text when the prompt port textKey differs.
  const fromPromptKey = fromDef.ports.find((p) => p.id === "prompt" && p.textKey)?.textKey;
  const toPromptKey = toDef.ports.find((p) => p.id === "prompt" && p.textKey)?.textKey;
  if (fromPromptKey && toPromptKey && src[fromPromptKey] && !next[toPromptKey]) {
    next[toPromptKey] = src[fromPromptKey];
  }
  return normalizeParams(toDef, next);
}

/**
 * Compute how incoming edges on `nodeId` would keep, remap, or drop when switching from
 * `fromDef` to `toDef`. Outgoing edges stay untouched when output media types overlap.
 */
export function planEdgeRemap(
  edges: Edge[],
  nodeId: string,
  fromDef: ModelDef,
  fromParams: Params,
  toDef: ModelDef,
  toParams: Params,
): EdgeRemapPlan {
  const incoming = edges.filter((e) => e.target === nodeId);
  const fromPorts = visiblePorts(fromDef, fromParams);
  const toPorts = visiblePorts(toDef, toParams);
  const used = new Map<string, number>();
  const keep: Edge[] = [];
  const remap: EdgeRemapPlan["remap"] = [];
  const drop: EdgeRemapPlan["drop"] = [];

  const canTake = (target: Port, srcPort?: Port): boolean => {
    const cap = portMax(target, toParams);
    if ((used.get(target.id) ?? 0) >= cap) return false;
    if (!srcPort) return true;
    const st = portTypes(srcPort);
    const tt = portTypes(target);
    return st.some((t) => tt.includes(t));
  };

  for (const edge of incoming) {
    const fromHandle = edge.targetHandle ?? "prompt";
    const srcPort = fromPorts.find((p) => p.id === fromHandle);

    // 1. Exact id match with compatible media types.
    const exact = toPorts.find((p) => p.id === fromHandle && canTake(p, srcPort));
    if (exact) {
      used.set(exact.id, (used.get(exact.id) ?? 0) + 1);
      keep.push(edge);
      continue;
    }

    // 2. Semantic alias promotion (e.g. refImages -> image / firstFrame).
    const alias = toPorts.find((p) => sameAliasGroup(fromHandle, p.id) && canTake(p, srcPort));
    if (alias) {
      used.set(alias.id, (used.get(alias.id) ?? 0) + 1);
      remap.push({ edge, fromHandle, toHandle: alias.id, label: alias.label });
      continue;
    }

    // 3. Fallback: first available port accepting the same media type.
    const fallback = toPorts.find((p) => canTake(p, srcPort));
    if (fallback && srcPort) {
      used.set(fallback.id, (used.get(fallback.id) ?? 0) + 1);
      remap.push({ edge, fromHandle, toHandle: fallback.id, label: fallback.label });
      continue;
    }

    drop.push({
      edge,
      fromHandle,
      reason: `No free ${srcPort ? portTypes(srcPort).join("/") : "compatible"} input on ${toDef.name}`,
    });
  }

  return { keep, remap, drop };
}

/**
 * Build a minimal request-shaped body from params alone so synchronous catalog lookups work
 * across model switchers, route optimizers, and template cost badges without firing network calls.
 */
const CATALOG_IMAGE = "https://catalog-estimate.invalid/reference.png";
const CATALOG_VIDEO = "https://catalog-estimate.invalid/reference.mp4";
const CATALOG_AUDIO = "https://catalog-estimate.invalid/reference.wav";

/**
 * Build a non-submittable, request-shaped example for catalog matching. Placeholder media URLs
 * are used only to select the correct published price row; no request is sent and no media is
 * uploaded. Input-video durations are deliberately never fabricated.
 */
export function synthCatalogBody(def: ModelDef, params: Params, options?: UsdEstimateOptions): Record<string, any> {
  const p = normalizeParams(def, params);
  const body: Record<string, any> = { ...p };
  if (p.model_version !== undefined && body.model === undefined) body.model = String(p.model_version);
  if (p.gmode !== undefined && body.generation_mode === undefined) body.generation_mode = String(p.gmode);
  if (p.duration === undefined && p.video_time !== undefined) body.duration = Number(p.video_time);
  if (p.duration === undefined && p.duration_s !== undefined) body.duration = Number(p.duration_s);
  if (body.duration !== undefined) body.duration = Number(body.duration);
  if (p.sound !== undefined) body.sound = Boolean(p.sound);
  if (p.generate_audio !== undefined && body.sound === undefined) body.sound = Boolean(p.generate_audio);
  if (p.auto_add_audio !== undefined && body.audio === undefined) body.audio = Boolean(p.auto_add_audio);

  const gm = String(body.generation_mode ?? body.mode ?? body.gmode ?? "");
  const task = String(body.task_type ?? "");
  const ports = visiblePorts(def, p);
  const inputs: Record<string, string[]> = {};
  const mediaFor = (types: string[]) => types.includes("image") ? CATALOG_IMAGE : types.includes("video") ? CATALOG_VIDEO : CATALOG_AUDIO;

  for (const port of ports) {
    const types = Array.isArray(port.type) ? port.type : [port.type];
    const count = Math.max(portMin(port, p), options?.referenceInputCounts?.[port.id] ?? 0);
    const selectedKinds = options?.referenceInputKinds?.[port.id] ?? [];
    if (count > 0) inputs[port.id] = Array.from({ length: Math.min(count, portMax(port, p)) }, (_, index) => {
      const kind = selectedKinds[index];
      return kind === "image" ? CATALOG_IMAGE : kind === "video" ? CATALOG_VIDEO : kind === "audio" ? CATALOG_AUDIO : mediaFor(types);
    });
  }
  // Reference modes need one asset, not one of every optional asset type. Prefer an image so
  // the preview can match the image-reference rate without fabricating measured video duration.
  if (["reference", "reference-to-video", "r2v", "reference_image"].includes(gm || task) &&
      !Object.values(inputs).some((items) => items.length)) {
    const preferred = ports.find((port) => (Array.isArray(port.type) ? port.type : [port.type]).includes("image"))
      ?? ports.find((port) => (Array.isArray(port.type) ? port.type : [port.type]).some((type) => type === "video" || type === "audio"));
    if (preferred) {
      const types = Array.isArray(preferred.type) ? preferred.type : [preferred.type];
      inputs[preferred.id] = [mediaFor(types)];
    }
  }
  const first = (...ids: string[]) => ids.flatMap((id) => inputs[id] ?? [])[0];
  const many = (...ids: string[]) => ids.flatMap((id) => inputs[id] ?? []);
  const images = (...ids: string[]) => ids.flatMap((id) => (inputs[id] ?? []).filter((u) => u.endsWith(".png")));
  const videos = (...ids: string[]) => ids.flatMap((id) => (inputs[id] ?? []).filter((u) => u.endsWith(".mp4")));
  const audios = (...ids: string[]) => ids.flatMap((id) => (inputs[id] ?? []).filter((u) => u.endsWith(".wav")));

  // Common image inputs used by the shared video/image endpoints.
  const image = first("image", "firstFrame", "first_frame", "startFrame", "refImage", "product", "face");
  const refImages = images("refImages", "images", "refImage", "firstFrame", "first_frame");
  const refVideos = videos("refVideos", "video", "refVideo", "clip", "editVideo", "startVideo");
  const refAudios = audios("refAudios", "audioIn", "refAudio", "audio", "sepAudio", "samples");

  if (def.endpoint === "/v1/userWan25/start") {
    if (def.id === "wan-2.7") body.model = "wan2.7-i2v";
    if (image) body.image_url = image;
    if (first("lastFrame")) body.last_frame_url = first("lastFrame");
    if (first("clip")) body.first_clip_url = first("clip");
    if (first("editVideo")) body.edit_video_url = first("editVideo");
    if (String(p.task_type) === "reference_image") {
      body.reference_media = [
        ...images("refImages").map((url) => ({ type: "reference_image", url })),
        ...videos("refVideos").map((url, index) => ({ type: "reference_video", url, duration: options?.inputVideoDurations?.[index] })),
      ];
    }
  }
  if (def.endpoint === "/v1/userWan30/start") {
    const mode = String(p.mode ?? "");
    const media: any[] = [];
    if (mode === "first-frame" || mode === "first-last-frames") media.push({ type: "first_frame", url: first("firstFrame") });
    if (mode === "first-last-frames") media.push({ type: "last_frame", url: first("lastFrame") });
    if (mode === "reference") {
      images("refImages").forEach((url) => media.push({ type: "reference_image", url }));
      videos("refVideos").forEach((url, index) => media.push({ type: "reference_video", url, duration: options?.inputVideoDurations?.[index] }));
      audios("refAudios").forEach((url) => media.push({ type: "reference_audio", url }));
    }
    body.input = { prompt: p.prompt ?? "", media };
    body.parameters = { resolution: p.resolution, duration: p.duration, audio: !!p.audio };
  }
  if (def.endpoint === "/v1/happyWanVideo/start") {
    body.model = "happy-wan";
    body.input = { prompt: p.prompt ?? "", media: [
      ...images("refImages").map((url) => ({ type: "reference_image", url })),
      ...videos("refVideos").map((url, index) => ({ type: "reference_video", url, duration: options?.inputVideoDurations?.[index] })),
      ...audios("refAudios").map((url) => ({ type: "reference_audio", url })),
    ] };
    body.parameters = {
      resolution: p.resolution,
      duration: p.duration,
      reference_task_type: p.mode === "video-edit" ? "edit" : p.mode === "video-extend" ? "extend" : "reference",
    };
  }
  if (def.endpoint === "/v1/userHappyhorseVideo/start") {
    if (image) body.image_url = image;
    body.mode = p.mode ?? "t2v";
    if (options?.inputVideoSeconds !== undefined) body.input_video_seconds = options.inputVideoSeconds;
  }
  if (def.endpoint === "/v1/seedance2Video/start") {
    body.reference_urls = refImages;
    body.video_urls = refVideos;
    body.audio_urls = refAudios;
    if (options?.inputVideoSeconds !== undefined) body.input_video_duration = options.inputVideoSeconds;
    if (image && ["image-to-video", "first-last-frames"].includes(gm)) body.image_url = image;
  }
  if (def.endpoint === "/v1/klingVideo/start") {
    if (def.id === "kling-4.5") body.version = "4.5-preview";
    else if (def.id === "kling-4.0") body.version = p.version;
    else if (def.id === "kling-2.6" || def.id === "kling-3.0") body.version = def.id.slice("kling-".length);
    if (image) body.image_url = image;
    if (first("endImage", "lastFrame")) body.end_image_url = first("endImage", "lastFrame");
    if (refVideos.length) body.video_url = refVideos[0];
    if (def.id === "kling-4.0" && p.mode !== "text-to-video") {
      body.keyframes = [{ type: "first_frame", url: image ?? CATALOG_IMAGE }];
    }
  }
  if (def.endpoint === "/v1/klingOmni/start") body.image_list = images("images");
  if (def.endpoint === "/v1/userImage2Video/start") {
    if (image) body.image_url = image;
    if (p.gmode === "reference-to-video") {
      body.generation_params = { reference_assets: [
        ...refImages.map((url) => ({ type: "image", url })),
        ...refVideos.map((url) => ({ type: "video", url })),
        ...refAudios.map((url) => ({ type: "audio", url })),
      ] };
    }
  }
  if (def.endpoint === "/v1/pixverseV7Video/start") {
    body.reference_image_urls = refImages;
    body.reference_video_urls = refVideos;
    body.reference_audio_urls = refAudios;
  }
  if (def.endpoint === "/v1/userWan26R2V/start") {
    body.reference_urls = many("references");
    const imageRefs = images("references");
    const videoRefs = videos("references");
    // The synthetic lookup deliberately chooses image references only: they have zero
    // billable input duration and let the catalogue card show the valid output-second rate.
    if (!videoRefs.length && imageRefs.length) body.reference_durations = imageRefs.map(() => 0);
    else if (videoRefs.length && options?.inputVideoDurations?.length === videoRefs.length) body.reference_durations = options.inputVideoDurations;
  }
  if (def.endpoint === "/v1/userUpscale/start") {
    const sourceKinds = options?.referenceInputKinds?.source ?? [];
    body.source_kind = sourceKinds.includes("video") ? "video" : "image";
  }
  if (def.endpoint === "/v1/userText2Image/start" && def.id === "seedream") {
    // The registry build() injects this discriminator, but the catalogue estimator starts
    // from UI params only. Mirror the real request field so exact Seedream price keys resolve.
    body.model_type = "seedream";
  }
  if (def.endpoint === "/v1/userText2Image/start" || def.endpoint === "/v1/userGptImage/start" ||
      def.endpoint === "/v1/userNanoBanana/start" || def.endpoint === "/v1/userQwen2Image/start" ||
      def.endpoint === "/v1/userFlux2/start" || def.endpoint === "/v1/userKlingImage/start" ||
      def.endpoint === "/v1/userWan27Image/start") {
    body.input_images = images("images");
  }
  if (def.endpoint === "/v1/userKlingImage/start") body.n = Number(p.n ?? 1);
  if (def.endpoint === "/v1/productAvatar/start") body.image_urls = many("product", "person");
  if (def.endpoint === "/v1/userPhotobook/start") body.total_count = Number(p.total_count ?? 4);
  if (def.endpoint === "/v1/userVoice/training") body.model = p.model ?? "a2e";
  if (def.endpoint === "/v1/suno/start") body.input = { ...(body.input ?? {}), audio_urls: audios("audio") };

  return body;
}

/** Find the lowest published price among valid selectable configurations of a model. */
export function estimateLowestModelUsd(def: ModelDef, table?: PriceTable | null): UsdCatalogEstimate | null {
  let candidates: Params[] = [defaultParams(def)];
  for (const field of def.fields) {
    const next: Params[] = [];
    for (const params of candidates) {
      if (field.show && !field.show(params)) {
        next.push(params);
        continue;
      }
      if (field.type === "select") {
        let options: any[] = [];
        try { options = typeof field.options === "function" ? field.options(params) : (field.options ?? []); }
        catch { options = []; }
        if (options.length) options.forEach((option) => next.push({ ...params, [field.key]: option.value }));
        else next.push(params);
      } else if (field.type === "slider" || field.type === "number") {
        let min: any = field.min;
        try { if (typeof min === "function") min = min(params); } catch { min = undefined; }
        next.push(min !== undefined ? { ...params, [field.key]: min } : params);
      } else if (field.type === "toggle") {
        next.push({ ...params, [field.key]: false }, { ...params, [field.key]: true });
      } else next.push(params);
    }
    candidates = (next.length ? next : candidates).slice(0, 2048);
  }

  return candidates
    .map((params) => estimateModelUsd(def, normalizeParams(def, params), table, { allowUnitRateOnly: true }))
    .filter((quote): quote is NonNullable<typeof quote> => quote !== null)
    .sort((a, b) => {
      // Video cards display a published unit rate, so compare rates rather than total cost
      // at potentially different minimum durations.
      if (a.unit === "per_second" && b.unit === "per_second" && a.unitUsd !== b.unitUsd) return a.unitUsd - b.unitUsd;
      return a.totalUsd - b.totalUsd;
    })[0] ?? null;
}

/**
 * Synchronously compute a live USD catalog estimate from the cached Cheap.dev price table
 * (or an explicit table supplied by tests / MCP / server callers). Never invents fallback prices.
 */
export function estimateModelUsd(
  def: ModelDef,
  params: Params,
  table?: PriceTable | null,
  options?: UsdEstimateOptions,
): UsdCatalogEstimate | null {
  const t = table ?? readCachedPrices();
  if (!t?.usdPrices || !t?.units) return null;
  const body = synthCatalogBody(def, params, options);
  return estimateFromUsdCatalog(t.usdPrices, t.units, def, body, t.multipliers, options);
}

/** Return alternative models grouped into direct swaps vs cross-mode remaps, with live USD deltas. */
export function compatibleModels(
  node: FlowNode,
  edges: Edge[],
  currentQuoteUsd?: number | null,
  table?: PriceTable | null,
  catalog: ModelDef[] = MODELS,
): SwitchCandidate[] {
  const fromDef = getDef(node.data.modelId);
  if (!fromDef) return [];
  const fromParams = normalizeParams(fromDef, node.data.params);
  const baseline = currentQuoteUsd ?? estimateModelUsd(fromDef, fromParams, table)?.totalUsd ?? null;

  const out: SwitchCandidate[] = [];
  for (const def of catalog) {
    if (def.id === fromDef.id || def.kind !== fromDef.kind) continue;
    const nextParams = transferParams(fromDef, fromParams, def);
    const edgePlan = planEdgeRemap(edges, node.id, fromDef, fromParams, def, nextParams);
    const group: "direct" | "remap" = edgePlan.remap.length === 0 && edgePlan.drop.length === 0 ? "direct" : "remap";
    const estimate = estimateModelUsd(def, nextParams, table);
    const deltaUsd = baseline != null && estimate != null ? Number((estimate.totalUsd - baseline).toFixed(4)) : null;
    out.push({ def, group, defaultParams: nextParams, edgePlan, estimate, deltaUsd });
  }

  return out.sort((a, b) => {
    if (a.group !== b.group) return a.group === "direct" ? -1 : 1;
    const au = a.estimate?.totalUsd ?? Infinity;
    const bu = b.estimate?.totalUsd ?? Infinity;
    if (au !== bu) return au - bu;
    return a.def.name.localeCompare(b.def.name);
  });
}
