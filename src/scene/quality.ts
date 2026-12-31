import type * as THREE from "three";

export const presets = {
  Performance: { dpr: 0.7, shadow: 512, interval: 6 },
  Balanced: { dpr: 1, shadow: 1024, interval: 3 },
  High: { dpr: 1.5, shadow: 2048, interval: 1 },
  Ultra: { dpr: 2, shadow: 4096, interval: 1 },
};
export type Quality = "Auto" | keyof typeof presets;

// Shadow render targets are allocated lazily. A resize must release the old
// target first. Only the studio sun changes size, preserving practical lights.
export function sizeSun(scene: THREE.Scene, resolution: number) {
  const sun = scene.getObjectByName("studio-sun") as THREE.DirectionalLight | undefined;
  if (!sun?.isDirectionalLight || sun.shadow.mapSize.width === resolution) return;
  sun.shadow.map?.dispose();
  sun.shadow.map = null;
  sun.shadow.mapSize.set(resolution, resolution);
  sun.shadow.needsUpdate = true;
}
