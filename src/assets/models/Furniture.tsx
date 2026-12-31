import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { Bx, Cy, G, Sp, Tr } from "../prims";
import { artTexture, screenTexture, useTex } from "../textures";
import { getLive } from "../../scene/live";
import { Chiavari } from "./Wedding";
import { DEG, rng } from "../../utils/math";

const PI2 = Math.PI / 2;

/* ---------------------------------- Chair -------------------------------- */
export function Chair({ o }: { o: SceneObj }) {
  const c = o.color;
  const kind = o.params.kind as string;
  const wood = "#6c4f35";
  const legs = (x: number, z: number, h: number, col: string, r = 0.016) =>
    [-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} r0={r} h={h} p={[sx * x, h / 2, sz * z]} color={col} rough={0.6} />));
  switch (kind) {
    case "office":
      return (
        <G>
          {[0, 1, 2, 3, 4].map((i) => (
            <G key={i} r={[0, (i * Math.PI * 2) / 5, 0]}>
              <Bx size={[0.04, 0.03, 0.3]} p={[0, 0.1, 0.15]} color="#2a2c31" metal={0.6} />
              <Sp r0={0.03} p={[0, 0.04, 0.3]} color="#0a0a0b" />
            </G>
          ))}
          <Cy r0={0.025} h={0.3} p={[0, 0.27, 0]} color="#8a8f98" metal={0.9} rough={0.3} />
          <Bx size={[0.5, 0.08, 0.48]} p={[0, 0.45, 0]} color={c} rough={0.8} />
          <Bx size={[0.46, 0.55, 0.07]} p={[0, 0.78, -0.22]} r={[-0.1, 0, 0]} color={c} rough={0.8} />
          {[-1, 1].map((s) => (
            <G key={s}>
              <Bx size={[0.04, 0.02, 0.3]} p={[s * 0.27, 0.65, 0.0]} color="#17181b" />
              <Bx size={[0.02, 0.2, 0.02]} p={[s * 0.27, 0.55, -0.05]} color="#17181b" />
            </G>
          ))}
        </G>
      );
    case "armchair":
      return (
        <G>
          <Bx size={[0.85, 0.28, 0.85]} p={[0, 0.24, 0]} color={c} rough={0.85} />
          <Bx size={[0.55, 0.14, 0.62]} p={[0, 0.45, 0.05]} color={c} rough={0.9} />
          <Bx size={[0.85, 0.62, 0.2]} p={[0, 0.65, -0.33]} r={[-0.12, 0, 0]} color={c} rough={0.85} />
          {[-1, 1].map((s) => (
            <Bx key={s} size={[0.16, 0.3, 0.8]} p={[s * 0.35, 0.5, 0]} color={c} rough={0.85} />
          ))}
          {legs(0.36, 0.36, 0.1, wood, 0.03)}
        </G>
      );
    case "stool":
      return (
        <G>
          <Cy r0={0.19} h={0.05} p={[0, 0.43, 0]} color={c} rough={0.7} />
          {legs(0.12, 0.12, 0.42, wood, 0.018)}
          <Tr R={0.14} r0={0.008} p={[0, 0.2, 0]} r={[PI2, 0, 0]} color={wood} />
        </G>
      );
    case "bar stool":
      return (
        <G>
          <Cy r0={0.18} h={0.06} p={[0, 0.74, 0]} color={c} rough={0.6} />
          <Cy r0={0.02} h={0.7} p={[0, 0.38, 0]} color="#8a8f98" metal={0.9} rough={0.3} />
          <Tr R={0.15} r0={0.012} p={[0, 0.25, 0]} r={[PI2, 0, 0]} color="#8a8f98" metal={0.9} rough={0.3} />
          <Cy r0={0.2} h={0.025} p={[0, 0.012, 0]} color="#8a8f98" metal={0.9} rough={0.3} />
        </G>
      );
    case "directors":
      return (
        <G>
          {[-1, 1].map((s) => (
            <G key={s}>
              <Bx size={[0.025, 0.5, 0.025]} p={[s * 0.27, 0.25, 0.2]} r={[0, 0, s * 0.1]} color="#2a2420" />
              <Bx size={[0.025, 0.5, 0.025]} p={[s * 0.27, 0.25, -0.2]} r={[0, 0, -s * 0.1]} color="#2a2420" />
              <Bx size={[0.04, 0.025, 0.46]} p={[s * 0.27, 0.62, 0]} color="#2a2420" />
              <Bx size={[0.025, 0.4, 0.025]} p={[s * 0.26, 0.75, -0.21]} color="#2a2420" />
            </G>
          ))}
          <Bx size={[0.5, 0.012, 0.42]} p={[0, 0.46, 0]} color={c} rough={0.95} />
          <Bx size={[0.5, 0.22, 0.012]} p={[0, 0.86, -0.22]} color={c} rough={0.95} />
          <Bx size={[0.5, 0.06, 0.012]} p={[0, 0.66, -0.22]} color={c} rough={0.95} />
        </G>
      );
    case "bench":
      return (
        <G>
          <Bx size={[1.4, 0.05, 0.4]} p={[0, 0.45, 0]} color={c} rough={0.75} />
          {[-1, 1].map((s) => (
            <Bx key={s} size={[0.06, 0.43, 0.36]} p={[s * 0.6, 0.215, 0]} color={wood} />
          ))}
        </G>
      );
    case "chiavari":
      return <Chiavari color={o.color} />;
    case "folding":
      return (
        <G>
          <Bx size={[0.42, 0.03, 0.4]} p={[0, 0.45, 0]} color={o.color} rough={0.5} />
          <Bx size={[0.4, 0.3, 0.025]} p={[0, 0.72, -0.2]} r={[-0.1, 0, 0]} color={o.color} rough={0.5} />
          {[-1, 1].map((s) => (
            <G key={s}>
              <Cy r0={0.014} h={0.62} p={[s * 0.19, 0.22, 0.05]} r={[0.5, 0, 0]} color="#c9ccd1" metal={0.8} rough={0.3} seg={6} />
              <Cy r0={0.014} h={0.62} p={[s * 0.19, 0.22, 0.05]} r={[-0.5, 0, 0]} color="#c9ccd1" metal={0.8} rough={0.3} seg={6} />
            </G>
          ))}
        </G>
      );
    case "wheelchair":
      return (
        <G>
          {[-1, 1].map((s) => (
            <G key={s}>
              <Tr R={0.3} r0={0.012} p={[s * 0.28, 0.32, -0.05]} r={[0, PI2, 0]} seg={36} color="#8a8f98" metal={0.9} rough={0.3} />
              <Tr R={0.26} r0={0.006} p={[s * 0.3, 0.32, -0.05]} r={[0, PI2, 0]} seg={36} color="#8a8f98" metal={0.9} />
              <Cy r0={0.06} h={0.03} p={[s * 0.2, 0.1, 0.3]} r={[0, 0, PI2]} color="#111" />
              <Bx size={[0.02, 0.5, 0.02]} p={[s * 0.22, 0.4, 0.0]} color="#17181b" />
              <Bx size={[0.03, 0.03, 0.38]} p={[s * 0.22, 0.66, -0.1]} color="#17181b" />
              <Bx size={[0.02, 0.03, 0.28]} p={[s * 0.22, 0.12, 0.28]} color="#17181b" />
              <Bx size={[0.08, 0.02, 0.14]} p={[s * 0.2, 0.08, 0.44]} color="#17181b" />
            </G>
          ))}
          <Bx size={[0.44, 0.04, 0.42]} p={[0, 0.47, 0.0]} color={c} rough={0.9} />
          <Bx size={[0.44, 0.45, 0.04]} p={[0, 0.74, -0.22]} color={c} rough={0.9} />
        </G>
      );
    default:
      return (
        <G>
          <Bx size={[0.44, 0.04, 0.44]} p={[0, 0.45, 0]} color={c} rough={0.75} />
          {legs(0.195, 0.195, 0.43, wood)}
          <Bx size={[0.44, 0.08, 0.03]} p={[0, 0.86, -0.205]} color={wood} />
          {[-0.17, -0.057, 0.057, 0.17].map((x) => (
            <Bx key={x} size={[0.03, 0.4, 0.03]} p={[x, 0.68, -0.205]} color={wood} />
          ))}
          <Bx size={[0.03, 0.44, 0.03]} p={[0.205, 0.67, -0.205]} color={wood} />
          <Bx size={[0.03, 0.44, 0.03]} p={[-0.205, 0.67, -0.205]} color={wood} />
        </G>
      );
  }
}

