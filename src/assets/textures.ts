import * as THREE from "three";
import { useShared } from "./shared";
import { rng } from "../utils/math";

export type TexKind =
  | "plaster"
  | "brick"
  | "concrete"
  | "wood"
  | "tile"
  | "checker"
  | "carpet"
  | "asphalt"
  | "grass"
  | "sand"
  | "snow"
  | "metal"
  | "water"
  | "dirt"
  | "corrugated"
  | "bark"
  | "stone"
  | "rooftile"
  | "lava"
  | "pebble"
  | "marble";

const cache = new Map<string, THREE.CanvasTexture>();

function mk(size: number, draw: (g: CanvasRenderingContext2D, s: number) => void, srgb = true, repeat = true) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d")!;
  draw(g, size);
  const t = new THREE.CanvasTexture(c);
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

function speckle(g: CanvasRenderingContext2D, s: number, n: number, light: string, dark: string, maxR = 1.6, seed = 1) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    g.fillStyle = r() > 0.5 ? light : dark;
    const rr = r() * maxR + 0.4;
    g.fillRect(r() * s, r() * s, rr, rr);
  }
}

const DRAW: Record<TexKind, (g: CanvasRenderingContext2D, s: number) => void> = {
  plaster: (g, s) => {
    g.fillStyle = "#ece8e0";
    g.fillRect(0, 0, s, s);
    speckle(g, s, 5000, "rgba(255,255,255,0.35)", "rgba(120,110,95,0.18)", 2.4, 2);
    const r = rng(9);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(110,100,85,${0.02 + r() * 0.03})`;
      g.beginPath();
      g.arc(r() * s, r() * s, 20 + r() * 60, 0, 7);
      g.fill();
    }
  },
  brick: (g, s) => {
    g.fillStyle = "#a89c8c";
    g.fillRect(0, 0, s, s);
    const rows = 16;
    const bh = s / rows;
    const bw = s / 4;
    const r = rng(5);
    for (let y = 0; y < rows; y++) {
      const off = y % 2 ? bw / 2 : 0;
      for (let x = -1; x < 5; x++) {
        const h = 8 + r() * 14;
        g.fillStyle = `hsl(${h}, ${38 + r() * 18}%, ${30 + r() * 14}%)`;
        g.fillRect(x * bw + off + 2, y * bh + 2, bw - 4, bh - 4);
      }
    }
    speckle(g, s, 5000, "rgba(255,230,210,0.12)", "rgba(0,0,0,0.18)", 2, 3);
  },
  concrete: (g, s) => {
    g.fillStyle = "#9b9c9e";
    g.fillRect(0, 0, s, s);
    const r = rng(11);
    for (let i = 0; i < 90; i++) {
      g.fillStyle = `rgba(${r() > 0.5 ? "255,255,255" : "40,40,45"},${0.03 + r() * 0.05})`;
      g.beginPath();
      g.arc(r() * s, r() * s, 10 + r() * 50, 0, 7);
      g.fill();
    }
    speckle(g, s, 9000, "rgba(255,255,255,0.22)", "rgba(0,0,0,0.25)", 1.8, 4);
    g.strokeStyle = "rgba(0,0,0,0.18)";
    g.lineWidth = 2;
    g.strokeRect(0, 0, s, s);
  },
  wood: (g, s) => {
    const planks = 6;
    const ph = s / planks;
    const r = rng(21);
    for (let i = 0; i < planks; i++) {
      const l = 36 + r() * 10;
      g.fillStyle = `hsl(${26 + r() * 6}, ${44 + r() * 12}%, ${l}%)`;
      g.fillRect(0, i * ph, s, ph);
      for (let k = 0; k < 26; k++) {
        g.strokeStyle = `rgba(60,30,10,${0.05 + r() * 0.12})`;
        g.lineWidth = 0.6 + r();
        const y = i * ph + r() * ph;
        g.beginPath();
        g.moveTo(0, y);
        g.bezierCurveTo(s * 0.3, y + (r() - 0.5) * 6, s * 0.6, y + (r() - 0.5) * 6, s, y + (r() - 0.5) * 4);
        g.stroke();
      }
      g.fillStyle = "rgba(20,10,0,0.55)";
      g.fillRect(0, i * ph, s, 2);
      const cut = r() * s;
      g.fillRect(cut, i * ph, 2, ph);
    }
  },
  tile: (g, s) => {
    g.fillStyle = "#8d9096";
    g.fillRect(0, 0, s, s);
    const n = 4;
    const t = s / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const v = 218 + ((x * 7 + y * 13) % 5) * 4;
        g.fillStyle = `rgb(${v},${v},${v + 2})`;
        g.fillRect(x * t + 3, y * t + 3, t - 6, t - 6);
      }
  },
  checker: (g, s) => {
    const n = 8;
    const t = s / n;
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        g.fillStyle = (x + y) % 2 ? "#1b1b1f" : "#ecebe6";
        g.fillRect(x * t, y * t, t, t);
      }
  },
  carpet: (g, s) => {
    g.fillStyle = "#9a9ea8";
    g.fillRect(0, 0, s, s);
    speckle(g, s, 16000, "rgba(255,255,255,0.28)", "rgba(0,0,0,0.3)", 1.5, 7);
  },
  asphalt: (g, s) => {
    g.fillStyle = "#3b3d42";
    g.fillRect(0, 0, s, s);
    speckle(g, s, 14000, "rgba(200,200,210,0.28)", "rgba(0,0,0,0.35)", 2, 8);
    const r = rng(3);
    for (let i = 0; i < 6; i++) {
      g.strokeStyle = "rgba(10,10,12,0.5)";
      g.lineWidth = 1.2;
      g.beginPath();
      let x = r() * s,
        y = r() * s;
      g.moveTo(x, y);
      for (let k = 0; k < 6; k++) {
        x += (r() - 0.5) * 50;
        y += (r() - 0.5) * 50;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  },
  grass: (g, s) => {
    g.fillStyle = "#4d7a35";
    g.fillRect(0, 0, s, s);
    const r = rng(13);
    for (let i = 0; i < 9000; i++) {
      g.strokeStyle = `hsl(${88 + r() * 30}, ${40 + r() * 25}%, ${22 + r() * 22}%)`;
      g.lineWidth = 1;
      const x = r() * s,
        y = r() * s;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 4, y - 3 - r() * 6);
      g.stroke();
    }
  },
  sand: (g, s) => {
    g.fillStyle = "#d3b987";
    g.fillRect(0, 0, s, s);
    speckle(g, s, 14000, "rgba(255,240,200,0.35)", "rgba(110,80,40,0.28)", 1.6, 17);
    const r = rng(2);
    for (let i = 0; i < 14; i++) {
      g.strokeStyle = "rgba(120,90,50,0.10)";
      g.lineWidth = 3;
      g.beginPath();
      const y = r() * s;
      g.moveTo(0, y);
      g.bezierCurveTo(s * 0.3, y + 14, s * 0.6, y - 14, s, y);
      g.stroke();
    }
  },
  snow: (g, s) => {
    g.fillStyle = "#eef3f8";
    g.fillRect(0, 0, s, s);
    speckle(g, s, 6000, "rgba(255,255,255,0.9)", "rgba(150,175,210,0.35)", 2.2, 19);
  },
  metal: (g, s) => {
    g.fillStyle = "#9aa0a8";
    g.fillRect(0, 0, s, s);
    const r = rng(23);
    for (let i = 0; i < 900; i++) {
      g.strokeStyle = `rgba(${r() > 0.5 ? "255,255,255" : "0,0,0"},${0.03 + r() * 0.07})`;
      g.lineWidth = 1;
      const y = r() * s;
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(s, y);
      g.stroke();
    }
  },
  water: (g, s) => {
    g.fillStyle = "#2a6c92";
    g.fillRect(0, 0, s, s);
    const r = rng(29);
    for (let i = 0; i < 160; i++) {
      g.strokeStyle = `rgba(${180 + r() * 70},${220 + r() * 35},255,${0.07 + r() * 0.12})`;
      g.lineWidth = 1 + r() * 2;
      const x = r() * s,
        y = r() * s;
      g.beginPath();
      g.moveTo(x, y);
      g.quadraticCurveTo(x + 20, y - 6, x + 44, y);
      g.stroke();
    }
  },
  dirt: (g, s) => {
    g.fillStyle = "#6e5538";
    g.fillRect(0, 0, s, s);
    speckle(g, s, 14000, "rgba(200,170,130,0.3)", "rgba(20,10,0,0.35)", 2.4, 31);
  },
  corrugated: (g, s) => {
    const n = 24;
    for (let i = 0; i < n; i++) {
      const gr = g.createLinearGradient((i * s) / n, 0, ((i + 1) * s) / n, 0);
      gr.addColorStop(0, "#7d838b");
      gr.addColorStop(0.5, "#c3c8cf");
      gr.addColorStop(1, "#767c84");
      g.fillStyle = gr;
      g.fillRect((i * s) / n, 0, s / n + 1, s);
    }
    speckle(g, s, 3000, "rgba(255,255,255,0.1)", "rgba(40,20,0,0.15)", 2, 37);
  },
  bark: (g, s) => {
    g.fillStyle = "#4a3a2b";
    g.fillRect(0, 0, s, s);
    const r = rng(41);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${r() > 0.5 ? "20,12,6" : "130,100,70"},${0.15 + r() * 0.3})`;
      g.lineWidth = 1 + r() * 3;
      const x = r() * s;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + (r() - 0.5) * 18, s * 0.3, x + (r() - 0.5) * 18, s * 0.7, x + (r() - 0.5) * 10, s);
      g.stroke();
    }
  },
  rooftile: (g, s) => {
    g.fillStyle = "#6a2a18";
    g.fillRect(0, 0, s, s);
    const rows = 12;
    const rh = s / rows;
    const cols = 8;
    const cw = s / cols;
    const r = rng(61);
    for (let y = 0; y < rows; y++) {
      const off = y % 2 ? cw / 2 : 0;
      for (let x = -1; x < cols + 1; x++) {
        const gr = g.createLinearGradient(0, y * rh, 0, (y + 1) * rh);
        const h = 14 + r() * 8;
        gr.addColorStop(0, `hsl(${h}, 55%, ${34 + r() * 8}%)`);
        gr.addColorStop(0.8, `hsl(${h}, 60%, ${46 + r() * 8}%)`);
        gr.addColorStop(1, "hsl(12, 50%, 22%)");
        g.fillStyle = gr;
        g.fillRect(x * cw + off + 1, y * rh, cw - 2, rh - 1);
        g.fillStyle = "rgba(0,0,0,0.22)";
        g.fillRect(x * cw + off + cw / 2 - 1, y * rh, 2, rh - 1);
      }
    }
    speckle(g, s, 2600, "rgba(255,220,180,0.18)", "rgba(0,0,0,0.25)", 2, 8);
  },
  lava: (g, s) => {
    g.fillStyle = "#3a0a02";
    g.fillRect(0, 0, s, s);
    const r = rng(83);
    for (let i = 0; i < 260; i++) {
      const x = r() * s,
        y = r() * s,
        rad = 14 + r() * 56;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const hot = r();
      gr.addColorStop(0, hot > 0.6 ? "rgba(255,240,140,0.95)" : hot > 0.25 ? "rgba(255,150,30,0.9)" : "rgba(230,70,10,0.85)");
      gr.addColorStop(1, "rgba(120,20,0,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, rad, 0, 7);
      g.fill();
    }
    for (let i = 0; i < 90; i++) {
      g.strokeStyle = `rgba(20,4,0,${0.35 + r() * 0.5})`;
      g.lineWidth = 2 + r() * 7;
      g.beginPath();
      let x = r() * s,
        y = r() * s;
      g.moveTo(x, y);
      for (let k = 0; k < 4; k++) {
        x += (r() - 0.5) * 120;
        y += (r() - 0.5) * 120;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  },
  pebble: (g, s) => {
    g.fillStyle = "#b9ad98";
    g.fillRect(0, 0, s, s);
    const r = rng(97);
    for (let i = 0; i < 700; i++) {
      g.fillStyle = `hsl(${30 + r() * 20}, ${8 + r() * 12}%, ${50 + r() * 30}%)`;
      g.beginPath();
      g.ellipse(r() * s, r() * s, 4 + r() * 9, 3 + r() * 6, r() * 3, 0, 7);
      g.fill();
    }
    speckle(g, s, 3000, "rgba(255,255,255,0.2)", "rgba(0,0,0,0.3)", 2, 9);
  },
  marble: (g, s) => {
    g.fillStyle = "#ebe7e0";
    g.fillRect(0, 0, s, s);
    const r = rng(101);
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = `rgba(${90 + r() * 40},${90 + r() * 40},${100 + r() * 40},${0.08 + r() * 0.18})`;
      g.lineWidth = 0.6 + r() * 2;
      g.beginPath();
      let x = r() * s,
        y = 0;
      g.moveTo(x, y);
      while (y < s) {
        x += (r() - 0.5) * 60;
        y += 18 + r() * 40;
        g.lineTo(x, y);
      }
      g.stroke();
    }
    g.strokeStyle = "rgba(0,0,0,0.22)";
    g.lineWidth = 2;
    g.strokeRect(0, 0, s, s);
    g.beginPath();
    g.moveTo(s / 2, 0);
    g.lineTo(s / 2, s);
    g.moveTo(0, s / 2);
    g.lineTo(s, s / 2);
    g.stroke();
  },
  stone: (g, s) => {
    g.fillStyle = "#8b8d8e";
    g.fillRect(0, 0, s, s);
    const r = rng(47);
    for (let i = 0; i < 180; i++) {
      g.fillStyle = `hsla(${200 + r() * 40}, 5%, ${40 + r() * 30}%, 0.28)`;
      g.beginPath();
      g.arc(r() * s, r() * s, 4 + r() * 34, 0, 7);
      g.fill();
    }
    speckle(g, s, 7000, "rgba(255,255,255,0.2)", "rgba(0,0,0,0.3)", 2, 6);
  },
};

export function baseTexture(kind: TexKind) {
  let t = cache.get(kind);
  if (!t) {
    t = mk(512, DRAW[kind]);
    cache.set(kind, t);
  }
  return t;
}

export function useTex(kind: TexKind, rx = 1, ry = 1) {
  const qx = Math.max(0.05, Math.round(rx * 8) / 8);
  const qy = Math.max(0.05, Math.round(ry * 8) / 8);
  return useShared(`texture:${kind}:${qx}:${qy}`, () => {
    const t = baseTexture(kind).clone();
    t.repeat.set(qx, qy);
    t.needsUpdate = true;
    return t;
  });
}

/* ---------------- building facades ---------------- */
export type FacadeStyle = "apartment" | "brick" | "glass tower" | "shopfront" | "industrial";
const facadeCache = new Map<string, { map: THREE.CanvasTexture; emit: THREE.CanvasTexture }>();

export function facadeTextures(style: FacadeStyle) {
  const key = style === "shopfront" ? "apartment" : style;
  let f = facadeCache.get(key);
  if (f) return f;
  const S = 512;
  const cols = 4;
  const rows = 4;
  const cw = S / cols;
  const ch = S / rows;
  const r = rng(77);
  const lit: boolean[] = [];
  for (let i = 0; i < cols * rows; i++) lit.push(r() > 0.55);
  const map = mk(S, (g) => {
    if (key === "glass tower") {
      g.fillStyle = "#26384d";
      g.fillRect(0, 0, S, S);
      for (let y = 0; y < rows * 2; y++)
        for (let x = 0; x < cols * 2; x++) {
          const gr = g.createLinearGradient(0, y * ch * 0.5, 0, (y + 1) * ch * 0.5);
          gr.addColorStop(0, `hsl(210,${30 + r() * 20}%,${28 + r() * 16}%)`);
          gr.addColorStop(1, `hsl(205,${35 + r() * 20}%,${18 + r() * 10}%)`);
          g.fillStyle = gr;
          g.fillRect(x * cw * 0.5 + 2, y * ch * 0.5 + 2, cw * 0.5 - 4, ch * 0.5 - 4);
        }
    } else if (key === "industrial") {
      DRAW.corrugated(g, S);
      for (let x = 0; x < cols; x++) {
        g.fillStyle = "#222c36";
        g.fillRect(x * cw + 20, ch * 0.25, cw - 40, ch * 0.35);
        g.strokeStyle = "#555";
        g.lineWidth = 3;
        g.strokeRect(x * cw + 20, ch * 0.25, cw - 40, ch * 0.35);
      }
    } else {
      if (key === "brick") DRAW.brick(g, S);
      else {
        g.fillStyle = "#cfc8bb";
        g.fillRect(0, 0, S, S);
        speckle(g, S, 6000, "rgba(255,255,255,0.2)", "rgba(80,70,60,0.2)", 2, 3);
      }
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++) {
          const wx = x * cw + cw * 0.22;
          const wy = y * ch + ch * 0.2;
          const ww = cw * 0.56;
          const wh = ch * 0.6;
          g.fillStyle = "#e9e6df";
          g.fillRect(wx - 5, wy - 5, ww + 10, wh + 10);
          g.fillStyle = lit[y * cols + x] ? "#33414f" : "#1d2630";
          g.fillRect(wx, wy, ww, wh);
          g.fillStyle = "#e9e6df";
          g.fillRect(wx + ww / 2 - 1.5, wy, 3, wh);
          g.fillRect(wx, wy + wh / 2 - 1.5, ww, 3);
          g.fillStyle = "rgba(0,0,0,0.25)";
          g.fillRect(wx - 7, wy + wh + 5, ww + 14, 4);
        }
    }
  });
  const emit = mk(S, (g) => {
    g.fillStyle = "#000";
    g.fillRect(0, 0, S, S);
    if (key === "glass tower") {
      for (let y = 0; y < rows * 2; y++)
        for (let x = 0; x < cols * 2; x++) {
          if (r() > 0.6) {
            g.fillStyle = r() > 0.5 ? "#ffd98a" : "#cfe3ff";
            g.fillRect(x * cw * 0.5 + 4, y * ch * 0.5 + 4, cw * 0.5 - 8, ch * 0.5 - 8);
          }
        }
    } else if (key === "industrial") {
      for (let x = 0; x < cols; x++)
        if (r() > 0.4) {
          g.fillStyle = "#ffe7a8";
          g.fillRect(x * cw + 22, ch * 0.27, cw - 44, ch * 0.31);
        }
    } else {
      for (let y = 0; y < rows; y++)
        for (let x = 0; x < cols; x++)
          if (lit[y * cols + x]) {
            g.fillStyle = r() > 0.3 ? "#ffcf7a" : "#bcd8ff";
            g.fillRect(x * cw + cw * 0.22, y * ch + ch * 0.2, cw * 0.56, ch * 0.6);
          }
    }
  });
  f = { map, emit };
  facadeCache.set(key, f);
  return f;
}

