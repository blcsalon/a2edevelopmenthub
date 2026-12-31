import * as THREE from "three";
import type { Keyframe, SceneObj, Vec3 } from "./types";
import { smooth } from "./utils/math";

export interface Sampled {
  position: THREE.Vector3;
  quaternion: THREE.Quaternion;
  scale: THREE.Vector3;
  params: Record<string, number>;
}

export function makeSampled(): Sampled {
  return {
    position: new THREE.Vector3(),
    quaternion: new THREE.Quaternion(),
    scale: new THREE.Vector3(1, 1, 1),
    params: {},
  };
}

const _e = new THREE.Euler();
const _qa = new THREE.Quaternion();
const _qb = new THREE.Quaternion();
const _va = new THREE.Vector3();
const _vb = new THREE.Vector3();

function quatFromRot(r: Vec3, out: THREE.Quaternion) {
  _e.set(r[0], r[1], r[2], "XYZ");
  return out.setFromEuler(_e);
}

function cr(p0: number, p1: number, p2: number, p3: number, u: number) {
  const u2 = u * u;
  const u3 = u2 * u;
  return 0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u2 + (-p0 + 3 * p1 - 3 * p2 + p3) * u3);
}

export function sortKeys(keys: Keyframe[]) {
  return [...keys].sort((a, b) => a.t - b.t);
}

/** Sample an object's transform + animatable params at time t. */
export function sampleObject(o: SceneObj, t: number, out: Sampled): Sampled {
  const keys = o.keys;
  const n = keys.length;
  // params baseline
  const params = out.params;
  for (const k in params) delete params[k];

  if (n === 0) {
    out.position.set(o.position[0], o.position[1], o.position[2]);
    quatFromRot(o.rotation, out.quaternion);
    out.scale.set(o.scale[0], o.scale[1], o.scale[2]);
    return out;
  }

  let i = 0;
  if (t <= keys[0].t) {
    return applyKey(keys[0], out);
  }
  if (t >= keys[n - 1].t) {
    return applyKey(keys[n - 1], out);
  }
  while (i < n - 2 && keys[i + 1].t <= t) i++;
  const k0 = keys[i];
  const k1 = keys[i + 1];
  const span = Math.max(1e-6, k1.t - k0.t);
  let u = (t - k0.t) / span;

  if (k0.interp === "step") {
    return applyKey(k0, out);
  }
  const lu = u;
  if (k0.interp === "ease") u = smooth(u);

  if (k0.interp === "spline") {
    const kp = keys[Math.max(0, i - 1)];
    const kn = keys[Math.min(n - 1, i + 2)];
    out.position.set(
      cr(kp.pos[0], k0.pos[0], k1.pos[0], kn.pos[0], lu),
      cr(kp.pos[1], k0.pos[1], k1.pos[1], kn.pos[1], lu),
      cr(kp.pos[2], k0.pos[2], k1.pos[2], kn.pos[2], lu)
    );
    out.scale.set(
      THREE.MathUtils.lerp(k0.scl[0], k1.scl[0], lu),
      THREE.MathUtils.lerp(k0.scl[1], k1.scl[1], lu),
      THREE.MathUtils.lerp(k0.scl[2], k1.scl[2], lu)
    );
  } else {
    out.position.set(
      THREE.MathUtils.lerp(k0.pos[0], k1.pos[0], u),
      THREE.MathUtils.lerp(k0.pos[1], k1.pos[1], u),
      THREE.MathUtils.lerp(k0.pos[2], k1.pos[2], u)
    );
    out.scale.set(
      THREE.MathUtils.lerp(k0.scl[0], k1.scl[0], u),
      THREE.MathUtils.lerp(k0.scl[1], k1.scl[1], u),
      THREE.MathUtils.lerp(k0.scl[2], k1.scl[2], u)
    );
  }
  quatFromRot(k0.rot, _qa);
  quatFromRot(k1.rot, _qb);
  out.quaternion.copy(_qa).slerp(_qb, k0.interp === "spline" ? lu : u);
  for (const key in k0.p) {
    const a = k0.p[key];
    const b = k1.p[key] ?? a;
    params[key] = a + (b - a) * (k0.interp === "spline" ? lu : u);
  }
  return out;
}

function applyKey(k: Keyframe, out: Sampled) {
  out.position.set(k.pos[0], k.pos[1], k.pos[2]);
  quatFromRot(k.rot, out.quaternion);
  out.scale.set(k.scl[0], k.scl[1], k.scl[2]);
  for (const key in k.p) out.params[key] = k.p[key];
  return out;
}

/** Estimated linear speed (m/s) at time t, for UI */
export function speedAt(o: SceneObj, t: number) {
  if (o.keys.length < 2) return 0;
  const a = makeSampled();
  const b = makeSampled();
  sampleObject(o, t, a);
  sampleObject(o, t + 0.05, b);
  _va.copy(a.position);
  _vb.copy(b.position);
  return _va.distanceTo(_vb) / 0.05;
}
