import * as THREE from "three";
import {
  AssetDef, D, V3, box, cap, cone, cyl, def, lathe, mat, mesh, rbox, rng, sph, tube, glow, disc,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Rig definition                                                      */
/* ------------------------------------------------------------------ */
export const JOINTS = [
  "hips", "spine", "chest", "neck", "head",
  "uArmL", "fArmL", "handL", "uArmR", "fArmR", "handR",
  "thighL", "shinL", "footL", "thighR", "shinR", "footR",
] as const;
export type JointName = (typeof JOINTS)[number];
export type PoseMap = Partial<Record<JointName, V3>>;
export interface PoseDef { y: number; z: number; j: PoseMap }
export type MotionKind = "none" | "walk" | "run" | "idle";

const NEUTRAL: PoseMap = {
  uArmL: [0, 0, 7], uArmR: [0, 0, -7], fArmL: [-6, 0, 0], fArmR: [-6, 0, 0],
};
const P = (j: PoseMap, y = 0, z = 0): PoseDef => ({ j: { ...NEUTRAL, ...j }, y, z });

export const POSES: Record<string, PoseDef> = {
  "Stand": P({}),
  "Relaxed": P({ hips: [0, 0, 3], spine: [0, 0, -3], thighR: [-10, 0, 0], shinR: [14, 0, 0], head: [0, 6, 0], thighL: [0, 0, -2] }),
  "T-Pose": P({ uArmL: [0, 0, 90], uArmR: [0, 0, -90], fArmL: [0, 0, 0], fArmR: [0, 0, 0] }),
  "A-Pose": P({ uArmL: [0, 0, 40], uArmR: [0, 0, -40], fArmL: [0, 0, 0], fArmR: [0, 0, 0] }),
  "Walk": P({
    thighL: [-26, 0, 0], shinL: [8, 0, 0], footL: [-10, 0, 0],
    thighR: [18, 0, 0], shinR: [30, 0, 0], footR: [22, 0, 0],
    uArmL: [24, 0, 6], uArmR: [-28, 0, -6], fArmL: [-14, 0, 0], fArmR: [-32, 0, 0],
    spine: [3, 0, 0], hips: [0, 4, 0], chest: [0, -7, 0],
  }, -0.01),
  "Run": P({
    thighL: [-68, 0, 0], shinL: [30, 0, 0], footL: [10, 0, 0],
    thighR: [26, 0, 0], shinR: [100, 0, 0], footR: [30, 0, 0],
    uArmL: [30, 0, 8], uArmR: [-60, 0, -8], fArmL: [-90, 0, 0], fArmR: [-95, 0, 0],
    spine: [12, 0, 0], chest: [6, -10, 0], hips: [0, 8, 0], head: [-10, 0, 0],
  }, -0.04),
  "Sprint": P({
    thighL: [-85, 0, 0], shinL: [50, 0, 0], footL: [20, 0, 0],
    thighR: [35, 0, 0], shinR: [115, 0, 0], footR: [40, 0, 0],
    uArmL: [50, 0, 6], uArmR: [-80, 0, -6], fArmL: [-95, 0, 0], fArmR: [-100, 0, 0],
    spine: [24, 0, 0], chest: [10, -12, 0], hips: [0, 10, 0], head: [-22, 0, 0],
  }, -0.08),
  "Sit": P({
    thighL: [-90, 0, 0], thighR: [-90, 0, 0], shinL: [90, 0, 0], shinR: [90, 0, 0],
    uArmL: [-12, 0, 8], uArmR: [-12, 0, -8], fArmL: [-70, 0, 0], fArmR: [-70, 0, 0],
  }, -0.43),
  "Sit · Lean": P({
    thighL: [-90, 0, 0], thighR: [-90, 0, 0], shinL: [80, 0, 0], shinR: [80, 0, 0], footL: [10, 0, 0], footR: [10, 0, 0],
    spine: [22, 0, 0], chest: [12, 0, 0], head: [-26, 0, 0],
    uArmL: [-40, 0, 6], uArmR: [-40, 0, -6], fArmL: [-60, 0, 0], fArmR: [-60, 0, 0],
  }, -0.43),
  "Crouch": P({
    thighL: [-110, 0, 0], thighR: [-110, 0, 0], shinL: [125, 0, 0], shinR: [125, 0, 0], footL: [-15, 0, 0], footR: [-15, 0, 0],
    spine: [30, 0, 0], chest: [10, 0, 0], head: [-35, 0, 0],
    uArmL: [-50, 0, 10], uArmR: [-50, 0, -10], fArmL: [-30, 0, 0], fArmR: [-30, 0, 0],
  }, -0.575, -0.2),
  "Kneel": P({
    thighL: [-90, 0, 0], shinL: [90, 0, 0], thighR: [4, 0, 0], shinR: [90, 0, 0], footR: [55, 0, 0],
    spine: [10, 0, 0], head: [-10, 0, 0],
    uArmL: [-40, 0, 6], fArmL: [-50, 0, 0], uArmR: [-10, 0, -8],
  }, -0.43),
  "Sneak": P({
    thighL: [-52, 0, 0], shinL: [68, 0, 0], footL: [-14, 0, 0], thighR: [10, 0, 0], shinR: [50, 0, 0], footR: [12, 0, 0],
    spine: [26, 0, 0], head: [-26, 0, 0],
    uArmL: [-30, 0, 12], uArmR: [-30, 0, -12], fArmL: [-50, 0, 0], fArmR: [-50, 0, 0],
  }, -0.28, -0.08),
  "Point": P({
    uArmR: [-88, 0, -6], fArmR: [0, 0, 0], handR: [0, 0, 0], head: [0, -14, 0], spine: [0, -8, 0],
    uArmL: [0, 0, 10], thighL: [-6, 0, 0], thighR: [6, 0, 0],
  }),
  "Wave": P({ uArmL: [0, 0, 150], fArmL: [0, 0, 30], head: [0, 10, 6], uArmR: [0, 0, -10] }),
  "Hands Up": P({ uArmL: [0, 0, 158], uArmR: [0, 0, -158], fArmL: [-8, 0, 0], fArmR: [-8, 0, 0], head: [-8, 0, 0] }),
  "Hands on Hips": P({
    uArmL: [10, 0, 30], uArmR: [10, 0, -30], fArmL: [-35, -10, -55], fArmR: [-35, 10, 55], head: [0, 8, 0],
    thighL: [0, 0, 4], thighR: [0, 0, -4],
  }),
  "Arms Crossed": P({
    uArmL: [-20, 0, 12], uArmR: [-20, 0, -12], fArmL: [-110, 30, 0], fArmR: [-110, -30, 0],
    thighL: [-3, 0, 2], thighR: [3, 0, -2],
  }),
  "Carry": P({
    uArmL: [-50, 0, 6], uArmR: [-50, 0, -6], fArmL: [-70, -20, 0], fArmR: [-70, 20, 0],
  }),
  "Guard": P({
    thighL: [-28, 0, 4], shinL: [38, 0, 0], thighR: [18, 0, -4], shinR: [32, 0, 0],
    spine: [10, 0, 0], head: [-6, 0, 0], hips: [0, -20, 0], chest: [0, 14, 0],
    uArmL: [-65, 0, 14], fArmL: [-110, 0, 0], uArmR: [-55, 0, -14], fArmR: [-120, 0, 0],
  }, -0.12),
  "Jump": P({
    thighL: [-50, 0, 3], shinL: [80, 0, 0], thighR: [-20, 0, -3], shinR: [60, 0, 0],
    uArmL: [0, 0, 135], uArmR: [0, 0, -135], head: [-14, 0, 0],
  }, 0.3),
  "Lying · Back": P({
    hips: [-90, 0, 0], uArmL: [0, 0, 14], uArmR: [0, 0, -14], head: [10, 0, 0],
  }, -0.84),
  "Lying · Prone": P({
    hips: [90, 0, 0], neck: [-60, 0, 0], head: [0, 60, 0],
    uArmL: [-165, 0, 20], uArmR: [-165, 0, -20], thighL: [0, 0, 6], thighR: [0, 0, -6],
  }, -0.84),
};
export const POSE_NAMES = Object.keys(POSES);

interface Resolved { j: Record<JointName, V3>; y: number; z: number }
function resolve(name: string): Resolved {
  const p = POSES[name] ?? POSES["Stand"];
  const j = {} as Record<JointName, V3>;
  for (const k of JOINTS) j[k] = p.j[k] ?? [0, 0, 0];
  return { j, y: p.y, z: p.z };
}

export interface Rig {
  current: string;
  setPose(name: string): void;
  blend(a: string, b: string, t: number): void;
  motion(kind: MotionKind, t: number): void;
}

function makeRig(joints: Record<JointName, THREE.Group>, baseY: number): Rig {
  const apply = (r: Resolved) => {
    for (const k of JOINTS) joints[k].rotation.set(r.j[k][0] * D, r.j[k][1] * D, r.j[k][2] * D);
    joints.hips.position.set(0, baseY + r.y, r.z);
  };
  const rig: Rig = {
    current: "Stand",
    setPose(name) {
      rig.current = name;
      apply(resolve(name));
    },
    blend(a, b, t) {
      const A = resolve(a), B = resolve(b);
      const out = { j: {} as Record<JointName, V3>, y: A.y + (B.y - A.y) * t, z: A.z + (B.z - A.z) * t };
      for (const k of JOINTS) {
        out.j[k] = [
          A.j[k][0] + (B.j[k][0] - A.j[k][0]) * t,
          A.j[k][1] + (B.j[k][1] - A.j[k][1]) * t,
          A.j[k][2] + (B.j[k][2] - A.j[k][2]) * t,
        ];
      }
      apply(out);
    },
    motion(kind, t) {
      if (kind === "none") return;
      const J = joints;
      const set = (k: JointName, x: number, y = 0, z = 0) => J[k].rotation.set(x * D, y * D, z * D);
      for (const k of JOINTS) J[k].rotation.set(0, 0, 0);
      if (kind === "idle") {
        const b = Math.sin(t * Math.PI * 0.8);
        set("spine", 1.5 * b);
        set("chest", 1 * b);
        set("head", -1 * b, 4 * Math.sin(t * 0.5));
        set("uArmL", 1.5 * b, 0, 7 + b);
        set("uArmR", 1.5 * b, 0, -7 - b);
        set("fArmL", -6);
        set("fArmR", -6);
        J.hips.position.set(0, baseY, 0);
        return;
      }
      const run = kind === "run";
      const ph = t * Math.PI * 2 * (run ? 1.45 : 0.95);
      const a = Math.sin(ph);
      const amp = run ? 60 : 28;
      const kn = run ? 95 : 38;
      set("thighL", -a * amp);
      set("thighR", a * amp);
      set("shinL", (run ? 18 : 6) + kn * Math.max(0, Math.cos(ph)));
      set("shinR", (run ? 18 : 6) + kn * Math.max(0, -Math.cos(ph)));
      set("footL", -a * (run ? 25 : 16) * 0.6);
      set("footR", a * (run ? 25 : 16) * 0.6);
      const arm = run ? 55 : 26;
      set("uArmL", a * arm, 0, 7);
      set("uArmR", -a * arm, 0, -7);
      set("fArmL", -(run ? 85 : 14) - 10 * (1 - a) * (run ? 1 : 0.5));
      set("fArmR", -(run ? 85 : 14) - 10 * (1 + a) * (run ? 1 : 0.5));
      set("spine", run ? 14 : 3, -a * (run ? 8 : 4));
      set("chest", run ? 6 : 0, a * (run ? 10 : 6));
      set("hips", 0, a * (run ? 7 : 4));
      set("head", run ? -12 : 0, 0);
      J.hips.position.set(0, baseY - (run ? 0.05 : 0.01) + (run ? 0.07 : 0.03) * Math.abs(Math.cos(ph)), 0);
    },
  };
  rig.setPose("Stand");
  return rig;
}

/* ------------------------------------------------------------------ */
/* Figure builder                                                      */
/* ------------------------------------------------------------------ */
type Style = "mannequin" | "dummy" | "android" | "droid" | "alien";
interface FigOpts {
  style: Style;
  height: number;
  sh?: number; hp?: number; th?: number; lk?: number; legK?: number; armK?: number; headK?: number;
  body: number; joint: number; accent: number;
}

function buildFigure(o: FigOpts): THREE.Group {
  const sh = o.sh ?? 0.2, hp = o.hp ?? 0.09, th = o.th ?? 0.2, lk = o.lk ?? 1;
  const legK = o.legK ?? 1, armK = o.armK ?? 1, headK = o.headK ?? 1;
  const boxy = o.style === "droid";
  const shiny = o.style === "android";
  const bodyM = mat(o.body, { rough: shiny ? 0.22 : boxy ? 0.4 : 0.55, metal: boxy ? 0.5 : shiny ? 0.15 : 0, tint: true });
  const jointM = mat(o.joint, { rough: 0.45, metal: boxy || shiny ? 0.5 : 0.05 });
  const accM = mat(o.accent, { rough: 0.4 });
  const glowM = glow(o.accent, 2.5);

  const seg = (len: number, r0: number, r1: number) => {
    const g = new THREE.Group();
    if (boxy) g.add(rbox(r0 * 2, len * 0.93, r0 * 1.9, 0.012, bodyM, [0, -len / 2, 0]));
    else g.add(cyl(r0, r1, len, bodyM, [0, -len / 2, 0], undefined, 18));
    g.add(sph(r0 * 1.04, jointM, [0, 0, 0], undefined, 16));
    return g;
  };

  const thigh = 0.42 * legK, shin = 0.42 * legK, uArm = 0.28 * armK, fArm = 0.26 * armK;
  const hipJoint = 0.07 + thigh + shin;
  const hipsY = hipJoint + 0.06;

  const J = {} as Record<JointName, THREE.Group>;
  const mk = (name: JointName, parent: THREE.Object3D, p: V3) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(...p);
    parent.add(g);
    J[name] = g;
    return g;
  };

  const inner = new THREE.Group();
  const hips = mk("hips", inner, [0, hipsY, 0]);
  hips.add(rbox(hp * 2 + 0.07, 0.17, th * 0.92, 0.05, bodyM));

  const spine = mk("spine", hips, [0, 0.07, 0]);
  const ww = (sh + hp) * 0.5 * 0.85;
  spine.add(mesh(new THREE.CylinderGeometry(ww, ww * 1.02, 0.22, 20), bodyM, [0, 0.1, 0], undefined, [1, 1, (th * 0.85) / (2 * ww)]));
  const chest = mk("chest", spine, [0, 0.2, 0]);
  chest.add(rbox(sh * 2 * 0.92, 0.31, th, boxy ? 0.03 : 0.09, bodyM, [0, 0.13, 0]));
  if (o.style === "android") chest.add(mesh(new THREE.CircleGeometry(0.035, 20), glowM, [0, 0.16, th / 2 + 0.002]));
  if (boxy) {
    for (let i = 0; i < 3; i++) chest.add(box(0.14, 0.012, 0.01, accM, [0, 0.07 + i * 0.04, th / 2 + 0.003]));
  }
  const neck = mk("neck", chest, [0, 0.28, 0]);
  neck.add(cyl(0.042 * lk, 0.05 * lk, 0.1, jointM, [0, 0.03, 0], undefined, 14));
  const head = mk("head", neck, [0, 0.08, 0]);

  const hr = 0.1 * headK;
  if (o.style === "mannequin") {
    head.add(sph(hr, bodyM, [0, hr * 1.02, 0], [0.88, 1.08, 1], 28));
    head.add(cone(hr * 0.16, hr * 0.35, jointM, [0, hr * 0.95, hr * 0.98], [90 * D, 0, 0], 10));
  } else if (o.style === "dummy") {
    head.add(sph(hr, bodyM, [0, hr * 1.02, 0], [0.9, 1.05, 1], 24));
    for (const s of [-1, 1]) head.add(disc(hr * 0.42, accM, [s * hr * 0.9, hr * 0.9, 0.0], [0, s * 90 * D, 0], 20));
    head.add(cone(hr * 0.13, hr * 0.28, accM, [0, hr * 0.9, hr * 0.97], [90 * D, 0, 0], 10));
  } else if (o.style === "android") {
    head.add(rbox(hr * 1.6, hr * 2.15, hr * 1.9, 0.05 * headK, bodyM, [0, hr * 1.0, 0]));
    head.add(rbox(hr * 1.45, hr * 0.5, 0.02, 0.01, mat(0x05080c, { rough: 0.1, metal: 0.7 }), [0, hr * 1.15, hr * 0.95]));
    head.add(box(hr * 1.1, hr * 0.12, 0.01, glowM, [0, hr * 1.15, hr * 0.965]));
    for (const s of [-1, 1]) head.add(cyl(hr * 0.3, hr * 0.3, 0.03, jointM, [s * hr * 0.85, hr, 0], [0, 0, 90 * D], 14));
  } else if (o.style === "droid") {
    head.add(rbox(hr * 1.8, hr * 1.6, hr * 1.7, 0.02, bodyM, [0, hr * 0.95, 0]));
    for (const s of [-1, 1]) head.add(box(hr * 0.4, hr * 0.28, 0.02, glowM, [s * hr * 0.42, hr * 1.05, hr * 0.86]));
    head.add(tube([0.05, hr * 1.7, 0], [0.06, hr * 2.5, 0], 0.006, jointM));
    head.add(sph(0.015, glowM, [0.06, hr * 2.5, 0]));
  } else {
    // alien
    head.add(sph(hr, bodyM, [0, hr * 1.25, 0.01], [0.95, 1.35, 1.0], 28));
    const eyeM = mat(0x020305, { rough: 0.05, metal: 0.8 });
    for (const s of [-1, 1]) {
      const e = sph(hr * 0.34, eyeM, [s * hr * 0.42, hr * 1.12, hr * 0.8], [1.0, 1.7, 0.4], 14);
      e.rotation.z = s * -0.45;
      head.add(e);
    }
  }

  // arms
  const shoulderY = 0.23;
  const mkArm = (side: "L" | "R", s: number) => {
    const u = mk(`uArm${side}` as JointName, chest, [s * sh, shoulderY, 0]);
    u.add(seg(uArm, 0.05 * lk, 0.042 * lk));
    const f = mk(`fArm${side}` as JointName, u, [0, -uArm, 0]);
    f.add(seg(fArm, 0.042 * lk, 0.033 * lk));
    const h = mk(`hand${side}` as JointName, f, [0, -fArm, 0]);
    if (boxy) h.add(rbox(0.07, 0.11, 0.05, 0.01, jointM, [0, -0.06, 0]));
    else h.add(sph(0.045, o.style === "android" ? jointM : bodyM, [0, -0.065, 0], [0.75, 1.35, 0.95], 14));
    h.add(sph(0.034 * lk, jointM, [0, 0, 0], undefined, 12));
  };
  mkArm("L", 1);
  mkArm("R", -1);

  // legs
  const mkLeg = (side: "L" | "R", s: number) => {
    const t = mk(`thigh${side}` as JointName, hips, [s * hp, -0.06, 0]);
    t.add(seg(thigh, 0.075 * lk, 0.056 * lk));
    const sh2 = mk(`shin${side}` as JointName, t, [0, -thigh, 0]);
    sh2.add(seg(shin, 0.056 * lk, 0.04 * lk));
    const f = mk(`foot${side}` as JointName, sh2, [0, -shin, 0]);
    f.add(rbox(0.095, 0.08, 0.27, 0.03, o.style === "dummy" ? accM : boxy ? jointM : bodyM, [0, -0.03, 0.065]));
    f.add(sph(0.04 * lk, jointM, [0, 0, 0], undefined, 12));
  };
  mkLeg("L", 1);
  mkLeg("R", -1);

  const out = new THREE.Group();
  inner.scale.setScalar(o.height / (hipsY + 0.86 * headK));
  out.add(inner);
  const rig = makeRig(J, hipsY);
  out.userData.rig = rig;
  out.userData.figure = true;
  return out;
}

