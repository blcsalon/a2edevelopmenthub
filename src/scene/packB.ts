import type { SceneObj, Vec3 } from "../types";
import { rng } from "../utils/math";
import { mk, shot, type Template } from "./templates";

type Built = ReturnType<Template["build"]>;
const yawTo = (dx: number, dz: number) => (Math.atan2(dx, dz) * 180) / Math.PI;

/* ============================================================================
   5. MEDITERRANEAN VILLA ESTATE
   ============================================================================ */
function villaEstate(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  const r = rng(51);
  add(mk("vil-hills", { n: "Tuscan Hills", p: [0, -0.5, -260], pr: { size: 320, height: 24, seed: 4 }, c: "#a8b27a" }));
  add(mk("vil-med-loggia", { n: "Villa Aurelia", p: [0, 0, -18], pr: { width: 19, depth: 12, floors: 2, wing: true, loggia: true }, c: "#ead9b8" }));
  // arrival: gate, walls, driveway, fountain
  add(mk("vil-gate", { n: "Estate Gate", p: [0, 0, 34], pr: { width: 4.6, open: 0 }, c: "#d8cfb8", keys: [{ t: 0, params: { open: 0 }, interp: "ease" }, { t: 4, params: { open: 95 } }] }));
  [-1, 1].forEach((s) => {
    add(mk("s-wall", { n: "Estate Wall", p: [s * 14.4, 0, 34], pr: { width: 22, height: 2.4, thick: 0.4, style: "plaster" }, c: "#e3d6bc" }));
    add(mk("s-wall", { n: "Side Wall", p: [s * 25.4, 0, 2], ry: 90, pr: { width: 64, height: 2.4, thick: 0.4, style: "plaster" }, c: "#e3d6bc" }));
  });
  add(mk("s-slab", { n: "Driveway Pavers", p: [0, 0, 12], pr: { width: 5.2, depth: 44, height: 0.03, style: "tile" }, c: "#d9cdb4" }));
  add(mk("s-slab", { n: "Roundabout Pavers", p: [0, 0, 8], pr: { width: 9, depth: 9, height: 0.04, style: "plaster" }, c: "#d6cba8" }));
  add(mk("vil-fountain", { n: "Courtyard Fountain", p: [0, 0.04, 8], pr: { tiers: 3, spray: 2.4, size: 1.3 }, c: "#cfc7b2" }));
  for (let i = 0; i < 8; i++) {
    const z = 30 - i * 5.4;
    [-1, 1].forEach((s) => add(mk("vil-cypress", { n: "Cypress", p: [s * 5.8, 0, z], pr: { kind: "cypress", height: 8 + r() * 2.5, seed: i + 1 } })));
  }
  for (let i = 0; i < 4; i++) [-1, 1].forEach((s) => add(mk("vil-hedge", { n: "Hedge", p: [s * 3.9, 0, 28 - i * 6.4], ry: 90, pr: { kind: "hedge", length: 5.6, height: 0.9 }, c: "#3a7a3d" })));
  [-1, 1].forEach((s) => {
    add(mk("vil-spiral", { n: "Topiary", p: [s * 3.4, 0, -5.4] }));
    add(mk("vil-bed", { n: "Flower Bed", p: [s * 8.6, 0, -6.2], pr: { kind: "flower bed", length: 6, palette: s > 0 ? "sunset" : "mixed" } }));
    add(mk("vil-planters", { n: "Planters", p: [s * 5, 0, -8.2], pr: { kind: "planter row", length: 3.4 } }));
  });
  add(mk("v-sports", { n: "Sports Car", p: [-5.2, 0, 13], ry: 78, c: "#d12a1c" }));
  add(mk("v-sedan", { n: "Limousine", p: [5.4, 0, 3.4], ry: -98, c: "#111214" }));
  add(mk("off-exec", { n: "Chauffeur", p: [4.0, 0, 2.2], ry: -150, c: "#111214", pr: { held: "none" } }));
  // arrivals walking to the door
  add(mk("off-exec", { n: "Guest of Honour", p: [-0.55, 0, 22], ry: 0, keys: [{ t: 0, p: [-0.6, 0, 24], ry: 0, interp: "linear" }, { t: 22, p: [-0.6, 0, -7.4], ry: 0, interp: "linear" }], pr: { pose: "walk", held: "none", speed: 1 } }));
  add(mk("w-bridesmaid", { n: "Companion", p: [0.55, 0, 22], keys: [{ t: 0, p: [0.6, 0, 24.4], ry: 0, interp: "linear" }, { t: 22, p: [0.6, 0, -7.4], ry: 0, interp: "linear" }], c: "#c0392b", pr: { pose: "walk", held: "none", pants: "#c0392b", speed: 1 } }));
  add(mk("w-groomsman", { n: "Butler", p: [1.2, 0, -8.2], ry: 0, c: "#16171a", pr: { pose: "stand", pants: "#16171a" } }));
  // pool terrace
  add(mk("vil-pool", { n: "Infinity Pool", p: [0, 0, -33], pr: { width: 12, length: 5.5, deck: 2.4, light: true }, c: "#eee7d6" }));
  for (let i = 0; i < 5; i++) {
    add(mk("sea-lounger", { n: "Lounger", p: [-5 + i * 2.5, 0.12, -28.9], ry: 0, c: "#f4f1ea" }));
    add(mk("sea-lounger", { n: "Lounger", p: [-5 + i * 2.5, 0.12, -37.1], ry: 180, c: "#f4f1ea" }));
  }
  add(mk("sea-umbrella", { p: [-6.8, 0.12, -31], c: "#f4f1ea" }), mk("sea-umbrella", { p: [6.8, 0.12, -35], c: "#f4f1ea" }));
  add(mk("sea-swimmer-f", { n: "Sunbather", p: [-2.5, 0.45, -28.5], ry: 180, pr: { pose: "sit" }, c: "#ffb74d" }));
  add(mk("sea-swimmer", { n: "Poolside", p: [4.2, 0.12, -30.2], ry: 160, pr: { pose: "wave" }, c: "#e53935" }));
  add(mk("vil-fountain", { n: "Terrace Fountain", p: [13, 0, -33], pr: { tiers: 1, size: 0.8 }, c: "#cfc7b2" }));
  // dining pergola
  add(mk("w-pergola", { n: "Dining Pergola", p: [-17, 0, -31], pr: { width: 4.6, height: 3.0, lush: 1.1, palette: "white" } }));
  add(mk("w-banquet", { n: "Dining Table", p: [-17, 0, -31], pr: { seats: 6, diameter: 1.7, centerpiece: "candles", palette: "white", chairColor: "#e8dcc0" }, c: "#f4f1ea" }));
  for (let s = 0; s < 6; s++) {
    if (s === 4) continue;
    const a = (s / 6) * Math.PI * 2;
    add(mk(s % 2 ? "w-guest-m" : "w-guest-f", { p: [-17 + Math.sin(a) * (0.85 + 0.28), 0, -31 + Math.cos(a) * (0.85 + 0.28)], ry: (a * 180) / Math.PI + 180, pr: { pose: s === 1 ? "talk" : "sit" }, c: ["#7ea6a0", "#4a5a74", "#c58a9a", "#3b4a63"][s % 4] }));
  }
  add(mk("w-bistro", { n: "Pergola Lights", p: [-17, 3.0, -31], pr: { length: 4.6, sag: 0.2, strands: 3, glow: 1.1, light: false } }));
  // olive groves + backdrop
  for (let i = 0; i < 18; i++) add(mk("vil-olive", { n: "Olive", p: [(r() > 0.5 ? 1 : -1) * (34 + r() * 36), 0, -40 - r() * 55], pr: { kind: "olive", height: 4 + r() * 1.8, seed: i + 2 }, c: "#7f9466", ry: r() * 360 }));
  for (let i = 0; i < 10; i++) add(mk("vil-cypress", { p: [(r() - 0.5) * 120, 0, -100 - r() * 20], pr: { kind: "cypress", height: 9 + r() * 3, seed: i } }));
  // cameras
  const camA = mk("cam-drone", {
    n: "CAM A · Drone reveal",
    p: [-60, 25, 70],
    pr: { focal: 24, sensor: "m43", aspect: "2.39", frustum: false },
    keys: [
      { t: 0, p: [-60, 26, 74], look: [0, 4, -18], interp: "spline" },
      { t: 8, p: [-14, 16, 42], look: [0, 5, -16], interp: "spline" },
      { t: 15, p: [8, 10, 12], look: [0, 6, -18], interp: "spline" },
      { t: 22, p: [6, 6.5, -2], look: [0, 4, -18], interp: "spline" },
    ],
  });
  const camB = mk("cam-gimbal", {
    n: "CAM B · Steadicam approach",
    p: [0, 1.6, 30],
    pr: { focal: 28, frustum: false },
    keys: [
      { t: 0, p: [-2.4, 1.6, 27], look: [-0.6, 1.4, 24], interp: "linear" },
      { t: 12, p: [-2.2, 1.6, 8], look: [-0.6, 1.4, 4.5], interp: "linear" },
      { t: 22, p: [-2.0, 1.6, -3.5], look: [-0.6, 1.4, -7.4] },
    ],
  });
  const camC = mk("cam-crane", {
    n: "CAM C · Pool crane",
    p: [10, 3, -22],
    pr: { focal: 32, armLen: 6, frustum: false },
    keys: [
      { t: 0, p: [10, 2.2, -22], look: [0, 0.6, -33] },
      { t: 22, p: [10, 5.4, -23], look: [-8, 1.6, -33] },
    ],
  });
  const camD = mk("cam-tripod", { n: "CAM D · Fountain CU", p: [3.4, 1.3, 14], look: [0, 1.8, 8], pr: { focal: 70, aspect: "1.85", frustum: false } });
  add(camA, camB, camC, camD);
  return {
    objects: o,
    settings: { name: "Mediterranean Villa Estate", floor: "grass", sky: true, sunAz: 200, sunEl: 48, sunIntensity: 3.0, ambient: 0.5, exposure: 1.0, fog: true, fogDensity: 0.0008, fogColor: "#cfe0f0", shadows: true },
    shots: [
      shot("1 · Hillside reveal", camA, 0, 8, "AERIAL", "Drone", "Drone clears the hill, the villa appears behind the cypress avenue."),
      shot("2 · Arrival on foot", camB, 8, 15, "MS", "Handheld", "Steadicam walks the drive with the guests."),
      shot("3 · Fountain & facade", camD, 15, 18.5, "CU", "Static", "Telephoto compression on the water jets and loggia."),
      shot("4 · Pool terrace", camC, 18.5, 22, "WS", "Crane", "Crane drifts over the pool at siesta hour."),
    ],
    activeCameraId: camA.id,
    duration: 22,
  };
}

