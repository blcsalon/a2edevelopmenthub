import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type V3 = [number, number, number];
export const D = Math.PI / 180;

export type CategoryId =
  | "characters"
  | "camera"
  | "lighting"
  | "sets"
  | "props"
  | "vehicles"
  | "environment"
  | "scifi"
  | "markers";

export interface AssetDef {
  id: string;
  name: string;
  category: CategoryId;
  desc: string;
  tags: string[];
  build: () => THREE.Group;
}

export const def = (
  category: CategoryId,
  id: string,
  name: string,
  desc: string,
  build: () => THREE.Group,
  tags: string[] = []
): AssetDef => ({ id, name, category, desc, build, tags });

/* ------------------------------------------------------------------ */
/* Materials                                                           */
/* ------------------------------------------------------------------ */
export interface MatOpts {
  rough?: number;
  metal?: number;
  emissive?: THREE.ColorRepresentation;
  ei?: number;
  opacity?: number;
  side?: THREE.Side;
  flat?: boolean;
  tint?: boolean;
  map?: THREE.Texture | null;
  wire?: boolean;
  depthWrite?: boolean;
}

export function mat(color: THREE.ColorRepresentation, o: MatOpts = {}): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.6,
    metalness: o.metal ?? 0,
    flatShading: o.flat ?? false,
    side: o.side ?? THREE.FrontSide,
    wireframe: o.wire ?? false,
  });
  if (o.map) m.map = o.map;
  if (o.emissive !== undefined) {
    m.emissive = new THREE.Color(o.emissive);
    m.emissiveIntensity = o.ei ?? 1;
  }
  if (o.opacity !== undefined && o.opacity < 1) {
    m.transparent = true;
    m.opacity = o.opacity;
    if (o.depthWrite === false) m.depthWrite = false;
  }
  if (o.tint) m.userData.tint = true;
  return m;
}

export const glass = (color: THREE.ColorRepresentation = 0x0c1118, opacity = 0.75) =>
  mat(color, { rough: 0.05, metal: 0.6, opacity });

export const glow = (color: THREE.ColorRepresentation, ei = 2) =>
  mat(color, { rough: 0.4, emissive: color, ei });

/* ------------------------------------------------------------------ */
/* Mesh builders                                                       */
/* ------------------------------------------------------------------ */
type M = THREE.Material;
type Sc = number | V3;

export function mesh(g: THREE.BufferGeometry, m: M, p?: V3, r?: V3, s?: Sc): THREE.Mesh {
  const o = new THREE.Mesh(g, m);
  if (p) o.position.set(...p);
  if (r) o.rotation.set(...r);
  if (s !== undefined) {
    if (typeof s === "number") o.scale.setScalar(s);
    else o.scale.set(...s);
  }
  return o;
}
export const box = (w: number, h: number, d: number, m: M, p?: V3, r?: V3) =>
  mesh(new THREE.BoxGeometry(w, h, d), m, p, r);
export const rbox = (w: number, h: number, d: number, rad: number, m: M, p?: V3, r?: V3) =>
  mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(rad, w / 2.01, h / 2.01, d / 2.01)), m, p, r);
export const cyl = (rt: number, rb: number, h: number, m: M, p?: V3, r?: V3, seg = 24) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, p, r);
export const sph = (rad: number, m: M, p?: V3, s?: Sc, seg = 24) =>
  mesh(new THREE.SphereGeometry(rad, seg, Math.max(8, seg * 0.66 | 0)), m, p, undefined, s);
export const cone = (rad: number, h: number, m: M, p?: V3, r?: V3, seg = 24) =>
  mesh(new THREE.ConeGeometry(rad, h, seg), m, p, r);
export const torus = (R: number, rr: number, m: M, p?: V3, r?: V3, seg = 14, tseg = 48) =>
  mesh(new THREE.TorusGeometry(R, rr, seg, tseg), m, p, r);
export const cap = (rad: number, len: number, m: M, p?: V3, r?: V3) =>
  mesh(new THREE.CapsuleGeometry(rad, len, 6, 14), m, p, r);
