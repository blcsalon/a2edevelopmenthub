import * as THREE from "three";
import type { Interp, Keyframe, Params, SceneObj, SceneSettings, Shot, Vec3 } from "../types";
import { createObject } from "./factory";
import { uid } from "../utils/math";

const D = Math.PI / 180;

/** euler (XYZ) that makes a -Z-forward object at `from` look at `to` */
export function lookRot(from: Vec3, to: Vec3): Vec3 {
  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const dz = to[2] - from[2];
  const yaw = Math.atan2(-dx, -dz);
  const pitch = Math.atan2(dy, Math.hypot(dx, dz));
  const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch, yaw, 0, "YXZ"));
  const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
  return [e.x, e.y, e.z];
}

interface KeyIn {
  t: number;
  p?: Vec3;
  look?: Vec3;
  ry?: number;
  interp?: Interp;
  params?: Record<string, number>;
  s?: Vec3;
}
interface MkOpts {
  n?: string;
  p?: Vec3;
  ry?: number;
  rx?: number;
  look?: Vec3;
  c?: string;
  pr?: Params;
  s?: Vec3 | number;
  keys?: KeyIn[];
}

export function mk(assetId: string, o: MkOpts = {}): SceneObj {
  const base = createObject(assetId)!;
  const pos: Vec3 = o.p ?? [0, base.position[1], 0];
  const rot: Vec3 = o.look ? lookRot(pos, o.look) : [(o.rx ?? 0) * D, (o.ry ?? 0) * D, 0];
  const obj: SceneObj = {
    ...base,
    name: o.n ?? base.name,
    position: [pos[0], pos[1] ?? base.position[1], pos[2]],
    rotation: rot,
    color: o.c ?? base.color,
    params: { ...base.params, ...(o.pr ?? {}) },
    scale: typeof o.s === "number" ? [o.s, o.s, o.s] : o.s ?? base.scale,
  };
  if (o.keys) {
    obj.keys = o.keys.map((k): Keyframe => {
      const kp = k.p ?? pos;
      const kr: Vec3 = k.look ? lookRot(kp, k.look) : k.ry !== undefined ? [rot[0], k.ry * D, rot[2]] : rot;
      const pm: Record<string, number> = {};
      if (k.params) Object.assign(pm, k.params);
      // keep unspecified animatable camera params consistent
      if (obj.model === "cinecam") {
        pm.focal = pm.focal ?? (obj.params.focal as number);
        pm.focus = pm.focus ?? (obj.params.focus as number);
      }
      return { id: uid("k"), t: k.t, pos: [kp[0], kp[1], kp[2]], rot: kr, scl: k.s ?? obj.scale, p: pm, interp: k.interp ?? "ease" };
    });
    // adopt first key as base
    obj.position = [...obj.keys[0].pos] as Vec3;
    obj.rotation = [...obj.keys[0].rot] as Vec3;
  }
  return obj;
}

export function shot(name: string, cam: SceneObj, start: number, end: number, size: Shot["size"], move: Shot["move"], notes: string): Shot {
  return { id: uid("s"), name, cameraId: cam.id, start, end, size, move, notes };
}

export interface Template {
  id: string;
  name: string;
  desc: string;
  icon: string;
  tags: string[];
  pack?: string;
  build: () => { objects: SceneObj[]; settings: Partial<SceneSettings>; shots: Shot[]; activeCameraId: string | null; duration: number };
}

/* --------------------------------- street -------------------------------- */
function street() {
  const objs: SceneObj[] = [];
  const add = (...o: SceneObj[]) => objs.push(...o);
  add(mk("e-road", { n: "Main Street", p: [0, 0, -10], pr: { length: 90, lanes: 2 } }));
  add(mk("e-building", { n: "Apartments A", p: [-17, 0, -20], c: "#d6cfc2", pr: { width: 14, depth: 12, floors: 7 } }));
  add(mk("e-brick", { n: "Brick Tenement", p: [17, 0, -14], pr: { floors: 6, width: 14, depth: 10 } }));
  add(mk("e-shop", { n: "Corner Shop", p: [-16, 0, 6], ry: 90 }));
  add(mk("e-factory", { n: "Industrial Unit", p: [-19, 0, -42], pr: { width: 22, depth: 16 } }));
  add(mk("e-tower", { n: "Glass Tower", p: [20, 0, -40] }));
  add(mk("e-skyline", { n: "Skyline Backdrop", p: [0, 0, -30], pr: { radius: 110, arc: 150, count: 46 } }));
  add(mk("l-street", { n: "Street Lamp L", p: [-5.4, 0, 4], ry: 0, pr: { shadows: false, intensity: 7, beam: false } }));
  add(mk("l-street", { n: "Street Lamp R", p: [5.4, 0, -14], ry: 180, pr: { shadows: false, intensity: 7 } }));
  add(mk("e-hydrant", { p: [-4.9, 0, -4] }));
  add(mk("e-mailbox", { p: [4.8, 0, 1] }));
  add(mk("e-bin", { p: [-4.9, 0, -12] }));
  add(mk("e-dumpster", { p: [5.2, 0, -26], ry: 90 }));
  add(mk("e-cone", { p: [1.0, 0, -18] }), mk("e-cone", { p: [2.4, 0, -18] }), mk("e-cone", { p: [3.0, 0, -17] }));
  add(mk("e-trafficlight", { p: [4.9, 0, -8], ry: 0 }));
  add(mk("e-parkbench", { p: [5.2, 0, -19], ry: -90 }));
  add(mk("e-oak", { p: [-6.5, 0, -22], pr: { height: 6 } }), mk("e-birch", { p: [6.6, 0, 8], pr: { height: 6 } }));
  const taxi = mk("v-taxi", { n: "Taxi (parked)", p: [-2.6, 0, -2], ry: 180 });
  const van = mk("v-van", { n: "Delivery Van", p: [2.8, 0, -29], ry: 4, c: "#e9e5da" });
  const sports = mk("v-sports", {
    n: "Getaway Car",
    p: [1.7, 0, 16],
    ry: 180,
    keys: [
      { t: 0, p: [1.7, 0, 20], ry: 180, interp: "linear" },
      { t: 5, p: [1.7, 0, -10], ry: 180, interp: "linear" },
      { t: 8, p: [-1.4, 0, -24], ry: 176, interp: "linear" },
      { t: 12, p: [-1.2, 0, -48], ry: 180, interp: "linear" },
    ],
  });
  const police = mk("v-police", {
    n: "Police Cruiser",
    p: [-1.6, 0, 28],
    ry: 180,
    keys: [
      { t: 0, p: [-1.7, 0, 31], ry: 180, interp: "linear" },
      { t: 5.6, p: [-1.7, 0, -6], ry: 180, interp: "linear" },
      { t: 8.6, p: [-1.4, 0, -22], ry: 178, interp: "linear" },
      { t: 12, p: [-1.2, 0, -46], ry: 180, interp: "linear" },
    ],
  });
  add(taxi, van, sports, police);
  const runner = mk("ch-runner", {
    n: "Witness (running)",
    p: [-4.3, 0, 12],
    ry: 180,
    c: "#4a6a8a",
    keys: [
      { t: 0, p: [-4.3, 0, 14], ry: 180, interp: "linear" },
      { t: 7, p: [-4.3, 0, -18], ry: 180, interp: "linear" },
      { t: 12, p: [-4.3, 0, -34], ry: 180, interp: "linear" },
    ],
  });
  add(runner);
  add(mk("ch-crowdwalk", { n: "Pedestrians", p: [6.0, 0, 4], pr: { spread: 3, count: 8 } }));
  add(mk("ch-cop", { n: "Traffic Cop", p: [2.0, 0, -17], ry: 0 }));
  add(mk("g-markarrow", { n: "Getaway path", p: [1.7, 0, 12], ry: 0, pr: { length: 22 } }));
  add(mk("x-smoke", { n: "Manhole steam", p: [-0.6, 0, -13], pr: { size: 2.4, opacity: 0.28 } }));
  // cameras
  const cranePos: Vec3 = [7.5, 3.0, 14];
  const camA = mk("cam-crane", {
    n: "CAM A · Crane",
    p: cranePos,
    pr: { focal: 28, armLen: 5.5 },
    keys: [
      { t: 0, p: [7.5, 2.4, 14], look: [1.7, 1, 6], params: { focal: 28 } },
      { t: 5, p: [6.5, 4.2, 4], look: [1.7, 0.8, -6], params: { focal: 35 } },
      { t: 12, p: [4.5, 6.0, -12], look: [-0.5, 0.5, -36], params: { focal: 50 }, interp: "spline" },
    ],
  });
  const camB = mk("cam-tripod", {
    n: "CAM B · Low Tripod",
    p: [-2.8, 0.55, -14],
    look: [1, 1, 12],
    pr: { focal: 24, rig: "tripod" },
    keys: [
      { t: 0, p: [-2.8, 0.55, -14], look: [1.7, 0.9, 16], params: { focal: 24 }, interp: "linear" },
      { t: 12, p: [-2.8, 0.55, -14], look: [-1.2, 0.9, -40], params: { focal: 24 }, interp: "linear" },
    ],
  });
  const camC = mk("cam-drone", {
    n: "CAM C · Drone",
    p: [0, 14, 26],
    pr: { focal: 24, aspect: "2.39", sensor: "m43" },
    keys: [
      { t: 0, p: [-8, 16, 40], look: [0, 0, 5], interp: "spline" },
      { t: 6, p: [6, 12, 0], look: [0, 0, -16], interp: "spline" },
      { t: 12, p: [0, 22, -30], look: [0, 0, -50], interp: "spline" },
    ],
  });
  const camD = mk("cam-gimbal", {
    n: "CAM D · Gimbal (witness)",
    p: [-3.2, 1.6, 22],
    pr: { focal: 32 },
    keys: [
      { t: 0, p: [-2.4, 1.6, 21], look: [-4.3, 1.4, 14], interp: "linear" },
      { t: 7, p: [-1.6, 1.7, -12], look: [-4.3, 1.4, -18], interp: "linear" },
      { t: 12, p: [-1.8, 1.7, -28], look: [-4.3, 1.4, -34], interp: "linear" },
    ],
  });
  add(camA, camB, camC, camD);
  const shots = [
    shot("Shot 01 · Establishing", camC, 0, 4, "AERIAL", "Drone", "Drone swoops over the avenue as sirens approach."),
    shot("Shot 02 · The Chase", camA, 4, 8, "WS", "Crane", "Crane rises with the getaway car, police fill the frame."),
    shot("Shot 03 · Street Level", camB, 8, 10.5, "MS", "Pan", "Low angle as cars scream past — wheels, sparks, noise."),
    shot("Shot 04 · Witness POV", camD, 10.5, 12, "MCU", "Track", "Gimbal follows the witness running down the sidewalk."),
  ];
  return {
    objects: objs,
    settings: { name: "Downtown Chase — Previs", floor: "concrete" as const, sky: true, sunAz: 235, sunEl: 9, sunIntensity: 2.6, ambient: 0.4, fog: true, fogDensity: 0.006, fogColor: "#e4b894", exposure: 1.0, shadows: true },
    shots,
    activeCameraId: camA.id,
    duration: 12,
  };
}

