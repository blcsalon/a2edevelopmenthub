import * as THREE from "three";
import {
  AssetDef, D, V3, box, cyl, def, editorOnly, grp, mat, rbox, sph, tube, torus, disc, glow, checkerTex, woodTex, mesh, spin, cone, cap,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Shot-camera plumbing                                                */
/* ------------------------------------------------------------------ */
export interface ShotInfo {
  camera: THREE.PerspectiveCamera;
  focal: number;
  fstop: number;
  focus: number;
  head?: THREE.Object3D;
  hide: THREE.Object3D;
  frustum: THREE.LineSegments;
}

export function attachShot(
  root: THREE.Group,
  o: { mount: THREE.Object3D; pos: V3; hide: THREE.Object3D; head?: THREE.Object3D; focal?: number }
) {
  const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 3000);
  camera.position.set(...o.pos);
  o.mount.add(camera);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(22 * 3), 3));
  const frustum = editorOnly(
    new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.85 }))
  );
  frustum.userData.frustum = true;
  frustum.frustumCulled = false;
  camera.add(frustum);
  const info: ShotInfo = { camera, focal: o.focal ?? 35, fstop: 2.8, focus: 4, head: o.head, hide: o.hide, frustum };
  root.userData.shot = info;
  if (o.head) root.userData.head = o.head;
  applyShot(root, 16 / 9, 24.89);
}

export function applyShot(root: THREE.Object3D, aspect: number, sensorW: number) {
  const s = root.userData.shot as ShotInfo | undefined;
  if (!s) return;
  const sensorH = sensorW / aspect;
  s.camera.aspect = aspect;
  s.camera.fov = 2 * Math.atan(sensorH / 2 / s.focal) * (180 / Math.PI);
  s.camera.near = 0.05;
  s.camera.far = 3000;
  s.camera.updateProjectionMatrix();
  const len = THREE.MathUtils.clamp(s.focus, 1.5, 12);
  const hh = Math.tan((s.camera.fov * D) / 2) * len;
  const hw = hh * aspect;
  const c: V3[] = [[-hw, hh, -len], [hw, hh, -len], [hw, -hh, -len], [-hw, -hh, -len]];
  const pts: V3[] = [];
  for (const p of c) pts.push([0, 0, 0], p);
  for (let i = 0; i < 4; i++) pts.push(c[i], c[(i + 1) % 4]);
  pts.push([-hw * 0.3, hh, -len], [0, hh * 1.25, -len], [0, hh * 1.25, -len], [hw * 0.3, hh, -len], [hw * 0.3, hh, -len], [-hw * 0.3, hh, -len]);
  const attr = s.frustum.geometry.attributes.position as THREE.BufferAttribute;
  pts.forEach((p, i) => attr.setXYZ(i, ...p));
  attr.needsUpdate = true;
  s.frustum.geometry.computeBoundingSphere();
}

/* ------------------------------------------------------------------ */
/* Camera body                                                         */
/* ------------------------------------------------------------------ */
const dark = () => mat(0x23262b, { rough: 0.45, metal: 0.3 });
const blk = () => mat(0x0d0e10, { rough: 0.7 });
const steel = () => mat(0x9aa0a8, { rough: 0.3, metal: 0.9 });

