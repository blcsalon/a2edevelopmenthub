import type { SceneObj, Vec3 } from "../types";
import { rng } from "../utils/math";
import { mk, shot, type Template } from "./templates";

type Built = ReturnType<Template["build"]>;
const D = Math.PI / 180;

/* ============================================================================
   1. GARDEN WEDDING — CEREMONY
   ============================================================================ */
function ceremony(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  const r = rng(11);

  add(mk("vol-hills", { n: "Distant Hills", p: [0, -0.6, -200], pr: { kind: "rolling hills", size: 230, height: 18, seed: 5 }, c: "#9fb97a" }));
  add(mk("e-treeline", { n: "Forest Line", p: [0, 0, -14], pr: { radius: 50, count: 90, arc: 230, seed: 3 }, c: "#27432c" }));
  // perimeter trees
  for (let i = 0; i < 18; i++) {
    const a = (-100 + (i / 17) * 200) * D;
    const rr = 20 + r() * 10;
    const kind = i % 4 === 0 ? "e-birch" : "e-oak";
    add(mk(kind, { p: [Math.sin(a) * rr, 0, -6 - Math.cos(a) * rr * 0.9], pr: { height: 6.5 + r() * 4, seed: i + 3 }, ry: r() * 360 }));
  }
  for (let i = 0; i < 10; i++) add(mk("e-bush", { p: [(r() - 0.5) * 36, 0, -13 - r() * 4], pr: { size: 1 + r() }, c: "#3d7a3a" }));

  // altar platform, arch, flowers
  add(mk("s-slab", { n: "Altar Platform", p: [0, 0, -9.4], pr: { width: 8.6, depth: 3.4, height: 0.2, style: "wood" } }));
  add(mk("w-arch", { n: "Floral Arch", p: [0, 0.2, -10.4], pr: { width: 3.4, height: 3.5, lush: 1.5, palette: "blush" } }));
  add(mk("vil-hedge", { n: "Backdrop Hedge", p: [0, 0, -12.6], pr: { kind: "hedge", length: 16, height: 2.6 }, c: "#2f6b3a" }));
  add(mk("w-pillar", { n: "Flower Pillar L", p: [-3.1, 0.2, -10.0], pr: { palette: "white" } }), mk("w-pillar", { n: "Flower Pillar R", p: [3.1, 0.2, -10.0], pr: { palette: "white" } }));
  add(mk("w-vase", { p: [-3.9, 0.2, -8.4], s: 1.4, pr: { palette: "blush" } }), mk("w-vase", { p: [3.9, 0.2, -8.4], s: 1.4, pr: { palette: "blush" } }));
  add(mk("w-garland", { n: "Arch Garland L", p: [-4.6, 1.3, -10.4], s: 1.1, pr: { size: 2.2, palette: "white" } }));

  // aisle + seating
  add(mk("w-runner", { n: "Aisle Runner", p: [0, 0.011, -1], c: "#f6f1ea" }));
  add(mk("w-petals", { n: "Petals", p: [0, 0.02, 6.4], pr: { size: 4, palette: "blush" } }));
  const rows = 8;
  const seats: { x: number; z: number }[] = [];
  for (let rw = 0; rw < rows; rw++)
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const x = s * (1.05 + i * 0.52);
        const z = 3.4 - rw * 1.1;
        seats.push({ x, z });
        add(mk("w-chiavari", { n: "Chair", p: [x, 0, z], ry: 180, c: "#f4f0e6" }));
      }
  for (let rw = 0; rw < rows; rw += 3)
    for (const s of [-1, 1]) add(mk("w-vase", { p: [s * 0.78, 0, 3.4 - rw * 1.1 + 0.2], s: 0.85, pr: { palette: "white" } }));
  const fcols = ["#7ea6a0", "#c58a9a", "#a9b8d6", "#d8b078", "#8f7fb0", "#c9d48a"];
  const mcols = ["#3b4a63", "#4a5a74", "#2f3947", "#5d4a3a"];
  seats.forEach((st, i) => {
    if (r() > 0.34) return;
    const female = i % 3 !== 0;
    add(
      mk(female ? "w-guest-f" : "w-guest-m", {
        n: female ? "Guest" : "Guest ",
        p: [st.x, 0, st.z],
        ry: 180 + (r() - 0.5) * 16,
        c: female ? fcols[Math.floor(r() * fcols.length)] : mcols[Math.floor(r() * mcols.length)],
        pr: female ? { pants: "#d8b0b8", pose: r() > 0.7 ? "talk" : "sit", skin: ["#f1c9a5", "#c08e6a", "#8d5d3b"][i % 3] } : { pose: "sit", skin: ["#d9b08c", "#8d5d3b", "#f1c9a5"][i % 3] },
      })
    );
  });

  // wedding party
  add(mk("w-officiant", { n: "Officiant", p: [0, 0.2, -9.6], ry: 0 }));
  add(mk("w-groom", { n: "Groom", p: [-0.62, 0.2, -8.5], ry: 100 }));
  [-1.9, -2.7, -3.5].forEach((x, i) => add(mk("w-groomsman", { n: `Groomsman ${i + 1}`, p: [x, 0.2, -8.9 - i * 0.3], ry: -12 })));
  [1.9, 2.7, 3.5].forEach((x, i) => add(mk("w-bridesmaid", { n: `Bridesmaid ${i + 1}`, p: [x, 0.2, -8.9 - i * 0.3], ry: 12, c: ["#e8a6b5", "#d89aab", "#eab7c3"][i] })));
  add(
    mk("w-bride-walk", {
      n: "Bride (entrance)",
      p: [0, 0, 9],
      ry: 180,
      pr: { speed: 0.85 },
      keys: [
        { t: 0, p: [0, 0, 9], ry: 180, interp: "linear" },
        { t: 13, p: [0, 0, -6.7], ry: 180, interp: "linear" },
        { t: 14.2, p: [0.35, 0.2, -7.8], ry: 220, interp: "ease" },
        { t: 15.6, p: [0.62, 0.2, -8.5], ry: -100, interp: "ease" },
      ],
    })
  );
  add(
    mk("w-groomsman", {
      n: "Father of the Bride",
      p: [-0.62, 0, 9],
      ry: 180,
      pr: { pose: "walk", speed: 0.85 },
      keys: [
        { t: 0, p: [-0.62, 0, 9], ry: 180, interp: "linear" },
        { t: 13, p: [-0.62, 0, -6.7], ry: 180, interp: "linear" },
        { t: 15, p: [-1.0, 0, -6.9], ry: 150, interp: "ease" },
      ],
    })
  );
  add(
    mk("w-flowergirl", {
      n: "Flower Girl",
      p: [0.1, 0, 10.8],
      ry: 180,
      pr: { speed: 0.85 },
      keys: [
        { t: 0, p: [0.1, 0, 10.8], ry: 180, interp: "linear" },
        { t: 13, p: [0.1, 0, -5.0], ry: 180, interp: "linear" },
        { t: 15.5, p: [1.2, 0, -5.4], ry: 160, interp: "ease" },
      ],
    })
  );
  add(mk("w-confetti", { n: "Confetti (finale)", p: [0, 0.2, -7.5], pr: { width: 7, height: 6, density: 900 } }));

  // lighting ambience + decor
  add(mk("w-bistro", { n: "String Lights L", p: [-5.4, 3.6, -1.4], ry: 90, pr: { length: 15, sag: 0.6, poles: true, light: true, glow: 1.3 } }));
  add(mk("w-bistro", { n: "String Lights R", p: [5.4, 3.6, -1.4], ry: 90, pr: { length: 15, sag: 0.6, poles: true, light: false, glow: 1.3 } }));
  add(mk("w-bistro", { n: "String Lights Cross", p: [0, 3.9, 7.4], ry: 0, pr: { length: 10.8, sag: 0.5, poles: false, light: false } }));
  add(mk("vil-hedge", { n: "Hedge L", p: [-7.2, 0, -1.4], ry: 90, pr: { length: 15, height: 1.3 }, c: "#3a7a3d" }));
  add(mk("vil-hedge", { n: "Hedge R", p: [7.2, 0, -1.4], ry: 90, pr: { length: 15, height: 1.3 }, c: "#3a7a3d" }));
  add(mk("vil-bed", { p: [-5.2, 0, -8.2], ry: 90, pr: { length: 4, palette: "blush" } }), mk("vil-bed", { p: [5.2, 0, -8.2], ry: 90, pr: { length: 4, palette: "blush" } }));
  add(mk("w-sign", { n: "Welcome Sign", p: [3.9, 1.18, 9.6], ry: -150 }));
  // cocktail gazebo
  add(mk("w-gazebo", { n: "Cocktail Gazebo", p: [15, 0, -2] }));
  add(mk("f-round", { p: [15, 0.3, -2], pr: { width: 0.9 }, c: "#fbf8f2" }), mk("w-vase", { p: [15, 1.05, -2], s: 0.5, pr: { palette: "white" } }));
  add(mk("p-wine", { p: [14.7, 1.05, -2.3] }), mk("p-wine", { p: [15.3, 1.05, -1.7] }));
  add(mk("w-guest-f", { p: [13.3, 0.3, -0.6], ry: 150, c: "#c58a9a", pr: { pose: "talk", pants: "#c58a9a", held: "champagne" } }));
  add(mk("w-guest-m", { p: [16.4, 0.3, -3.2], ry: -40, pr: { pose: "talk", held: "champagne" } }));
  add(mk("ch-crowd", { n: "Cocktail Guests", p: [13, 0, 6], pr: { count: 12, spread: 3.6, seed: 8 }, c: "#b9a58e" }));
  add(mk("w-photog", { n: "Photographer 1", p: [-4.3, 0, 5.4], ry: 170 }));
  add(mk("w-photog", { n: "Photographer 2", p: [4.4, 0, -4.6], ry: -35 }));
  // crew
  add(mk("g-bounce", { n: "Silver Bounce", p: [-4.6, 0, -6.2], ry: 70, pr: { kind: "silver", width: 1.1, height: 1.1, lift: 0.7 } }));
  add(mk("g-village", { n: "Video Village", p: [-8.5, 0, 8.5], ry: 40 }));
  add(mk("ch-director", { n: "Director", p: [-6.8, 0, 7.2], ry: 20 }));

  // cameras
  const bz = (t: number) => 9 - 1.2 * t;
  const camA = mk("cam-crane", {
    n: "CAM A · Crane",
    p: [0, 2.2, 12],
    pr: { focal: 28, armLen: 6 },
    keys: [
      { t: 0, p: [0, 2.2, 12], look: [0, 1.5, -8] },
      { t: 8, p: [0, 3.6, 6], look: [0, 1.6, -8.5] },
      { t: 16, p: [0, 4.8, 0.5], look: [0, 1.7, -8.6] },
    ],
  });
  const camB = mk("cam-gimbal", {
    n: "CAM B · Gimbal (bride)",
    p: [-2, 1.55, 11.5],
    pr: { focal: 28 },
    keys: [
      { t: 0, p: [-2.0, 1.55, 11.5], look: [0, 1.3, bz(0)], interp: "linear" },
      { t: 6, p: [-2.0, 1.55, 4.6], look: [0, 1.3, bz(6)], interp: "linear" },
      { t: 13, p: [-1.7, 1.55, -3.2], look: [0, 1.3, bz(13)], interp: "linear" },
      { t: 16, p: [-1.5, 1.55, -4.5], look: [0.6, 1.4, -8.5] },
    ],
  });
  const camC = mk("cam-tripod", {
    n: "CAM C · Altar CU",
    p: [-3.6, 1.5, -2.8],
    pr: { focal: 85, aspect: "1.85" },
    keys: [
      { t: 0, p: [-3.6, 1.5, -2.8], look: [0.2, 1.5, -8.4], params: { focal: 85 } },
      { t: 16, p: [-3.6, 1.5, -2.8], look: [0.2, 1.5, -8.4], params: { focal: 125 } },
    ],
  });
  const camD = mk("cam-drone", {
    n: "CAM D · Drone",
    p: [20, 15, 22],
    pr: { focal: 24, sensor: "m43", aspect: "2.39" },
    keys: [
      { t: 0, p: [22, 16, 24], look: [0, 0, -4], interp: "spline" },
      { t: 6, p: [0, 10, 15], look: [0, 1, -8], interp: "spline" },
      { t: 12, p: [-18, 11, 2], look: [0, 1, -8], interp: "spline" },
      { t: 16, p: [-7, 5.5, -6], look: [0, 1.4, -9], interp: "spline" },
    ],
  });
  const camE = mk("cam-tripod", { n: "CAM E · One-point wide", p: [0, 1.4, 14], look: [0, 2.2, -9], pr: { focal: 24, aspect: "2.39" } });
  add(camA, camB, camC, camD, camE);

  return {
    objects: o,
    settings: { name: "Garden Wedding — Ceremony", floor: "grass", sky: true, sunAz: 250, sunEl: 11, sunIntensity: 3.2, ambient: 0.7, exposure: 1.05, fog: true, fogDensity: 0.0035, fogColor: "#f0d3b4", shadows: true },
    shots: [
      shot("1 · Aerial reveal", camD, 0, 3.5, "AERIAL", "Drone", "Golden-hour reveal of the garden, chairs and arch."),
      shot("2 · Crane over the aisle", camA, 3.5, 7, "WS", "Crane", "Crane glides above the guests toward the arch."),
      shot("3 · Bride's entrance", camB, 7, 11.5, "MS", "Handheld", "Gimbal tracks beside the bride and her father."),
      shot("4 · Altar close-up", camC, 11.5, 16, "CU", "Zoom", "Slow push in on the groom's reaction as she arrives."),
    ],
    activeCameraId: camD.id,
    duration: 16,
  };
}

