import * as THREE from "three";
import type { ViewMode } from "../types";

export const persp = new THREE.PerspectiveCamera(45, 1.6, 0.05, 1600);
persp.position.set(10, 6.5, 12);

export const shotCam = new THREE.PerspectiveCamera(40, 1.6, 0.05, 2500);

function ortho(pos: [number, number, number], up: [number, number, number]) {
  const c = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.1, 600);
  c.position.set(...pos);
  c.up.set(...up);
  c.zoom = 32;
  c.lookAt(0, 0, 0);
  return c;
}
export const orthoCams = {
  top: ortho([0, 120, 0.0001], [0, 0, -1]),
  front: ortho([0, 3, 120], [0, 1, 0]),
  side: ortho([120, 3, 0], [0, 1, 0]),
};

export const viewTargets: Record<Exclude<ViewMode, "camera">, THREE.Vector3> = {
  persp: new THREE.Vector3(0, 1, 0),
  top: new THREE.Vector3(0, 0, 0),
  front: new THREE.Vector3(0, 3, 0),
  side: new THREE.Vector3(0, 3, 0),
};

export function cameraForView(view: ViewMode): THREE.Camera {
  if (view === "camera") return shotCam;
  if (view === "persp") return persp;
  return orthoCams[view];
}