/* ------------------------------------------------------------------ */
/* Pawn / crowd                                                        */
/* ------------------------------------------------------------------ */
function pawn(h: number, color: number, tint = false) {
  const m = mat(color, { rough: 0.6, tint });
  const k = h / 1.8;
  const g = new THREE.Group();
  g.add(lathe(
    [[0, 0], [0.24, 0], [0.26, 0.03], [0.2, 0.09], [0.13, 0.25], [0.11, 0.55], [0.17, 0.95], [0.19, 1.2], [0.16, 1.42], [0.07, 1.5], [0.07, 1.52]].map(
      ([x, y]) => [x * k, y * k] as [number, number]
    ),
    m, undefined, 24
  ));
  g.add(sph(0.12 * k, m, [0, 1.65 * k, 0], undefined, 18));
  return g;
}

function crowd(): THREE.Group {
  const g = new THREE.Group();
  const r = rng(21);
  const cols = [0xc9704a, 0x4a86c9, 0x8fb06a, 0xd1b45b, 0x9a7ac9, 0xcf6a8a, 0x6ab0b0, 0xaaaaaa];
  const pts: [number, number][] = [];
  let tries = 0;
  while (pts.length < 16 && tries++ < 500) {
    const x = (r() - 0.5) * 6, z = (r() - 0.5) * 6;
    if (pts.every(([a, b]) => Math.hypot(a - x, b - z) > 0.95)) pts.push([x, z]);
  }
  pts.forEach(([x, z], i) => {
    const p = pawn(1.55 + r() * 0.4, cols[i % cols.length]);
    p.position.set(x, 0, z);
    g.add(p);
  });
  return g;
}