/* ============================================================================
   2. WEDDING RECEPTION — MARQUEE
   ============================================================================ */
function reception(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  const r = rng(21);
  add(mk("w-tent", { n: "Marquee", p: [0, 0, 0], pr: { width: 12, length: 24, height: 5.4, sides: "half" } }));
  add(mk("s-slab", { n: "Tent Floor", p: [0, 0, 0], pr: { width: 11.6, depth: 23.6, height: 0.1, style: "wood" } }));
  add(mk("w-dancefloor", { n: "LED Dance Floor", p: [0, 0.1, -6.8], pr: { tiles: 8, mode: "pulse" }, c: "#ffcf8a" }));
  // head table
  add(mk("f-table", { n: "Head Table", p: [0, 0, -10.3], pr: { width: 5.6, depth: 1.1, height: 0.76 }, c: "#fbf8f2" }));
  for (let i = 0; i < 6; i++) add(mk("w-chiavari", { p: [-2.3 + i * 0.92, 0, -11.25], ry: 0, c: "#f4f0e6" }));
  add(mk("w-vase", { p: [-1.2, 0.76, -10.3], s: 0.9, pr: { palette: "blush" } }), mk("w-vase", { p: [1.2, 0.76, -10.3], s: 0.9, pr: { palette: "blush" } }));
  add(mk("w-bride", { n: "Bride (seated)", p: [-0.6, 0, -11.25], ry: 0, pr: { pose: "sit" }, c: "#fbf8f2" }));
  add(mk("w-groom", { n: "Groom (seated)", p: [0.4, 0, -11.25], ry: 0, pr: { pose: "sit" } }));
  [-2.3, -1.4, 1.5, 2.4].forEach((x, i) => add(mk(i % 2 ? "w-guest-m" : "w-guest-f", { p: [x, 0, -11.25], ry: 0, pr: { pose: "sit" }, c: i % 2 ? "#4a5a74" : "#7ea6a0" })));
  add(mk("w-flowerwall", { n: "Floral Backdrop L", p: [-1.3, 0, -12.2], pr: { palette: "blush" } }), mk("w-flowerwall", { n: "Floral Backdrop R", p: [1.3, 0, -12.2], pr: { palette: "blush" } }));
  // round tables
  const tz = [8.5, 5.2, 1.9, -1.4];
  let n = 0;
  for (const sx of [-1, 1])
    tz.forEach((z, ti) => {
      const palette = ["blush", "white", "lavender", "sunset"][(ti + (sx > 0 ? 1 : 0)) % 4];
      add(mk("w-banquet", { n: `Table ${++n}`, p: [sx * 3.9, 0, z], pr: { seats: 8, palette, centerpiece: ti % 2 ? "candles" : "flowers" }, c: ti % 2 ? "#e9ddd0" : "#fbf8f2" }));
      for (let s = 0; s < 8; s++) {
        if (r() > 0.34) continue;
        const a = (s / 8) * Math.PI * 2;
        add(
          mk(s % 2 ? "w-guest-m" : "w-guest-f", {
            p: [sx * 3.9 + Math.sin(a) * (0.9 + 0.34 - 0.06), 0, z + Math.cos(a) * (0.9 + 0.34 - 0.06)],
            ry: a * (180 / Math.PI) + 180,
            c: ["#7ea6a0", "#c58a9a", "#a9b8d6", "#4a5a74", "#3b4a63"][Math.floor(r() * 5)],
            pr: { pose: r() > 0.75 ? "talk" : "sit" },
          })
        );
      }
    });
  // cake + bar + piano
  add(mk("f-round", { n: "Cake Table", p: [5.0, 0, -9], pr: { width: 1.1 }, c: "#fbf8f2" }));
  add(mk("w-cake", { n: "Wedding Cake", p: [5.0, 0.76, -9], c: "#fbf8f2", pr: { tiers: 4, style: "classic" } }));
  add(mk("p-wine", { p: [4.55, 0.76, -8.7] }), mk("p-wine", { p: [5.45, 0.76, -9.2] }), mk("w-vase", { p: [5.0, 0.76, -9.5], s: 0.4, pr: { palette: "white" } }));
  add(mk("f-bar", { n: "Bar", p: [5.0, 0, 6.5], ry: -90, c: "#3a2a1e" }));
  [-1.2, -0.4, 0.4, 1.2].forEach((dz, i) => add(mk("f-barstool", { p: [3.8, 0, 6.5 + dz], ry: 90 - i * 3 })));
  add(mk("p-whiskey", { p: [5.0, 1.1, 5.6] }), mk("p-bottle", { p: [5.0, 1.1, 6.1] }), mk("p-wine", { p: [5.0, 1.1, 7.0] }));
  add(mk("w-groomsman", { n: "Bartender", p: [5.9, 0, 6.5], ry: -90, c: "#f4f4f2", pr: { outfit: "suit", pants: "#16171a", pose: "stand" } }));
  add(mk("w-piano", { n: "Piano", p: [-4.2, 0, -5.2], ry: -90 }));
  add(mk("w-musician", { n: "Pianist", p: [-4.2 + 1.55, 0, -5.2], ry: -90 }));
  // first dance + dancers
  const cx = 0;
  const cz = -6.8;
  const circ = (a: number, rr = 1.1): Vec3 => [cx + Math.cos(a) * rr, 0.1, cz + Math.sin(a) * rr];
  const keys = (off: number, rr: number) =>
    [0, 1, 2, 3, 4].map((k) => {
      const a = (k / 4) * Math.PI * 2 + off;
      return { t: k * 4, p: circ(a, rr), ry: -(a * 180) / Math.PI + (off ? 90 : -90), interp: "spline" as const };
    });
  add(mk("w-groom", { n: "Groom (first dance)", p: circ(0, 1.2), pr: { pose: "stand" }, keys: keys(0, 1.2) }));
  add(mk("w-bride", { n: "Bride (first dance)", p: circ(0, 0.8), pr: { pose: "stand" }, keys: keys(0.18, 0.8), c: "#fbf8f2" }));
  add(mk("ch-crowdcheer", { n: "Dancing Guests", p: [0, 0.1, -6.8], pr: { count: 10, spread: 3.2, mode: "cheering", seed: 6 }, c: "#c58a9a" }));
  add(mk("w-confetti", { n: "Confetti", p: [0, 0.1, -6.8], pr: { width: 7, height: 5, density: 700 } }));
  // ambience
  [-6, 0, 6].forEach((z, i) => add(mk("l-chandelier", { n: `Chandelier ${i + 1}`, p: [0, 3.5, z], pr: { intensity: 4.2, temp: 2600 } })));
  add(mk("w-lanterns", { n: "Dance Floor Lanterns", p: [0, 4.4, -6.8], pr: { count: 20, width: 6, depth: 6, drop: 2.2 }, c: "#ffb86b" }));
  [-2.2, 2.2].forEach((x, i) => add(mk("w-bistro", { n: `Canopy Lights ${i + 1}`, p: [x, 4.5, 0], ry: 90, pr: { length: 22, sag: 0.5, poles: false, light: i === 0, glow: 1.2 } })));
  add(mk("w-garland", { n: "Swag L", p: [-5.7, 2.8, 4], ry: 90, s: 1.4, pr: { size: 3, palette: "blush" } }), mk("w-garland", { n: "Swag R", p: [5.7, 2.8, -2], ry: 90, s: 1.4, pr: { size: 3, palette: "blush" } }));
  // cameras
  const camA = mk("cam-gimbal", {
    n: "CAM A · Gimbal entrance",
    p: [0, 1.7, 12.5],
    pr: { focal: 24 },
    keys: [
      { t: 0, p: [0, 1.7, 12.8], look: [0, 1.5, -8], interp: "ease" },
      { t: 8, p: [0.4, 1.6, 0.5], look: [0, 1.4, -8], interp: "ease" },
      { t: 12, p: [1.4, 1.6, -3.2], look: [0, 1.3, -6.8] },
    ],
  });
  const camB = mk("cam-tripod", { n: "CAM B · First dance CU", p: [-2.6, 1.5, -2.4], look: [0, 1.35, -6.8], pr: { focal: 85, aspect: "1.85" } });
  const camC = mk("cam-crane", {
    n: "CAM C · Crane",
    p: [2.6, 4.2, 15],
    pr: { focal: 28, armLen: 7 },
    keys: [
      { t: 0, p: [2.6, 4.2, 16], look: [0, 1.2, -4] },
      { t: 12, p: [5.0, 4.9, 6], look: [0, 1, -7] },
    ],
  });
  const camD = mk("cam-shoulder", {
    n: "CAM D · Handheld orbit",
    p: [3, 1.5, -3],
    pr: { focal: 32 },
    keys: [0, 1, 2, 3, 4].map((k) => {
      const a = (k / 4) * Math.PI * 2 + 0.6;
      return { t: k * 3, p: [Math.cos(a) * 3.4, 1.5, -6.8 + Math.sin(a) * 3.4] as Vec3, look: [0, 1.3, -6.8] as Vec3, interp: "spline" as const };
    }),
  });
  add(camA, camB, camC, camD);
  return {
    objects: o,
    settings: { name: "Wedding Reception — Marquee", floor: "grass", sky: true, sunAz: 60, sunEl: -14, sunIntensity: 0.5, ambient: 0.3, exposure: 1.2, fog: true, fogDensity: 0.004, fogColor: "#0d1424", shadows: true },
    shots: [
      shot("1 · Marquee exterior", camC, 0, 4, "WS", "Crane", "Warm glow spills out of the tent at night."),
      shot("2 · Grand entrance", camA, 4, 8, "MS", "Handheld", "Gimbal walks guests toward the dance floor."),
      shot("3 · First dance", camB, 8, 10.5, "CU", "Static", "Intimate close-up on the couple."),
      shot("4 · Dance-floor orbit", camD, 10.5, 12, "MCU", "Orbit", "Handheld orbit around the celebration."),
    ],
    activeCameraId: camC.id,
    duration: 12,
  };
}