/* ---------------------------------- Table -------------------------------- */
export function Table({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const w = p.width as number;
  const d = p.depth as number;
  const h = p.height as number;
  const c = o.color;
  const leg = "#2a2420";
  if (kind === "round")
    return (
      <G>
        <Cy r0={w / 2} h={0.04} p={[0, h - 0.02, 0]} seg={40} color={c} rough={0.5} />
        <Cy r0={0.05} h={h - 0.05} p={[0, (h - 0.05) / 2, 0]} color={leg} rough={0.5} />
        <Cy r0={w * 0.25} h={0.03} p={[0, 0.015, 0]} color={leg} />
      </G>
    );
  if (kind === "bar")
    return (
      <G>
        <Bx size={[w, h - 0.05, d - 0.2]} p={[0, (h - 0.05) / 2, -0.05]} color="#2a1d15" rough={0.6} />
        <Bx size={[w + 0.1, 0.06, d + 0.1]} p={[0, h - 0.03, 0.05]} color={c} rough={0.25} metal={0.1} />
        <Cy r0={0.03} h={w - 0.2} p={[0, 0.2, d / 2 - 0.02]} r={[0, 0, PI2]} color="#b59a63" metal={0.9} rough={0.25} />
      </G>
    );
  if (kind === "picnic")
    return (
      <G>
        <Bx size={[w, 0.05, d]} p={[0, 0.75, 0]} color={c} rough={0.85} />
        {[-1, 1].map((s) => (
          <G key={s}>
            <Bx size={[w, 0.05, 0.28]} p={[0, 0.45, s * (d / 2 + 0.28)]} color={c} rough={0.85} />
            {[-1, 1].map((sx) => (
              <Bx key={sx} size={[0.06, 0.8, 0.06]} p={[sx * (w / 2 - 0.2), 0.4, s * (d / 2 + 0.05)]} r={[s * 0.3, 0, 0]} color={c} />
            ))}
          </G>
        ))}
      </G>
    );
  return (
    <G>
      <Bx size={[w, 0.045, d]} p={[0, h - 0.0225, 0]} color={c} rough={kind === "coffee" ? 0.35 : 0.55} />
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} size={[0.06, h - 0.045, 0.06]} p={[sx * (w / 2 - 0.07), (h - 0.045) / 2, sz * (d / 2 - 0.07)]} color={kind === "coffee" ? c : leg} rough={0.6} />))}
      <Bx size={[w - 0.12, 0.05, 0.03]} p={[0, h - 0.07, d / 2 - 0.07]} color={leg} />
      {kind === "coffee" && <Bx size={[w - 0.2, 0.02, d - 0.2]} p={[0, 0.12, 0]} color={c} />}
    </G>
  );
}