/* ------------------------------------------------------------------ */
/* Quadrupeds                                                          */
/* ------------------------------------------------------------------ */
function quad(k: { len: number; h: number; neck: number; color: number; tail: number; snout: number; ear: number }) {
  const g = new THREE.Group();
  const m = mat(k.color, { rough: 0.8, tint: true });
  const dark = mat(0x1a1612, { rough: 0.6 });
  const bodyY = k.h * 0.62;
  g.add(cap(k.h * 0.19, k.len * 0.62, m, [0, bodyY, 0], [90 * D, 0, 0]));
  // neck + head
  const nz = k.len * 0.4;
  const hz = nz + k.neck * 0.7;
  const hy = bodyY + k.neck;
  g.add(tube([0, bodyY + k.h * 0.05, nz - 0.05], [0, hy - 0.02, hz - 0.05], k.h * 0.09, m, 12, k.h * 0.075));
  g.add(sph(k.h * 0.12, m, [0, hy, hz], [0.9, 1, 1.15], 16));
  g.add(box(k.h * 0.12, k.h * 0.1, k.snout, m, [0, hy - k.h * 0.04, hz + k.snout * 0.7]));
  g.add(sph(k.h * 0.03, dark, [0, hy - k.h * 0.015, hz + k.snout * 1.2], undefined, 8));
  for (const s of [-1, 1]) {
    g.add(cone(k.h * 0.045, k.ear, m, [s * k.h * 0.07, hy + k.h * 0.12, hz - 0.02], [-10 * D, 0, s * -12 * D], 8));
    g.add(sph(k.h * 0.016, dark, [s * k.h * 0.065, hy + k.h * 0.02, hz + k.h * 0.1], undefined, 6));
  }
  // legs
  for (const [lx, lz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]] as const) {
    const x = lx * k.h * 0.13, z = lz * k.len * 0.28;
    g.add(tube([x, bodyY - k.h * 0.05, z], [x, k.h * 0.06, z + lz * 0.02], k.h * 0.045, m, 8, k.h * 0.03));
    g.add(box(k.h * 0.07, k.h * 0.06, k.h * 0.1, dark, [x, k.h * 0.03, z + 0.03]));
  }
  g.add(tube([0, bodyY + 0.02, -k.len * 0.33], [0, bodyY - k.tail * 0.1, -k.len * 0.33 - k.tail], k.h * 0.03, m, 8, k.h * 0.014));
  return g;
}

