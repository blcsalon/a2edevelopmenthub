import { useLayoutEffect } from "react";
import * as THREE from "three";

type Resource = THREE.BufferGeometry | THREE.Material | THREE.Texture;
type Entry = { value: Resource; users: number };
const pool = new Map<string, Entry>();
const idle = new Set<string>();
const shared = new WeakSet<Resource>();
const owners = new WeakMap<Resource, number>();

// Fiber disposes JSX children, but not buffers passed as geometry props or
// textures attached to materials. Record them before React detaches children.
export function retainModelResources(root: THREE.Object3D) {
  const scanned = new Set<THREE.Material>();
  const owned = new Set<Resource>();
  const add = (r: Resource) => { if (!shared.has(r)) owned.add(r); };
  root.traverse(node => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry && !("__r3f" in mesh.geometry) && !("isSprite" in node)) add(mesh.geometry);
    if (!mesh.material) return;
    for (const mat of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
      // Shared furniture and foliage can reference one material hundreds of times.
      if (scanned.has(mat)) continue;
      scanned.add(mat);
      if (!("__r3f" in mat)) add(mat);
      for (const value of Object.values(mat)) {
        if (value instanceof THREE.Texture && !value.isRenderTargetTexture) add(value);
      }
    }
  });
  for (const r of owned) owners.set(r, (owners.get(r) ?? 0) + 1);
  return () => {
    for (const r of owned) {
      const count = (owners.get(r) ?? 1) - 1;
      if (count) owners.set(r, count);
      else {
        owners.delete(r);
        queueMicrotask(() => { if (!owners.has(r)) r.dispose(); });
      }
    }
  };
}

// Only immutable resources belong here. Bound the warm cache separately from
// mounted resources so that large scenes never evict a visible mesh.
function resource(key: string, make: () => Resource) {
  let entry = pool.get(key);
  if (!entry) {
    entry = { value: make(), users: 0 };
    shared.add(entry.value);
    pool.set(key, entry);
    idle.add(key);
  }
  return entry;
}

let trimQueued = false;
function trim() {
  trimQueued = false;
  while (idle.size > 256) {
    const key = idle.values().next().value!;
    idle.delete(key);
    const entry = pool.get(key);
    if (entry && !entry.users) {
      entry.value.dispose();
      pool.delete(key);
    }
  }
}

export function useShared<T extends Resource>(key: string, make: () => T): T {
  const entry = resource(key, make);
  useLayoutEffect(() => {
    entry.users++;
    if (pool.get(key) === entry) idle.delete(key);
    return () => {
      if (--entry.users) return;
      if (pool.get(key) !== entry) {
        entry.value.dispose();
        return;
      }
      idle.add(key);
      // React unmounts the old tree before layout effects acquire the next
      // tree. Evicting inside cleanup can orphan the incoming GPU buffers.
      if (!trimQueued) {
        trimQueued = true;
        queueMicrotask(trim);
      }
    };
  }, [key, entry]);
  return entry.value as T;
}