/* ============================================================================
   6. VILLA INTERIOR — GRAND SALON
   ============================================================================ */
function salon(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  add(mk("s-room", { n: "Grand Salon", p: [0, 0, 0], c: "#d8c7a4", pr: { width: 14, depth: 10, height: 4.6, style: "plaster", floorStyle: "checker", openSide: "front", cutaway: true, ceiling: true, windows: true, doorway: false } }));
  add(mk("vil-fireplace", { n: "Marble Fireplace", p: [0, 0, -4.65], pr: { height: 2.9, intensity: 4.5 } }));
  add(mk("f-mirror", { n: "Gilt Mirror", p: [0, 3.3, -4.93], pr: { art: "mirror", width: 1.5, height: 1.2 }, c: "#b59a63" }));
  add(mk("f-shelf", { n: "Library L", p: [-3.7, 0, -4.8], pr: { width: 2.2, height: 3.3, shelves: 6, seed: 7 }, c: "#4a3426" }), mk("f-shelf", { n: "Library R", p: [3.7, 0, -4.8], pr: { width: 2.2, height: 3.3, shelves: 6, seed: 12 }, c: "#4a3426" }));
  add(mk("f-frame", { n: "Portrait", p: [-6.93, 2.4, -2.4], ry: 90, pr: { art: "portrait", width: 1.0, height: 1.3 }, c: "#b59a63" }), mk("f-frame", { n: "Landscape", p: [6.93, 2.4, -2.4], ry: -90, pr: { art: "landscape", width: 1.6, height: 1.0 }, c: "#b59a63" }));
  add(mk("s-curtain", { n: "Drape L", p: [-6.78, 0.35, -3.0], ry: 90, pr: { width: 2.4, height: 3.6, folds: 14 }, c: "#7a1f2b" }), mk("s-curtain", { n: "Drape R", p: [6.78, 0.35, -3.0], ry: -90, pr: { width: 2.4, height: 3.6, folds: 14 }, c: "#7a1f2b" }));
  add(mk("s-curtain", { n: "Drape L2", p: [-6.78, 0.35, 3.0], ry: 90, pr: { width: 2.4, height: 3.6, folds: 14 }, c: "#7a1f2b" }), mk("s-curtain", { n: "Drape R2", p: [6.78, 0.35, 3.0], ry: -90, pr: { width: 2.4, height: 3.6, folds: 14 }, c: "#7a1f2b" }));
  // conversation area
  add(mk("s-rug", { n: "Persian Rug", p: [1.6, 0.011, 1.1], pr: { width: 5, depth: 3.8, height: 0.02, style: "carpet" }, c: "#6b2d3a" }));
  add(mk("f-chester", { n: "Sofa A", p: [1.6, 0, -0.8], ry: 0, pr: { seats: 3, kind: "chesterfield" }, c: "#5b2a26" }));
  add(mk("f-chester", { n: "Sofa B", p: [1.6, 0, 3.0], ry: 180, pr: { seats: 3, kind: "chesterfield" }, c: "#5b2a26" }));
  add(mk("f-coffee", { p: [1.6, 0, 1.1], pr: { width: 1.3, depth: 0.7, height: 0.42 }, c: "#3a2418" }));
  add(mk("f-arm", { n: "Armchair L", p: [-0.9, 0, 1.1], ry: 90, c: "#2f4558" }), mk("f-arm", { n: "Armchair R", p: [4.1, 0, 1.1], ry: -90, c: "#2f4558" }));
  add(mk("p-wine", { p: [1.3, 0.42, 1.1] }), mk("p-bottle", { p: [1.8, 0.42, 1.0] }), mk("p-books", { p: [1.9, 0.42, 1.3], pr: { count: 4 } }), mk("w-vase", { p: [1.6, 0.42, 1.1], s: 0.45, pr: { palette: "red" } }));
  add(mk("w-piano", { n: "Steinway", p: [-4.6, 0, -1.4], ry: -90 }));
  add(mk("w-musician", { n: "Pianist", p: [-3.05, 0, -1.4], ry: -90, pr: { pose: "sit" } }));
  // dining
  add(mk("f-table", { n: "Dining Table", p: [-3.6, 0, 3.4], pr: { width: 4.4, depth: 1.2, height: 0.76 }, c: "#3a2418" }));
  [-1.5, -0.5, 0.5, 1.5].forEach((dx) => {
    add(mk("f-dchair", { p: [-3.6 + dx, 0, 2.5], ry: 0, c: "#6b3d2a" }), mk("f-dchair", { p: [-3.6 + dx, 0, 4.3], ry: 180, c: "#6b3d2a" }));
  });
  add(mk("p-candle", { p: [-4.6, 0.76, 3.4], s: 1.5 }), mk("p-candle", { p: [-2.6, 0.76, 3.4], s: 1.5 }), mk("w-vase", { p: [-3.6, 0.76, 3.4], s: 0.6, pr: { palette: "red" } }));
  [-1.5, 1.5].forEach((dx) => add(mk("p-wine", { p: [-3.6 + dx, 0.76, 3.0] }), mk("p-wine", { p: [-3.6 + dx, 0.76, 3.8] }), mk("p-plate", { p: [-3.6 + dx * 0.7, 0.76, 3.0] })));
  // stairs + balcony
  add(mk("s-stairs", { n: "Grand Stair", p: [6.1, 0, 2.9], pr: { steps: 12, width: 1.4, rise: 0.2, run: 0.28, style: "wood", rail: true }, c: "#8a6a47" }));
  add(mk("s-slab", { n: "Mezzanine", p: [6.1, 2.25, -1.6], pr: { width: 1.7, depth: 5.6, height: 0.15, style: "wood" } }));
  add(mk("e-iron", { n: "Balustrade", p: [5.3, 2.4, -1.6], ry: 90, pr: { length: 5.6, kind: "iron" }, c: "#1b1c20" }));
  // lighting
  add(mk("l-chandelier", { n: "Chandelier Salon", p: [1.6, 3.35, 0.9], pr: { intensity: 3.6, temp: 2600 } }));
  add(mk("l-chandelier", { n: "Chandelier Dining", p: [-3.6, 3.35, 3.4], pr: { intensity: 3.2, temp: 2600 } }));
  add(mk("l-chandelier", { n: "Chandelier Music", p: [-4.4, 3.35, -1.4], pr: { intensity: 2.2, temp: 2700 } }));
  add(mk("l-sconce", { n: "Sconce L", p: [-5.6, 2.4, -4.93], pr: { intensity: 2.2 } }), mk("l-sconce", { n: "Sconce R", p: [5.6, 2.4, -4.93], pr: { intensity: 2.2 } }));
  add(mk("l-softbox", { n: "Moonlight Window", p: [-10.4, 2.0, -3.0], look: [-5, 1.6, -3.0], pr: { width: 2.2, height: 2.2, intensity: 5, temp: 8200, stand: false } }));
  // people
  add(mk("off-exec", { n: "Host", p: [0.9, 0, -3.5], ry: 15, pr: { pose: "talk", held: "none", outfit: "tux" }, c: "#16171a" }));
  add(mk("w-bridesmaid", { n: "Hostess", p: [2.2, 0, -3.3], ry: -20, c: "#8e2a3b", pr: { pose: "talk", held: "champagne", pants: "#8e2a3b" } }));
  add(mk("w-guest-m", { n: "Guest on sofa", p: [0.9, 0, -0.72], ry: 0, pr: { pose: "sit", held: "champagne" }, c: "#3b4a63" }));
  add(mk("w-guest-f", { n: "Guest on sofa", p: [2.3, 0, -0.72], ry: 0, pr: { pose: "sit", held: "champagne" }, c: "#7ea6a0" }));
  add(mk("w-guest-m", { n: "Guest opposite", p: [1.5, 0, 2.95], ry: 180, pr: { pose: "talk" }, c: "#5d4a3a" }));
  add(mk("w-guest-f", { p: [-5.8, 0, 0.6], ry: -60, c: "#c58a9a", pr: { pose: "stand", held: "champagne", pants: "#c58a9a" } }));
  add(mk("w-guest-f", { n: "Mezzanine guest", p: [6.1, 2.4, -2.6], ry: -90, c: "#a9b8d6", pr: { pose: "talk", pants: "#a9b8d6", held: "champagne" } }));
  [-4.6, -2.6, -0.6].forEach((x, i) => add(mk(i % 2 ? "w-guest-m" : "w-guest-f", { n: "Diner", p: [x + 0.5, 0, 2.5], ry: 0, pr: { pose: i === 1 ? "talk" : "sit" }, c: ["#7ea6a0", "#4a5a74", "#c58a9a"][i] })));
  add(mk("w-guest-m", { n: "Diner", p: [-3.1, 0, 4.3], ry: 180, pr: { pose: "sit" }, c: "#3b4a63" }));
  const waltz = (off: number, rr: number) =>
    [0, 1, 2, 3, 4].map((k) => {
      const a = (k / 4) * Math.PI * 2 + off;
      return { t: k * 4, p: [-2.2 + Math.cos(a) * rr, 0, 0.9 + Math.sin(a) * rr] as Vec3, ry: -(a * 180) / Math.PI + (off ? 90 : -90), interp: "spline" as const };
    });
  add(mk("w-groom", { n: "Dancer 1", p: waltz(0, 1)[0].p, keys: waltz(0, 1) }), mk("w-bride", { n: "Dancer 2", p: waltz(0.2, 0.62)[0].p, keys: waltz(0.2, 0.62), c: "#2d4a63", pr: { pose: "stand", outfit: "gown", hat: "none", held: "none", pants: "#2d4a63" } }));
  // cameras
  const camA = mk("cam-dolly", {
    n: "CAM A · Dolly in",
    p: [0, 1.5, 9.5],
    pr: { focal: 28, aspect: "2.39", trackLen: 10, frustum: false },
    keys: [
      { t: 0, p: [0.4, 1.55, 9.6], look: [0, 1.6, -4.6], interp: "ease" },
      { t: 12, p: [0.4, 1.55, 2.4], look: [0.2, 1.7, -4.4] },
    ],
  });
  const camB = mk("cam-shoulder", {
    n: "CAM B · Handheld waltz",
    p: [-2.2, 1.5, 3.8],
    pr: { focal: 32, frustum: false },
    keys: [0, 1, 2, 3, 4].map((k) => {
      const a = (k / 4) * Math.PI * 2 + 1.2;
      return { t: k * 3, p: [-2.2 + Math.cos(a) * 3.0, 1.55, 0.9 + Math.sin(a) * 3.0] as Vec3, look: [-2.2, 1.35, 0.9] as Vec3, interp: "spline" as const };
    }),
  });
  const camC = mk("cam-tripod", { n: "CAM C · Fireplace OTS", p: [4.9, 1.35, 2.3], look: [1.0, 1.6, -3.6], pr: { focal: 50, aspect: "2.39", frustum: false } });
  add(camA, camB, camC);
  return {
    objects: o,
    settings: { name: "Villa — Grand Salon (evening)", floor: "studio", sky: false, ambient: 0.14, exposure: 1.2, bg: "#0a0b0e", shadows: true },
    shots: [
      shot("1 · Salon establishing", camA, 0, 6, "WS", "Dolly", "Dolly glides toward the fireplace past the chandelier."),
      shot("2 · Waltz", camB, 6, 10, "MS", "Orbit", "Handheld orbit around the dancing couple."),
      shot("3 · By the fire", camC, 10, 12, "OTS", "Static", "Host and hostess framed over the sofa."),
    ],
    activeCameraId: camA.id,
    duration: 12,
  };
}

