import * as THREE from "three";
import { GLTFExporter } from "three/examples/jsm/exporters/GLTFExporter.js";
import { objectRegistry } from "./live";

/**
 * Packs every placed object into a single binary glTF (.glb).
 * Editor-only helpers (frustums, gizmos, guides) are stripped so only the set goes out.
 */
export function exportGlb(sceneName: string): Promise<Blob> {
  const root = new THREE.Group();
  root.name = sceneName;
  objectRegistry.forEach((obj) => {
    const copy = obj.clone(true);
    const strip: THREE.Object3D[] = [];
    copy.traverse((n) => {
      if (n.userData?.editorOnly || n.userData?.helper) strip.push(n);
    });
    strip.forEach((n) => n.removeFromParent());
    root.add(copy);
  });
  return new Promise((resolve, reject) => {
    new GLTFExporter().parse(
      root,
      (out) => resolve(new Blob([out as ArrayBuffer], { type: "model/gltf-binary" })),
      (err) => reject(err),
      { binary: true }
    );
  });
}
