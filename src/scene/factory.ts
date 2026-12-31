import type { SceneObj } from "../types";
import { MODEL_META, getAsset } from "../assets/meta";
import { uid } from "../utils/math";

export function createObject(assetId: string, overrides: Partial<SceneObj> = {}): SceneObj | null {
  const def = getAsset(assetId);
  if (!def) return null;
  const meta = MODEL_META[def.model];
  return {
    id: uid(),
    model: def.model,
    assetId,
    name: def.name,
    position: [0, def.y ?? 0, 0],
    rotation: [0, 0, 0],
    scale: def.scale ? [...def.scale] : [1, 1, 1],
    color: def.color ?? "#cccccc",
    visible: true,
    locked: false,
    params: { ...meta.defaults, ...(def.params ?? {}), ...(overrides.params ?? {}) },
    keys: [],
    ...overrides,
    ...(overrides.params ? { params: { ...meta.defaults, ...(def.params ?? {}), ...overrides.params } } : {}),
  };
}
