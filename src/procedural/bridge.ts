import type { AssetDef as ProcAssetDef, CategoryId } from "./kit";
import { ASSETS, ASSET_MAP as PROC_MAP_RAW } from "./registry";
import { POSE_NAMES } from "./assets/characters";
import type { AssetDef, Category } from "../types";

/** Prefix that keeps procedural asset ids apart from the hand-built catalog. */
export const PROC_PREFIX = "p:";
export const PROC_MODEL = "proc";

const CATEGORY_MAP: Record<CategoryId, { cat: Category; icon: string }> = {
  characters: { cat: "Characters", icon: "🧍" },
  camera: { cat: "Cameras", icon: "🎥" },
  lighting: { cat: "Lights", icon: "💡" },
  sets: { cat: "Set", icon: "🧱" },
  props: { cat: "Props", icon: "📦" },
  vehicles: { cat: "Vehicles", icon: "🚗" },
  environment: { cat: "Exterior", icon: "🌳" },
  scifi: { cat: "FX", icon: "🛸" },
  markers: { cat: "Grip & Stage", icon: "📐" },
};

/** Procedural builders, keyed by their un-prefixed id. */
export const PROC_MAP = new Map<string, ProcAssetDef>(PROC_MAP_RAW as Map<string, ProcAssetDef>);

/** Catalog entries for every procedural asset, shaped like the hand-built ones. */
export const PROCEDURAL_CATALOG: AssetDef[] = ASSETS.map((a) => {
  const m = CATEGORY_MAP[a.category];
  return {
    id: PROC_PREFIX + a.id,
    model: PROC_MODEL,
    name: a.name,
    category: m.cat,
    icon: m.icon,
    tags: ["procedural", ...a.tags],
    desc: a.desc,
  };
});

export const POSE_OPTIONS = POSE_NAMES.map((n) => ({ value: n, label: n }));