export const plane = (w: number, h: number, m: M, p?: V3, r?: V3) =>
  mesh(new THREE.PlaneGeometry(w, h), m, p, r);
export const disc = (rad: number, m: M, p?: V3, r?: V3, seg = 32) =>
  mesh(new THREE.CircleGeometry(rad, seg), m, p, r);
export const ico = (rad: number, detail: number, m: M, p?: V3, s?: Sc) =>
  mesh(new THREE.IcosahedronGeometry(rad, detail), m, p, undefined, s);

export function lathe(pts: [number, number][], m: M, p?: V3, seg = 32, r?: V3): THREE.Mesh {
  return mesh(new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg), m, p, r);
}

/** Cylinder between two points (optionally tapered: r at a, r2 at b). */
export function tube(a: V3, b: V3, r: number, m: M, seg = 8, r2?: number): THREE.Mesh {
  const A = new THREE.Vector3(...a);
  const B = new THREE.Vector3(...b);
  const len = A.distanceTo(B);
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r2 ?? r, r, Math.max(len, 1e-4), seg), m);
  o.position.copy(A).add(B).multiplyScalar(0.5);
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize());
  return o;
}

export function extrude(shape: THREE.Shape, depth: number, m: M, bevel = 0, p?: V3, r?: V3): THREE.Mesh {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelSize: bevel,
    bevelThickness: bevel,
    bevelSegments: 2,
    curveSegments: 12,
  });
  g.translate(0, 0, -depth / 2);
  return mesh(g, m, p, r);
}

export function polyShape(pts: [number, number][]): THREE.Shape {
  const s = new THREE.Shape();
  pts.forEach(([x, y], i) => (i === 0 ? s.moveTo(x, y) : s.lineTo(x, y)));
  s.closePath();
  return s;
}

export function grp(children: THREE.Object3D[] = [], p?: V3, r?: V3, name?: string): THREE.Group {
  const g = new THREE.Group();
  if (name) g.name = name;
  if (p) g.position.set(...p);
  if (r) g.rotation.set(...r);
  children.forEach((c) => g.add(c));
  return g;
}

/** Editor-only helpers live on layer 1: visible to the editor camera, never to shot cameras. */
export function editorOnly<T extends THREE.Object3D>(o: T): T {
  o.userData.editorOnly = true;
  o.traverse((c) => c.layers.set(1));
  return o;
}

/* ------------------------------------------------------------------ */
/* Deterministic noise                                                 */
/* ------------------------------------------------------------------ */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash3(x: number, y: number, z: number, seed = 0) {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + seed * 19.19) * 43758.5453;
  return s - Math.floor(s);
}

/** Displaced icosahedron – chunky rock */
export function rockGeo(radius: number, seed = 1, detail = 1, squash = 0.8): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(radius, detail);
  const pos = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const k = 0.72 + hash3(Math.round(v.x * 50), Math.round(v.y * 50), Math.round(v.z * 50), seed) * 0.5;
    v.multiplyScalar(k);
    v.y *= squash;
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}

/* ------------------------------------------------------------------ */
/* Canvas textures (cached)                                            */
/* ------------------------------------------------------------------ */
const texCache = new Map<string, THREE.Texture>();

function canvasTex(key: string, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, srgb = true) {
  const hit = texCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, t);
  return t;
}

export function noiseTex(base = "#808080", amount = 40, key = "noise", size = 256) {
  return canvasTex(`${key}-${base}-${amount}`, size, size, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, size, size);
    const r = rng(7);
    const img = c.getImageData(0, 0, size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (r() - 0.5) * amount;
      img.data[i] += n;
      img.data[i + 1] += n;
      img.data[i + 2] += n;
    }
    c.putImageData(img, 0, 0);
  });
}

export function woodTex(base = "#9b6b3f") {
  return canvasTex(`wood-${base}`, 256, 256, (c) => {
    c.fillStyle = base;
    c.fillRect(0, 0, 256, 256);
    const r = rng(11);
    for (let i = 0; i < 90; i++) {
      c.strokeStyle = `rgba(0,0,0,${0.03 + r() * 0.08})`;
      c.lineWidth = 0.5 + r() * 2;
      c.beginPath();
      const y = r() * 256;
      c.moveTo(0, y);
      c.bezierCurveTo(80, y + (r() - 0.5) * 12, 170, y + (r() - 0.5) * 12, 256, y + (r() - 0.5) * 8);
      c.stroke();
    }
  });
}