/* ----------------------------------- Sofa -------------------------------- */
export function Sofa({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.seats as number);
  const c = o.color;
  const W = n * 0.72 + 0.3;
  const ches = o.params.kind === "chesterfield";
  return (
    <G>
      <Bx size={[W, 0.26, 0.9]} p={[0, 0.2, 0]} color={c} rough={0.85} />
      {Array.from({ length: n }, (_, i) => (
        <Bx key={i} size={[0.7, 0.16, 0.66]} p={[-W / 2 + 0.15 + 0.36 + i * 0.72, 0.41, 0.08]} color={c} rough={0.9} />
      ))}
      <Bx size={[W, 0.6, 0.22]} p={[0, 0.62, -0.34]} r={[-0.1, 0, 0]} color={c} rough={0.85} />
      {ches
        ? [-1, 1].map((s) => (
            <G key={s}>
              <Cy r0={0.14} h={0.9} p={[s * (W / 2 - 0.04), 0.5, 0]} r={[PI2, 0, 0]} color={c} rough={0.7} />
              <Bx size={[0.2, 0.34, 0.86]} p={[s * (W / 2 - 0.04), 0.3, 0]} color={c} />
            </G>
          ))
        : [-1, 1].map((s) => <Bx key={s} size={[0.16, 0.34, 0.9]} p={[s * (W / 2 - 0.08), 0.5, 0]} color={c} rough={0.85} />)}
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} r0={0.03} h={0.08} p={[sx * (W / 2 - 0.1), 0.04, sz * 0.38]} color="#2a2420" />))}
      {ches &&
        Array.from({ length: n * 3 }, (_, i) => <Sp key={i} r0={0.012} p={[-W / 2 + 0.25 + (i * (W - 0.5)) / (n * 3 - 1 || 1), 0.65, -0.225]} color="#2a1210" />)}
    </G>
  );
}

/* ----------------------------------- Desk -------------------------------- */
export function Desk({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const kind = o.params.kind as string;
  const c = o.color;
  const D = kind === "school" ? 0.55 : 0.8;
  const drawers = (x: number) => (
    <G p={[x, 0.37, 0]}>
      <Bx size={[0.42, 0.7, D - 0.06]} color={kind === "executive" ? "#33231a" : "#6c4f35"} rough={0.65} />
      {[0.22, 0.04, -0.14, -0.3].map((y) => (
        <G key={y}>
          <Bx size={[0.38, 0.14, 0.012]} p={[0, y, D / 2 - 0.025]} color={kind === "executive" ? "#3a281d" : "#7b5b3c"} rough={0.6} />
          <Bx size={[0.1, 0.012, 0.016]} p={[0, y + 0.03, D / 2 - 0.012]} color="#b59a63" metal={0.9} rough={0.3} />
        </G>
      ))}
    </G>
  );
  return (
    <G>
      <Bx size={[w, 0.045, D]} p={[0, 0.745, 0]} color={c} rough={0.45} />
      {kind === "school" ? (
        [-1, 1].map((s) => <Bx key={s} size={[0.04, 0.72, D - 0.1]} p={[s * (w / 2 - 0.05), 0.36, 0]} color="#4a4d54" metal={0.6} />)
      ) : (
        <>
          {drawers(-w / 2 + 0.25)}
          {kind === "executive" ? drawers(w / 2 - 0.25) : <Bx size={[0.04, 0.72, D - 0.1]} p={[w / 2 - 0.05, 0.36, 0]} color="#6c4f35" />}
          <Bx size={[w - 0.6, 0.5, 0.03]} p={[0, 0.5, -D / 2 + 0.05]} color="#4a3426" />
        </>
      )}
    </G>
  );
}

/* ------------------------------------ Bed -------------------------------- */
export function Bed({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const c = o.color;
  return (
    <G>
      <Bx size={[w + 0.1, 0.26, 2.05]} p={[0, 0.22, 0]} color="#5b4630" rough={0.7} />
      <Bx size={[w, 0.2, 1.95]} p={[0, 0.45, 0.02]} color="#f4f1ea" rough={0.95} />
      <Bx size={[w + 0.02, 0.12, 1.2]} p={[0, 0.58, 0.38]} color={c} rough={1} />
      <Bx size={[w + 0.06, 0.04, 1.22]} p={[0, 0.62, 0.38]} color={c} rough={1} />
      {w > 1.2 ? (
        <>
          <Bx size={[0.55, 0.14, 0.36]} p={[-w * 0.25, 0.6, -0.8]} r={[0.2, 0, 0]} color="#fbfaf6" rough={1} />
          <Bx size={[0.55, 0.14, 0.36]} p={[w * 0.25, 0.6, -0.8]} r={[0.2, 0, 0]} color="#fbfaf6" rough={1} />
        </>
      ) : (
        <Bx size={[0.55, 0.14, 0.36]} p={[0, 0.6, -0.8]} r={[0.2, 0, 0]} color="#fbfaf6" rough={1} />
      )}
      {!!o.params.headboard && <Bx size={[w + 0.14, 0.95, 0.08]} p={[0, 0.65, -1.06]} color="#5b4630" rough={0.7} />}
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} size={[0.07, 0.1, 0.07]} p={[sx * (w / 2 + 0.01), 0.05, sz * 0.98]} color="#3a2c1e" />))}
    </G>
  );
}