/* ============================================================================
   3. VOLCANO ERUPTION — OBSERVATION RIDGE
   ============================================================================ */
function volcano(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  const r = rng(31);
  add(mk("e-sand", { n: "Ash Plain", p: [0, 0, -300], pr: { kind: "dirt", size: 1800 }, c: "#4a4036" }));
  add(mk("vol-hills", { n: "Ridge West", p: [-540, -0.5, -120], pr: { size: 460, height: 38, seed: 7 }, c: "#6f6a52" }));
  add(mk("vol-hills", { n: "Ridge East", p: [580, -0.5, -260], pr: { size: 520, height: 44, seed: 9 }, c: "#6a6450" }));
  add(mk("vol-volcano", { n: "Mount Pyra", p: [0, 0, -340], pr: { height: 150, radius: 330, activity: 1.2, rivers: 7, seed: 4 }, c: "#4a423c" }));
  add(mk("vol-eruption", { n: "Eruption", p: [0, 126, -340], pr: { column: 520, fountain: 150, intensity: 1.1, wind: 0.3, lightning: true } }));
  add(mk("vol-lava-stream", { n: "Lava Flow", p: [-34, 0, -8], ry: 10, pr: { width: 6, length: 64, glow: 1.2 } }));
  add(mk("vol-lava-pool", { n: "Lava Pool", p: [46, 0, -26], pr: { width: 16, length: 24, glow: 1.1 } }));
  add(mk("vol-ash", { n: "Ashfall", p: [0, 0, 6], pr: { kind: "ash", width: 130, height: 70, density: 2400, speed: 1 }, c: "#a29c96" }));
  add(mk("vol-embers", { n: "Embers", p: [0, 0, -20], pr: { kind: "embers", width: 70, height: 55, density: 800 } }));
  add(mk("x-fogbank", { n: "Ash Haze", p: [0, 3, -50], pr: { size: 130, count: 44, opacity: 0.14, speed: 0.2 }, c: "#7b6f6a" }));
  // landscape debris
  for (let i = 0; i < 16; i++) add(mk("e-dead", { p: [(r() - 0.5) * 380, 0, -25 + r() * 50], pr: { height: 5 + r() * 4, seed: i + 2 }, ry: r() * 360 }));
  for (let i = 0; i < 26; i++) add(mk("e-rock", { p: [(r() - 0.5) * 420, 0, -30 + r() * 100], pr: { size: 1 + r() * 4, seed: i + 5 }, c: "#4f4a46" }));
  [-80, 74].forEach((x, i) => {
    add(mk("e-dead", { n: "Burning Tree", p: [x, 0, -14 - i * 8], pr: { height: 7, seed: 3 + i } }));
    add(mk("x-campfire", { n: "Tree Fire", p: [x, 0, -14 - i * 8], s: 2.4, pr: { intensity: 5 } }));
  });
  // evacuation road + convoy
  add(mk("e-road", { n: "Evacuation Road", p: [58, 0.02, 20], pr: { length: 440, lanes: 2, sidewalk: false }, c: "#8d8d8d" }));
  const convoy: [string, number, number, number][] = [
    ["v-bus", 56.4, -150, 14],
    ["v-suv", 59.6, -185, 15],
    ["v-van", 56.4, -215, 14.6],
    ["v-sedan", 59.6, -240, 15.4],
    ["v-truck", 56.4, -270, 13.8],
  ];
  convoy.forEach(([id, x, z0, sp], i) =>
    add(mk(id, { n: `Convoy ${i + 1}`, p: [x, 0, z0], ry: 0, c: ["#1d6fb8", "#2a3a55", "#e8e8e8", "#a6283a", "#e8e8e8"][i], keys: [{ t: 0, p: [x, 0, z0], ry: 0, interp: "linear" }, { t: 20, p: [x, 0, z0 + sp * 20], ry: 0, interp: "linear" }] }))
  );
  for (let i = 0; i < 4; i++)
    add(mk("vol-evac", { n: `Evacuee ${i + 1}`, p: [64, 0, -10 - i * 6], ry: 0, c: ["#6a7f9a", "#c58a9a", "#d8b078", "#7ea6a0"][i], keys: [{ t: 0, p: [64.5 + i * 0.4, 0, -10 - i * 6], ry: 0, interp: "linear" }, { t: 20, p: [64.5 + i * 0.4, 0, 70 - i * 6], ry: 0, interp: "linear" }] }));
  // research camp
  add(mk("vol-tent", { n: "Tent A", p: [-20, 0, 38], ry: 20 }), mk("vol-tent", { n: "Tent B", p: [-15, 0, 44], ry: -15 }), mk("vol-tent", { n: "Tent C", p: [-24, 0, 46], ry: 40 }));
  add(mk("vol-dome", { n: "Dome 1", p: [-30, 0, 34], ry: 70 }), mk("vol-dome", { n: "Dome 2", p: [-28, 0, 50], ry: -20, c: "#2f7a4a" }));
  add(mk("vol-canopy", { n: "Command Canopy", p: [8, 0, 36], pr: { width: 5, length: 4 } }));
  add(mk("g-village", { n: "Monitoring Station", p: [8, 0, 36.6], ry: 180 }));
  add(mk("f-table", { p: [13.5, 0, 36], pr: { width: 2, depth: 0.9 }, c: "#c9ccd1" }), mk("p-laptop", { p: [13.2, 0.75, 36] }), mk("p-case", { p: [16, 0, 38], ry: 20 }), mk("p-case", { p: [16.8, 0, 39.2], ry: -10 }), mk("g-cable", { p: [12, 0, 40], ry: 80, pr: { length: 9 } }));
  add(mk("s-truss-tower", { n: "Radio Mast", p: [24, 0, 30], pr: { kind: "tower", height: 9 } }));
  add(mk("x-campfire", { n: "Camp Fire", p: [-6, 0, 46], s: 0.9, pr: { intensity: 3 } }));
  [-8.4, -3.6].forEach((x, i) => add(mk("f-stool", { p: [x, 0, 46 + (i ? 1.2 : -0.6)], c: "#6a4b2c" })));
  add(mk("v-pickup", { n: "Field Truck", p: [-2, 0, 54], ry: 200, c: "#5a6b3e" }), mk("v-suv", { n: "Survey SUV", p: [22, 0, 48], ry: -160, c: "#e8e8e8" }), mk("v-van", { n: "Comms Van", p: [34, 0, 40], ry: 100, c: "#e9e5da" }));
  add(mk("l-par", { n: "Camp Light A", p: [-10, 2.6, 28], look: [-18, 0.5, 40], pr: { intensity: 6, temp: 6500, angle: 60 } }));
  add(mk("l-par", { n: "Camp Light B", p: [18, 2.6, 44], look: [10, 0, 36], pr: { intensity: 5, temp: 6500, angle: 60 } }));
  // scientists
  const sci: [number, number, string, string][] = [
    [-5, 22, "point", "tablet"],
    [-2.6, 23, "point", "none"],
    [-0.2, 22.2, "talk", "tablet"],
    [2.4, 23, "operate", "camera"],
    [5, 22, "talk", "none"],
    [-8, 24, "point", "none"],
  ];
  sci.forEach(([x, z, pose, held], i) => add(mk("vol-scientist", { n: `Volcanologist ${i + 1}`, p: [x, 0, z], ry: 180 + (r() - 0.5) * 20, c: i % 2 ? "#ff6a13" : "#f4c430", pr: { pose, held: pose === "operate" ? "camera" : held } })));
  add(mk("ch-camop", { n: "Doc Camera Op", p: [10.5, 0, 26], ry: 190 }));
  // aircraft + wildlife
  add(
    mk("vol-heli-rescue", {
      n: "Rescue Helicopter",
      p: [-170, 62, -330],
      pr: { searchlight: true },
      keys: [
        { t: 0, p: [-190, 62, -300], look: [-120, 55, -190], interp: "spline" },
        { t: 7, p: [-100, 56, -170], look: [-20, 48, -60], interp: "spline" },
        { t: 14, p: [-12, 44, -52], look: [30, 40, 20], interp: "spline" },
        { t: 20, p: [38, 40, 14], look: [60, 36, 90], interp: "spline" },
      ],
    })
  );
  const orbit = [0, 1, 2, 3, 4, 5].map((k) => {
    const a = (30 + k * 48) * D;
    return { t: k * 4, p: [Math.sin(a) * 260, 175, -340 + Math.cos(a) * 260] as Vec3, look: [0, 150, -340] as Vec3, interp: "spline" as const };
  });
  add(mk("vol-heli", { n: "News Helicopter", p: orbit[0].p, keys: orbit }));
  add(mk("sea-birds", { n: "Fleeing Birds", p: [-40, 0, -210], pr: { count: 34, radius: 100, height: 80, speed: 1.3 }, c: "#2a2d33" }));
  // cameras
  const camA = mk("cam-drone", {
    n: "CAM A · Drone",
    p: [-260, 140, 60],
    pr: { focal: 24, sensor: "m43", aspect: "2.39", frustum: false },
    keys: [
      { t: 0, p: [-260, 140, 60], look: [0, 170, -340], interp: "spline" },
      { t: 8, p: [-130, 105, -80], look: [0, 190, -340], interp: "spline" },
      { t: 15, p: [80, 85, -150], look: [0, 160, -340], interp: "spline" },
      { t: 20, p: [150, 120, -40], look: [0, 150, -340], interp: "spline" },
    ],
  });
  const camB = mk("cam-tripod", {
    n: "CAM B · Telephoto",
    p: [0, 1.7, 45],
    pr: { focal: 50, frustum: false },
    keys: [
      { t: 0, p: [0, 1.7, 45], look: [0, 200, -340], params: { focal: 45 } },
      { t: 20, p: [0, 1.7, 45], look: [0, 230, -340], params: { focal: 90 } },
    ],
  });
  const camC = mk("cam-shoulder", {
    n: "CAM C · Handheld (team)",
    p: [-9, 1.7, 36],
    pr: { focal: 32, frustum: false },
    keys: [
      { t: 0, p: [-9, 1.7, 33], look: [-3, 1.5, 22], interp: "linear" },
      { t: 8, p: [-4, 1.7, 31], look: [1, 1.5, 22.5], interp: "linear" },
      { t: 14, p: [1, 1.7, 30], look: [-1, 40, -300] },
    ],
  });
  const camD = mk("cam-crane", {
    n: "CAM D · Crane",
    p: [14, 3.2, 28],
    pr: { focal: 28, armLen: 6, frustum: false },
    keys: [
      { t: 0, p: [14, 2.6, 28], look: [0, 25, -340] },
      { t: 20, p: [14, 5.4, 28], look: [0, 150, -340] },
    ],
  });
  add(camA, camB, camC, camD);
  return {
    objects: o,
    settings: { name: "Volcano Eruption — Observation Ridge", floor: "none", sky: true, sunAz: 275, sunEl: 1.5, sunIntensity: 1.2, ambient: 0.28, exposure: 1.25, fog: true, fogDensity: 0.0011, fogColor: "#3a2c36", shadows: true },
    shots: [
      shot("1 · Drone approach", camA, 0, 6, "AERIAL", "Drone", "Drone races toward the erupting cone as lava flows glow."),
      shot("2 · Team on the ridge", camC, 6, 10.5, "MS", "Handheld", "Scientists track the eruption from camp."),
      shot("3 · Column telephoto", camB, 10.5, 16, "WS", "Zoom", "Long lens compresses the ash column and lightning."),
      shot("4 · Rising crane", camD, 16, 20, "WS", "Crane", "Crane tilts up the full height of the plume."),
    ],
    activeCameraId: camA.id,
    duration: 20,
  };
}