/* ---------------- screens / art / text ---------------- */
const scrCache = new Map<string, THREE.CanvasTexture>();
export function screenTexture(kind: string) {
  let t = scrCache.get(kind);
  if (t) return t;
  t = mk(
    256,
    (g, s) => {
      if (kind === "bars") {
        const cols = ["#c0c0c0", "#c0c000", "#00c0c0", "#00c000", "#c000c0", "#c00000", "#0000c0"];
        cols.forEach((c, i) => {
          g.fillStyle = c;
          g.fillRect((i * s) / 7, 0, s / 7 + 1, s * 0.7);
        });
        g.fillStyle = "#0000c0";
        g.fillRect(0, s * 0.7, s, s * 0.08);
        g.fillStyle = "#111";
        g.fillRect(0, s * 0.78, s, s * 0.22);
        g.fillStyle = "#fff";
        g.fillRect(s * 0.1, s * 0.82, s * 0.2, s * 0.14);
      } else if (kind === "static") {
        const img = g.createImageData(s, s);
        const r = rng(5);
        for (let i = 0; i < s * s; i++) {
          const v = r() * 255;
          img.data[i * 4] = v;
          img.data[i * 4 + 1] = v;
          img.data[i * 4 + 2] = v;
          img.data[i * 4 + 3] = 255;
        }
        g.putImageData(img, 0, 0);
      } else if (kind === "blue") {
        g.fillStyle = "#1c4ed8";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "#fff";
        g.font = "bold 22px monospace";
        g.fillText("NO SIGNAL", s * 0.25, s * 0.5);
      } else if (kind === "gradient") {
        const gr = g.createLinearGradient(0, 0, s, s);
        gr.addColorStop(0, "#1e3a8a");
        gr.addColorStop(0.5, "#7c3aed");
        gr.addColorStop(1, "#f59e0b");
        g.fillStyle = gr;
        g.fillRect(0, 0, s, s);
        g.fillStyle = "rgba(255,255,255,0.85)";
        g.fillRect(s * 0.1, s * 0.12, s * 0.5, s * 0.06);
        g.fillRect(s * 0.1, s * 0.24, s * 0.7, s * 0.03);
        g.fillRect(s * 0.1, s * 0.3, s * 0.6, s * 0.03);
      } else {
        g.fillStyle = "#050607";
        g.fillRect(0, 0, s, s);
      }
    },
    true,
    false
  );
  scrCache.set(kind, t);
  return t;
}

