import * as THREE from "three";
import type { Vec3 } from "../types";

export const DEG = Math.PI / 180;
export const rad = (d: number) => d * DEG;
export const deg = (r: number) => r / DEG;
export const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => t * t * (3 - 2 * t);

export function uid(prefix = "o") {
  return prefix + Math.random().toString(36).slice(2, 9);
}

/** seeded random */
export function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Kelvin -> RGB hex (Tanner Helland approximation) */
export function kelvinToColor(k: number): THREE.Color {
  const t = clamp(k, 1000, 12000) / 100;
  let r: number, g: number, b: number;
  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681661;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }
  const c = (v: number) => clamp(v, 0, 255) / 255;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}

export function fmtTC(t: number, fps = 24) {
  const total = Math.max(0, t);
  const m = Math.floor(total / 60);
  const s = Math.floor(total % 60);
  const f = Math.floor((total - Math.floor(total)) * fps);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(m)}:${p(s)}:${p(f)}`;
}

export const v3 = (a: number, b: number, c: number): Vec3 => [a, b, c];

export const SENSORS: Record<string, { label: string; w: number }> = {
  s16: { label: "Super 16 (12.5mm)", w: 12.52 },
  m43: { label: "Micro 4/3 (17.3mm)", w: 17.3 },
  s35: { label: "Super 35 (24.9mm)", w: 24.89 },
  ff: { label: "Full Frame (36mm)", w: 36 },
  lf: { label: "Large Format (36.7mm)", w: 36.7 },
  imax: { label: "65mm IMAX (70mm)", w: 70.41 },
};

export const ASPECTS: Record<string, { label: string; v: number }> = {
  "2.39": { label: "2.39:1 Scope", v: 2.39 },
  "2.0": { label: "2:1 Univisium", v: 2.0 },
  "1.85": { label: "1.85:1 Flat", v: 1.85 },
  "1.78": { label: "16:9 HD", v: 16 / 9 },
  "1.33": { label: "4:3 Academy", v: 4 / 3 },
  "1.0": { label: "1:1 Square", v: 1 },
  "0.56": { label: "9:16 Vertical", v: 9 / 16 },
};

/** vertical FOV in radians for a camera's frame */
export function frameVFov(sensorKey: string, aspectKey: string, focal: number) {
  const sw = SENSORS[sensorKey]?.w ?? 24.89;
  const a = ASPECTS[aspectKey]?.v ?? 2.39;
  return 2 * Math.atan(sw / a / (2 * Math.max(1, focal)));
}

export function frameAspect(aspectKey: string) {
  return ASPECTS[aspectKey]?.v ?? 2.39;
}

/** largest rect of given aspect fitting inside w*h with a margin fraction */
export function fitRect(w: number, h: number, aspect: number, margin = 0) {
  const aw = w * (1 - margin * 2);
  const ah = h * (1 - margin * 2);
  let rw = aw;
  let rh = rw / aspect;
  if (rh > ah) {
    rh = ah;
    rw = rh * aspect;
  }
  return { x: (w - rw) / 2, y: (h - rh) / 2, w: rw, h: rh };
}

export function pipRect(w: number, h: number, aspect: number) {
  const maxW = Math.min(w * 0.3, 420);
  const pw = Math.max(180, maxW);
  const ph = pw / aspect;
  return { x: w - pw - 14, y: h - ph - 14, w: pw, h: ph }; // y from top
}