export function brickTex(base = "#9a4d3a") {
  return canvasTex(`brick-${base}`, 256, 256, (c) => {
    c.fillStyle = "#6f6a64";
    c.fillRect(0, 0, 256, 256);
    const r = rng(5);
    const bw = 64,
      bh = 32;
    for (let row = 0; row < 8; row++) {
      for (let col = -1; col < 5; col++) {
        const x = col * bw + (row % 2 ? bw / 2 : 0);
        const shade = (r() - 0.5) * 40;
        c.fillStyle = shade > 0 ? `rgb(${154 + shade},${77 + shade * 0.5},${58 + shade * 0.4})` : `rgb(${154 + shade},${77 + shade * 0.6},${58 + shade * 0.5})`;
        c.fillRect(x + 2, row * bh + 2, bw - 4, bh - 4);
      }
    }
    c.globalAlpha = 0.0;
    void base;
  });
}

export function windowTex(cols: number, rows: number, seed = 3, litChance = 0.35, emissive = false) {
  return canvasTex(`win-${cols}-${rows}-${seed}-${litChance}-${emissive}`, 32 * cols, 32 * rows, (c) => {
    const w = 32 * cols,
      h = 32 * rows;
    c.fillStyle = emissive ? "#000" : "#8e98a3";
    c.fillRect(0, 0, w, h);
    const r = rng(seed);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const lit = r() < litChance;
        if (emissive) c.fillStyle = lit ? (r() > 0.5 ? "#ffd98a" : "#fff1c8") : "#000";
        else c.fillStyle = lit ? "#e8d9a8" : `rgb(${30 + r() * 22},${44 + r() * 24},${62 + r() * 28})`;
        c.fillRect(x * 32 + 6, y * 32 + 7, 20, 18);
      }
    }
  });
}

export function checkerTex(a = "#ffffff", b = "#222222", n = 8) {
  return canvasTex(`chk-${a}-${b}-${n}`, 256, 256, (c) => {
    const s = 256 / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        c.fillStyle = (x + y) % 2 ? a : b;
        c.fillRect(x * s, y * s, s, s);
      }
  });
}

export function repeat(t: THREE.Texture, x: number, y: number) {
  const c = t.clone();
  c.needsUpdate = true;
  c.repeat.set(x, y);
  c.wrapS = c.wrapT = THREE.RepeatWrapping;
  return c;
}

/** Spinner: userData.tick implementation helper. */
export function spin(g: THREE.Group, target: THREE.Object3D, axis: "x" | "y" | "z", speed: number) {
  const prev = g.userData.tick as ((t: number) => void) | undefined;
  g.userData.tick = (t: number) => {
    prev?.(t);
    target.rotation[axis] = t * speed;
  };
}

export function countTris(o: THREE.Object3D): number {
  let n = 0;
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && !c.userData.editorOnly) {
      const g = m.geometry;
      n += g.index ? g.index.count / 3 : g.attributes.position.count / 3;
    }
  });
  return Math.round(n);
}

/** Bounding box that ignores editor-only helpers (beams, frustums, poles). */
export function bounds(root: THREE.Object3D): THREE.Box3 {
  root.updateMatrixWorld(true);
  const out = new THREE.Box3();
  const tmp = new THREE.Box3();
  const skip = (o: THREE.Object3D) => {
    let p: THREE.Object3D | null = o;
    while (p) {
      if (p.userData.editorOnly) return true;
      if (p === root) break;
      p = p.parent;
    }
    return false;
  };
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.geometry || skip(o)) return;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    tmp.copy(m.geometry.boundingBox!).applyMatrix4(m.matrixWorld);
    out.union(tmp);
  });
  if (out.isEmpty()) out.set(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, 1, 0.5));
  return out;
}