/* -------------------------------- interview ------------------------------ */
function interview() {
  const objs: SceneObj[] = [];
  const add = (...o: SceneObj[]) => objs.push(...o);
  add(mk("s-cyc", { n: "Cyclorama", p: [0, 0, -3], c: "#cfd2d8", pr: { width: 12, depth: 9, height: 5 } }));
  add(mk("f-arm", { n: "Guest Chair", p: [0.9, 0, 0], ry: -35, c: "#5d3a2a" }));
  add(mk("f-arm", { n: "Host Chair", p: [-0.9, 0, 0.2], ry: 35, c: "#2f4558" }));
  add(mk("ch-seated", { n: "Guest", p: [0.9, 0, 0.05], ry: -35, c: "#3b5b8a", pr: { pose: "seated-talk", height: 1.78 } }));
  add(mk("ch-seated", { n: "Host", p: [-0.9, 0, 0.25], ry: 35, c: "#7a2f3a", pr: { pose: "sit", build: "slim", height: 1.68 } }));
  add(mk("f-coffee", { p: [0, 0, 0.7], c: "#4a3426" }));
  add(mk("p-mug", { p: [0.1, 0.42, 0.7] }), mk("p-books", { p: [-0.25, 0.42, 0.7], pr: { count: 3 } }));
  add(mk("f-shelf", { n: "Set Bookshelf", p: [3.2, 0, -2.6], ry: -20 }));
  add(mk("f-plant", { p: [-3.0, 0, -2.4] }));
  add(mk("l-floor", { p: [-2.2, 0, -2.0], pr: { intensity: 4 } }));
  // lights
  add(mk("l-softbox", { n: "Key · Softbox 90", p: [2.8, 2.0, 3.6], look: [0.4, 1.2, 0], pr: { intensity: 6, width: 1.1, height: 1.1 } }));
  add(mk("l-panel", { n: "Fill · LED Panel", p: [-3.2, 1.7, 3.2], look: [0, 1.1, 0], pr: { intensity: 2.2, temp: 5600 } }));
  add(mk("l-strip", { n: "Rim · Strip", p: [1.9, 2.0, -2.4], look: [0.5, 1.3, 0], pr: { intensity: 5 } }));
  add(mk("l-leko", { n: "BG Gobo · Leko", p: [-3.6, 2.6, 1.0], look: [-1.2, 1.5, -4.5], pr: { intensity: 7, temp: 4200, angle: 24 }, c: "#ffb27a" }));
  add(mk("g-cstand", { n: "Flag (neg. fill)", p: [3.4, 0, 1.0], ry: -80 }));
  add(mk("g-silk", { n: "Silk", p: [2.1, 0, 2.7], ry: -35 }));
  add(mk("g-markx", { p: [0.9, 0, 0.75], ry: 0 }), mk("g-markx", { p: [-0.9, 0, 0.95] }));
  add(mk("g-village", { n: "Video Village", p: [-4.6, 0, 4.4], ry: 140 }));
  add(mk("ch-boomop", { n: "Boom Op", p: [-1.9, 0, 2.2], ry: 158 }));
  add(mk("ch-director", { n: "Director", p: [-3.7, 0, 4.0], ry: 140 }));
  add(mk("g-clapper", { p: [-1.35, 1.15, 2.6], ry: 18, pr: { scene: "7", take: "2" } }));
  add(mk("g-cable", { p: [-1.5, 0, 4.5], ry: 20 }));
  const camA = mk("cam-tripod", {
    n: "CAM A · Guest CU",
    p: [-0.6, 1.25, 3.4],
    look: [0.9, 1.15, 0.05],
    pr: { focal: 85, aspect: "1.85", sensor: "s35", focus: 3.6 },
    keys: [
      { t: 0, params: { focal: 70 } },
      { t: 8, params: { focal: 100 }, p: [-0.6, 1.25, 3.4], look: [0.9, 1.15, 0.05] },
    ],
  });
  const camB = mk("cam-dolly", {
    n: "CAM B · Wide Dolly",
    p: [3.5, 1.15, 5.6],
    look: [0, 1.1, 0],
    pr: { focal: 32, aspect: "1.85", trackAngle: 55, trackLen: 7 },
    keys: [
      { t: 0, p: [3.4, 1.15, 6.2], look: [0, 1.1, 0] },
      { t: 8, p: [1.6, 1.15, 4.0], look: [0, 1.15, 0] },
    ],
  });
  const camC = mk("cam-compact", { n: "CAM C · Host OTS", p: [1.8, 1.3, 1.5], look: [-0.9, 1.25, 0.2], pr: { focal: 50, rig: "tripod", aspect: "1.85" } });
  add(camA, camB, camC);
  return {
    objects: objs,
    settings: { name: "Interview Setup — Three-point", floor: "cyc-white" as const, sky: false, ambient: 0.22, exposure: 1.0, bg: "#14171d", shadows: true },
    shots: [shot("A · Guest close-up", camA, 0, 4, "CU", "Zoom", "Slow push on the answer."), shot("B · Wide establishing", camB, 4, 8, "WS", "Dolly", "Dolly in to the two-shot."), shot("C · Host over-the-shoulder", camC, 8, 11, "OTS", "Static", "Reaction on question.")],
    activeCameraId: camA.id,
    duration: 12,
  };
}

/* ----------------------------------- noir -------------------------------- */
function noir() {
  const objs: SceneObj[] = [];
  const add = (...o: SceneObj[]) => objs.push(...o);
  add(mk("s-room", { n: "Office Shell", p: [0, 0, 0], c: "#4a4d44", pr: { width: 6, depth: 7, height: 3.2, floorStyle: "wood", openSide: "front", windows: false, doorway: false } }));
  add(mk("s-wall-win", { n: "Window Wall", p: [-3.08, 0, 0.2], ry: 90, c: "#4a4d44", pr: { width: 7, height: 3.2, opening: "wide window", thick: 0.16 } }));
  add(mk("s-blinds", { n: "Venetian Blinds", p: [-2.92, 0.95, 0.2], ry: 90, pr: { width: 3.1, height: 1.35, tilt: 38 }, c: "#cfc8b4", keys: [{ t: 0, params: { tilt: 55 }, interp: "ease" }, { t: 10, params: { tilt: 20 } }] }));
  add(mk("l-leko", { n: "Window Sun · Leko", p: [-6.2, 3.0, -0.6], look: [0, 0.8, 0.8], pr: { intensity: 9, angle: 38, temp: 5200, shadows: true, stand: false, beam: true } }));
  add(mk("f-exec", { n: "Detective's Desk", p: [0.8, 0, -1.8], c: "#3a281d" }));
  add(mk("f-office", { n: "Desk Chair", p: [0.8, 0, -2.6], ry: 180, c: "#2c1c14" }));
  add(mk("f-dchair", { n: "Client Chair", p: [0.8, 0, -0.3], ry: 0, c: "#6b3d2a" }));
  add(mk("l-lamp", { n: "Desk Lamp", p: [1.5, 0.78, -1.85], pr: { intensity: 3, temp: 2500, shadows: true } }));
  add(mk("p-whiskey", { p: [0.4, 0.77, -1.7] }), mk("p-wine", { p: [0.25, 0.77, -1.9], pr: { kind: "whiskey bottle" } }));
  add(mk("p-books", { p: [1.9, 0.77, -1.7] }));
  add(mk("f-shelf", { n: "File Shelf", p: [-1.8, 0, -3.35], c: "#3a2a1e" }));
  add(mk("f-locker", { n: "Filing Cabinet", p: [2.6, 0, -3.1], c: "#4a5a48" }));
  add(mk("f-plant", { p: [2.6, 0, 1.6], pr: { kind: "palm" } }));
  add(mk("f-frame", { p: [0.8, 2.0, -3.42], c: "#2a1a10" }));
  add(mk("ch-detective", { n: "Detective", p: [0.8, 0, -2.55], ry: 180, c: "#2a2a30", pr: { pose: "sit", hat: "fedora", held: "none" } }));
  add(mk("ch-actress", { n: "Femme Fatale", p: [0.8, 0, 3.0], ry: 180, c: "#7a1f2b", pr: { pose: "walk", height: 1.72 }, keys: [{ t: 0, p: [3.0, 0, 3.4], ry: 215, interp: "ease" }, { t: 4.5, p: [0.8, 0, 0.9], ry: 180, interp: "ease" }, { t: 5.5, p: [0.8, 0, 0.9], ry: 180, interp: "ease" }] }));
  objs[objs.length - 1].params.pose = "walk";
  add(mk("x-smoke", { n: "Haze", p: [-1.2, 0, 0.2], c: "#b9b8b0", pr: { size: 4.6, opacity: 0.12, count: 28, speed: 0.2 } }));
  add(mk("l-fresnel", { n: "Kicker · Fresnel", p: [3.0, 2.4, 3.0], look: [0.6, 1.4, -1.8], pr: { intensity: 3.5, temp: 3200, shadows: false, stand: true } }));
  const cam = mk("cam-dolly", {
    n: "CAM A · Dolly In",
    p: [0.8, 1.2, 6.0],
    pr: { focal: 35, aspect: "2.39", trackAngle: 0, trackLen: 8, focus: 6 },
    keys: [
      { t: 0, p: [0.9, 1.15, 6.0], look: [0.8, 1.3, -1.5], params: { focal: 32, focus: 7.5 }, interp: "ease" },
      { t: 10, p: [0.9, 1.15, 2.6], look: [0.8, 1.35, -2.3], params: { focal: 40, focus: 5 } },
    ],
  });
  const cam2 = mk("cam-tripod", { n: "CAM B · Over the Shoulder", p: [-0.4, 1.25, -3.1], look: [0.9, 1.3, 1.2], pr: { focal: 50, aspect: "2.39" } });
  add(cam, cam2);
  return {
    objects: objs,
    settings: { name: "Noir Office — Light through Blinds", floor: "studio" as const, sky: false, ambient: 0.1, exposure: 1.15, bg: "#07080b", shadows: true, fog: true, fogDensity: 0.012, fogColor: "#0b0c10" },
    shots: [shot("1 · The visitor", cam, 0, 5, "WS", "Dolly", "She enters through the shadows — blinds throw stripes across the floor."), shot("2 · Face to face", cam2, 5, 10, "MCU", "Static", "Detective sizes her up.")],
    activeCameraId: cam.id,
    duration: 10,
  };
}