export function cineBody(scale = 1): THREE.Group {
  const d = dark(), b = blk(), s = steel();
  const g = grp();
  g.add(rbox(0.2, 0.17, 0.32, 0.02, d, [0, 0, 0.02]));
  g.add(rbox(0.15, 0.03, 0.22, 0.01, b, [0, 0.1, 0.03]));
  g.add(rbox(0.03, 0.03, 0.22, 0.012, b, [0, 0.2, 0.02]));
  g.add(box(0.02, 0.1, 0.02, b, [0, 0.14, -0.06]));
  g.add(box(0.02, 0.1, 0.02, b, [0, 0.14, 0.1]));
  g.add(rbox(0.06, 0.08, 0.17, 0.015, b, [-0.15, 0.06, 0.03]));
  g.add(cyl(0.032, 0.036, 0.04, b, [-0.15, 0.06, 0.14], [90 * D, 0, 0], 14));
  g.add(box(0.05, 0.015, 0.015, s, [-0.11, 0.06, -0.02]));
  g.add(rbox(0.17, 0.13, 0.08, 0.015, b, [0, -0.01, 0.24]));
  g.add(box(0.1, 0.03, 0.01, mat(0xd9a84a, { rough: 0.35, metal: 0.8 }), [0, 0.0, 0.285]));
  g.add(cyl(0.062, 0.062, 0.14, d, [0, 0, -0.23], [90 * D, 0, 0], 28));
  g.add(cyl(0.056, 0.056, 0.1, b, [0, 0, -0.33], [90 * D, 0, 0], 28));
  g.add(torus(0.064, 0.006, s, [0, 0, -0.28], [0, 0, 0], 8, 28));
  g.add(torus(0.058, 0.005, s, [0, 0, -0.35], [0, 0, 0], 8, 28));
  g.add(disc(0.05, mat(0x0a1020, { rough: 0.02, metal: 0.9 }), [0, 0, -0.382], [0, Math.PI, 0], 24));
  // matte box
  const mb = grp([], [0, 0, -0.46]);
  mb.add(box(0.24, 0.02, 0.12, b, [0, 0.09, 0]), box(0.24, 0.02, 0.12, b, [0, -0.09, 0]));
  mb.add(box(0.02, 0.2, 0.12, b, [0.11, 0, 0]), box(0.02, 0.2, 0.12, b, [-0.11, 0, 0]));
  mb.add(box(0.24, 0.005, 0.1, b, [0, 0.12, -0.05], [-0.25, 0, 0]));
  g.add(mb);
  g.add(tube([-0.04, -0.1, -0.05], [-0.04, -0.1, -0.4], 0.008, s), tube([0.04, -0.1, -0.05], [0.04, -0.1, -0.4], 0.008, s));
  g.add(box(0.14, 0.02, 0.08, d, [0, -0.095, 0.02]));
  g.scale.setScalar(scale);
  return g;
}

function floatPole(h: number) {
  const p = editorOnly(tube([0, 0.02, 0], [0, h - 0.1, 0], 0.004, mat(0xffb020, { rough: 0.8, opacity: 0.45 }), 5));
  const base = editorOnly(disc(0.12, mat(0xffb020, { rough: 0.8, opacity: 0.3, side: THREE.DoubleSide }), [0, 0.01, 0], [-90 * D, 0, 0], 24));
  return [p, base];
}

/* ------------------------------------------------------------------ */
/* Camera supports                                                     */
/* ------------------------------------------------------------------ */
function tripodCamera(): THREE.Group {
  const g = grp();
  const m = mat(0x1b1d21, { rough: 0.5, metal: 0.4 });
  const al = mat(0x7d838c, { rough: 0.35, metal: 0.85 });
  const top = 1.38;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const foot: V3 = [Math.sin(a) * 0.62, 0, Math.cos(a) * 0.62];
    g.add(tube(foot, [Math.sin(a) * 0.06, top - 0.1, Math.cos(a) * 0.06], 0.022, al, 8, 0.03));
    g.add(sph(0.03, m, foot, [1, 0.6, 1], 10));
    g.add(tube([foot[0] * 0.55, 0.45, foot[2] * 0.55], [0, 0.45, 0], 0.008, m, 6));
  }
  g.add(cyl(0.05, 0.06, 0.22, m, [0, top - 0.06, 0], undefined, 16));
  g.add(cyl(0.085, 0.085, 0.04, al, [0, top + 0.07, 0], undefined, 20));
  const head = grp([], [0, top + 0.1, 0]);
  head.add(cyl(0.05, 0.06, 0.07, m, [0, 0.03, 0], undefined, 16));
  head.add(tube([0, 0.03, 0.04], [0, -0.03, 0.55], 0.012, m, 8));
  head.add(cyl(0.016, 0.016, 0.12, mat(0x111111, { rough: 0.9 }), [0, -0.03, 0.58], [90 * D, 0, 0], 8));
  const cam = cineBody();
  cam.position.set(0, 0.17, 0.05);
  head.add(box(0.1, 0.02, 0.24, al, [0, 0.07, 0.03]));
  head.add(cam);
  g.add(head);
  attachShot(g, { mount: cam, pos: [0, 0, -0.2], hide: cam, head, focal: 35 });
  return g;
}