/* ============================================================================
   7. CORPORATE OFFICE — OPEN PLAN FLOOR
   ============================================================================ */
function office(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  const r = rng(61);
  add(mk("s-room", { n: "Office Floor", p: [0, 0, 0], c: "#e9e6df", pr: { width: 30, depth: 20, height: 3.4, style: "plaster", floorStyle: "carpet", openSide: "front", cutaway: true, ceiling: true, windows: true, doorway: false } }));
  // lobby / reception / elevators
  add(mk("off-elevator", { n: "Elevator A", p: [-9.2, 0, -9.82] }), mk("off-elevator", { n: "Elevator B", p: [-5.6, 0, -9.82], keys: [{ t: 0, params: { open: 0 } }, { t: 3, params: { open: 1 } }, { t: 14, params: { open: 1 } }, { t: 17, params: { open: 0 } }] }));
  add(mk("p-neon", { n: "Logo Sign", p: [-7.4, 2.9, -9.88], pr: { kind: "neon", text: "PREVIZ", width: 2.6 }, c: "#35e0ff" }));
  add(mk("off-reception", { n: "Reception Desk", p: [-10.4, 0, -4.6] }));
  add(mk("f-office", { p: [-10.8, 0, -5.8], ry: 0, c: "#2c2f36" }), mk("off-typing", { n: "Receptionist", p: [-10.8, 0, -5.8], ry: 0, c: "#2d6f8f" }));
  add(mk("f-sofa", { n: "Lobby Sofa", p: [-12.6, 0, 1.2], ry: 90, pr: { seats: 3, kind: "modern" }, c: "#4b5a6e" }), mk("f-sofa", { n: "Lobby Sofa 2", p: [-9.4, 0, 3.4], ry: 180, pr: { seats: 2, kind: "modern" }, c: "#4b5a6e" }));
  add(mk("f-coffee", { p: [-10.9, 0, 1.2], pr: { width: 1.1, depth: 0.6, height: 0.4 }, c: "#f1f1ee" }), mk("p-books", { p: [-10.9, 0.4, 1.2], pr: { count: 3 } }));
  add(mk("f-plant", { p: [-13.8, 0, -2.4], pr: { size: 1.7 } }), mk("f-plant", { p: [-13.8, 0, 4.6], pr: { size: 1.7, kind: "palm" } }), mk("f-plant", { p: [14, 0, 9], pr: { size: 1.6 } }));
  add(mk("w-guest-m", { n: "Visitor", p: [-12.4, 0, 0.1], ry: 90, c: "#3b4a63", pr: { pose: "sit", held: "briefcase" } }));
  add(mk("off-staff-f", { n: "Visitor 2", p: [-9.4, 0, 3.2], ry: 180, pr: { pose: "sit", held: "tablet" } }));
  // pods
  const pods: [number, number][] = [[-2.5, -4.6], [4.0, -4.6], [-2.5, 0.8], [4.0, 0.8]];
  pods.forEach(([px, pz], pi) => {
    add(mk("off-pod4", { n: `Desk Pod ${pi + 1}`, p: [px, 0, pz], c: ["#e8e6df", "#d9c9a8"][pi % 2] }));
    for (let i = 0; i < 2; i++) {
      const x = px + (i - 0.5) * 1.7;
      if (r() < 0.8) add(mk(r() > 0.5 ? "off-staff-f" : "off-staff-m", { n: "Employee", p: [x, 0, pz - 1.18], ry: 0, c: ["#2d6f8f", "#8aa0b8", "#6d8f6a", "#b5485d"][Math.floor(r() * 4)], pr: { pose: "sit", held: "none" } }));
      if (r() < 0.8) add(mk(r() > 0.5 ? "off-staff-f" : "off-staff-m", { n: "Employee", p: [x, 0, pz + 1.18], ry: 180, c: ["#2d6f8f", "#8aa0b8", "#6d8f6a", "#b5485d"][Math.floor(r() * 4)], pr: { pose: "sit", held: "none" } }));
    }
    add(mk("off-trash", { p: [px + 2.0, 0, pz + 0.2] }));
  });
  // cubicles along the back wall
  [8.4, 10.9, 13.4].forEach((x, i) => {
    add(mk("off-cubicle", { n: `Cubicle ${i + 1}`, p: [x, 0, -8.6], ry: 180, c: ["#6f8fa8", "#8a9a7a", "#a88f6f"][i] }));
    if (i !== 1) add(mk("off-typing", { n: "Employee", p: [x, 0, -8.6 + 0.0], ry: 180, c: ["#6d8f6a", "#b5485d"][i % 2] }));
  });
  add(mk("off-copier", { p: [1.2, 0, -9.4], ry: 0 }), mk("off-server", { n: "Server Rack A", p: [-14.3, 0, -9.0], ry: 90 }), mk("off-server", { n: "Server Rack B", p: [-14.3, 0, -8.1], ry: 90 }));
  add(mk("off-board", { n: "Wall Whiteboard", p: [-0.2, 0.9, -9.92], pr: { width: 3.4, content: "diagram" } }), mk("off-kanban", { n: "Kanban Board", p: [7.2, 0, -1.2], ry: -30, pr: { width: 2.2, content: "kanban", stand: true } }));
  add(mk("off-clock", { p: [-1.6, 2.7, -9.9] }));
  // meeting rooms (glass)
  const meeting = (cx: number, cz: number, name: string, frost: boolean, seated: number) => {
    const w = 5.2;
    const d = 4.2;
    add(mk("off-partition", { n: `${name} · front`, p: [cx, 0, cz + d / 2], pr: { width: w, height: 2.8, door: true, frost }, c: "#2a2c31" }));
    add(mk("off-partition", { n: `${name} · back`, p: [cx, 0, cz - d / 2], pr: { width: w, height: 2.8, door: false, frost }, c: "#2a2c31" }));
    add(mk("off-partition", { n: `${name} · side`, p: [cx - w / 2, 0, cz], ry: 90, pr: { width: d, height: 2.8, door: false, frost }, c: "#2a2c31" }));
    add(mk("off-conf6", { n: `${name} Table`, p: [cx + 0.2, 0, cz], ry: 90 }));
    add(mk("f-tv", { n: `${name} Display`, p: [cx + w / 2 - 0.12, 1.2, cz], ry: -90, pr: { kind: "flat TV", width: 1.7, screen: "gradient" }, c: "#16171a" }));
    // people at chairs: table ry=90 => chairs at world (cx+0.2 ∓ 1.0, cz - x_i)
    const xi = [-0.85, 0, 0.85];
    let n = 0;
    for (const side of [-1, 1])
      for (const x of xi) {
        if (n++ >= seated) break;
        add(mk(n % 2 ? "off-staff-m" : "off-exec", { n: "Attendee", p: [cx + 0.2 + side * 1.0, 0, cz - x], ry: side < 0 ? 90 : -90, c: ["#1f2a3d", "#6d8f6a", "#8aa0b8", "#b5485d"][n % 4], pr: { pose: n % 3 === 0 ? "talk" : "sit", held: n % 4 === 0 ? "tablet" : "none" } }));
      }
  };
  meeting(11.9, 6.4, "Meeting Room 1", true, 5);
  meeting(11.9, -2.0, "Boardroom", true, 6);
  add(mk("off-staff-f", { n: "Presenter", p: [10.4, 0, 8.0], ry: 20, pr: { pose: "point", held: "tablet" }, c: "#2d6f8f" }));
  // break area
  add(mk("f-kitchen", { n: "Kitchenette", p: [-14.3, 0, 7.6], ry: 90, pr: { kind: "kitchen", width: 2.2, height: 0.9, depth: 0.62 }, c: "#eceff1" }));
  add(mk("off-coffee", { p: [-14.4, 0.9, 7.4] }), mk("p-mug", { p: [-14.2, 0.9, 6.6] }));
  add(mk("off-cooler", { p: [-14.5, 0, 5.6], ry: 90 }), mk("off-vending", { p: [-14.4, 0, 4.4], ry: 90 }), mk("f-fridge", { p: [-14.3, 0, 9.2], ry: 90, pr: { kind: "fridge", width: 0.8, height: 1.8, depth: 0.7 }, c: "#d5d9de" }));
  add(mk("f-round", { p: [-11.6, 0, 7.4], pr: { width: 1.1 }, c: "#f1f1ee" }), mk("f-round", { p: [-9.2, 0, 8.6], pr: { width: 1.1 }, c: "#f1f1ee" }));
  [[-12.6, 7.4], [-10.6, 7.4], [-11.6, 8.4], [-10.2, 8.6], [-8.2, 8.6]].forEach(([x, z]) => add(mk("f-stool", { p: [x, 0, z], c: "#ff7a2a" })));
  add(mk("off-staff-m", { n: "Coffee chat", p: [-13.2, 0, 6.6], ry: 90, pr: { held: "coffee", pose: "talk" }, c: "#8aa0b8" }), mk("off-staff-f", { n: "Coffee chat", p: [-12.4, 0, 6.2], ry: -110, pr: { held: "coffee", pose: "stand" }, c: "#b5485d" }));
  // walkers
  const leg = (a: Vec3, b: Vec3) => yawTo(b[0] - a[0], b[2] - a[2]);
  const P: Vec3[] = [[-9.2, 0, -8.6], [-7.0, 0, -2.0], [-6.0, 0, 5.2], [-0.5, 0, 7.0]];
  add(mk("off-exec", { n: "Executive (arriving)", p: P[0], pr: { pose: "walk", held: "briefcase" }, keys: [{ t: 3, p: P[0], ry: leg(P[0], P[1]), interp: "linear" }, { t: 9, p: P[1], ry: leg(P[1], P[2]), interp: "linear" }, { t: 16, p: P[2], ry: leg(P[2], P[3]), interp: "linear" }, { t: 20, p: P[3], ry: 40, interp: "linear" }] }));
  const Q: Vec3[] = [[13.2, 0, 8.7], [6.4, 0, 9.0], [-1.4, 0, 4.6]];
  add(mk("off-staff-f", { n: "Colleague (walking)", p: Q[0], pr: { pose: "walk", held: "tablet" }, c: "#2d6f8f", keys: [{ t: 0, p: Q[0], ry: -90, interp: "linear" }, { t: 10, p: Q[1], ry: leg(Q[1], Q[2]) + 20, interp: "linear" }, { t: 20, p: Q[2], ry: -150, interp: "linear" }] }));
  // lighting
  [-8, 0, 8].forEach((x) => [-4, 4].forEach((z) => add(mk("l-troffer", { n: "Troffer", p: [x, 3.38, z], pr: { width: 1.2, height: 0.6, intensity: 3.2, temp: 4300 } }))));
  [-12, 12].forEach((x) => [-6, 4].forEach((z) => add(mk("f-plant", { p: [x, 0, z], pr: { size: 1.4 } }))));
  // cameras
  const camA = mk("cam-gimbal", {
    n: "CAM A · Gimbal follow",
    p: [-6, 1.6, -5.5],
    pr: { focal: 24, frustum: false },
    keys: [
      { t: 3, p: [-8.6, 1.65, -3.6], look: [-9.2, 1.4, -8.4], interp: "linear" },
      { t: 9, p: [-8.7, 1.65, 3.6], look: [-7.0, 1.4, -1.8], interp: "linear" },
      { t: 16, p: [-4.2, 1.65, 9.4], look: [-6.0, 1.4, 5.0], interp: "linear" },
      { t: 20, p: [-2.4, 1.65, 9.6], look: [-0.5, 1.4, 7.0] },
    ],
  });
  const camB = mk("cam-dolly", {
    n: "CAM B · Pod dolly",
    p: [-8, 1.3, 3.2],
    pr: { focal: 32, aspect: "2.39", trackAngle: 90, trackLen: 18, frustum: false },
    keys: [
      { t: 0, p: [-7, 1.3, 3.0], look: [-2.5, 1.0, -0.4], interp: "ease" },
      { t: 12, p: [9, 1.3, 3.0], look: [4.0, 1.0, -0.4] },
    ],
  });
  const camC = mk("cam-tripod", { n: "CAM C · Meeting room", p: [9.9, 1.35, 4.4], look: [12.4, 1.2, 6.6], pr: { focal: 28, frustum: false } });
  const camD = mk("cam-tripod", { n: "CAM D · High establishing", p: [0, 3.0, 9.6], look: [-1, 1.0, -5], pr: { focal: 24, aspect: "2.39", frustum: false } });
  add(camA, camB, camC, camD);
  return {
    objects: o,
    settings: { name: "Corporate Office — Open Plan", floor: "concrete", sky: true, sunAz: 235, sunEl: 38, sunIntensity: 3.0, ambient: 0.4, exposure: 1.05, shadows: true },
    shots: [
      shot("1 · Floor establishing", camD, 0, 4, "WS", "Static", "High angle shows the whole open-plan floor with window light."),
      shot("2 · Pod dolly", camB, 4, 9, "MS", "Dolly", "Lateral dolly past the desk pods."),
      shot("3 · Executive arrives", camA, 9, 16, "MS", "Handheld", "Gimbal picks up the executive from the elevator lobby."),
      shot("4 · Glass meeting", camC, 16, 20, "MCU", "Static", "Through the glass partition: the pitch begins."),
    ],
    activeCameraId: camD.id,
    duration: 20,
  };
}