/* ----------------------------------- camp -------------------------------- */
function camp() {
  const objs: SceneObj[] = [];
  const add = (...o: SceneObj[]) => objs.push(...o);
  add(mk("e-grass", { n: "Forest Floor", p: [0, 0, 0], pr: { size: 60 }, c: "#7a8f62" }));
  add(mk("x-campfire", { n: "Campfire", p: [0, 0, 0], pr: { intensity: 5, shadows: true } }));
  const trees = [
    [-8, -6, "e-pine"], [-5, -9, "e-pine"], [-11, 0, "e-pine"], [7, -8, "e-pine"], [10, -2, "e-pine"], [4, -11, "e-pine"], [-9, 7, "e-pine"], [8, 7, "e-oak"], [-3, 10, "e-pine"], [13, -9, "e-pine"], [-14, -8, "e-pine"], [0, -13, "e-birch"], [12, 6, "e-pine"], [-6, 13, "e-dead"],
  ] as [number, number, string][];
  trees.forEach(([x, z, a], i) => add(mk(a, { p: [x, 0, z], pr: { seed: i + 2, height: 6 + (i % 4) * 1.6 }, ry: i * 40 })));
  add(mk("e-rock", { p: [3.4, 0, 2], pr: { size: 1.2, seed: 3 } }), mk("e-rock", { p: [-4.4, 0, -2.4], pr: { size: 1.7, seed: 7 } }), mk("e-rock", { p: [5.6, 0, -5], pr: { size: 2.4, seed: 5 } }));
  add(mk("e-bush", { p: [-3, 0, 5] }), mk("e-bush", { p: [6, 0, 3], pr: { size: 1.4 } }), mk("e-bush", { p: [-7, 0, -4], pr: { size: 1.6, seed: 4 } }));
  add(mk("f-stool", { p: [-1.9, 0, 0.5], c: "#6a4b2c" }), mk("f-stool", { p: [1.9, 0, 0.5], c: "#6a4b2c" }), mk("f-stool", { p: [0, 0, -2.0], c: "#6a4b2c" }));
  add(mk("ch-seated", { n: "Camper 1", p: [-1.9, 0, 0.5], ry: 90, c: "#8a3b2a", pr: { pose: "sit" } }));
  add(mk("ch-seated", { n: "Camper 2", p: [1.9, 0, 0.5], ry: -90, c: "#3b6a4a", pr: { pose: "talk", build: "athletic" } }));
  add(mk("ch-seated", { n: "Camper 3", p: [0, 0, -2.0], ry: 0, c: "#c9a23b", pr: { pose: "sit", build: "slim", height: 1.62 } }));
  add(mk("p-crate", { p: [2.6, 0, 2.6], ry: 30 }), mk("p-barrel", { p: [3.4, 0, 3.4] }), mk("p-suitcase", { p: [-2.8, 0, 2.2], ry: -30 }));
  add(mk("x-fogbank", { n: "Ground Mist", p: [0, 0, -4], pr: { size: 12, opacity: 0.1 } }));
  add(mk("l-ball", { n: "Moon Fill (china ball)", p: [-6, 8, 6], c: "#9db8ff", pr: { temp: 7500, intensity: 4.5, shadows: false } }));
  const drone = mk("cam-drone", {
    n: "DRONE · Orbit",
    p: [14, 10, 0],
    pr: { focal: 20, aspect: "2.39", sensor: "m43" },
    keys: [
      { t: 0, p: [15, 10, 0], look: [0, 0, 0], interp: "spline" },
      { t: 4, p: [0, 11, 15], look: [0, 0, 0], interp: "spline" },
      { t: 8, p: [-15, 9, 0], look: [0, 0, 0], interp: "spline" },
      { t: 12, p: [-3, 4.5, -8], look: [0, 1.2, 0], interp: "spline" },
    ],
  });
  const gimb = mk("cam-gimbal", { n: "CAM B · Gimbal Push", p: [0, 1.4, 6], pr: { focal: 28 }, keys: [{ t: 0, p: [0.5, 1.5, 7.5], look: [0, 1.1, 0], interp: "ease" }, { t: 12, p: [0.4, 1.3, 3.6], look: [0, 1.2, 0] }] });
  add(drone, gimb);
  return {
    objects: objs,
    settings: { name: "Campfire Night — Forest Clearing", floor: "grass" as const, sky: true, sunAz: 40, sunEl: -14, sunIntensity: 0.6, ambient: 0.35, exposure: 1.2, fog: true, fogDensity: 0.016, fogColor: "#0e1626", shadows: true },
    shots: [shot("1 · Orbit reveal", drone, 0, 8, "AERIAL", "Orbit", "Drone circles the clearing — fire glows in the dark woods."), shot("2 · Around the fire", gimb, 8, 12, "MS", "Dolly", "Gimbal pushes toward the storyteller.")],
    activeCameraId: drone.id,
    duration: 12,
  };
}

/* ---------------------------------- product ------------------------------ */
function product() {
  const objs: SceneObj[] = [];
  const add = (...o: SceneObj[]) => objs.push(...o);
  add(mk("s-cyc", { n: "Infinity Cove", p: [0, 0, -2], c: "#f1f1f1", pr: { width: 9, depth: 7, height: 4 } }));
  add(mk("f-round", { n: "Plinth", p: [0, 0, 0], c: "#e8e6e1", pr: { width: 1.1, height: 0.6 } }));
  add(mk("p-bottle", { n: "Hero Bottle", p: [0, 0.6, 0], c: "#1f4d33" }));
  objs[objs.length - 1].scale = [2.4, 2.4, 2.4];
  add(mk("p-wine", { n: "Glass A", p: [0.32, 0.6, 0.12], s: 1.6 }), mk("p-wine", { n: "Glass B", p: [-0.3, 0.6, 0.22], s: 1.6 }));
  add(mk("p-candle", { p: [-0.18, 0.6, -0.2], s: 1.6 }), mk("p-vase", { p: [0.4, 0.6, -0.25], c: "#c9a23b", s: 0.8 }));
  add(mk("l-softbox", { n: "Key · Large Softbox", p: [-2.4, 2.3, 2.0], look: [0, 0.8, 0], pr: { width: 1.4, height: 1.4, intensity: 7, temp: 5600 } }));
  add(mk("l-strip", { n: "Edge L", p: [-1.5, 1.2, -1.8], look: [0, 0.9, 0], pr: { intensity: 6 } }));
  add(mk("l-strip", { n: "Edge R", p: [1.5, 1.2, -1.8], look: [0, 0.9, 0], pr: { intensity: 6 } }));
  add(mk("l-panel", { n: "Top Light", p: [0, 2.9, 0.2], rx: 90, pr: { width: 1.2, height: 1.2, intensity: 3.5, temp: 5600, stand: false } }));
  add(mk("g-bounce", { n: "Bounce Fill", p: [2.3, 0, 1.4], ry: -60, pr: { kind: "white", width: 1.0, height: 1.6 } }));
  add(mk("g-silver", { n: "Silver Kicker", p: [-0.6, 0, 1.8], ry: 20 }));
  const cam = mk("cam-tripod", {
    n: "CAM A · Hero Orbit",
    p: [0, 1.1, 3],
    pr: { focal: 85, sensor: "ff", aspect: "1.78", focus: 3, tstop: 2 },
    keys: [
      { t: 0, p: [-2.2, 1.0, 2.6], look: [0, 0.9, 0], params: { focal: 85, focus: 3.4 }, interp: "spline" },
      { t: 5, p: [0, 1.4, 3.0], look: [0, 0.95, 0], params: { focal: 85, focus: 3.1 }, interp: "spline" },
      { t: 10, p: [2.2, 1.0, 2.4], look: [0, 0.9, 0], params: { focal: 100, focus: 3.2 }, interp: "spline" },
    ],
  });
  add(cam);
  return {
    objects: objs,
    settings: { name: "Product Shoot — Orbit", floor: "cyc-white" as const, sky: false, ambient: 0.28, exposure: 1.05, shadows: true },
    shots: [shot("Hero orbit", cam, 0, 10, "MS", "Orbit", "Slow 90° orbit with rack focus.")],
    activeCameraId: cam.id,
    duration: 10,
  };
}