/* ============================================================================
   4. SEASIDE RESORT — GOLDEN HOUR
   ============================================================================ */
const RISE = 2.8;
const by = (z: number) => {
  const f = (z - 5) / 80;
  return -1.4 + f * (RISE + 1.4) + 0.4 * f * f - 0.05;
};
function seaside(): Built {
  const o: SceneObj[] = [];
  const add = (...x: SceneObj[]) => o.push(...x);
  const r = rng(41);
  const shoreWorld = 30.9;
  add(mk("e-sand", { n: "Seabed", p: [0, -3.2, -150], pr: { kind: "sand", size: 900 }, c: "#2f6f78" }));
  add(mk("sea-ocean", { n: "Ocean", p: [0, 0, -235], pr: { size: 560, waves: 0.6, speed: 1, foam: true, shoreZ: shoreWorld + 235 }, c: "#0f6f86" }));
  add(mk("sea-beach", { n: "Beach", p: [0, 0, 45], pr: { width: 200, depth: 80, rise: RISE, seed: 2 } }));
  add(mk("e-sand", { n: "Resort Terrace Ground", p: [0, 3.0, 150], pr: { kind: "sand", size: 130 }, c: "#d9c9a3" }));
  add(mk("sea-island", { n: "Lighthouse Island", p: [-130, 0, -170], pr: { size: 100, height: 15, kind: "island", seed: 6 }, c: "#ffffff" }));
  add(mk("sea-lighthouse", { n: "Lighthouse", p: [-130, 7.2, -170], pr: { height: 24, on: true, intensity: 4 } }));
  add(mk("sea-island", { n: "Rock Islet", p: [150, 0, -120], pr: { size: 60, height: 9, kind: "island", seed: 2 } }));
  // beach rocks at both ends
  [-1, 1].forEach((s) => [0, 1, 2, 3].forEach((i) => add(mk("e-rock", { p: [s * (96 + i * 3), by(34 + i * 6) + 0.3, 34 + i * 6], pr: { size: 5 + i * 1.5, seed: i + 7 }, c: "#7b756b" }))));
  // pier
  add(mk("sea-pier", { n: "Pier", p: [38, 0, 38], pr: { length: 56, width: 3.4, deck: 2.1 } }));
  add(mk("sea-sailboat", { n: "Sailboat · pier end", p: [47, 0, -26], ry: 70, c: "#f4f1ea" }));
  // water traffic
  add(mk("sea-sailboat", { n: "Sailboat A", p: [-70, 0, -100], ry: 30 }), mk("sea-sailboat", { n: "Sailboat B", p: [80, 0, -150], ry: -80, c: "#e9e0cf" }));
  add(mk("sea-fishing", { n: "Fishing Boat", p: [-18, 0, -60], ry: 100 }));
  add(mk("sea-speedboat", { n: "Speedboat", p: [-60, 0, -20], ry: 90, keys: [{ t: 0, p: [-80, 0, -22], ry: 90, interp: "linear" }, { t: 24, p: [120, 0, -22], ry: 90, interp: "linear" }] }));
  add(mk("sea-jetski", { n: "Jet Ski", p: [10, 0, 8], ry: 0, keys: [0, 1, 2, 3, 4, 5, 6].map((k) => { const a = (k / 6) * Math.PI * 2; return { t: k * 4, p: [10 + Math.cos(a) * 22, 0, -8 + Math.sin(a) * 14] as Vec3, ry: -(a * 180) / Math.PI + 180, interp: "spline" as const }; }) }));
  add(mk("sea-rowboat", { n: "Rowboat", p: [-24, 0, 12], ry: 40 }));
  for (let i = 0; i < 9; i++) add(mk("sea-buoy", { n: "Swim Buoy", p: [-48 + i * 12, 0, 6], c: i % 2 ? "#e53935" : "#fdd835" }));
  add(mk("sea-birds", { n: "Seagulls A", p: [10, 0, 30], pr: { count: 12, radius: 22, height: 13 } }), mk("sea-birds", { n: "Seagulls B", p: [-60, 0, -40], pr: { count: 8, radius: 30, height: 20, speed: 0.8 } }));
  // beach life
  const placed: [number, number][] = [];
  const colors = ["#e53935", "#1e88e5", "#fdd835", "#00acc1", "#ff7a2a"];
  for (let i = 0; i < 16; i++) {
    let x = 0;
    let z = 0;
    for (let tries = 0; tries < 30; tries++) {
      x = (r() - 0.5) * 140;
      z = 38 + r() * 22;
      if (Math.abs(x - 38) < 5 || Math.abs(x + 48) < 9) continue;
      if (placed.every(([px, pz]) => Math.hypot(px - x, pz - z) > 5.5)) break;
    }
    placed.push([x, z]);
    const c = colors[i % 5];
    add(mk("sea-umbrella", { n: "Umbrella", p: [x, by(z), z], c, ry: r() * 40 }));
    add(mk("sea-lounger", { n: "Lounger", p: [x - 0.8, by(z + 0.4), z + 0.4], ry: 180 + (r() - 0.5) * 40, c }));
    add(mk("sea-lounger", { n: "Lounger", p: [x + 0.9, by(z + 0.4), z + 0.4], ry: 180 + (r() - 0.5) * 40, c }));
    if (i % 2) add(mk("sea-towel", { p: [x, by(z + 2), z + 2], ry: r() * 90, c: colors[(i + 2) % 5] }));
    if (i % 3 === 0) add(mk("sea-cooler", { p: [x + 1.7, by(z), z], ry: r() * 90, c: "#1e88e5" }));
    if (i % 4 === 0)
      add(mk(i % 8 === 0 ? "sea-swimmer-f" : "sea-swimmer", { n: "Sunbather", p: [x - 0.8, by(z + 0.4) + 0.32, z + 0.4], ry: 180, pr: { pose: "sit" }, c: colors[(i + 1) % 5] }));
  }
  add(mk("sea-tower", { n: "Lifeguard Tower", p: [-18, by(36), 36], ry: 180, c: "#e53935" }));
  add(mk("sea-lifeguard", { n: "Lifeguard", p: [-18, by(36) + 2.4, 36], ry: 180 }));
  add(mk("sea-tiki", { n: "Tiki Bar", p: [-48, by(40), 40], ry: 0, c: "#e53935" }));
  [-1.3, -0.45, 0.45, 1.3].forEach((x) => add(mk("f-barstool", { p: [-48 + x, by(42), 42], c: "#7a5a3b" })));
  add(mk("sea-swimmer", { n: "Tiki Guest", p: [-48.4, by(42), 42], ry: 0, pr: { pose: "sit" }, c: "#00acc1" }));
  add(mk("sea-net", { n: "Volleyball Net", p: [18, by(50), 50] }));
  [[12, 46, "run"], [14.5, 53.5, "cheer"], [23, 47, "run"], [24, 54, "wave"]].forEach(([x, z, pose], i) =>
    add(mk(i % 2 ? "sea-swimmer-f" : "sea-swimmer", { n: `Player ${i + 1}`, p: [x as number, by(z as number), z as number], ry: i < 2 ? 90 : -90, pr: { pose: pose as string, speed: 0.8 }, c: colors[i] }))
  );
  add(mk("sea-ball", { p: [18, by(50) + 2.2, 50], s: 1.4 }));
  add(mk("sea-sandcastle", { p: [-2, by(34), 34], s: 1.2 }));
  add(mk("sea-surfboard", { n: "Board", p: [30, by(33) + 0.1, 33], ry: 70, c: "#ff7a2a" }), mk("sea-surfboard", { n: "Board", p: [31.6, by(34) + 0.1, 34], ry: 80, c: "#1e88e5" }));
  add(mk("sea-surfer", { n: "Surfer", p: [29, by(35), 35], ry: 120 }));
  add(mk("sea-kayak", { p: [-34, by(32), 32], ry: 80 }));
  const walk = (name: string, x0: number, x1: number, z: number, id: string, c: string, ry: number) =>
    add(mk(id, { n: name, p: [x0, by(z), z], ry, c, pr: { pose: "walk", speed: 0.7 }, keys: [{ t: 0, p: [x0, by(z), z], ry, interp: "linear" }, { t: 24, p: [x1, by(z), z], ry, interp: "linear" }] }));
  walk("Strollers 1", -30, -4, 32.5, "sea-swimmer", "#e53935", 90);
  walk("Strollers 2", -27, -1, 32.8, "sea-swimmer-f", "#ffb74d", 90);
  walk("Jogger", 60, 10, 31.8, "ch-runner", "#1e88e5", -90);
  add(mk("ch-crowdwalk", { n: "Shoreline Crowd", p: [-55, by(34), 34], pr: { count: 10, spread: 9 }, c: "#d8b078" }));
  // promenade + resort
  for (let i = 0; i < 10; i++) add(mk("e-palm", { n: "Palm", p: [-92 + i * 20.5 + (r() - 0.5) * 6, by(72 + r() * 4), 72 + r() * 4], pr: { height: 8 + r() * 3, seed: i + 1 }, ry: r() * 360 }));
  add(mk("vil-med-loggia", { n: "Beach Resort", p: [0, 3.05, 122], ry: 180, pr: { width: 34, depth: 15, floors: 3, wing: false, loggia: true }, c: "#f4e6c8" }));
  add(mk("vil-pool", { n: "Resort Pool", p: [0, 3.05, 98], pr: { width: 16, length: 7, deck: 2.4, light: true }, c: "#efe8d8" }));
  for (let i = 0; i < 4; i++) {
    add(mk("sea-lounger", { p: [-5.2 + i * 3.4, 3.05, 94.0], ry: 0, c: "#f4f1ea" }), mk("sea-lounger", { p: [-5.2 + i * 3.4, 3.05, 102.4], ry: 180, c: "#f4f1ea" }));
  }
  add(mk("sea-umbrella", { p: [-8.4, 3.05, 94.5], c: "#f4f1ea" }), mk("sea-umbrella", { p: [8.4, 3.05, 102], c: "#f4f1ea" }));
  add(mk("vil-fountain", { p: [-26, 3.05, 100] }), mk("vil-fountain", { p: [26, 3.05, 100] }));
  for (let i = 0; i < 6; i++) add(mk("e-palm", { p: [-30 + i * 12, 3.05, 90 + (i % 2) * 2], pr: { height: 9, seed: i + 3 } }));
  add(mk("vil-hedge", { p: [0, 3.05, 88], pr: { length: 20, height: 0.9 }, c: "#3f7d44" }));
  // cameras
  const camA = mk("cam-drone", {
    n: "CAM A · Drone",
    p: [-120, 60, -150],
    pr: { focal: 24, sensor: "m43", aspect: "2.39", frustum: false },
    keys: [
      { t: 0, p: [-130, 62, -170], look: [0, 4, 40], interp: "spline" },
      { t: 8, p: [-30, 36, -60], look: [10, 4, 50], interp: "spline" },
      { t: 16, p: [25, 14, 10], look: [0, 10, 115], interp: "spline" },
      { t: 24, p: [8, 12, 62], look: [0, 12, 118], interp: "spline" },
    ],
  });
  const camB = mk("cam-crane", {
    n: "CAM B · Beach crane",
    p: [-8, 4, 52],
    pr: { focal: 28, armLen: 7, frustum: false },
    keys: [
      { t: 0, p: [-8, 2.4, 52], look: [-10, 1.5, -60] },
      { t: 24, p: [-8, 6.2, 52], look: [20, 2, -80] },
    ],
  });
  const camC = mk("cam-gimbal", {
    n: "CAM C · Shoreline gimbal",
    p: [-33, 1.55, 36],
    pr: { focal: 24, frustum: false },
    keys: [
      { t: 0, p: [-35, by(34) + 1.6, 35.5], look: [-26, by(33) + 1.3, 32.6], interp: "linear" },
      { t: 24, p: [-9, by(34) + 1.6, 35.5], look: [0, by(33) + 1.3, 32.8], interp: "linear" },
    ],
  });
  const camD = mk("cam-tripod", { n: "CAM D · Surf-line low", p: [4, by(29.6) + 0.55, 29.6], look: [14, 1.0, -50], pr: { focal: 35, frustum: false, aspect: "2.39" } });
  const camE = mk("cam-tripod", { n: "CAM E · Pier end", p: [38, 3.3, -17], look: [20, 3, 60], pr: { focal: 28, frustum: false } });
  add(camA, camB, camC, camD, camE);
  return {
    objects: o,
    settings: { name: "Seaside Resort — Golden Hour", floor: "none", sky: true, sunAz: 335, sunEl: 11, sunIntensity: 2.8, ambient: 0.5, exposure: 1.05, fog: true, fogDensity: 0.0016, fogColor: "#f3c9a0", shadows: true },
    shots: [
      shot("1 · Coastal aerial", camA, 0, 8, "AERIAL", "Drone", "Drone glides in from the lighthouse over the surf, pier and boats."),
      shot("2 · Beach crane", camB, 8, 14, "WS", "Crane", "Backlit umbrellas and swimmers with sparkling water."),
      shot("3 · Shoreline walk", camC, 14, 19, "MS", "Handheld", "Gimbal follows strollers along the foam line."),
      shot("4 · Low surf", camD, 19, 24, "WS", "Static", "Wave break at ankle height, boats on the horizon."),
    ],
    activeCameraId: camA.id,
    duration: 24,
  };
}

export const PACK_A: Template[] = [
  { id: "p1-ceremony", pack: "expansion-1", name: "Garden Wedding · Ceremony", icon: "💒", desc: "64 chairs, floral arch, bridal procession, 5 cameras and string lights at golden hour.", tags: ["wedding", "exterior", "keyframes"], build: ceremony },
  { id: "p1-reception", pack: "expansion-1", name: "Wedding Reception · Marquee", icon: "🥂", desc: "Night marquee with 8 set banquet tables, LED dance floor, first dance, piano and cake.", tags: ["wedding", "night", "interior"], build: reception },
  { id: "p1-volcano", pack: "expansion-1", name: "Volcano Eruption · Ridge Camp", icon: "🌋", desc: "Procedural volcano, lava rivers, ash column with lightning, evacuation convoy, helicopters.", tags: ["disaster", "vfx", "epic scale"], build: volcano },
  { id: "p1-seaside", pack: "expansion-1", name: "Seaside Resort · Golden Hour", icon: "🏖️", desc: "Animated ocean with surf foam, pier, boats, lighthouse, beach life and a Mediterranean resort.", tags: ["coast", "exterior", "drone"], build: seaside },
];