function shoulderCamera(): THREE.Group {
  const g = grp();
  const b = blk(), s = steel(), d = dark();
  const y = 1.5;
  const cam = cineBody();
  cam.position.set(0, y, 0);
  g.add(cam);
  g.add(rbox(0.1, 0.14, 0.2, 0.04, mat(0x2d3036, { rough: 0.95 }), [0, y - 0.1, 0.3]));
  g.add(rbox(0.28, 0.03, 0.12, 0.01, d, [0, y - 0.115, 0.04]));
  g.add(tube([-0.06, y - 0.1, 0.1], [-0.06, y - 0.1, 0.4], 0.009, s), tube([0.06, y - 0.1, 0.1], [0.06, y - 0.1, 0.4], 0.009, s));
  g.add(tube([-0.1, y - 0.1, -0.2], [-0.3, y - 0.2, -0.35], 0.014, b), tube([0.1, y - 0.1, -0.2], [0.3, y - 0.2, -0.35], 0.014, b));
  g.add(cyl(0.02, 0.02, 0.12, b, [-0.3, y - 0.2, -0.35], [0, 0, 90 * D], 8));
  g.add(rbox(0.1, 0.11, 0.04, 0.01, d, [0, y + 0.055, -0.5]));
  floatPole(y).forEach((o) => g.add(o));
  attachShot(g, { mount: cam, pos: [0, 0, -0.2], hide: cam, head: cam, focal: 35 });
  return g;
}

function trackStraight(len = 6, gauge = 0.7): THREE.Group {
  const g = grp();
  const rail = mat(0xb8bcc2, { rough: 0.25, metal: 0.95 });
  const tie = mat(0x5a4632, { rough: 0.8 });
  for (const s of [-1, 1]) g.add(box(0.05, 0.05, len, rail, [s * gauge / 2, 0.075, 0]));
  const n = Math.floor(len / 0.4);
  for (let i = 0; i <= n; i++) g.add(box(gauge + 0.25, 0.05, 0.1, tie, [0, 0.025, -len / 2 + 0.05 + i * ((len - 0.1) / n)]));
  return g;
}

function trackCurved(radius = 4, arc = 90 * D, gauge = 0.7): THREE.Group {
  const g = grp();
  const rail = mat(0xb8bcc2, { rough: 0.25, metal: 0.95 });
  const tie = mat(0x5a4632, { rough: 0.8 });
  for (const s of [-1, 1]) {
    const t = mesh(new THREE.TorusGeometry(radius + s * gauge / 2, 0.026, 8, 48, arc), rail, [0, 0.075, 0], [-90 * D, 0, 0]);
    g.add(t);
  }
  const n = Math.round((radius * arc) / 0.4);
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * arc;
    g.add(box(gauge + 0.25, 0.05, 0.1, tie, [Math.cos(a) * radius, 0.025, -Math.sin(a) * radius], [0, a, 0]));
  }
  g.position.set(-radius, 0, 0);
  const w = grp([g]);
  return w;
}

function dollyCamera(): THREE.Group {
  const g = trackStraight(7, 0.7);
  const base = mat(0x2f6fb5, { rough: 0.4, metal: 0.2, tint: true });
  const b = blk(), al = steel();
  const dolly = grp([], [0, 0.1, 0]);
  dolly.add(rbox(0.95, 0.12, 1.25, 0.03, base, [0, 0.14, 0]));
  for (const x of [-0.35, 0.35]) for (const z of [-0.5, 0.5]) dolly.add(cyl(0.1, 0.1, 0.07, b, [x, 0.04, z], [0, 0, 90 * D], 16));
  dolly.add(rbox(0.3, 0.35, 0.3, 0.03, b, [0, 0.38, 0.2]));
  dolly.add(cyl(0.05, 0.05, 0.8, al, [0, 0.9, 0.2], undefined, 12));
  dolly.add(box(0.9, 0.025, 0.04, b, [0, 0.55, 0.56]));
  const head = grp([], [0, 1.37, 0.2]);
  head.add(cyl(0.06, 0.07, 0.09, b, [0, 0.0, 0], undefined, 16));
  head.add(tube([0, 0.0, 0.05], [0, -0.05, 0.5], 0.012, b, 8));
  const cam = cineBody();
  cam.position.set(0, 0.17, 0.0);
  head.add(cam);
  dolly.add(head);
  g.add(dolly);
  attachShot(g, { mount: cam, pos: [0, 0, -0.2], hide: cam, head, focal: 35 });
  return g;
}