/* --------------------------------- greenscreen --------------------------- */
function green() {
  const objs: SceneObj[] = [];
  const add = (...o: SceneObj[]) => objs.push(...o);
  add(mk("s-green", { n: "Green Screen", p: [0, 0, -4], pr: { width: 10, height: 4.5, floor: true } }));
  add(mk("g-markx", { p: [0, 0, -1] }), mk("g-markarrow", { p: [-3, 0, -1.5], ry: -90, pr: { length: 3 } }));
  add(mk("ch-actor", { n: "Hero", p: [-3, 0, -1.5], ry: -90, c: "#9a2d2d", pr: { pose: "walk" }, keys: [{ t: 0, p: [-3.2, 0, -1.5], ry: -90, interp: "linear" }, { t: 6, p: [0.2, 0, -1.5], ry: -90, interp: "linear" }, { t: 8, p: [0.2, 0, -1.5], ry: -20, interp: "ease" }] }));
  objs[objs.length - 1].params.pose = "walk";
  add(mk("l-softbox", { n: "Screen Light L", p: [-4.2, 3.2, -1.2], look: [-2, 1.8, -4], pr: { intensity: 5, width: 1.2, height: 1.2, temp: 5600, stand: true } }));
  add(mk("l-softbox", { n: "Screen Light R", p: [4.2, 3.2, -1.2], look: [2, 1.8, -4], pr: { intensity: 5, width: 1.2, height: 1.2, temp: 5600 } }));
  add(mk("l-fresnel", { n: "Key", p: [2.6, 2.6, 3.4], look: [0, 1.3, -1.5], pr: { intensity: 5, temp: 5600, shadows: true } }));
  add(mk("l-fresnel", { n: "Backlight", p: [-1.5, 3.2, -3.2], look: [0, 1.4, -1.5], pr: { intensity: 4, temp: 5600 } }));
  add(mk("g-village", { p: [4.2, 0, 4], ry: -140 }), mk("g-clapper", { p: [-1.5, 1.0, 1.6] }), mk("ch-camop", { n: "Operator", p: [0.6, 0, 4.9], ry: 180 }));
  const cam = mk("cam-dolly", {
    n: "CAM A · Lateral Dolly",
    p: [0, 1.4, 5.2],
    pr: { focal: 35, aspect: "2.39", trackAngle: 90, trackLen: 9 },
    keys: [
      { t: 0, p: [-3.5, 1.4, 5.0], look: [-1.5, 1.3, -1.5], interp: "ease" },
      { t: 8, p: [3.5, 1.4, 5.0], look: [0.8, 1.3, -1.5] },
    ],
  });
  add(cam);
  return {
    objects: objs,
    settings: { name: "Green Screen Stage — Dolly Plate", floor: "green" as const, sky: false, ambient: 0.4, exposure: 1.0, shadows: true },
    shots: [shot("Plate 01 · Lateral track", cam, 0, 8, "WS", "Track", "Lateral dolly keeps hero centered for the VFX plate.")],
    activeCameraId: cam.id,
    duration: 8,
  };
}


/* ----------------------------- velocity chase ---------------------------- */
function velocityChase() {
  const objs: SceneObj[] = [];
  const add = (...items: SceneObj[]) => objs.push(...items);

  // A tight urban canyon gives the vehicles and cameras strong foreground
  // parallax while keeping the chase geography readable.
  add(mk("e-road", { n: "Chase Avenue", p: [0, 0, -18], pr: { length: 110, lanes: 2 } }));
  add(mk("e-building", { n: "Tower Block L", p: [-13, 0, -18], c: "#65717e", pr: { width: 12, depth: 18, floors: 9 } }));
  add(mk("e-brick", { n: "Brick Block R", p: [13, 0, -27], c: "#875b48", pr: { width: 12, depth: 16, floors: 7 } }));
  add(mk("e-shop", { n: "Corner Store", p: [-12, 0, 8], ry: 90 }));
  add(mk("e-tower", { n: "Glass Tower", p: [14, 0, -55] }));
  add(mk("e-cone", { p: [-2.8, 0, -12] }), mk("e-cone", { p: [-2.8, 0, -15] }), mk("e-cone", { p: [2.8, 0, -12] }));
  add(mk("e-hydrant", { p: [-5, 0, -4] }), mk("e-mailbox", { p: [5, 0, -22] }));
  add(mk("x-smoke", { n: "Tire Smoke", p: [1.4, 0.3, -9], pr: { size: 2.8, opacity: 0.32 } }));
  add(mk("x-smoke", { n: "Road Dust", p: [-1.8, 0.2, -31], pr: { size: 3.2, opacity: 0.2 } }));

  const hero = mk("v-sports", {
    n: "Hero Interceptor",
    p: [0, 0, 14],
    ry: 180,
    c: "#c52e28",
    keys: [
      { t: 0, p: [0, 0, 18], ry: 180, interp: "linear" },
      { t: 2.5, p: [0.4, 0, -1], ry: 178, interp: "linear" },
      { t: 5, p: [2.2, 0, -22], ry: 158, interp: "linear" },
      { t: 7.5, p: [-1.8, 0, -43], ry: 198, interp: "linear" },
      { t: 10, p: [-1.2, 0, -68], ry: 180, interp: "linear" },
      { t: 12.5, p: [2.4, 0, -91], ry: 160, interp: "linear" },
      { t: 15, p: [0.8, 0, -116], ry: 180, interp: "linear" },
    ],
  });
  const pursuer = mk("v-police", {
    n: "Police Pursuit",
    p: [-2.3, 0, 27],
    ry: 180,
    keys: [
      { t: 0, p: [-2.3, 0, 29], ry: 180, interp: "linear" },
      { t: 2.5, p: [-2.0, 0, 8], ry: 180, interp: "linear" },
      { t: 5, p: [-0.8, 0, -13], ry: 170, interp: "linear" },
      { t: 7.5, p: [-3.2, 0, -34], ry: 198, interp: "linear" },
      { t: 10, p: [-2.8, 0, -59], ry: 180, interp: "linear" },
      { t: 12.5, p: [0.2, 0, -82], ry: 160, interp: "linear" },
      { t: 15, p: [-1.5, 0, -107], ry: 180, interp: "linear" },
    ],
  });
  add(hero, pursuer);

  const drone = mk("cam-drone", {
    n: "CAM A · High-speed Aerial",
    p: [-9, 13, 28],
    pr: { focal: 24, aspect: "2.39", sensor: "m43" },
    keys: [
      { t: 0, p: [-10, 15, 31], look: [0, 0.7, 12], params: { focal: 24 }, interp: "spline" },
      { t: 2.5, p: [8, 11, 2], look: [0, 0.7, -2], params: { focal: 28 }, interp: "spline" },
      { t: 5, p: [-8, 8, -24], look: [0, 0.7, -24], params: { focal: 32 }, interp: "spline" },
      { t: 10, p: [9, 10, -70], look: [-1, 0.7, -70], params: { focal: 28 }, interp: "spline" },
      { t: 15, p: [-4, 16, -112], look: [0, 0.7, -112], params: { focal: 24 }, interp: "spline" },
    ],
  });
  const chaseCam = mk("cam-gimbal", {
    n: "CAM B · Pursuit Gimbal",
    p: [0, 1.25, 24],
    pr: { focal: 32 },
    keys: [
      { t: 2.5, p: [0.5, 1.2, 12], look: [0, 0.8, -1], params: { focal: 32 }, interp: "linear" },
      { t: 5, p: [2.8, 1.0, -8], look: [1.8, 0.7, -22], params: { focal: 40 }, interp: "linear" },
      { t: 6, p: [3.2, 1.0, -17], look: [2.2, 0.7, -31], params: { focal: 35 }, interp: "linear" },
    ],
  });
  const sideCam = mk("cam-dolly", {
    n: "CAM C · Whip-side Track",
    p: [-9, 1.0, -18],
    pr: { focal: 28, trackAngle: 90, trackLen: 12 },
    keys: [
      { t: 5, p: [-10, 0.9, -17], look: [1.5, 0.7, -22], params: { focal: 28 }, interp: "linear" },
      { t: 7.5, p: [8, 1.0, -39], look: [-1.5, 0.7, -43], params: { focal: 35 }, interp: "linear" },
      { t: 9, p: [-8, 1.1, -53], look: [-1.2, 0.7, -57], params: { focal: 32 }, interp: "linear" },
    ],
  });
  const lowCam = mk("cam-crane", {
    n: "CAM D · Low Road-level Crane",
    p: [5, 0.65, -49],
    pr: { focal: 35, armLen: 4.5 },
    keys: [
      { t: 7.5, p: [5, 0.55, -50], look: [-1.8, 0.8, -43], params: { focal: 35 }, interp: "linear" },
      { t: 10, p: [0, 4.8, -65], look: [-1.2, 0.8, -68], params: { focal: 50 }, interp: "spline" },
      { t: 12, p: [-2, 0.6, -84], look: [2.4, 0.8, -91], params: { focal: 35 }, interp: "linear" },
    ],
  });
  add(drone, chaseCam, sideCam, lowCam);

  return {
    objects: objs,
    settings: {
      name: "Velocity Chase — High Action",
      floor: "asphalt" as const,
      sky: true,
      sunAz: 225,
      sunEl: 12,
      sunIntensity: 2.8,
      ambient: 0.32,
      exposure: 1.08,
      fog: true,
      fogDensity: 0.004,
      fogColor: "#8995a3",
      shadows: true,
      bg: "#171b22",
    },
    shots: [
      shot("01 · Aerial dive", drone, 0, 3, "AERIAL", "Drone", "Fast descending pursuit; reveal both vehicles and their closing distance."),
      shot("02 · Bumper pursuit", chaseCam, 3, 6, "WS", "Track", "Aggressive forward chase; hold the hero car readable as the road rushes past."),
      shot("03 · Whip-side pass", sideCam, 6, 9, "MS", "Handheld", "Hard lateral tracking move as the interceptor cuts across the lane."),
      shot("04 · Low road impact", lowCam, 9, 12, "CU", "Crane", "Road-level near-pass, then crane rise as the pursuer nearly clips the interceptor."),
      shot("05 · Aerial escape reveal", drone, 12, 15, "AERIAL", "Drone", "Drone rockets ahead and rises, revealing the interceptor breaking into open road."),
    ],
    activeCameraId: drone.id,
    duration: 15,
  };
}