/* --------------------------------- Cabinet ------------------------------- */
export function Cabinet({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const w = p.width as number;
  const h = p.height as number;
  const d = p.depth as number;
  const c = o.color;
  const handle = (x: number, y: number) => <Bx key={`${x}${y}`} size={[0.012, 0.16, 0.02]} p={[x, y, d / 2 + 0.012]} color="#c9ccd1" metal={0.9} rough={0.25} />;
  if (kind === "locker")
    return (
      <G>
        <Bx size={[w, h, d]} p={[0, h / 2, 0]} color={c} rough={0.45} metal={0.5} />
        {[0, 1, 2].map((i) => (
          <G key={i}>
            <Bx size={[w / 3 - 0.02, h - 0.1, 0.01]} p={[-w / 3 + (i * w) / 3, h / 2, d / 2 + 0.003]} color={c} rough={0.4} metal={0.5} />
            {[0, 1, 2].map((j) => (
              <Bx key={j} size={[w / 3 - 0.14, 0.012, 0.012]} p={[-w / 3 + (i * w) / 3, h - 0.2 - j * 0.04, d / 2 + 0.012]} color="#111" />
            ))}
            <Bx size={[0.05, 0.1, 0.02]} p={[-w / 3 + (i * w) / 3 + 0.08, h * 0.55, d / 2 + 0.012]} color="#d0d3d8" metal={0.9} />
          </G>
        ))}
      </G>
    );
  if (kind === "kitchen")
    return (
      <G>
        <Bx size={[w, h - 0.04, d - 0.04]} p={[0, (h - 0.04) / 2, 0]} color={c} rough={0.5} />
        <Bx size={[w + 0.03, 0.04, d + 0.03]} p={[0, h - 0.02, 0.0]} color="#3d3f45" rough={0.25} metal={0.2} />
        {Array.from({ length: Math.max(2, Math.round(w / 0.5)) }, (_, i) => {
          const n = Math.max(2, Math.round(w / 0.5));
          const x = -w / 2 + ((i + 0.5) * w) / n;
          return (
            <G key={i}>
              <Bx size={[w / n - 0.02, h - 0.15, 0.012]} p={[x, (h - 0.04) / 2 + 0.02, d / 2 - 0.01]} color={c} rough={0.4} />
              <Bx size={[0.14, 0.014, 0.02]} p={[x, h - 0.15, d / 2 + 0.012]} color="#c9ccd1" metal={0.9} rough={0.25} />
            </G>
          );
        })}
        <Bx size={[0.5, 0.01, 0.4]} p={[w * 0.2, h + 0.0, 0]} color="#9aa0a8" metal={0.9} rough={0.25} />
        <Cy r0={0.015} h={0.3} p={[w * 0.2, h + 0.15, -d / 2 + 0.08]} color="#c9ccd1" metal={0.9} rough={0.2} />
      </G>
    );
  if (kind === "fridge")
    return (
      <G>
        <Bx size={[w, h, d]} p={[0, h / 2, 0]} color={c} rough={0.3} metal={0.6} />
        <Bx size={[w - 0.04, 0.012, 0.012]} p={[0, h * 0.68, d / 2 + 0.003]} color="#222" />
        {handle(-w / 2 + 0.07, h * 0.85)}
        {handle(-w / 2 + 0.07, h * 0.45)}
      </G>
    );
  if (kind === "dresser")
    return (
      <G>
        <Bx size={[w, h, d]} p={[0, h / 2, 0]} color={c} rough={0.6} />
        {[0.2, 0.5, 0.8].map((f) => (
          <G key={f}>
            <Bx size={[w - 0.08, h / 3 - 0.06, 0.012]} p={[0, h * f - 0.02, d / 2 + 0.003]} color={c} rough={0.55} />
            <Sp r0={0.018} p={[-0.12, h * f - 0.02, d / 2 + 0.02]} color="#b59a63" metal={0.9} rough={0.3} />
            <Sp r0={0.018} p={[0.12, h * f - 0.02, d / 2 + 0.02]} color="#b59a63" metal={0.9} rough={0.3} />
          </G>
        ))}
      </G>
    );
  return (
    <G>
      <Bx size={[w, h, d]} p={[0, h / 2, 0]} color={c} rough={0.6} />
      <Bx size={[w + 0.06, 0.05, d + 0.04]} p={[0, h + 0.0, 0]} color={c} rough={0.6} />
      {[-1, 1].map((s) => (
        <G key={s}>
          <Bx size={[w / 2 - 0.04, h - 0.1, 0.012]} p={[(s * w) / 4, h / 2, d / 2 + 0.003]} color={c} rough={0.5} />
          <Bx size={[0.02, 0.16, 0.02]} p={[s * 0.04, h * 0.5, d / 2 + 0.015]} color="#c9ccd1" metal={0.9} rough={0.25} />
        </G>
      ))}
    </G>
  );
}

/* ---------------------------------- Shelf -------------------------------- */
export function Shelf({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const h = o.params.height as number;
  const n = Math.round(o.params.shelves as number);
  const seed = o.params.seed as number;
  const d = 0.3;
  const books = useMemo(() => {
    const r = rng(seed * 31);
    const out: { x: number; y: number; w: number; h: number; c: string; tilt: number }[] = [];
    for (let s = 0; s < n - 1; s++) {
      let x = -w / 2 + 0.05;
      const y = ((s + 0.0) * (h - 0.04)) / (n - 1) + 0.04;
      while (x < w / 2 - 0.12) {
        const bw = 0.02 + r() * 0.035;
        const bh = ((h - 0.04) / (n - 1)) * (0.55 + r() * 0.35);
        if (r() > 0.12) out.push({ x: x + bw / 2, y: y + bh / 2 + 0.018, w: bw, h: bh, c: `hsl(${Math.floor(r() * 360)},${30 + r() * 40}%,${25 + r() * 30}%)`, tilt: 0 });
        x += bw + 0.002 + (r() > 0.9 ? 0.12 : 0);
      }
    }
    return out;
  }, [w, h, n, seed]);
  return (
    <G>
      <Bx size={[0.03, h, d]} p={[-w / 2 + 0.015, h / 2, 0]} color={o.color} rough={0.7} />
      <Bx size={[0.03, h, d]} p={[w / 2 - 0.015, h / 2, 0]} color={o.color} rough={0.7} />
      <Bx size={[w, h, 0.012]} p={[0, h / 2, -d / 2 + 0.006]} color="#3f2f20" rough={0.8} />
      {Array.from({ length: n }, (_, i) => (
        <Bx key={i} size={[w - 0.03, 0.03, d]} p={[0, 0.015 + (i * (h - 0.03)) / (n - 1), 0]} color={o.color} rough={0.7} />
      ))}
      {books.map((b, i) => (
        <Bx key={i} size={[b.w, b.h, d * 0.72]} p={[b.x, b.y, 0.0]} color={b.c} rough={0.85} />
      ))}
    </G>
  );
}

/* ------------------------------------ TV --------------------------------- */
export function TV({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const kind = o.params.kind as string;
  const screen = o.params.screen as string;
  const glow = o.params.glow as number;
  const tex = screenTexture(screen);
  const on = screen !== "off";
  const h = kind === "CRT" ? w * 0.78 : w * 0.5625;
  const Screen = ({ sw, sh, z }: { sw: number; sh: number; z: number }) => (
    <mesh position={[0, 0, z]}>
      <planeGeometry args={[sw, sh]} />
      <meshStandardMaterial map={tex} color={on ? "#ffffff" : "#050607"} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={on ? glow : 0} roughness={0.2} />
    </mesh>
  );
  if (kind === "projector screen")
    return (
      <G>
        <Cy r0={0.04} h={w + 0.2} p={[0, h + 0.3, 0]} r={[0, 0, PI2]} color="#1a1b1e" />
        <G p={[0, h / 2 + 0.3, 0]}>
          <Bx size={[w, h, 0.01]} color="#f4f4f2" rough={0.9} />
          <Screen sw={w - 0.06} sh={h - 0.06} z={0.007} />
        </G>
        {[-1, 1].map((s) => (
          <G key={s} p={[(s * (w + 0.2)) / 2, 0, 0]}>
            <Cy r0={0.02} h={h + 0.4} p={[0, (h + 0.4) / 2, 0]} color="#1a1b1e" metal={0.6} />
            <Bx size={[0.5, 0.03, 0.4]} p={[0, 0.015, 0]} color="#1a1b1e" />
          </G>
        ))}
      </G>
    );
  if (kind === "CRT")
    return (
      <G>
        <Bx size={[w, h, w * 0.75]} p={[0, h / 2 + 0.02, -w * 0.15]} color={o.color} rough={0.6} />
        <Bx size={[w * 0.5, h * 0.7, w * 0.4]} p={[0, h / 2 + 0.02, -w * 0.7]} color={o.color} rough={0.6} />
        <G p={[-w * 0.08, h / 2 + 0.02, w * 0.225]}>
          <Bx size={[w * 0.78, h * 0.82, 0.01]} color="#0b0b0d" />
          <Screen sw={w * 0.7} sh={h * 0.72} z={0.008} />
        </G>
        <Cy r0={0.02} h={0.01} p={[w * 0.38, h * 0.7, w * 0.226]} r={[PI2, 0, 0]} color="#bbb" />
        <Cy r0={0.02} h={0.01} p={[w * 0.38, h * 0.5, w * 0.226]} r={[PI2, 0, 0]} color="#bbb" />
      </G>
    );
  const monitor = kind === "monitor";
  return (
    <G>
      <G p={[0, h / 2 + (monitor ? 0.18 : 0.06), 0]}>
        <Bx size={[w, h, 0.035]} color={o.color} rough={0.35} metal={0.4} />
        <Screen sw={w - 0.03} sh={h - 0.03} z={0.0185} />
      </G>
      {monitor ? (
        <>
          <Cy r0={0.02} h={0.18} p={[0, 0.09, -0.03]} color="#2a2c31" metal={0.7} />
          <Cy r0={0.1} h={0.015} p={[0, 0.008, 0]} color="#2a2c31" metal={0.7} />
        </>
      ) : (
        [-1, 1].map((s) => <Bx key={s} size={[0.04, 0.06, 0.2]} p={[s * w * 0.35, 0.03, 0]} color="#17181b" />)
      )}
    </G>
  );
}

/* ---------------------------------- Plant -------------------------------- */
export function Plant({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const s = o.params.size as number;
  const leaf = "#3e7a3b";
  const pot = (
    <>
      <Cy rt={0.16} rb={0.11} h={0.28} p={[0, 0.14, 0]} color={o.color} rough={0.85} />
      <Cy r0={0.15} h={0.01} p={[0, 0.275, 0]} color="#3b2a1e" rough={1} />
    </>
  );
  if (kind === "cactus")
    return (
      <G s={s / 0.8}>
        {pot}
        <Cy r0={0.07} h={0.5} p={[0, 0.5, 0]} color="#4f8f4a" rough={0.8} seg={10} />
        <Sp r0={0.07} p={[0, 0.75, 0]} color="#4f8f4a" rough={0.8} />
        <Cy r0={0.04} h={0.22} p={[0.12, 0.5, 0]} color="#4f8f4a" rough={0.8} seg={10} />
        <Cy r0={0.04} h={0.12} p={[0.07, 0.4, 0]} r={[0, 0, PI2]} color="#4f8f4a" rough={0.8} seg={10} />
        <Sp r0={0.04} p={[0.12, 0.61, 0]} color="#4f8f4a" rough={0.8} />
      </G>
    );
  if (kind === "palm" || kind === "fern")
    return (
      <G s={s / 1.3}>
        {pot}
        {Array.from({ length: kind === "palm" ? 9 : 12 }, (_, i) => {
          const a = (i / (kind === "palm" ? 9 : 12)) * Math.PI * 2;
          return (
            <G key={i} p={[0, 0.3, 0]} r={[0, a, 0]}>
              <mesh position={[0, 0.35, 0.25]} rotation={[0.9, 0, 0]} scale={[1, 1, 0.35]} castShadow>
                <coneGeometry args={[0.13, 0.9, 5]} />
                <meshStandardMaterial color={i % 2 ? leaf : "#4c8c43"} roughness={0.8} side={THREE.DoubleSide} />
              </mesh>
            </G>
          );
        })}
      </G>
    );
  if (kind === "snake plant")
    return (
      <G s={s / 1.0}>
        {pot}
        {Array.from({ length: 9 }, (_, i) => (
          <Bx key={i} size={[0.06, 0.5 + (i % 3) * 0.15, 0.012]} p={[Math.cos(i * 2.3) * 0.07, 0.55 + (i % 3) * 0.07, Math.sin(i * 2.3) * 0.07]} r={[Math.sin(i) * 0.1, i * 0.7, Math.cos(i) * 0.1]} color={i % 2 ? "#2f6b3a" : "#3f7d44"} rough={0.6} />
        ))}
      </G>
    );
  return (
    <G s={s / 1.3}>
      {pot}
      <Cy rt={0.02} rb={0.03} h={0.8} p={[0, 0.65, 0]} color="#5a4130" rough={0.9} seg={8} />
      {[
        [0, 1.25, 0, 0.3],
        [0.17, 1.1, 0.06, 0.22],
        [-0.15, 1.15, -0.05, 0.24],
        [0.05, 1.0, 0.16, 0.2],
        [-0.05, 1.38, 0.05, 0.2],
        [-0.12, 0.98, 0.1, 0.17],
      ].map(([x, y, z, r], i) => (
        <Sp key={i} r0={r} p={[x, y, z]} s={[1, 0.85, 1]} color={i % 2 ? leaf : "#4b8d45"} rough={0.8} seg={12} />
      ))}
    </G>
  );
}

/* ---------------------------------- Frame -------------------------------- */
export function Frame({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const h = o.params.height as number;
  const art = o.params.art as string;
  const tex = artTexture(art);
  const mirror = art === "mirror";
  return (
    <G>
      <Bx size={[w, h, 0.04]} p={[0, 0, 0.02]} color={o.color} rough={0.5} metal={mirror ? 0.6 : 0.1} />
      <mesh position={[0, 0, 0.042]}>
        <planeGeometry args={[w - 0.1, h - 0.1]} />
        <meshStandardMaterial map={tex} roughness={mirror ? 0.05 : 0.6} metalness={mirror ? 0.9 : 0} />
      </mesh>
    </G>
  );
}

/* ---------------------------------- Laptop ------------------------------- */
export function Laptop({ o }: { o: SceneObj }) {
  const lid = useRef<THREE.Group>(null);
  const tex = screenTexture(o.params.screen as string);
  useFrame(() => {
    const a = getLive(o.id).params.open ?? (o.params.open as number);
    if (lid.current) lid.current.rotation.x = -a * DEG;
  });
  const on = o.params.screen !== "off";
  return (
    <G>
      <Bx size={[0.32, 0.015, 0.22]} p={[0, 0.0075, 0]} color={o.color} metal={0.8} rough={0.35} />
      <Bx size={[0.28, 0.002, 0.08]} p={[0, 0.016, -0.03]} color="#2a2c31" rough={0.6} />
      <Bx size={[0.1, 0.002, 0.06]} p={[0, 0.016, 0.06]} color="#6f737a" metal={0.6} />
      <group ref={lid} position={[0, 0.015, -0.11]}>
        <Bx size={[0.32, 0.22, 0.008]} p={[0, 0.11, -0.004]} r={[0, 0, 0]} color={o.color} metal={0.8} rough={0.35} />
        <mesh position={[0, 0.11, 0.0005]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[0.3, 0.2]} />
          <meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={on ? 0.9 : 0} color={on ? "#fff" : "#050607"} />
        </mesh>
      </group>
    </G>
  );
}

/* -------------------------------- Tableware ------------------------------ */
function Lathe({ pts, color, rough = 0.5, metal = 0, opacity = 1 }: { pts: [number, number][]; color: string; rough?: number; metal?: number; opacity?: number }) {
  const geo = useMemo(() => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 32), [pts]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={color} roughness={rough} metalness={metal} transparent={opacity < 1} opacity={opacity} side={THREE.DoubleSide} />
    </mesh>
  );
}
const WINE: [number, number][] = [[0, 0], [0.04, 0], [0.04, 0.005], [0.005, 0.01], [0.005, 0.08], [0.02, 0.1], [0.04, 0.13], [0.045, 0.17], [0.04, 0.2], [0.036, 0.205]];
const VASE: [number, number][] = [[0, 0], [0.06, 0], [0.09, 0.06], [0.1, 0.14], [0.06, 0.22], [0.035, 0.28], [0.045, 0.32], [0.04, 0.32]];
const BOTTLE: [number, number][] = [[0, 0], [0.04, 0], [0.04, 0.2], [0.035, 0.24], [0.012, 0.27], [0.012, 0.33], [0.015, 0.335], [0.0, 0.335]];
const BARREL: [number, number][] = [[0, 0], [0.22, 0], [0.27, 0.15], [0.29, 0.45], [0.27, 0.75], [0.22, 0.9], [0, 0.9]];

export function Tableware({ o }: { o: SceneObj }) {
  const c = o.color;
  switch (o.params.kind as string) {
    case "wine glass":
      return <Lathe pts={WINE} color="#dfeaf0" rough={0.05} opacity={0.4} />;
    case "wine bottle":
      return (
        <G>
          <Lathe pts={BOTTLE} color={c} rough={0.15} />
          <Cy r0={0.0405} h={0.09} p={[0, 0.1, 0]} color="#e9dfc7" rough={0.8} />
          <Cy r0={0.0135} h={0.05} p={[0, 0.305, 0]} color="#7a1c1c" rough={0.5} />
        </G>
      );
    case "whiskey bottle":
      return (
        <G>
          <Bx size={[0.08, 0.2, 0.08]} p={[0, 0.1, 0]} color="#8c5a1c" rough={0.1} opacity={0.88} />
          <Bx size={[0.082, 0.1, 0.082]} p={[0, 0.1, 0]} color="#e8dfc6" rough={0.8} />
          <Cy r0={0.018} h={0.05} p={[0, 0.225, 0]} color="#8c5a1c" rough={0.1} />
          <Cy r0={0.024} h={0.03} p={[0, 0.265, 0]} color="#111" />
        </G>
      );
    case "plate":
      return (
        <G>
          <Cy rt={0.12} rb={0.08} h={0.02} p={[0, 0.01, 0]} color={c} rough={0.2} />
          <Cy r0={0.07} h={0.004} p={[0, 0.021, 0]} color="#e0e0e0" rough={0.2} />
        </G>
      );
    case "can":
      return (
        <G>
          <Cy r0={0.033} h={0.12} p={[0, 0.06, 0]} color={c} metal={0.8} rough={0.3} />
          <Cy r0={0.028} h={0.004} p={[0, 0.122, 0]} color="#c7ccd1" metal={0.9} rough={0.3} />
        </G>
      );
    case "vase":
      return <Lathe pts={VASE} color={c} rough={0.25} />;
    case "candle":
      return (
        <G>
          <Cy r0={0.03} h={0.12} p={[0, 0.06, 0]} color={c} rough={0.7} />
          <Cy r0={0.002} h={0.015} p={[0, 0.127, 0]} color="#111" />
          <Sp r0={0.009} p={[0, 0.14, 0]} s={[1, 1.8, 1]} color="#ffb347" emissive="#ff9a1e" ei={3} cast={false} />
          <Sp r0={0.1} p={[0, 0.14, 0]} color="#ffb347" opacity={0.06} cast={false} noRay />
        </G>
      );
    case "bowl":
      return <Lathe pts={[[0, 0], [0.05, 0], [0.1, 0.05], [0.13, 0.1], [0.125, 0.1], [0.095, 0.055], [0.045, 0.012], [0, 0.01]]} color={c} rough={0.3} />;
    case "pizza box":
      return (
        <G>
          <Bx size={[0.4, 0.04, 0.4]} p={[0, 0.02, 0]} color={c} rough={0.9} />
          <Bx size={[0.2, 0.002, 0.2]} p={[0, 0.041, 0]} color="#b52a1e" rough={0.7} />
        </G>
      );
    default:
      return (
        <G>
          <Cy r0={0.04} h={0.09} p={[0, 0.045, 0]} color={c} rough={0.25} />
          <Cy r0={0.036} h={0.004} p={[0, 0.088, 0]} color="#3a2214" rough={0.4} />
          <mesh position={[0.05, 0.045, 0]} castShadow>
            <torusGeometry args={[0.025, 0.007, 8, 16, Math.PI]} />
            <meshStandardMaterial color={c} roughness={0.25} />
          </mesh>
        </G>
      );
  }
}

export function Books({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.count as number);
  const items = useMemo(() => {
    const r = rng((o.params.seed as number) * 17);
    let y = 0;
    return Array.from({ length: n }, (_, i) => {
      const h = 0.025 + r() * 0.03;
      const it = { y: y + h / 2, w: 0.2 + r() * 0.08, d: 0.15 + r() * 0.07, h, rot: (r() - 0.5) * 0.5, c: i === 0 ? o.color : `hsl(${Math.floor(r() * 360)},${30 + r() * 40}%,${25 + r() * 25}%)` };
      y += h;
      return it;
    });
  }, [n, o.params.seed, o.color]);
  return (
    <G>
      {items.map((b, i) => (
        <G key={i} p={[0, b.y, 0]} r={[0, b.rot, 0]}>
          <Bx size={[b.w, b.h, b.d]} color={b.c} rough={0.85} />
          <Bx size={[b.w - 0.01, b.h - 0.006, b.d - 0.01]} p={[0.006, 0, 0.004]} color="#efe9d8" rough={1} />
        </G>
      ))}
    </G>
  );
}

/* ---------------------------------- Crate -------------------------------- */
export function Crate({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const c = o.color;
  const wood = useTex("wood", 0.6, 0.6);
  const bark = useTex("wood", 1, 1);
  const metal = useTex("metal", 1, 1);
  switch (kind) {
    case "cardboard box":
      return (
        <G>
          <Bx size={[0.5, 0.35, 0.4]} p={[0, 0.175, 0]} color={c} rough={0.95} />
          <Bx size={[0.08, 0.002, 0.4]} p={[0, 0.351, 0]} color="#d9c9a0" rough={0.5} />
          <Bx size={[0.504, 0.01, 0.003]} p={[0, 0.34, 0.2]} color="#a98a55" />
        </G>
      );
    case "barrel":
      return (
        <G>
          <mesh castShadow receiveShadow>
            <latheGeometry args={[BARREL.map(([x, y]) => new THREE.Vector2(x, y)), 28]} />
            <meshStandardMaterial map={bark} color={c} roughness={0.8} />
          </mesh>
          {[0.15, 0.7].map((y) => (
            <Cy key={y} rt={0.282} rb={0.282} h={0.025} p={[0, y, 0]} color="#2a2d33" metal={0.8} rough={0.4} />
          ))}
          <Cy r0={0.2} h={0.01} p={[0, 0.9, 0]} color="#5a4130" />
        </G>
      );
    case "oil drum":
      return (
        <G>
          <Cy r0={0.29} h={0.88} p={[0, 0.44, 0]} color={c} metal={0.6} rough={0.45} />
          {[0.15, 0.44, 0.73].map((y) => (
            <Cy key={y} r0={0.297} h={0.025} p={[0, y, 0]} color={c} metal={0.6} rough={0.5} />
          ))}
          <Cy r0={0.285} h={0.01} p={[0, 0.885, 0]} color="#222" metal={0.7} />
          <Cy r0={0.03} h={0.02} p={[0.12, 0.9, 0.06]} color="#111" />
        </G>
      );
    case "suitcase":
      return (
        <G>
          <Bx size={[0.62, 0.42, 0.22]} p={[0, 0.25, 0]} color={c} rough={0.45} />
          <Bx size={[0.4, 0.04, 0.04]} p={[0, 0.48, 0]} color="#222" />
          {[-0.2, 0.2].map((x) => (
            <Cy key={x} r0={0.025} h={0.04} p={[x, 0.025, 0]} r={[0, 0, PI2]} color="#111" />
          ))}
          <Bx size={[0.04, 0.03, 0.225]} p={[-0.2, 0.28, 0]} color="#b59a63" metal={0.9} />
          <Bx size={[0.04, 0.03, 0.225]} p={[0.2, 0.28, 0]} color="#b59a63" metal={0.9} />
        </G>
      );
    case "briefcase":
      return (
        <G>
          <Bx size={[0.45, 0.32, 0.12]} p={[0, 0.16, 0]} color={c} rough={0.55} />
          <Bx size={[0.15, 0.03, 0.03]} p={[0, 0.34, 0]} color="#222" />
          <Bx size={[0.03, 0.03, 0.125]} p={[-0.12, 0.23, 0]} color="#b59a63" metal={0.9} />
          <Bx size={[0.03, 0.03, 0.125]} p={[0.12, 0.23, 0]} color="#b59a63" metal={0.9} />
        </G>
      );
    case "flight case":
      return (
        <G>
          <Bx size={[0.8, 0.55, 0.5]} p={[0, 0.3, 0]} color={c} rough={0.6} />
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} size={[0.07, 0.57, 0.07]} p={[sx * 0.39, 0.3, sz * 0.24]} color="#b9bcc2" metal={0.9} rough={0.3} />))}
          <Bx size={[0.8, 0.03, 0.51]} p={[0, 0.3, 0]} color="#b9bcc2" metal={0.9} rough={0.3} />
          {[-1, 1].map((s) => (
            <Bx key={s} size={[0.1, 0.07, 0.03]} p={[s * 0.22, 0.4, 0.255]} color="#d0d3d8" metal={0.9} />
          ))}
          {[-1, 1].map((s) => (
            <Cy key={s} r0={0.04} h={0.05} p={[s * 0.3, 0.025, 0.0]} r={[0, 0, PI2]} color="#0a0a0b" />
          ))}
        </G>
      );
    case "trunk":
      return (
        <G>
          <Bx size={[0.9, 0.42, 0.5]} p={[0, 0.25, 0]} color={c} rough={0.7} />
          <mesh position={[0, 0.46, 0]} rotation={[0, 0, PI2]} castShadow>
            <cylinderGeometry args={[0.25, 0.25, 0.9, 16, 1, false, 0, Math.PI]} />
            <meshStandardMaterial color={c} roughness={0.7} />
          </mesh>
          {[-0.3, 0.3].map((x) => (
            <Bx key={x} size={[0.05, 0.62, 0.53]} p={[x, 0.32, 0]} color="#2d2018" />
          ))}
          <Bx size={[0.07, 0.07, 0.03]} p={[0, 0.4, 0.26]} color="#b59a63" metal={0.9} />
        </G>
      );
    case "pallet":
      return (
        <G>
          {[-0.5, 0, 0.5].map((x) => (
            <Bx key={x} size={[0.1, 0.1, 1.0]} p={[x * 0.9, 0.06, 0]} color={c} rough={0.9} />
          ))}
          {Array.from({ length: 6 }, (_, i) => (
            <mesh key={i} position={[0, 0.125, -0.46 + i * 0.184]} castShadow receiveShadow>
              <boxGeometry args={[1.2, 0.025, 0.12]} />
              <meshStandardMaterial map={wood} color={c} roughness={0.9} />
            </mesh>
          ))}
        </G>
      );
    case "gas can":
      return (
        <G>
          <Bx size={[0.36, 0.45, 0.14]} p={[0, 0.225, 0]} color={c} rough={0.4} />
          <Bx size={[0.12, 0.03, 0.14]} p={[-0.1, 0.46, 0]} color={c} />
          <Cy r0={0.02} h={0.12} p={[0.1, 0.5, 0]} r={[0, 0, -0.5]} color="#ddd" />
        </G>
      );
    default:
      return (
        <G>
          <mesh position={[0, 0.3, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.6, 0.6, 0.6]} />
            <meshStandardMaterial map={wood} color={c} roughness={0.85} />
          </mesh>
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} size={[0.05, 0.62, 0.05]} p={[sx * 0.29, 0.3, sz * 0.29]} color="#7a5a3b" rough={0.9} />))}
          {[0.03, 0.57].map((y) => (
            <mesh key={y} position={[0, y, 0]}>
              <boxGeometry args={[0.62, 0.05, 0.62]} />
              <meshStandardMaterial map={metal} color="#6a4b2c" roughness={0.9} />
            </mesh>
          ))}
        </G>
      );
  }
}