function jibCamera(): THREE.Group {
  const g = grp();
  const b = blk(), s = steel(), base = mat(0x3b3f46, { rough: 0.5, metal: 0.5 });
  const wt = mat(0x55595f, { rough: 0.7, metal: 0.5 });
  const pivotY = 1.45;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(tube([Math.sin(a) * 0.9, 0.05, Math.cos(a) * 0.9], [0, 0.7, 0], 0.035, base));
    g.add(cyl(0.08, 0.08, 0.06, b, [Math.sin(a) * 0.9, 0.05, Math.cos(a) * 0.9], [0, 0, 90 * D], 12));
  }
  g.add(cyl(0.09, 0.11, pivotY - 0.5, s, [0, (pivotY + 0.5) / 2 - 0.1, 0], undefined, 16));
  g.add(box(0.3, 0.2, 0.2, base, [0, pivotY, 0]));
  const arm = grp([], [0, pivotY, 0], [8 * D, 0, 0]);
  arm.add(tube([0, 0, 1.5], [0, 0, -3.6], 0.04, s, 10));
  arm.add(box(0.1, 0.08, 4.8, base, [0, 0.0, -0.9]));
  for (let i = 0; i < 6; i++) arm.add(cyl(0.16, 0.16, 0.06, wt, [0, 0, 1.15 + i * 0.07], [90 * D, 0, 0], 20));
  const head = grp([], [0, -0.08, -3.55], [-8 * D, 0, 0]);
  head.add(box(0.1, 0.35, 0.06, base, [0, -0.15, 0.0]));
  head.add(box(0.28, 0.04, 0.2, base, [0, -0.33, 0.0]));
  const cam = cineBody(0.9);
  cam.position.set(0, -0.12, 0);
  head.add(cam);
  arm.add(head);
  g.add(arm);
  attachShot(g, { mount: cam, pos: [0, 0, -0.18], hide: cam, head, focal: 28 });
  return g;
}

function droneCamera(): THREE.Group {
  const g = grp();
  const body = mat(0x2c2f35, { rough: 0.4, metal: 0.3 });
  const acc = mat(0xe85d2a, { rough: 0.5 });
  const y = 3;
  const d = grp([], [0, y, 0]);
  d.add(rbox(0.28, 0.1, 0.34, 0.04, body));
  d.add(rbox(0.2, 0.04, 0.2, 0.02, acc, [0, 0.07, 0]));
  const props: THREE.Object3D[] = [];
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    d.add(tube([x * 0.05, 0, z * 0.05], [x * 0.28, 0.02, z * 0.28], 0.015, body));
    d.add(cyl(0.035, 0.035, 0.06, acc, [x * 0.28, 0.04, z * 0.28], undefined, 12));
    const p = grp([], [x * 0.28, 0.085, z * 0.28]);
    p.add(box(0.34, 0.006, 0.03, mat(0x111111, { rough: 0.5 })));
    p.add(box(0.03, 0.006, 0.34, mat(0x111111, { rough: 0.5, opacity: 0.4 })));
    d.add(p);
    props.push(p);
    d.add(tube([x * 0.2, -0.04, z * 0.2], [x * 0.26, -0.2, z * 0.26], 0.008, body));
  }
  const head = grp([], [0, -0.09, -0.14]);
  head.add(sph(0.045, body, [0, -0.03, 0], undefined, 14));
  const cam = rbox(0.06, 0.05, 0.07, 0.01, mat(0x0d0e10, { rough: 0.4 }), [0, -0.04, -0.02]);
  head.add(cam);
  head.add(disc(0.014, mat(0x0a1020, { rough: 0.05, metal: 0.9 }), [0, -0.04, -0.056], [0, Math.PI, 0], 12));
  d.add(head);
  g.add(d);
  floatPole(y).forEach((o) => g.add(o));
  g.userData.tick = (t: number) => props.forEach((p, i) => (p.rotation.y = t * 90 * (i % 2 ? 1 : -1)));
  attachShot(g, { mount: head, pos: [0, -0.04, -0.07], hide: d, head, focal: 24 });
  return g;
}

function virtualCamera(): THREE.Group {
  const g = grp();
  const body = mat(0xffb020, { rough: 0.5, metal: 0.2, tint: true });
  const b = blk();
  const y = 1.6;
  const cam = grp([], [0, y, 0]);
  cam.add(rbox(0.16, 0.14, 0.26, 0.03, body, [0, 0, 0.05]));
  cam.add(cyl(0.05, 0.065, 0.16, b, [0, 0, -0.14], [90 * D, 0, 0], 20));
  cam.add(cyl(0.12, 0.12, 0.02, b, [0, 0.14, 0.1], [90 * D, 0, 0], 20));
  cam.add(cyl(0.12, 0.12, 0.02, b, [0, 0.14, -0.04], [90 * D, 0, 0], 20));
  cam.add(box(0.015, 0.1, 0.015, b, [0, 0.08, 0.05]));
  g.add(cam);
  floatPole(y).forEach((o) => g.add(o));
  attachShot(g, { mount: cam, pos: [0, 0, -0.2], hide: cam, head: cam, focal: 35 });
  return g;
}