/* ---------------------------- wedding film ------------------------------ */
function weddingFilm() {
  const objs: SceneObj[] = [];
  const add = (...items: SceneObj[]) => objs.push(...items);
  add(mk("e-grass", { n: "Ceremony Lawn", p: [0, 0, 0], pr: { size: 55 }, c: "#71845b" }));
  add(mk("s-curtain", { n: "Ivory Ceremony Drapes", p: [0, 0, -7], c: "#eee5d5", pr: { width: 13, height: 5, folds: 18 } }));
  add(mk("s-column", { n: "Floral Arch Left", p: [-2.2, 0, -6.2], c: "#d8c5a5", pr: { height: 3.4 } }));
  add(mk("s-column", { n: "Floral Arch Right", p: [2.2, 0, -6.2], c: "#d8c5a5", pr: { height: 3.4 } }));
  add(mk("e-oak", { p: [-9, 0, -5], pr: { height: 9 } }), mk("e-oak", { p: [9, 0, -7], pr: { height: 10 } }));
  add(mk("e-bush", { p: [-4, 0, -4], pr: { size: 1.8 } }), mk("e-bush", { p: [4, 0, -4], pr: { size: 1.8 } }));
  add(mk("p-vase", { n: "Ceremony Flowers", p: [-2.5, 0.8, -5.4], c: "#e8c4c8", s: 1.5 }), mk("p-vase", { p: [2.5, 0.8, -5.4], c: "#e8c4c8", s: 1.5 }));
  add(mk("ch-actor", { n: "Groom", p: [0.85, 0, -3.2], ry: 180, c: "#263449", pr: { pose: "stand", pants: "#20232a" } }));
  add(mk("ch-actress", { n: "Bride", p: [-0.85, 0, -3.2], ry: 180, c: "#f0e8dc", pr: { pose: "stand", pants: "#eee6db", height: 1.7 } }));
  add(mk("ch-crowd", { n: "Wedding Guests", p: [0, 0, -10], c: "#7c7180", pr: { count: 18, spread: 6, mode: "standing" } }));
  add(mk("l-softbox", { n: "Warm Key", p: [-5, 5, 1], look: [0, 1.3, -4], c: "#ffe2b6", pr: { intensity: 5.5, temp: 4300 } }));
  add(mk("l-strip", { n: "Golden Rim", p: [4, 3, -8], look: [0, 1.3, -3], c: "#ffd29a", pr: { intensity: 4.5, temp: 3200 } }));
  add(mk("x-fogbank", { n: "Soft Sun Haze", p: [0, 0, -9], pr: { size: 15, opacity: 0.07 } }));
  const wide = mk("cam-crane", { n: "CAM A · Ceremony Crane", p: [0, 5, 5], pr: { focal: 32, armLen: 6 }, keys: [
    { t: 0, p: [0, 6, 7], look: [0, 1, -4], params: { focal: 32 }, interp: "spline" },
    { t: 4, p: [-3, 4, 2], look: [0, 1.2, -3], params: { focal: 40 }, interp: "spline" },
  ] });
  const close = mk("cam-dolly", { n: "CAM B · Vow Push-in", p: [0, 1.5, 2.4], pr: { focal: 65, trackLen: 5 }, keys: [
    { t: 4, p: [0, 1.5, 2.4], look: [0, 1.4, -3.2], params: { focal: 65 }, interp: "ease" },
    { t: 8, p: [0, 1.45, 0.9], look: [0, 1.4, -3.2], params: { focal: 85 }, interp: "ease" },
  ] });
  const rings = mk("cam-gimbal", { n: "CAM C · Ring Detail", p: [-1.7, 1.2, -1.1], pr: { focal: 90 }, keys: [
    { t: 8, p: [-1.7, 1.2, -1.1], look: [-0.7, 1.1, -3.1], params: { focal: 90 } },
    { t: 10.5, p: [-0.8, 1.15, -1.4], look: [-0.7, 1.1, -3.1], params: { focal: 100 } },
  ] });
  const orbit = mk("cam-drone", { n: "CAM D · First Dance Orbit", p: [8, 5, 3], pr: { focal: 28 }, keys: [
    { t: 10.5, p: [8, 5, 3], look: [0, 1, -3], interp: "spline" },
    { t: 15, p: [-7, 4, -1], look: [0, 1, -3], interp: "spline" },
  ] });
  add(wide, close, rings, orbit);
  return {
    objects: objs,
    settings: { name: "Wedding Film — Golden Hour", floor: "grass" as const, sky: true, sunAz: 245, sunEl: 18, sunIntensity: 2.4, ambient: 0.48, exposure: 1.05, fog: true, fogDensity: 0.003, fogColor: "#f1d6b4", shadows: true, bg: "#d8b88f" },
    shots: [
      shot("01 · The setting", wide, 0, 4, "AERIAL", "Crane", "Warm crane reveal finds the couple waiting beneath the floral arch."),
      shot("02 · The vows", close, 4, 8, "MCU", "Dolly", "Measured push-in; the world falls away as they exchange vows."),
      shot("03 · The rings", rings, 8, 10.5, "CU", "Track", "Intimate insert of hands meeting and rings catching the late sun."),
      shot("04 · First dance", orbit, 10.5, 15, "WS", "Orbit", "Camera circles the couple as the guests soften into the golden background."),
    ],
    activeCameraId: wide.id,
    duration: 15,
  };
}

/* --------------------------- fight choreography ------------------------- */
function fightChoreo() {
  const objs: SceneObj[] = [];
  const add = (...items: SceneObj[]) => objs.push(...items);
  add(mk("s-warehouse", { n: "Abandoned Fight Warehouse", p: [0, 0, -2], c: "#4c5055", pr: { width: 18, depth: 25, height: 8, openSide: "front", windows: true } }));
  add(mk("p-crate", { p: [-5, 0, -5], c: "#6b5138", s: 1.8 }), mk("p-crate", { p: [5, 0, -8], c: "#554333", s: 1.6 }));
  add(mk("s-column", { p: [-7, 0, -9], c: "#53585d", pr: { height: 6 } }), mk("s-column", { p: [7, 0, -11], c: "#53585d", pr: { height: 6 } }));
  add(mk("x-smoke", { n: "Dust in the Air", p: [0, 0.2, -7], pr: { size: 12, opacity: 0.13, count: 28 } }));
  const fighterA = mk("ch-actor", { n: "Fighter A · Red", p: [-2.4, 0, 1], ry: 90, c: "#8e3030", pr: { pose: "fight", build: "athletic" }, keys: [
    { t: 0, p: [-2.4, 0, 1], ry: 90 }, { t: 3, p: [-0.9, 0, 0.2], ry: 70, interp: "linear" },
    { t: 6, p: [0.1, 0, -0.4], ry: 95, interp: "linear" }, { t: 9, p: [-0.8, 0, -1.2], ry: 125, interp: "linear" },
    { t: 12, p: [0.4, 0, -2.2], ry: 75, interp: "linear" }, { t: 15, p: [1.1, 0, -3.0], ry: 90, interp: "ease" },
  ] });
  const fighterB = mk("ch-runner", { n: "Fighter B · Blue", p: [2.4, 0, -1], ry: -90, c: "#294d78", pr: { pose: "fight", build: "athletic" }, keys: [
    { t: 0, p: [2.4, 0, -1], ry: -90 }, { t: 3, p: [1.0, 0, -0.3], ry: -110, interp: "linear" },
    { t: 6, p: [-0.5, 0, 0.2], ry: -85, interp: "linear" }, { t: 9, p: [0.9, 0, -0.5], ry: -55, interp: "linear" },
    { t: 12, p: [-0.2, 0, -1.6], ry: -105, interp: "linear" }, { t: 15, p: [-1.1, 0, -2.4], ry: -90, interp: "ease" },
  ] });
  add(fighterA, fighterB);
  const master = mk("cam-drone", { n: "CAM A · Fight Geography", p: [0, 8, 9], pr: { focal: 28 }, keys: [
    { t: 0, p: [0, 8, 9], look: [0, 1, -1], interp: "spline" }, { t: 3, p: [-4, 5, 5], look: [0, 1, -0.5], interp: "spline" },
  ] });
  const handheld = mk("cam-gimbal", { n: "CAM B · Impact Handheld", p: [-4, 1.5, 3], pr: { focal: 35 }, keys: [
    { t: 3, p: [-4, 1.5, 3], look: [0, 1, -0.5], params: { focal: 35 } },
    { t: 6, p: [2.8, 1.4, 2], look: [-0.2, 1, 0], params: { focal: 40 }, interp: "linear" },
    { t: 9, p: [-2.8, 1.3, 1.2], look: [0, 1, -0.8], params: { focal: 32 }, interp: "linear" },
  ] });
  const low = mk("cam-tripod", { n: "CAM C · Low Counter", p: [0, 0.55, 4], look: [0, 1, -1], pr: { focal: 50 }, keys: [
    { t: 9, p: [0, 0.55, 4], look: [0, 1, -0.8], params: { focal: 50 } },
    { t: 12, p: [1.2, 0.65, 2.8], look: [-0.2, 1, -1.8], params: { focal: 65 } },
  ] });
  const finish = mk("cam-crane", { n: "CAM D · Final Wide", p: [5, 4, 3], pr: { focal: 35, armLen: 5 }, keys: [
    { t: 12, p: [5, 4, 3], look: [0, 1, -2], interp: "spline" },
    { t: 15, p: [-4, 6, 1], look: [0, 0.8, -2], interp: "spline" },
  ] });
  add(master, handheld, low, finish);
  return {
    objects: objs,
    settings: { name: "Fight Choreography — Warehouse", floor: "concrete" as const, sky: false, ambient: 0.22, exposure: 1.12, fog: true, fogDensity: 0.009, fogColor: "#777b80", shadows: true, bg: "#17191c" },
    shots: [
      shot("01 · Read the space", master, 0, 3, "WS", "Crane", "Establish both fighters, their distance and the obstacles around them."),
      shot("02 · First exchange", handheld, 3, 6, "MS", "Handheld", "A advances; B slips the line and counters. Keep both bodies readable."),
      shot("03 · Reversal", handheld, 6, 9, "MCU", "Track", "The counter lands; A absorbs it, pivots and changes the angle."),
      shot("04 · Low impact", low, 9, 12, "CU", "Dolly", "Low camera catches the decisive dodge and grounded response."),
      shot("05 · Aftermath", finish, 12, 15, "WS", "Crane", "Pull back to reveal the distance reopened and both fighters still standing."),
    ],
    activeCameraId: master.id,
    duration: 15,
  };
}