/* ============================================================================
   8. BOARDROOM — PITCH MEETING AT BLUE HOUR
   ============================================================================ */
function boardroom(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  add(mk("s-room", { n: "Boardroom", p: [0, 0, 0], c: "#3b404c", pr: { width: 12, depth: 9, height: 3.2, style: "plaster", floorStyle: "carpet", openSide: "back", cutaway: true, ceiling: true, windows: false, doorway: false } }));
  add(mk("off-partition", { n: "Glass Curtain Wall", p: [0, 0, -4.5], pr: { width: 12.2, height: 3.2, door: false, frost: false }, c: "#0e0f12" }));
  add(mk("e-skyline", { n: "City Skyline", p: [0, -70, -30], pr: { kind: "city", radius: 90, arc: 130, count: 70, seed: 9 }, c: "#2a3140" }));
  add(mk("off-conf", { n: "Boardroom Table", p: [0, 0, 0.5], pr: { seats: 12 }, c: "#2a1d15" }));
  const xs = [-2.125, -1.275, -0.425, 0.425, 1.275, 2.125];
  const names = ["CEO", "CFO", "CTO", "Investor", "Counsel", "Analyst"];
  xs.forEach((x, i) => {
    if (i !== 3) add(mk(i % 2 ? "off-exec" : "off-staff-f", { n: names[i], p: [x, 0, 0.5 - 1.0], ry: 0, c: ["#1f2a3d", "#2d4a63", "#3b3f4a", "#5d4a3a", "#1b1b1f", "#6d8f6a"][i], pr: { pose: i % 3 === 1 ? "talk" : "sit", held: "none" } }));
    add(mk("p-laptop", { p: [x, 0.77, 0.5 - 0.45], ry: 0, pr: { open: 105 } }));
    if (i !== 2) add(mk(i % 2 ? "off-staff-m" : "off-staff-f", { n: "Investor", p: [x, 0, 0.5 + 1.0], ry: 180, c: ["#8aa0b8", "#a88f6f", "#7ea6a0", "#b5485d", "#4a5a74", "#c58a9a"][i], pr: { pose: i % 2 ? "sit" : "talk", held: i === 4 ? "coffee" : "none" } }));
    add(mk("p-mug", { p: [x + 0.2, 0.77, 0.5 + 0.5] }));
  });
  add(mk("w-vase", { p: [0, 0.77, 0.5], s: 0.7, pr: { palette: "white" } }));
  add(mk("f-projector", { n: "Projection Screen", p: [-5.75, 0, 0.5], ry: 90, pr: { kind: "projector screen", width: 3.4, screen: "gradient" }, c: "#222" }));
  add(mk("off-staff-f", { n: "Presenter", p: [-4.5, 0, 1.9], ry: -80, c: "#b5485d", pr: { pose: "point", held: "none" } }));
  add(mk("f-dresser", { n: "Credenza", p: [5.5, 0, -3.9], pr: { kind: "dresser", width: 2.4, height: 0.85, depth: 0.5 }, c: "#2a1d15" }));
  add(mk("off-coffee", { p: [5.0, 0.85, -3.9] }), mk("p-wine", { p: [6.0, 0.85, -3.9] }), mk("p-mug", { p: [5.6, 0.85, -3.9] }));
  add(mk("f-frame", { p: [5.93, 2.0, 0.6], ry: -90, pr: { art: "abstract", width: 1.5, height: 1.0 }, c: "#16171a" }), mk("f-frame", { p: [-5.93, 2.0, -2.6], ry: 90, pr: { art: "landscape", width: 1.0, height: 0.7 }, c: "#16171a" }));
  add(mk("off-clock", { p: [5.92, 2.5, -2.4], ry: -90 }), mk("f-plant", { p: [5.2, 0, 3.8], pr: { size: 1.7 } }), mk("f-plant", { p: [-5.2, 0, -3.6], pr: { size: 1.5, kind: "palm" } }));
  add(mk("off-board", { n: "Whiteboard", p: [-5.93, 0.9, 3.3], ry: 90, pr: { width: 2.2, content: "plan" } }));
  [-3, 0, 3].forEach((x) => add(mk("l-troffer", { n: "Troffer", p: [x, 3.18, 0.5], pr: { width: 1.2, height: 0.6, intensity: 2.2, temp: 3600 } })));
  add(mk("l-sconce", { n: "Sconce", p: [5.9, 2.0, -3.9], ry: -90, pr: { intensity: 2.0 } }));
  add(mk("l-panel", { n: "City Glow", p: [0, 1.9, -9], ry: 0, pr: { width: 6, height: 2.5, intensity: 2.6, temp: 8200, stand: false } }));
  add(mk("l-fresnel", { n: "Key on presenter", p: [-1.5, 3.0, 4.2], look: [-4.5, 1.4, 1.9], pr: { intensity: 3, temp: 4300, angle: 35, stand: false } }));
  const camA = mk("cam-dolly", {
    n: "CAM A · Table dolly",
    p: [4.8, 1.25, 3.9],
    pr: { focal: 35, aspect: "2.39", rig: "none", frustum: false },
    keys: [
      { t: 0, p: [4.8, 1.25, 4.0], look: [0.5, 1.15, 0.2], interp: "ease" },
      { t: 8, p: [-3.6, 1.25, 3.9], look: [-0.2, 1.15, 0.4] },
    ],
  });
  const camB = mk("cam-tripod", { n: "CAM B · Presenter", p: [2.2, 1.45, 3.6], look: [-4.5, 1.4, 1.9], pr: { focal: 50, aspect: "2.39", rig: "none", frustum: false } });
  const camC = mk("cam-gimbal", {
    n: "CAM C · Gimbal arc",
    p: [3, 1.55, 3.2],
    pr: { focal: 28, frustum: false },
    keys: [
      { t: 0, p: [3.4, 1.55, 3.6], look: [0, 1.2, 0.5], interp: "spline" },
      { t: 5, p: [0.5, 1.7, 3.8], look: [-1, 1.2, 0.5], interp: "spline" },
      { t: 10, p: [-3.4, 1.6, 3.2], look: [-1, 1.2, 0.5], interp: "spline" },
    ],
  });
  const camD = mk("cam-bare", { n: "CAM D · Corner wide", p: [5.5, 2.4, 4.1], look: [-1, 1.0, -0.6], pr: { focal: 20, aspect: "2.39", frustum: false } });
  add(camA, camB, camC, camD);
  return {
    objects: o,
    settings: { name: "Boardroom — Pitch Meeting", floor: "none", sky: true, sunAz: 200, sunEl: -6, sunIntensity: 0.4, ambient: 0.16, exposure: 1.2, fog: false, shadows: true },
    shots: [
      shot("1 · Skyline & table", camD, 0, 3.5, "WS", "Static", "Corner wide: city lights behind the glass, the pitch in progress."),
      shot("2 · Along the table", camA, 3.5, 8, "MS", "Dolly", "Dolly slides past the listening investors."),
      shot("3 · Presenter", camB, 8, 10, "MCU", "Static", "Presenter pointing to the roadmap."),
    ],
    activeCameraId: camD.id,
    duration: 10,
  };
}

export const PACK_B: Template[] = [
  { id: "p1-villa", pack: "expansion-1", name: "Mediterranean Villa Estate", icon: "🏡", desc: "Hillside villa with loggia, pool terrace, fountain, cypress avenue, gate, car arrivals and drone reveal.", tags: ["villa", "exterior", "luxury"], build: villaEstate },
  { id: "p1-salon", pack: "expansion-1", name: "Villa · Grand Salon", icon: "🕯️", desc: "Candle-lit salon with chandeliers, fireplace, piano, mezzanine stair, dining table and waltzing couple.", tags: ["villa", "interior", "period"], build: salon },
  { id: "p1-office", pack: "expansion-1", name: "Corporate Office · Open Plan", icon: "🏢", desc: "30×20 m floor: desk pods, cubicles, glass meeting rooms, reception, elevators, break area, sun through windows.", tags: ["office", "interior", "crowd"], build: office },
  { id: "p1-boardroom", pack: "expansion-1", name: "Boardroom · Pitch Meeting", icon: "📊", desc: "Blue-hour boardroom with city skyline, 12-seat table, projector and three-camera coverage.", tags: ["office", "interior", "drama"], build: boardroom },
];