export function artTexture(kind: string) {
  const k = "art-" + kind;
  let t = scrCache.get(k);
  if (t) return t;
  t = mk(
    256,
    (g, s) => {
      const r = rng(kind.length * 17);
      if (kind === "landscape") {
        const sky = g.createLinearGradient(0, 0, 0, s * 0.6);
        sky.addColorStop(0, "#f4a460");
        sky.addColorStop(1, "#fbe7b5");
        g.fillStyle = sky;
        g.fillRect(0, 0, s, s);
        g.fillStyle = "#f6d04d";
        g.beginPath();
        g.arc(s * 0.7, s * 0.35, 26, 0, 7);
        g.fill();
        ["#6b7a8f", "#4b5d52", "#2f4a3a"].forEach((c, i) => {
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(0, s);
          for (let x = 0; x <= s; x += 16) g.lineTo(x, s * (0.5 + i * 0.13) - Math.sin(x * 0.04 + i * 2) * 20 - r() * 6);
          g.lineTo(s, s);
          g.fill();
        });
      } else if (kind === "portrait") {
        g.fillStyle = "#3d4a5c";
        g.fillRect(0, 0, s, s);
        g.fillStyle = "#c9a384";
        g.beginPath();
        g.ellipse(s / 2, s * 0.4, 40, 52, 0, 0, 7);
        g.fill();
        g.fillStyle = "#8a2f2f";
        g.beginPath();
        g.ellipse(s / 2, s * 0.98, 82, 70, 0, 0, 7);
        g.fill();
      } else if (kind === "mirror") {
        const gr = g.createLinearGradient(0, 0, s, s);
        gr.addColorStop(0, "#dfe9f0");
        gr.addColorStop(0.5, "#8fa3b3");
        gr.addColorStop(1, "#e8f0f5");
        g.fillStyle = gr;
        g.fillRect(0, 0, s, s);
      } else {
        g.fillStyle = "#f2efe6";
        g.fillRect(0, 0, s, s);
        for (let i = 0; i < 9; i++) {
          g.fillStyle = `hsl(${r() * 360},70%,${45 + r() * 15}%)`;
          g.fillRect(r() * s * 0.7, r() * s * 0.7, 30 + r() * 100, 30 + r() * 100);
        }
      }
    },
    true,
    false
  );
  scrCache.set(k, t);
  return t;
}

export function makeTextTexture(text: string, fg: string, bg: string | null, w = 512, h = 256, font = "bold 120px Impact, Arial Black, sans-serif") {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d")!;
  if (bg) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
  }
  g.fillStyle = fg;
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  // shrink to fit
  let size = parseInt(font.match(/(\d+)px/)?.[1] ?? "100", 10);
  while (g.measureText(text).width > w * 0.9 && size > 12) {
    size -= 4;
    g.font = font.replace(/\d+px/, size + "px");
  }
  g.fillText(text, w / 2, h / 2 + 4);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

let sprite: THREE.CanvasTexture | null = null;
export function softSprite() {
  if (sprite) return sprite;
  sprite = mk(
    128,
    (g, s) => {
      const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gr.addColorStop(0, "rgba(255,255,255,1)");
      gr.addColorStop(0.4, "rgba(255,255,255,0.45)");
      gr.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = gr;
      g.fillRect(0, 0, s, s);
    },
    true,
    false
  );
  return sprite;
}