/* ------------------------------- parkour --------------------------------- */
function parkourRun() {
  const objs: SceneObj[] = [];
  const add = (...items: SceneObj[]) => objs.push(...items);
  add(mk("e-building", { n: "Rooftop Block A", p: [-8, 0, -8], c: "#626d79", pr: { width: 13, depth: 18, floors: 5 } }));
  add(mk("e-building", { n: "Rooftop Block B", p: [8, 0, -24], c: "#7b7770", pr: { width: 13, depth: 18, floors: 6 } }));
  add(mk("s-slab", { n: "Rooftop Launch Platform", p: [0, 2.2, 1], c: "#62676d", pr: { width: 12, depth: 10, height: 0.35, style: "concrete" } }));
  add(mk("s-ramp", { n: "Gap Takeoff Ramp", p: [-1.8, 2.25, -7], ry: 0, c: "#555b62", pr: { width: 3, length: 5, height: 1.2, style: "concrete" } }));
  add(mk("s-slab", { n: "Landing Roof", p: [0, 1.4, -16], c: "#777b80", pr: { width: 8, depth: 7, height: 0.35, style: "concrete" } }));
  add(mk("s-wall", { n: "Vault Wall", p: [2.5, 2.2, -2], c: "#8a8d91", pr: { width: 0.35, height: 2.3, thick: 0.25, style: "concrete" } }));
  add(mk("e-tower", { n: "City Skyline", p: [0, 0, -50] }));
  add(mk("x-fogbank", { n: "Rooftop Haze", p: [0, 0, -22], pr: { size: 22, opacity: 0.08 } }));
  const runner = mk("ch-runner", { n: "Parkour Athlete", p: [-4, 2.55, 3], ry: 90, c: "#d45a2f", pr: { pose: "run", build: "athletic" }, keys: [
    { t: 0, p: [-4, 2.55, 3], ry: 90, interp: "linear" },
    { t: 3, p: [-1.8, 2.55, -3], ry: 90, interp: "linear" },
    { t: 6, p: [0.8, 3.0, -8], ry: 90, interp: "linear" },
    { t: 9, p: [1.2, 1.75, -15], ry: 90, interp: "linear" },
    { t: 12, p: [3.5, 1.75, -20], ry: 90, interp: "linear" },
    { t: 15, p: [5.5, 1.75, -25], ry: 90, interp: "ease" },
  ] });
  add(runner);
  const aerial = mk("cam-drone", { n: "CAM A · Rooftop Chase", p: [-8, 9, 8], pr: { focal: 24 }, keys: [
    { t: 0, p: [-8, 9, 8], look: [-3, 2.5, 1], interp: "spline" }, { t: 3, p: [-5, 7, -5], look: [-1.8, 2.5, -3], interp: "spline" },
  ] });
  const side = mk("cam-gimbal", { n: "CAM B · Vault Side Track", p: [-5, 3.3, -5], pr: { focal: 32 }, keys: [
    { t: 3, p: [-5, 3.3, -5], look: [-1.8, 2.7, -3], interp: "linear" }, { t: 6, p: [5, 3.5, -9], look: [0.8, 3, -8], interp: "linear" },
  ] });
  const landing = mk("cam-tripod", { n: "CAM C · Landing Low", p: [5, 0.7, -12], look: [1, 2, -15], pr: { focal: 40 }, keys: [
    { t: 6, p: [5, 0.7, -12], look: [0.8, 2.8, -8], params: { focal: 40 } }, { t: 9, p: [4, 0.7, -18], look: [1.2, 1.8, -15], params: { focal: 35 } },
  ] });
  const finish = mk("cam-crane", { n: "CAM D · Rooftop Escape", p: [8, 4, -18], pr: { focal: 28, armLen: 5 }, keys: [
    { t: 9, p: [8, 4, -18], look: [1.2, 1.8, -15], interp: "spline" }, { t: 15, p: [-5, 10, -28], look: [5.5, 1.8, -25], interp: "spline" },
  ] });
  add(aerial, side, landing, finish);
  return {
    objects: objs,
    settings: { name: "Parkour Run — Rooftop Gap", floor: "concrete" as const, sky: true, sunAz: 220, sunEl: 28, sunIntensity: 2.8, ambient: 0.36, exposure: 1.08, fog: true, fogDensity: 0.003, fogColor: "#9aa9b7", shadows: true, bg: "#8395a7" },
    shots: [
      shot("01 · Rooftop sprint", aerial, 0, 3, "WS", "Drone", "Aerial chase establishes the runner's line and the gap ahead."),
      shot("02 · The vault", side, 3, 6, "MS", "Track", "Lateral tracking move follows a clean vault over the rooftop obstacle."),
      shot("03 · The gap", landing, 6, 9, "WS", "Pan", "Hold the takeoff, flight and landing in one readable geography."),
      shot("04 · Recovery stride", landing, 9, 12, "MS", "Track", "Low camera follows the landing compression into the next sprint."),
      shot("05 · City reveal", finish, 12, 15, "AERIAL", "Crane", "Crane rises as the runner disappears across the roofline."),
    ],
    activeCameraId: aerial.id,
    duration: 15,
  };
}

