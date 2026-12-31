import * as THREE from "three";

const _bb = new THREE.Box3();

/** Compute world-space bounds while ignoring hidden and helper objects. */
export function computeBounds(root: THREE.Object3D, out: THREE.Box3) {
  out.makeEmpty();
  root.updateWorldMatrix(true, true);
  const walk = (o: THREE.Object3D) => {
    if (!o.visible || o.userData.noBounds) return;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh && mesh.geometry && !(mesh as any).isSprite) {
      if (mesh instanceof THREE.InstancedMesh) {
        if (!mesh.boundingBox) mesh.computeBoundingBox();
        if (mesh.boundingBox) out.union(_bb.copy(mesh.boundingBox).applyMatrix4(mesh.matrixWorld));
        o.children.forEach(walk);
        return;
      }
      if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
      if (mesh.geometry.boundingBox && mesh.geometry.boundingBox.min.x < Infinity) {
        _bb.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
        out.union(_bb);
      }
    }
    o.children.forEach(walk);
  };
  walk(root);
  return out;
}
