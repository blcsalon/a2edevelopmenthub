import * as THREE from "three";
import { makeSampled, type Sampled } from "../anim";

/** id -> root Object3D of each scene object */
export const objectRegistry = new Map<string, THREE.Object3D>();
/** id -> currently sampled (animated) state */
export const liveMap = new Map<string, Sampled>();
/** editor-only helper groups (hidden in camera views / PiP / captures) */
export const helperRegistry = new Set<THREE.Object3D>();

export function getLive(id: string): Sampled {
  let s = liveMap.get(id);
  if (!s) {
    s = makeSampled();
    liveMap.set(id, s);
  }
  return s;
}

/** Spawn point + view API populated by the viewport */
export const viewApi = {
  focusSelected: () => {},
  resetView: () => {},
};

export const renderApi = {
  queue: [] as { cameraId: string | null; width: number; time?: number; resolve: (url: string | null) => void }[],
  capture(cameraId: string | null, width = 480, time?: number): Promise<string | null> {
    return new Promise((resolve) => {
      renderApi.queue.push({ cameraId, width, time, resolve });
    });
  },
};