/* ----------------------------- fantasy encounter ------------------------ */
function fantasyEncounter() {
  const objs: SceneObj[] = [];
  const add = (...items: SceneObj[]) => objs.push(...items);
  add(mk("e-rock", { n: "Ancient Standing Stone L", p: [-5, 0, -5], c: "#55566c", pr: { size: 4.5, seed: 8 } }));
  add(mk("e-rock", { n: "Ancient Standing Stone R", p: [5, 0, -8], c: "#55566c", pr: { size: 5, seed: 12 } }));
  add(mk("e-pine", { p: [-10, 0, -12], pr: { height: 12 } }), mk("e-dead", { p: [10, 0, -13], pr: { height: 9 } }));
  add(mk("e-mountains", { n: "Distant Mountain Range", p: [0, 0, -28], pr: { radius: 100, count: 30, arc: 220 } }));
  add(mk("x-torch", { n: "Blue Flame Torch L", p: [-3.5, 0, -4], c: "#54a9ff", pr: { intensity: 6, size: 1.2 } }));
  add(mk("x-torch", { n: "Blue Flame Torch R", p: [3.5, 0, -6], c: "#54a9ff", pr: { intensity: 6, size: 1.2 } }));
  add(mk("x-fogbank", { n: "Enchanted Ground Mist", p: [0, 0, -7], c: "#7187bd", pr: { size: 20, opacity: 0.2 } }));
  add(mk("x-smoke", { n: "Magic Dust", p: [0, 1.2, -5], c: "#8d9fff", pr: { size: 5, opacity: 0.2 } }));
  const hero = mk("ch-actor", { n: "Wandering Knight", p: [-2.4, 0, 2], ry: 35, c: "#8b9bb0", pr: { pose: "fight", build: "athletic" }, keys: [
    { t: 0, p: [-2.4, 0, 2], ry: 35 }, { t: 5, p: [-1.2, 0, -1], ry: 15 }, { t: 10, p: [-0.2, 0, -2.5], ry: 0 }, { t: 15, p: [0, 0, -3], ry: 0 },
  ] });
  const wraith = mk("ch-actress", { n: "The Wraith", p: [2.8, 0, -5], ry: 180, c: "#514b83", pr: { pose: "stand", height: 1.9 }, keys: [
    { t: 0, p: [2.8, 0, -5], ry: 180 }, { t: 5, p: [1.8, 0, -5], ry: 180 }, { t: 10, p: [0.8, 0, -5], ry: 180 }, { t: 15, p: [0.8, 0, -5], ry: 180 },
  ] });
  add(hero, wraith);
  add(mk("l-leko", { n: "Moonbeam", p: [-7, 8, -2], look: [0, 1, -4], c: "#91b8ff", pr: { intensity: 7, temp: 9000, angle: 28, beam: true } }));
  add(mk("l-fresnel", { n: "Wraith Backlight", p: [4, 4, -10], look: [0, 1, -5], c: "#8c73ff", pr: { intensity: 5, temp: 9000 } }));
  const reveal = mk("cam-drone", { n: "CAM A · Realm Reveal", p: [0, 12, 9], pr: { focal: 24 }, keys: [
    { t: 0, p: [0, 12, 9], look: [0, 1, -5], interp: "spline" }, { t: 4, p: [-5, 7, 4], look: [0, 1, -5], interp: "spline" },
  ] });
  const heroCam = mk("cam-dolly", { n: "CAM B · Knight Push", p: [-4, 1.6, 2], pr: { focal: 50 }, keys: [
    { t: 4, p: [-4, 1.6, 2], look: [-1, 1.3, -1], params: { focal: 50 } }, { t: 8, p: [-1.8, 1.5, -0.5], look: [0, 1.3, -3], params: { focal: 65 } },
  ] });
  const apparition = mk("cam-gimbal", { n: "CAM C · Wraith Arc", p: [4, 2, -1], pr: { focal: 40 }, keys: [
    { t: 8, p: [4, 2, -1], look: [1, 1.2, -5], interp: "spline" }, { t: 12, p: [-3, 2.2, -2], look: [0.8, 1.2, -5], interp: "spline" },
  ] });
  const final = mk("cam-crane", { n: "CAM D · Standoff Wide", p: [0, 4, 5], pr: { focal: 35, armLen: 5 }, keys: [
    { t: 12, p: [0, 4, 5], look: [0, 1, -4], interp: "spline" }, { t: 15, p: [0, 8, 10], look: [0, 1, -4], interp: "spline" },
  ] });
  add(reveal, heroCam, apparition, final);
  return {
    objects: objs,
    settings: { name: "Fantasy Encounter — The Wraith", floor: "grass" as const, sky: true, sunAz: 35, sunEl: -8, sunIntensity: 0.7, ambient: 0.18, exposure: 1.25, fog: true, fogDensity: 0.018, fogColor: "#263052", shadows: true, bg: "#090d1d" },
    shots: [
      shot("01 · The forbidden stones", reveal, 0, 4, "AERIAL", "Crane", "Reveal the ancient clearing, cold flames and a lone knight entering frame."),
      shot("02 · The approach", heroCam, 4, 8, "MCU", "Dolly", "Push toward the knight as the distant apparition begins to move."),
      shot("03 · The wraith stirs", apparition, 8, 12, "MS", "Orbit", "Arc around the apparition; mist parts and the blue backlight defines its silhouette."),
      shot("04 · The standoff", final, 12, 15, "WS", "Crane", "Rise into a wide two-character standoff; hold the unresolved threat."),
    ],
    activeCameraId: reveal.id,
    duration: 15,
  };
}

/* ------------------------------- horror reveal -------------------------- */
function horrorReveal() {
  const objs: SceneObj[] = [];
  const add = (...items: SceneObj[]) => objs.push(...items);
  add(mk("s-hall", { n: "Abandoned Hospital Corridor", p: [0, 0, -4], c: "#60666a", pr: { width: 3.2, depth: 22, height: 3.6, style: "concrete", floorStyle: "tile", openSide: "front", doorway: false, windows: false } }));
  add(mk("s-door-metal", { n: "End Door", p: [0, 0, -14.8], c: "#41464c" }));
  add(mk("l-neon", { n: "Flickering Corridor Tube", p: [0, 3.1, -7], c: "#a9d5d5", pr: { intensity: 2.4, temp: 7500 } }));
  add(mk("l-neon", { n: "End Light", p: [0, 2.9, -13.5], c: "#b6e3dc", pr: { intensity: 1.5, temp: 8000 } }));
  add(mk("x-fogbank", { n: "Floor Fog", p: [0, 0, -10], pr: { size: 12, opacity: 0.2 } }));
  add(mk("x-smoke", { n: "Doorway Haze", p: [0, 0.3, -14], pr: { size: 4, opacity: 0.18 } }));
  const shadow = mk("ch-actor", { n: "Figure in the Doorway", p: [0, 0, -13.5], ry: 180, c: "#17191c", pr: { pose: "stand", build: "slim", height: 1.95 }, keys: [
    { t: 0, p: [0, 0, -13.5], ry: 180 }, { t: 10, p: [0, 0, -13.5], ry: 180 }, { t: 15, p: [0, 0, -11.8], ry: 180 },
  ] });
  add(shadow);
  const creep = mk("cam-dolly", { n: "CAM A · Slow Corridor Creep", p: [0, 1.5, 7], pr: { focal: 35 }, keys: [
    { t: 0, p: [0, 1.5, 7], look: [0, 1.2, -13], params: { focal: 35 }, interp: "ease" }, { t: 7, p: [0, 1.5, -1], look: [0, 1.2, -13], params: { focal: 40 }, interp: "ease" },
  ] });
  const detail = mk("cam-tripod", { n: "CAM B · Door Detail", p: [-2.4, 1.3, -8], look: [0, 1.2, -14], pr: { focal: 70 }, keys: [
    { t: 7, p: [-2.4, 1.3, -8], look: [0, 1.2, -14], params: { focal: 70 } }, { t: 11, p: [-1.6, 1.4, -10], look: [0, 1.2, -13], params: { focal: 85 } },
  ] });
  const reveal = mk("cam-gimbal", { n: "CAM C · Sudden Reveal", p: [0.5, 1.5, -3], pr: { focal: 50 }, keys: [
    { t: 11, p: [0.5, 1.5, -3], look: [0, 1.1, -13], params: { focal: 50 } }, { t: 15, p: [0.2, 1.4, -6], look: [0, 1.1, -12], params: { focal: 50 }, interp: "linear" },
  ] });
  add(creep, detail, reveal);
  return {
    objects: objs,
    settings: { name: "Horror Reveal — The Corridor", floor: "concrete" as const, sky: false, ambient: 0.08, exposure: 1.25, fog: true, fogDensity: 0.022, fogColor: "#899497", shadows: true, bg: "#070a0d" },
    shots: [
      shot("01 · Empty corridor", creep, 0, 7, "WS", "Dolly", "Slow, nearly imperceptible push through an apparently empty corridor."),
      shot("02 · Something moved", detail, 7, 11, "CU", "Zoom", "A distant door shifts; hold the dark shape barely visible in the haze."),
      shot("03 · The reveal", reveal, 11, 15, "MCU", "Track", "The figure advances one measured step as the camera retreats; cut before contact."),
    ],
    activeCameraId: creep.id,
    duration: 15,
  };
}