function sliderCamera(): THREE.Group {
  const g = grp();
  const s = steel(), b = blk();
  g.add(box(0.12, 0.06, 1.4, mat(0x2a2d33, { rough: 0.4, metal: 0.6 }), [0, 0.78, 0]));
  g.add(tube([-0.04, 0.82, -0.7], [-0.04, 0.82, 0.7], 0.012, s), tube([0.04, 0.82, -0.7], [0.04, 0.82, 0.7], 0.012, s));
  for (const z of [-0.55, 0.55]) {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
      g.add(tube([Math.sin(a) * 0.45, 0, z + Math.cos(a) * 0.45], [0, 0.75, z], 0.016, b, 6));
    }
  }
  g.add(rbox(0.16, 0.05, 0.2, 0.01, b, [0, 0.87, -0.2]));
  const head = grp([], [0, 0.9, -0.2]);
  const cam = cineBody(0.8);
  cam.position.set(0, 0.14, 0);
  head.add(cam);
  g.add(head);
  attachShot(g, { mount: cam, pos: [0, 0, -0.2], hide: cam, head, focal: 50 });
  return g;
}

/* ------------------------------------------------------------------ */
/* Film-set equipment                                                  */
/* ------------------------------------------------------------------ */
function monitorCart(): THREE.Group {
  const g = grp();
  const b = blk(), al = steel(), d = dark();
  g.add(rbox(0.8, 0.05, 0.6, 0.01, d, [0, 0.55, 0]));
  g.add(rbox(0.8, 0.04, 0.6, 0.01, d, [0, 0.15, 0]));
  for (const x of [-0.37, 0.37]) for (const z of [-0.27, 0.27]) {
    g.add(cyl(0.012, 0.012, 0.55, al, [x, 0.3, z], undefined, 8));
    g.add(cyl(0.06, 0.06, 0.04, b, [x, 0.06, z], [0, 0, 90 * D], 12));
  }
  g.add(tube([0, 0.58, -0.25], [0, 1.45, -0.25], 0.018, al));
  const scr = grp([], [0, 1.5, -0.2], [-8 * D, 0, 0]);
  scr.add(rbox(0.68, 0.42, 0.04, 0.012, b));
  scr.add(box(0.63, 0.37, 0.005, mat(0x0a1e30, { rough: 0.1, emissive: 0x13486e, ei: 0.8 }), [0, 0, 0.022]));
  g.add(scr);
  g.add(rbox(0.3, 0.1, 0.25, 0.01, mat(0x3a3f46, { rough: 0.5, metal: 0.5 }), [0.1, 0.63, 0.05]));
  return g;
}

function directorsChair(): THREE.Group {
  const g = grp();
  const wood = mat(0x2a2623, { rough: 0.6 });
  const canvas = mat(0x1a1a1c, { rough: 0.95, tint: true });
  for (const x of [-0.25, 0.25]) {
    g.add(tube([x, 0, -0.2], [x, 0.9, 0.22], 0.016, wood, 8));
    g.add(tube([x, 0, 0.22], [x, 0.9, -0.2], 0.016, wood, 8));
    g.add(tube([x, 0.62, 0.2], [x, 0.62, -0.18], 0.014, wood, 8));
    g.add(tube([x, 0.62, 0.24], [x, 1.1, 0.24], 0.018, wood, 8));
    g.add(tube([x * 1.1, 0.68, -0.2], [x * 1.1, 0.68, 0.24], 0.02, wood, 8));
  }
  g.add(box(0.5, 0.025, 0.42, canvas, [0, 0.62, 0.01]));
  g.add(box(0.5, 0.2, 0.025, canvas, [0, 0.95, 0.24]));
  g.add(box(0.5, 0.03, 0.04, mat(0xe8e8e8, { rough: 0.8 }), [0, 1.08, 0.24]));
  return g;
}