/* ------------------------------------------------------------------ */
export const characters: AssetDef[] = [
  def("characters", "man", "Mannequin · Adult", "Fully articulated 17-joint previs mannequin, 1.80 m. 22 poses + walk/run/idle motion.",
    () => buildFigure({ style: "mannequin", height: 1.8, body: 0xd8d3c8, joint: 0x6b6f78, accent: 0x6b6f78 }), ["human", "rig", "male", "stand-in"]),
  def("characters", "woman", "Mannequin · Female", "Articulated mannequin with narrower shoulders and wider hips, 1.68 m.",
    () => buildFigure({ style: "mannequin", height: 1.68, sh: 0.17, hp: 0.1, th: 0.18, lk: 0.9, body: 0xe2cdc4, joint: 0x7a6b72, accent: 0x7a6b72 }), ["human", "rig", "female"]),
  def("characters", "child", "Mannequin · Child", "Child-proportioned mannequin (1.15 m) with larger head ratio.",
    () => buildFigure({ style: "mannequin", height: 1.15, sh: 0.17, hp: 0.085, th: 0.19, lk: 1.05, headK: 1.28, legK: 0.9, armK: 0.95, body: 0xc7d6e2, joint: 0x6b7683, accent: 0x6b7683 }), ["human", "rig", "kid"]),
  def("characters", "heavy", "Mannequin · Heavyset", "Broad, bulky body type (1.88 m) for brutes and bouncers.",
    () => buildFigure({ style: "mannequin", height: 1.88, sh: 0.25, hp: 0.12, th: 0.27, lk: 1.28, headK: 1.0, body: 0xcfc2ae, joint: 0x5a5d66, accent: 0x5a5d66 }), ["human", "rig", "big"]),
  def("characters", "dummy", "Stunt Dummy", "Crash-test style dummy with target markings; ideal for stunt and action previs.",
    () => buildFigure({ style: "dummy", height: 1.78, body: 0xf2c230, joint: 0x15171a, accent: 0x15171a }), ["stunt", "action", "rig"]),
  def("characters", "android", "Android", "Sleek synthetic humanoid with emissive visor and chest core.",
    () => buildFigure({ style: "android", height: 1.85, sh: 0.19, hp: 0.088, lk: 0.9, body: 0xe9edf2, joint: 0x20252d, accent: 0x38d9ff }), ["robot", "sci-fi", "rig"]),
  def("characters", "droid", "Battle Droid", "Boxy industrial combat chassis with glowing optics.",
    () => buildFigure({ style: "droid", height: 2.05, sh: 0.26, hp: 0.12, th: 0.26, lk: 1.25, body: 0x8a6a3a, joint: 0x2b2d31, accent: 0xff7a1a }), ["robot", "sci-fi", "rig"]),
  def("characters", "alien", "Grey Alien", "Tall, slender creature with oversized head and almond eyes.",
    () => buildFigure({ style: "alien", height: 1.6, sh: 0.15, hp: 0.07, th: 0.14, lk: 0.7, legK: 1.0, armK: 1.25, headK: 1.25, body: 0xaeb8b0, joint: 0x8f9a92, accent: 0x111111 }), ["creature", "sci-fi", "rig"]),
  def("characters", "giant", "Giant · 4 m", "Oversized mannequin for scale gags, creatures and miniature photography tests.",
    () => buildFigure({ style: "mannequin", height: 4.0, sh: 0.22, hp: 0.1, th: 0.22, lk: 1.2, body: 0xa9a59c, joint: 0x4b4e55, accent: 0x4b4e55 }), ["scale", "creature", "rig"]),
  def("characters", "pawn", "Scale Pawn · 1.8 m", "Low-detail stand-in volume for blocking large scenes quickly.",
    () => pawn(1.8, 0xe8a23b, true), ["blocking", "stand-in"]),
  def("characters", "crowd", "Crowd · 16 Pawns", "A cluster of 16 pawns with varied heights and colours for extras and background action.",
    crowd, ["extras", "blocking", "background"]),
  def("characters", "dog", "Canine", "Medium-sized dog / wolf proxy, 0.6 m shoulder height.",
    () => quad({ len: 0.95, h: 0.6, neck: 0.2, color: 0x8a6a45, tail: 0.3, snout: 0.16, ear: 0.1 }), ["animal", "pet"]),
  def("characters", "horse", "Horse", "Full-size horse proxy with long neck and tail, 1.6 m at the withers.",
    () => quad({ len: 2.2, h: 1.65, neck: 0.55, color: 0x5b3b25, tail: 0.7, snout: 0.38, ear: 0.2 }), ["animal", "period", "western"]),
];