/* -------------------------- two women bickering ------------------------- */
function twoWomenBickering() {
  const objs: SceneObj[] = [];
  const add = (...items: SceneObj[]) => objs.push(...items);

  add(mk("s-room", { n: "Apartment Living Room", p: [0, 0, -4], c: "#82796d", pr: { width: 9, depth: 11, height: 3.5, floorStyle: "wood", style: "plaster", openSide: "front", windows: true } }));
  add(mk("f-sofa", { n: "Charcoal Sofa", p: [0, 0, -7], ry: 180, c: "#343b45", s: 1.15 }));
  add(mk("f-coffee", { n: "Coffee Table", p: [0, 0, -5.2], c: "#60432f", s: 1.05 }));
  add(mk("f-plant", { n: "Corner Plant", p: [-3.6, 0, -6.4], s: 1.3 }));
  add(mk("f-floor", { n: "Area Rug", p: [0, 0.02, -3.8], c: "#85786c", pr: { width: 5.5, depth: 4, height: 0.025, style: "carpet" } }));
  add(mk("l-floor", { n: "Warm Practical Lamp", p: [3.4, 0, -6.2], c: "#f4c58d", pr: { intensity: 3.5, temp: 2900 } }));
  add(mk("l-softbox", { n: "Soft Key", p: [-3.8, 3.5, 1.5], look: [0, 1.2, -4], c: "#f3dfc5", pr: { intensity: 5, temp: 4700 } }));
  add(mk("l-panel", { n: "Cool Window Fill", p: [4, 2.8, -1.2], look: [0, 1.1, -4], c: "#b6d7f4", pr: { intensity: 2.2, temp: 6800 } }));

  // Maya: taller/athletic, red jacket, dark trousers. Nina: shorter/slim,
  // teal blazer, ivory trousers. Wardrobe contrast stays readable in every angle.
  const maya = mk("ch-actress", {
    n: "MAYA · Red Jacket / Dark Trousers", p: [-1.05, 0, -3.2], ry: 78, c: "#c62835",
    pr: { pose: "talk", build: "athletic", height: 1.72, pants: "#24252b", skin: "#d5a17f", hair: "#241b1b" },
    keys: [
      { t: 0, p: [-1.05, 0, -3.2], ry: 78 },
      { t: 4, p: [-0.9, 0, -3.2], ry: 72 },
      { t: 8, p: [-1.15, 0, -3.15], ry: 88 },
      { t: 10, p: [-1.05, 0, -3.2], ry: 78 },
      { t: 15, p: [-1.05, 0, -3.2], ry: 78 },
    ],
  });
  const nina = mk("ch-actress", {
    n: "NINA · Teal Blazer / Ivory Trousers · Runs Away", p: [1.05, 0, -3.2], ry: -78, c: "#167f79",
    pr: { pose: "run", build: "slim", height: 1.62, pants: "#e8dfca", skin: "#edc5a4", hair: "#5a3422" },
    keys: [
      { t: 0, p: [1.05, 0, -3.2], ry: -78 },
      { t: 7.8, p: [1.05, 0, -3.2], ry: -82 },
      { t: 9.2, p: [1.25, 0, -3.55], ry: 155 },
      { t: 11.2, p: [2.2, 0, -5.4], ry: 180, interp: "linear" },
      { t: 15, p: [4.4, 0, -8.6], ry: 180, interp: "linear" },
    ],
  });
  add(maya, nina);

  const twoShot = mk("cam-dolly", { n: "CAM A · Tight Two-shot", p: [0, 1.55, 0.6], look: [0, 1.25, -3.2], pr: { focal: 48 }, keys: [
    { t: 0, p: [0, 1.55, 0.6], look: [0, 1.25, -3.2], params: { focal: 48 } },
    { t: 1.5, p: [0, 1.5, 0.25], look: [0, 1.25, -3.2], params: { focal: 55 } },
  ] });
  const mayaCU = mk("cam-tripod", { n: "CAM B · Maya Tight Close-up", p: [-2.55, 1.55, -0.8], look: [-1.05, 1.35, -3.2], pr: { focal: 90 }, keys: [
    { t: 1.5, p: [-2.55, 1.55, -0.8], look: [-1.05, 1.35, -3.2], params: { focal: 90 } },
    { t: 3, p: [-2.35, 1.5, -1], look: [-1.05, 1.35, -3.2], params: { focal: 100 } },
  ] });
  const ninaCU = mk("cam-tripod", { n: "CAM C · Nina Reverse Close-up", p: [2.55, 1.5, -0.8], look: [1.05, 1.3, -3.2], pr: { focal: 90 }, keys: [
    { t: 3, p: [2.55, 1.5, -0.8], look: [1.05, 1.3, -3.2], params: { focal: 90 } },
    { t: 4.5, p: [2.35, 1.48, -1], look: [1.05, 1.3, -3.2], params: { focal: 100 } },
  ] });
  const handInsert = mk("cam-compact", { n: "CAM D · Hands and Pointing Insert", p: [0, 0.95, -1], look: [0, 1, -3.1], pr: { focal: 75 }, keys: [
    { t: 4.5, p: [0, 0.95, -1], look: [0, 1, -3.1], params: { focal: 75 } },
    { t: 5.8, p: [-0.35, 1, -1.3], look: [0, 1, -3.1], params: { focal: 85 } },
  ] });
  const profile = mk("cam-gimbal", { n: "CAM E · Side Profile Drift", p: [-3.2, 1.45, -3.8], look: [0, 1.25, -3.2], pr: { focal: 55 }, keys: [
    { t: 5.8, p: [-3.2, 1.45, -3.8], look: [0, 1.25, -3.2], params: { focal: 55 } },
    { t: 7.3, p: [3.2, 1.45, -3.8], look: [0, 1.25, -3.2], params: { focal: 55 }, interp: "linear" },
  ] });
  const reaction = mk("cam-gimbal", { n: "CAM F · Nina Reaction Push", p: [2.2, 1.4, -1.1], look: [1.05, 1.3, -3.2], pr: { focal: 95 }, keys: [
    { t: 7.3, p: [2.2, 1.4, -1.1], look: [1.05, 1.3, -3.2], params: { focal: 95 } },
    { t: 9.2, p: [2, 1.42, -1.35], look: [1.05, 1.3, -3.2], params: { focal: 105 } },
  ] });
  const backFollow = mk("cam-gimbal", { n: "CAM G · Rear Follow on Nina", p: [1.2, 1.55, -1.1], look: [1.5, 1.25, -4.2], pr: { focal: 45 }, keys: [
    { t: 9.2, p: [1.2, 1.55, -1.1], look: [1.5, 1.25, -4.2], params: { focal: 45 } },
    { t: 11.2, p: [2.1, 1.55, -3.8], look: [2.2, 1.25, -5.4], params: { focal: 50 }, interp: "linear" },
  ] });
  const frontRun = mk("cam-dolly", { n: "CAM H · Nina Front Run", p: [3.4, 1.5, -10.8], look: [2.5, 1.25, -6.5], pr: { focal: 50 }, keys: [
    { t: 11.2, p: [3.4, 1.5, -10.8], look: [2.2, 1.25, -5.4], params: { focal: 50 } },
    { t: 13.1, p: [4.4, 1.5, -11.8], look: [3.2, 1.25, -7.2], params: { focal: 55 }, interp: "linear" },
  ] });
  const wideExit = mk("cam-crane", { n: "CAM I · Wide Room Exit", p: [0, 6.5, 3.5], look: [1.5, 1, -5.2], pr: { focal: 30, armLen: 5 }, keys: [
    { t: 13.1, p: [0, 6.5, 3.5], look: [1.5, 1, -5.2], params: { focal: 30 } },
    { t: 15, p: [-1.5, 8, 1.5], look: [2.5, 1, -6.2], params: { focal: 28 }, interp: "spline" },
  ] });
  add(twoShot, mayaCU, ninaCU, handInsert, profile, reaction, backFollow, frontRun, wideExit);

  return {
    objects: objs,
    settings: { name: "Two Women Bickering — Runaway Coverage", floor: "wood" as const, sky: false, ambient: 0.28, exposure: 1.05, bg: "#17191e", shadows: true, fog: false },
    shots: [
      shot("01 · Argument in progress", twoShot, 0, 1.5, "MCU", "Dolly", "Tight two-shot locks the geography: Maya in red screen-left, Nina in teal screen-right."),
      shot("02 · Maya snaps", mayaCU, 1.5, 3, "CU", "Dolly", "Maya leans forward, brows pinched and jaw tight; she cuts Nina off."),
      shot("03 · Nina fires back", ninaCU, 3, 4.5, "CU", "Dolly", "Reverse close-up: Nina narrows her eyes and answers sharply."),
      shot("04 · Heated gestures", handInsert, 4.5, 5.8, "CU", "Track", "Hands cut across frame; the red sleeve and teal sleeve make the exchange readable."),
      shot("05 · Neither backs down", profile, 5.8, 7.3, "MS", "Track", "Side drift reveals both opposing profiles and keeps their eyelines consistent."),
      shot("06 · The last word", reaction, 7.3, 9.2, "ECU", "Dolly", "Nina's expression hardens; she breaks eye contact, turns away and decides to leave."),
      shot("07 · Back view — she runs", backFollow, 9.2, 11.2, "MS", "Track", "Camera follows behind Nina; her teal back and ivory trousers stay visible as she runs deeper into the room."),
      shot("08 · Front view — running away", frontRun, 11.2, 13.1, "MCU", "Track", "Frontal tracking view catches Nina running toward camera, still visibly upset."),
      shot("09 · Wide exit", wideExit, 13.1, 15, "WS", "Crane", "Pull up and out to a wide room view: Nina escapes into the back of the room while Maya remains alone."),
    ],
    activeCameraId: twoShot.id,
    duration: 15,
  };
}

export const TEMPLATES: Template[] = [
  { id: "velocity-chase", name: "Velocity Chase", icon: "⚡", desc: "High-speed pursuit with rapid aerial, gimbal, side-track and road-level camera moves.", tags: ["high-speed", "action", "multi-camera", "keyframes"], build: velocityChase },
  { id: "wedding-film", name: "Wedding Film", icon: "💍", desc: "Golden-hour ceremony, intimate vows, ring detail and a first-dance orbit.", tags: ["wedding", "romance", "event", "15-second"], build: weddingFilm },
  { id: "fight-choreo", name: "Fight Choreography", icon: "🥊", desc: "Readable warehouse fight with an opening geography shot, exchanges, reversal and aftermath.", tags: ["fight", "stunt", "action", "15-second"], build: fightChoreo },
  { id: "parkour-run", name: "Parkour Run", icon: "🏃", desc: "Rooftop sprint, vault, gap crossing, landing recovery and aerial escape reveal.", tags: ["parkour", "stunts", "rooftop", "15-second"], build: parkourRun },
  { id: "fantasy-encounter", name: "Fantasy Encounter", icon: "🧙", desc: "A wandering knight faces a wraith among ancient stones, cold fire and enchanted mist.", tags: ["fantasy", "magic", "creature", "15-second"], build: fantasyEncounter },
  { id: "horror-reveal", name: "Horror Reveal", icon: "👁️", desc: "A slow corridor creep builds to a shadow reveal and a final unsettling advance.", tags: ["horror", "suspense", "thriller", "15-second"], build: horrorReveal },
  { id: "two-women-bickering", name: "Two Women Bickering", icon: "💢", desc: "A 15-second multi-angle argument that escalates into Nina running away, covered from behind, head-on and in a final wide shot.", tags: ["dialogue", "drama", "close-ups", "multi-camera", "15-second"], build: twoWomenBickering },
  { id: "street", name: "Downtown Chase", icon: "🚓", desc: "Action sequence with crane, drone & gimbal cameras, animated cars and a 4-shot list.", tags: ["exterior", "action", "keyframes"], build: street },
  { id: "interview", name: "Three-Point Interview", icon: "🎙️", desc: "Classic sit-down: key/fill/rim, flags, silk, boom op, video village and 3 cameras.", tags: ["studio", "lighting", "documentary"], build: interview },
  { id: "noir", name: "Noir Office", icon: "🕵️", desc: "Window light through venetian blinds, haze, fedora detective and a dolly push-in.", tags: ["interior", "moody", "shadows"], build: noir },
  { id: "camp", name: "Campfire Night", icon: "🔥", desc: "Forest clearing lit by fire, stars & fog — drone orbit plus gimbal push.", tags: ["night", "nature", "drone"], build: camp },
  { id: "product", name: "Product Shoot", icon: "🍾", desc: "Infinity cove, hero bottle, softboxes and a spline orbit with rack focus.", tags: ["commercial", "macro"], build: product },
  { id: "green", name: "Green Screen Plate", icon: "🟩", desc: "Chroma stage with lateral dolly and a walking hero for VFX plates.", tags: ["vfx", "stage"], build: green },
];
