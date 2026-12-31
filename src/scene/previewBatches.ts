import * as THREE from "three";

// Collect only immutable primitive geometry from the studio helpers. Never
// replace scene objects in the editor, raycaster, file or export graph.
export const primitiveShapes = new WeakSet<THREE.BufferGeometry>();

type Group = { sources: THREE.Mesh[]; batch?: THREE.InstancedMesh };
export class PreviewBatches {
  private groups = new Map<string, Group>();
  private box = new THREE.BoxGeometry();
  private sphere = new THREE.SphereGeometry(1, 10, 8);
  private rod = new THREE.CylinderGeometry(1, 1, 1, 10);
  private scale = new THREE.Vector3();
  private matrix = new THREE.Matrix4();
  private point = new THREE.Vector3();

  dispose() {
    for (const group of this.groups.values()) group.batch?.dispose();
    this.groups.clear();
    this.box.dispose();
    this.sphere.dispose();
    this.rod.dispose();
  }

  render(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const auto = scene.matrixWorldAutoUpdate;
    if (auto) scene.updateMatrixWorld();
    // The studio scene root is identity. Keep custom scene transforms intact.
    if (!scene.matrixWorld.equals(new THREE.Matrix4())) return gl.render(scene, camera);
    const eye = camera.getWorldPosition(this.point);
    const focal = camera instanceof THREE.PerspectiveCamera ? camera.projectionMatrix.elements[5] : 0;
    scene.traverseVisible(node => {
      const mesh = node as THREE.Mesh;
      if (!mesh.isMesh || mesh.children.length || !primitiveShapes.has(mesh.geometry) ||
          mesh.layers.mask !== 1 || mesh.renderOrder || mesh.matrixWorld.determinant() <= 0) return;
      const mat = mesh.material;
      if (Array.isArray(mat) || mat.transparent || !mat.visible) return;
      const geo = mesh.geometry;
      let type = geo.id;
      if (geo instanceof THREE.BoxGeometry) type = this.box.id;
      else if (focal && (geo instanceof THREE.SphereGeometry || geo instanceof THREE.CylinderGeometry)) {
        const p = geo.parameters;
        const radius = "radius" in p ? p.radius : p.radiusTop;
        const size = radius * mesh.matrixWorld.getMaxScaleOnAxis() * focal;
        // Only simplify sub-2% screen radii, accounting for telephoto lenses.
        if (size * 50 < this.scale.setFromMatrixPosition(mesh.matrixWorld).distanceTo(eye)) {
          if ("radius" in p && p.widthSegments > 10) type = this.sphere.id;
          else if ("radiusTop" in p && p.radiusTop === p.radiusBottom && p.radialSegments > 10) type = this.rod.id;
        }
      }
      const key = [type, mat.id, +mesh.castShadow, +mesh.receiveShadow].join("/");
      let group = this.groups.get(key);
      if (!group) {
        group = { sources: [] };
        this.groups.set(key, group);
      }
      group.sources.push(mesh);
    });
    scene.matrixWorldAutoUpdate = false;
    try {
      for (const [key, group] of this.groups) {
        const list = group.sources;
        if (!list.length) {
          group.batch?.dispose();
          this.groups.delete(key);
          continue;
        }
        if (list.length < 4) continue;
        const first = list[0];
        const id = parseInt(key, 10);
        const geo = id === this.box.id ? this.box : id === this.sphere.id ? this.sphere :
          id === this.rod.id ? this.rod : first.geometry;
        if (!group.batch || group.batch.instanceMatrix.count < list.length) {
          group.batch?.dispose();
          const batch = new THREE.InstancedMesh(geo, first.material, THREE.MathUtils.ceilPowerOfTwo(list.length));
          batch.castShadow = first.castShadow;
          batch.receiveShadow = first.receiveShadow;
          batch.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          // Transforms can change every frame, including during playback.
          batch.frustumCulled = false;
          group.batch = batch;
        }
        const batch = group.batch;
        batch.count = list.length;
        for (let i = 0; i < list.length; i++) {
          const source = list[i];
          const shape = source.geometry;
          const m = this.matrix.copy(source.matrixWorld);
          if (geo === this.box && shape instanceof THREE.BoxGeometry) {
            const { width, height, depth } = shape.parameters;
            m.scale(this.scale.set(width, height, depth));
          } else if (geo === this.sphere && shape instanceof THREE.SphereGeometry) {
            m.scale(this.scale.setScalar(shape.parameters.radius));
          } else if (geo === this.rod && shape instanceof THREE.CylinderGeometry) {
            const { radiusTop, height } = shape.parameters;
            m.scale(this.scale.set(radiusTop, height, radiusTop));
          }
          batch.setMatrixAt(i, m);
          source.visible = false;
        }
        batch.instanceMatrix.needsUpdate = true;
        scene.add(batch);
      }
      gl.render(scene, camera);
    } finally {
      for (const { sources, batch } of this.groups.values()) {
        if (batch?.parent === scene) scene.remove(batch);
        for (const mesh of sources) mesh.visible = true;
        sources.length = 0;
      }
      scene.matrixWorldAutoUpdate = auto;
    }
  }
}