function clapperboard(): THREE.Group {
  const g = grp();
  const b = blk();
  const stripe = checkerTex("#f2f2f2", "#0b0b0b", 8);
  const st = stripe.clone();
  st.repeat.set(1, 0.25);
  st.needsUpdate = true;
  const white = mat(0xffffff, { rough: 0.9 });
  const root = grp([], [0, 0.45, 0], [0, 0, 0]);
  root.add(box(0.3, 0.2, 0.012, b, [0, 0, 0]));
  root.add(box(0.28, 0.002, 0.002, white, [0, 0.03, 0.007]));
  for (const y of [-0.01, -0.05, -0.09]) root.add(box(0.28, 0.002, 0.002, white, [0, y, 0.007]));
  root.add(box(0.3, 0.035, 0.012, mat(0xffffff, { rough: 0.7, map: st }), [0, 0.12, 0]));
  const stick = grp([], [-0.15, 0.1, 0.01], [0, 0, 14 * D]);
  stick.add(box(0.3, 0.035, 0.012, mat(0xffffff, { rough: 0.7, map: st }), [0.15, 0.0175, 0]));
  root.add(stick);
  g.add(root);
  g.add(box(0.5, 0.02, 0.35, mat(0x4a4f57, { rough: 0.6 }), [0, 0.01, 0]));
  root.position.y = 0.12;
  root.rotation.x = -75 * D;
  root.position.z = 0.0;
  g.add(sph(0.01, b, [0, 0.02, 0]));
  return g;
}

function boomMic(): THREE.Group {
  const g = grp();
  const b = blk(), s = steel();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(tube([Math.sin(a) * 0.55, 0.02, Math.cos(a) * 0.55], [0, 1.5, 0], 0.014, s, 6));
  }
  g.add(cyl(0.03, 0.03, 0.15, b, [0, 1.52, 0], undefined, 10));
  const pole = grp([], [0, 1.58, 0], [-18 * D, 0, 0]);
  pole.add(tube([0, 0, 0.8], [0, 0, -2.4], 0.012, mat(0x2b2f36, { rough: 0.4, metal: 0.6 }), 8));
  pole.add(cap(0.045, 0.2, mat(0x6e6a64, { rough: 1.0 }), [0, 0, -2.5], [90 * D, 0, 0]));
  g.add(pole);
  g.add(cyl(0.12, 0.12, 0.03, b, [0, 0.015, 0], undefined, 16));
  return g;
}

export const cameraAssets: AssetDef[] = [
  def("camera", "cam-tripod", "Cine Camera · Tripod", "Shot camera on a fluid-head tripod. Pan with rotation, tilt from the inspector.", tripodCamera, ["shot", "camera", "tripod", "arri"]),
  def("camera", "cam-shoulder", "Cine Camera · Shoulder Rig", "Handheld shoulder-mounted camera rig at eye level.", shoulderCamera, ["shot", "handheld", "documentary"]),
  def("camera", "cam-dolly", "Cine Camera · Dolly + Track", "Dolly with riser column and 7 m of straight track.", dollyCamera, ["shot", "dolly", "track", "move"]),
  def("camera", "cam-jib", "Cine Camera · Jib Arm", "Counter-weighted jib with remote head, ~2.1 m lens height.", jibCamera, ["shot", "crane", "jib", "move"]),
  def("camera", "cam-drone", "Cine Camera · Drone", "Quadcopter with gimbal camera hovering at 3 m.", droneCamera, ["shot", "aerial", "uav"]),
  def("camera", "cam-slider", "Cine Camera · Slider", "Table slider on two stands for subtle lateral parallax.", sliderCamera, ["shot", "slider", "macro"]),
  def("camera", "cam-virtual", "Virtual Camera", "Lightweight camera icon at 1.6 m — fastest way to add a shot angle.", virtualCamera, ["shot", "marker", "angle"]),
  def("camera", "track-straight", "Dolly Track · 6 m", "Straight dolly track with sleepers.", () => trackStraight(6), ["grip", "rails"]),
  def("camera", "track-curve", "Dolly Track · Curve 90°", "Quarter-circle dolly track, 4 m radius.", () => trackCurved(4, 90 * D), ["grip", "rails", "arc"]),
  def("camera", "monitor-cart", "Video Village Cart", "Director's monitor cart with 24\" screen and recorder.", monitorCart, ["video village", "monitor"]),
  def("camera", "directors-chair", "Director's Chair", "Classic canvas folding chair.", directorsChair, ["set", "furniture"]),
  def("camera", "clapper", "Clapperboard", "Slate with striped clapstick on a ground plate.", clapperboard, ["slate", "sync"]),
  def("camera", "boom-mic", "Boom Mic Stand", "Floor stand with 3 m boom pole and furry windshield mic.", boomMic, ["sound", "audio"]),
];

void spin;
void cone;
void glow;
void woodTex;
