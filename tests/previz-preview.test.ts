import { expect, it } from "vitest";
import * as THREE from "three";
import { PreviewBatches, primitiveShapes } from "../src/scene/previewBatches";
import { adaptiveProfile, presets, renderPreview, slowWindow } from "../src/scene/quality";

it("holds the current tier between thresholds and restores idle quality", () => {
  expect(slowWindow(true, 2)).toBe(true);
  expect(slowWindow(false, 2)).toBe(false);
  expect(slowWindow(false, 3)).toBe(true);
  expect(slowWindow(true, 1)).toBe(false);
  expect(adaptiveProfile(false, true, true)).toBe(presets.Performance);
  expect(adaptiveProfile(true, false, true)).toBe(presets.Balanced);
});

it("restores the source graph on renderer errors and leaves full quality untouched", () => {
  const batches = new PreviewBatches();
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera();
  const mat = new THREE.MeshStandardMaterial();
  const sources = Array.from({ length: 5 }, (_, i) => {
    const geo = new THREE.BoxGeometry(i + 1, 2, 3);
    primitiveShapes.add(geo);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.x = i;
    scene.add(mesh);
    return mesh;
  });
  sources[4].visible = false;
  const gl = { render() {
    const batch = scene.children[5] as THREE.InstancedMesh;
    expect(batch.count).toBe(4);
    const m = new THREE.Matrix4();
    batch.getMatrixAt(3, m);
    expect(m.elements[0]).toBe(4);
    expect(m.elements[12]).toBe(3);
    throw new Error("interrupted");
  } } as unknown as THREE.WebGLRenderer;
  expect(() => renderPreview(gl, scene, cam, true, batches)).toThrow("interrupted");
  expect(scene.matrixWorldAutoUpdate).toBe(true);
  gl.render = () => {
    expect(scene.children).toEqual(sources);
    expect(sources.map(m => m.visible)).toEqual([true, true, true, true, false]);
  };
  renderPreview(gl, scene, cam, false, batches);
  batches.dispose();
});
