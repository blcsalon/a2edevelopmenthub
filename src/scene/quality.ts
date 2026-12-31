import * as THREE from "three";

const blooms = new WeakMap<THREE.Scene, Set<THREE.InstancedMesh>>();
const distant = new THREE.IcosahedronGeometry(1, 0);

export function registerBlooms(scene: THREE.Scene, mesh: THREE.InstancedMesh) {
  const models = blooms.get(scene) ?? new Set<THREE.InstancedMesh>();
  models.add(mesh);
  blooms.set(scene, models);
  return () => { models.delete(mesh); };
}

// Swap only for a preview pass. GLB clones, thumbnails and export renders
// always see the original mesh. Every flower keeps its transform and color.
export function renderPreview(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera, economical: boolean) {
  const models = economical ? blooms.get(scene) : undefined;
  if (!models?.size || !(camera instanceof THREE.PerspectiveCamera)) return gl.render(scene, camera);
  const restore = new Map<THREE.InstancedMesh, THREE.BufferGeometry>();
  for (const mesh of models) {
    const distance = camera.position.distanceTo(mesh.getWorldPosition(new THREE.Vector3()));
    if (distance < 10) continue;
    restore.set(mesh, mesh.geometry);
    mesh.geometry = distant;
  }
  try {
    gl.render(scene, camera);
  } finally {
    for (const [mesh, geometry] of restore) mesh.geometry = geometry;
  }
}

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
