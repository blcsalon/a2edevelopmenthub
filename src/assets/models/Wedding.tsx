import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { registerBlooms } from "../../scene/quality";
import { useFrame, useThree } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { Bx, Cn, Cy, G, Sp, Tr } from "../prims";
import { rng } from "../../utils/math";

const PI2 = Math.PI / 2;
type P3 = [number, number, number];

export const PALETTES: Record<string, string[]> = {
  blush: ["#fde4ea", "#f6b6c6", "#ffffff", "#f3a0b6", "#fff4f4"],
  white: ["#ffffff", "#f7f4ec", "#fffdf6", "#eef2e6"],
  red: ["#b5121b", "#d62839", "#8d0d18", "#f2a0a8", "#ffffff"],
  sunset: ["#ff8a3d", "#ffb347", "#ff6b6b", "#ffd166", "#f4845f"],
  lavender: ["#b8a1e3", "#d6c8f2", "#8f78c9", "#ffffff", "#e8def8"],
  mixed: ["#ff8fab", "#ffd166", "#ffffff", "#b8a1e3", "#9be3c6", "#ff6b6b"],
};
const GREENS = ["#3f7d44", "#4c8c43", "#2f6b3a", "#5a9a4a"];

/** instanced blossoms with per-instance colour */
export function Blossoms({ pts, size = 0.05, palette, seed = 1, flat = true }: { pts: P3[]; size?: number; palette: string[]; seed?: number; flat?: boolean }) {
  const scene = useThree(s => s.scene);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const r = rng(seed * 977 + pts.length);
    const d = new THREE.Object3D();
    const c = new THREE.Color();
    pts.forEach((p, i) => {
      d.position.set(p[0], p[1], p[2]);
      d.rotation.set(r() * 6, r() * 6, 0);
      const k = size * (0.7 + r() * 0.8);
      d.scale.set(k, k * 0.82, k);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      c.set(palette[Math.floor(r() * palette.length)]);
      m.setColorAt(i, c);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.computeBoundingBox();
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    return registerBlooms(scene, m);
  }, [pts, size, palette, seed, scene]);
  if (!pts.length) return null;
  return (
    <instancedMesh key={pts.length + palette.join("")} ref={ref} args={[undefined, undefined, pts.length]} castShadow>
      <icosahedronGeometry args={[1, 1]} />
      <meshStandardMaterial roughness={0.8} flatShading={flat} />
    </instancedMesh>
  );
}

function scatter(n: number, seed: number, f: (r: () => number, i: number) => P3): P3[] {
  const r = rng(seed * 31 + n);
  return Array.from({ length: n }, (_, i) => f(r, i));
}

/* ----------------------------------- Arch -------------------------------- */
export function Arch({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const W = p.width as number;
  const H = p.height as number;
  const pal = PALETTES[p.palette as string] ?? PALETTES.blush;
  const lush = p.lush as number;
  const frame = "#f4f1ea";
  const pts = useMemo(() => {
    if (kind === "floral arch") {
      const n = Math.round(160 * lush);
      return scatter(n, 3, (r, i) => {
        const t = (i / n) * Math.PI;
        const side = r() < 0.65 ? (r() < 0.5 ? 0 : 1) : 2; // heavier at corners
        const tt = side === 0 ? t * 0.45 : side === 1 ? Math.PI - (Math.PI - t) * 0.45 : t;
        const rx = W / 2;
        const ry = H * 0.28;
        return [-Math.cos(tt) * rx + (r() - 0.5) * 0.22, H * 0.72 + Math.sin(tt) * ry + (r() - 0.5) * 0.22, (r() - 0.5) * 0.3];
      });
    }
    if (kind === "moon gate") {
      const n = Math.round(150 * lush);
      return scatter(n, 5, (r) => {
        const a = r() * Math.PI * 2;
        const rr = W / 2 + (r() - 0.5) * 0.14;
        const bias = Math.pow(r(), 0.7);
        return [Math.cos(a) * rr, W / 2 + 0.12 + Math.sin(a) * rr * (bias > 0.3 ? 1 : 1), (r() - 0.5) * 0.18];
      });
    }
    if (kind === "pergola") {
      return scatter(Math.round(120 * lush), 7, (r) => [(r() - 0.5) * W, H - 0.05 + r() * 0.2, (r() - 0.5) * W]);
    }
    return [];
  }, [kind, W, H, lush]);
  const leaves = useMemo(() => pts.filter((_, i) => i % 2 === 0).map((q): P3 => [q[0] + 0.03, q[1] - 0.03, q[2]]), [pts]);
  const gp = useMemo(() => {
    return scatter(40, 9, (r, i) => [Math.cos((i / 40) * 6.28) * W * 0.45, 0.35 + (r() - 0.5) * 0.4, Math.sin((i / 40) * 6.28) * W * 0.45]);
  }, [W]);

  if (kind === "moon gate")
    return (
      <G>
        <Tr R={W / 2} r0={0.045} p={[0, W / 2 + 0.12, 0]} seg={64} color={frame} rough={0.5} />
        {[-1, 1].map((s) => (
          <Bx key={s} size={[0.25, 0.14, 0.3]} p={[s * 0.22, 0.07, 0]} color="#d8d4ca" rough={0.9} />
        ))}
        <Blossoms pts={pts} size={0.06} palette={pal} seed={2} />
        <Blossoms pts={leaves} size={0.05} palette={GREENS} seed={4} />
      </G>
    );
  if (kind === "pergola") {
    const D = W;
    return (
      <G>
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} size={[0.16, H, 0.16]} p={[(sx * W) / 2, H / 2, (sz * D) / 2]} color={frame} rough={0.6} />))}
        {[-1, 1].map((s) => (
          <Bx key={s} size={[W + 0.5, 0.14, 0.12]} p={[0, H, (s * D) / 2]} color={frame} rough={0.6} />
        ))}
        {Array.from({ length: Math.round(W / 0.35) + 1 }, (_, i) => (
          <Bx key={i} size={[0.07, 0.1, D + 0.5]} p={[-W / 2 + (i * W) / Math.round(W / 0.35), H + 0.1, 0]} color={frame} rough={0.6} />
        ))}
        <Blossoms pts={pts} size={0.07} palette={pal} seed={2} />
        <Blossoms pts={leaves} size={0.06} palette={GREENS} seed={4} />
        {[-1, 1].map((s) => (
          <mesh key={s} position={[(s * W) / 2 - s * 0.1, H - 1.1, 0]} rotation={[0, PI2, 0]}>
            <planeGeometry args={[D * 0.9, 2.1]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.42} side={THREE.DoubleSide} depthWrite={false} roughness={1} />
          </mesh>
        ))}
      </G>
    );
  }
  if (kind === "gazebo") {
    const R = W / 2;
    return (
      <G>
        <Cy r0={R + 0.2} h={0.3} p={[0, 0.15, 0]} seg={8} color="#e8e2d4" rough={0.8} />
        {[0, 1, 2].map((i) => (
          <Cy key={i} r0={R + 0.5 - i * 0.12} h={0.1} p={[0, 0.05 + i * 0.0, R + 0.5 - i * 0.12 > 0 ? 0 : 0]} seg={8} color="#d8d2c4" rough={0.85} cast={false} />
        ))}
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
          const x = Math.cos(a) * R;
          const z = Math.sin(a) * R;
          const front = Math.abs(a - Math.PI / 2 - Math.PI / 8 * 0) < 0.4 || Math.abs(a - Math.PI / 2) < 0.5;
          return (
            <G key={i}>
              <Cy r0={0.07} h={H - 0.6} p={[x, 0.3 + (H - 0.6) / 2, z]} color={frame} rough={0.55} />
              {!front && (
                <>
                  <Bx size={[R * 0.78, 0.06, 0.05]} p={[Math.cos(a + 0.39) * R * 0.92, 0.95, Math.sin(a + 0.39) * R * 0.92]} r={[0, -(a + 0.39) + PI2, 0]} color={frame} />
                  <Bx size={[R * 0.78, 0.05, 0.04]} p={[Math.cos(a + 0.39) * R * 0.92, 0.45, Math.sin(a + 0.39) * R * 0.92]} r={[0, -(a + 0.39) + PI2, 0]} color={frame} />
                </>
              )}
            </G>
          );
        })}
        <Cn r0={R + 0.4} h={1.1} p={[0, H - 0.3 + 0.55, 0]} seg={8} color="#f4efe4" rough={0.7} />
        <Sp r0={0.1} p={[0, H + 0.4, 0]} color="#e9d9a6" metal={0.8} rough={0.3} />
        <Tr R={R} r0={0.04} p={[0, H - 0.4, 0]} r={[PI2, 0, 0]} seg={8} color={frame} />
        <Blossoms pts={gp} size={0.07} palette={pal} seed={2} />
      </G>
    );
  }
  // floral arch
  return (
    <G>
      {[-1, 1].map((s) => (
        <G key={s}>
          <Cy r0={0.04} h={H * 0.72} p={[(s * W) / 2, (H * 0.72) / 2, 0]} color={frame} rough={0.5} />
          <Cy r0={0.14} h={0.05} p={[(s * W) / 2, 0.025, 0]} color="#d8d4ca" rough={0.9} />
        </G>
      ))}
      <mesh position={[0, H * 0.72, 0]} scale={[1, (H * 0.28) / (W / 2), 1]} castShadow>
        <torusGeometry args={[W / 2, 0.035, 10, 48, Math.PI]} />
        <meshStandardMaterial color={frame} roughness={0.5} />
      </mesh>
      <Blossoms pts={pts} size={0.07} palette={pal} seed={2} />
      <Blossoms pts={leaves} size={0.06} palette={GREENS} seed={4} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * W) / 2 - s * 0.12, H * 0.72 - 0.6, 0.02]}>
          <planeGeometry args={[0.55, 1.4]} />
          <meshStandardMaterial color="#ffffff" transparent opacity={0.4} side={THREE.DoubleSide} depthWrite={false} roughness={1} />
        </mesh>
      ))}
    </G>
  );
}

/* --------------------------------- Flowers -------------------------------- */
export function Flowers({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const S = p.size as number;
  const pal = PALETTES[p.palette as string] ?? PALETTES.blush;
  const pts = useMemo(() => {
    if (kind === "bouquet")
      return scatter(46, 2, (r) => {
        const a = r() * 6.28;
        const rr = Math.sqrt(r()) * 0.16;
        return [Math.cos(a) * rr, 0.2 + Math.sqrt(Math.max(0, 0.026 - rr * rr)) * 1.2 + r() * 0.02, Math.sin(a) * rr];
      });
    if (kind === "vase arrangement")
      return scatter(80, 4, (r) => {
        const a = r() * 6.28;
        const rr = Math.sqrt(r()) * 0.3;
        return [Math.cos(a) * rr, 0.42 + Math.sqrt(Math.max(0, 0.09 - rr * rr)) * 1.1 + r() * 0.05, Math.sin(a) * rr];
      });
    if (kind === "flower wall")
      return scatter(Math.round(720 * S * 0.6), 6, (r) => [(r() - 0.5) * 2.4, r() * 2.4, r() * 0.14]);
    if (kind === "aisle petals")
      return scatter(Math.round(S * 340), 8, (r) => [(r() - 0.5) * 0.9, 0.01 + r() * 0.012, -r() * S * 3]);
    if (kind === "garland")
      return scatter(Math.round(S * 120), 10, (r, i) => {
        const n = Math.round(S * 120);
        const x = (i / n - 0.5) * S * 2.2;
        return [x + (r() - 0.5) * 0.08, -0.35 * (1 - Math.pow((x / (S * 1.1)), 2)) + (r() - 0.5) * 0.1, (r() - 0.5) * 0.1];
      });
    return scatter(160, 12, (r) => {
      const a = r() * 6.28;
      const rr = Math.sqrt(r()) * 0.3;
      return [Math.cos(a) * rr, 1.05 + Math.sqrt(Math.max(0, 0.09 - rr * rr)) * 1.2, Math.sin(a) * rr];
    });
  }, [kind, S]);
  const greens = useMemo(() => pts.filter((_, i) => i % 3 === 0).map((q): P3 => [q[0] * 1.05, q[1] - 0.03, q[2] + 0.02]), [pts]);
  switch (kind) {
    case "bouquet":
      return (
        <G s={S}>
          <Cn r0={0.1} h={0.28} p={[0, 0.08, 0]} r={[Math.PI, 0, 0]} color="#4c8c43" rough={0.9} seg={10} />
          <Cy r0={0.02} h={0.1} p={[0, -0.03, 0]} color="#fff" rough={0.5} />
          <Blossoms pts={pts} size={0.045} palette={pal} seed={3} />
          <Blossoms pts={greens} size={0.04} palette={GREENS} seed={5} />
        </G>
      );
    case "vase arrangement":
      return (
        <G s={S}>
          <Cy rt={0.1} rb={0.07} h={0.4} p={[0, 0.2, 0]} color="#e8f0f2" rough={0.05} opacity={0.65} />
          <Cy r0={0.07} h={0.2} p={[0, 0.1, 0]} color="#4c8c43" rough={0.7} opacity={0.6} />
          <Blossoms pts={pts} size={0.06} palette={pal} seed={3} />
          <Blossoms pts={greens} size={0.05} palette={GREENS} seed={5} />
        </G>
      );
    case "flower wall":
      return (
        <G s={S > 1 ? 1 : S}>
          <Bx size={[2.5, 2.5, 0.08]} p={[0, 1.25, -0.04]} color="#3f7d44" rough={0.9} />
          <Blossoms pts={pts} size={0.11} palette={pal} seed={3} />
          <Blossoms pts={greens} size={0.08} palette={GREENS} seed={5} />
        </G>
      );
    case "aisle petals":
      return (
        <G>
          <Blossoms pts={pts} size={0.018} palette={pal} seed={3} flat={false} />
        </G>
      );
    case "garland":
      return (
        <G>
          <Blossoms pts={pts} size={0.06} palette={pal} seed={3} />
          <Blossoms pts={greens} size={0.05} palette={GREENS} seed={5} />
        </G>
      );
    default:
      return (
        <G s={S}>
          <Cy rt={0.2} rb={0.24} h={1.0} p={[0, 0.5, 0]} color="#f1ede4" rough={0.8} />
          <Cy r0={0.27} h={0.06} p={[0, 1.02, 0]} color="#e0dacb" rough={0.8} />
          <Blossoms pts={pts} size={0.08} palette={pal} seed={3} />
          <Blossoms pts={greens} size={0.07} palette={GREENS} seed={5} />
        </G>
      );
  }
}

/* ----------------------------------- Cake -------------------------------- */
export function Cake({ o }: { o: SceneObj }) {
  const tiers = Math.round(o.params.tiers as number);
  const style = o.params.style as string;
  const icing = style === "chocolate" ? "#4a2a1e" : o.color;
  const pts = useMemo(() => scatter(30, 2, (r, i) => {
    const t = i % tiers;
    const rad = 0.24 - t * 0.045 + 0.01;
    const a = r() * 6.28;
    return [Math.cos(a) * rad, 0.1 + t * 0.14 + 0.07 + r() * 0.02, Math.sin(a) * rad];
  }), [tiers]);
  return (
    <G>
      <Cy r0={0.32} h={0.025} p={[0, 0.0125, 0]} color="#d9d4c8" metal={0.4} rough={0.3} />
      <Cy r0={0.04} h={0.07} p={[0, 0.06, 0]} color="#d9d4c8" metal={0.4} rough={0.3} />
      <Cy r0={0.34} h={0.02} p={[0, 0.085, 0]} color="#f4f1ea" rough={0.4} />
      {Array.from({ length: tiers }, (_, t) => {
        const rad = 0.24 - t * 0.045;
        return (
          <G key={t} p={[0, 0.095 + t * 0.14, 0]}>
            <Cy r0={rad} h={0.13} p={[0, 0.065, 0]} color={icing} rough={style === "naked" ? 0.95 : 0.35} seg={36} />
            {style === "naked" && <Cy r0={rad + 0.001} h={0.012} p={[0, 0.065, 0]} color="#c9a56e" rough={1} />}
            <Cy r0={rad + 0.004} h={0.018} p={[0, 0.02, 0]} color="#e9d9a6" metal={0.7} rough={0.3} seg={36} />
            <Cy r0={rad + 0.003} h={0.014} p={[0, 0.125, 0]} color="#ffffff" rough={0.3} seg={36} />
          </G>
        );
      })}
      <Blossoms pts={pts} size={0.03} palette={PALETTES.blush} seed={2} />
      <G p={[0, 0.095 + tiers * 0.14, 0]}>
        <Tr R={0.035} r0={0.008} p={[0, 0.05, 0]} seg={24} color="#e9d9a6" metal={0.9} rough={0.25} />
        <Cy r0={0.003} h={0.06} p={[0, 0.02, 0]} color="#e9d9a6" metal={0.9} />
        <Sp r0={0.018} p={[-0.015, 0.075, 0]} color="#d62839" rough={0.3} />
        <Sp r0={0.018} p={[0.015, 0.075, 0]} color="#d62839" rough={0.3} />
      </G>
      <Bx size={[0.12, 0.003, 0.08]} p={[0.36, 0.01, 0.1]} r={[0, 0.3, 0]} color="#f7f2ea" rough={0.3} />
    </G>
  );
}

/* ------------------------------------ Tent -------------------------------- */
function gableGeo(W: number, eave: number, ridge: number, L: number) {
  const s = new THREE.Shape();
  s.moveTo(-W / 2, 0);
  s.lineTo(-W / 2, eave);
  s.lineTo(0, ridge);
  s.lineTo(W / 2, eave);
  s.lineTo(W / 2, 0);
  s.lineTo(-W / 2, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false });
  g.translate(0, 0, -L / 2);
  return g;
}

export function Tent({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const W = p.width as number;
  const L = p.length as number;
  const H = p.height as number;
  const sides = p.sides as string;
  const c = o.color;
  const roofGeo = useMemo(() => {
    const eave = H * 0.62;
    const s = new THREE.Shape();
    s.moveTo(-W / 2, eave);
    s.lineTo(0, H);
    s.lineTo(W / 2, eave);
    s.lineTo(W / 2 - 0.02, eave - 0.02);
    s.lineTo(0, H - 0.03);
    s.lineTo(-W / 2 + 0.02, eave - 0.02);
    const g = new THREE.ExtrudeGeometry(s, { depth: L, bevelEnabled: false });
    g.translate(0, 0, -L / 2);
    return g;
  }, [W, H, L]);
  const solidGeo = useMemo(() => gableGeo(W, H * 0.62, H, L), [W, H, L]);
  const aGeo = useMemo(() => gableGeo(2.2, 0, 1.6, 2.8), []);
  const n = Math.max(2, Math.round(L / 3) + 1);
  if (kind === "a-frame")
    return (
      <G>
        <mesh geometry={aGeo} castShadow receiveShadow>
          <meshStandardMaterial color={c} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <Bx size={[0.7, 1.2, 0.02]} p={[0, 0.6, 1.4]} color="#14171a" rough={0.95} />
        <Cy r0={0.015} h={1.7} p={[0, 0.85, 1.42]} color="#9aa0a8" metal={0.8} />
        <Cy r0={0.015} h={1.7} p={[0, 0.85, -1.42]} color="#9aa0a8" metal={0.8} />
      </G>
    );
  if (kind === "dome")
    return (
      <G>
        <mesh scale={[1.5, 1, 1.5]} position={[0, 0, 0]} castShadow receiveShadow>
          <sphereGeometry args={[1.2, 28, 14, 0, Math.PI * 2, 0, PI2]} />
          <meshStandardMaterial color={c} roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <mesh scale={[1.52, 1.02, 1.52]} rotation={[0, 0, 0]}>
          <sphereGeometry args={[1.2, 16, 6, 0, Math.PI * 2, 0.9, 0.6]} />
          <meshStandardMaterial color="#2a2d33" roughness={0.9} side={THREE.DoubleSide} transparent opacity={0.5} />
        </mesh>
        <Bx size={[0.7, 0.9, 0.02]} p={[0, 0.45, 1.75]} r={[-0.25, 0, 0]} color="#14171a" rough={0.95} />
      </G>
    );
  if (kind === "canopy")
    return (
      <G>
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} r0={0.03} h={2.4} p={[(sx * W) / 2, 1.2, (sz * L) / 2]} color="#c9ccd1" metal={0.8} rough={0.35} />))}
        <mesh position={[0, 2.4 + 0.25, 0]} rotation={[0, Math.PI / 4, 0]} scale={[W / 1.41, 1, L / 1.41]} castShadow>
          <coneGeometry args={[1, 0.5, 4]} />
          <meshStandardMaterial color={c} roughness={0.8} side={THREE.DoubleSide} />
        </mesh>
        <Bx size={[W + 0.1, 0.25, 0.01]} p={[0, 2.38, L / 2]} color={c} rough={0.8} />
        <Bx size={[W + 0.1, 0.25, 0.01]} p={[0, 2.38, -L / 2]} color={c} rough={0.8} />
      </G>
    );
  // marquee
  const wallH = H * 0.62;
  const fab = { color: c, rough: 0.9, opacity: 0.96 };
  return (
    <G>
      <mesh geometry={roofGeo} castShadow receiveShadow>
        <meshStandardMaterial color={c} roughness={0.85} side={THREE.DoubleSide} transparent opacity={0.72} />
      </mesh>
      {sides !== "open" && (
        <>
          <mesh geometry={solidGeo} position={[0, 0, -L / 2 + 0.01]} scale={[1, 1, 0.01]} castShadow>
            <meshStandardMaterial color={c} roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
          {sides === "closed" && (
            <>
              <mesh geometry={solidGeo} position={[0, 0, L / 2 - 0.01]} scale={[1, 1, 0.01]}>
                <meshStandardMaterial color={c} roughness={0.9} side={THREE.DoubleSide} />
              </mesh>
              {[-1, 1].map((s) => (
                <Bx key={s} size={[0.02, wallH, L]} p={[(s * W) / 2, wallH / 2, 0]} {...fab} />
              ))}
            </>
          )}
          {sides === "half" &&
            [-1, 1].map((s) => (
              <G key={s}>
                <Bx size={[0.02, wallH, L * 0.3]} p={[(s * W) / 2, wallH / 2, -L * 0.35]} {...fab} />
                <Bx size={[0.02, wallH, L * 0.3]} p={[(s * W) / 2, wallH / 2, L * 0.35]} {...fab} />
                <Bx size={[0.02, wallH * 0.35, L * 0.4]} p={[(s * W) / 2, wallH * 0.82, 0]} {...fab} />
              </G>
            ))}
        </>
      )}
      <Cy r0={0.05} h={H} p={[0, H / 2, L / 2]} color="#e8e8e8" metal={0.6} rough={0.4} />
      <Cy r0={0.05} h={H} p={[0, H / 2, -L / 2]} color="#e8e8e8" metal={0.6} rough={0.4} />
      <Cy r0={0.035} h={L} p={[0, H - 0.02, 0]} r={[PI2, 0, 0]} color="#e8e8e8" metal={0.6} />
      {Array.from({ length: n }, (_, i) =>
        [-1, 1].map((s) => (
          <G key={`${i}${s}`} p={[(s * W) / 2, 0, -L / 2 + (i * L) / (n - 1)]}>
            <Cy r0={0.04} h={wallH} p={[0, wallH / 2, 0]} color="#e8e8e8" metal={0.6} rough={0.4} />
          </G>
        ))
      )}
    </G>
  );
}

/* --------------------------------- Banquet -------------------------------- */
// Keep each chair independently selectable while drawing its repeated parts
// together. A banquet owns the entire ring and can batch across seats.
export function Chiavari({ color, seats = 1, radius = 0 }: { color: string; seats?: number; radius?: number }) {
  const legs = useRef<THREE.InstancedMesh>(null);
  const wood = useRef<THREE.InstancedMesh>(null);
  const fabric = useRef<THREE.InstancedMesh>(null);
  const back = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const part = new THREE.Object3D();
    const seat = new THREE.Object3D();
    const legColor = new THREE.Color(color === "#f4f0e6" ? "#e8dcc0" : "#222");
    const postColor = new THREE.Color("#e8dcc0");
    for (let i = 0; i < seats; i++) {
      const angle = i * 2 * Math.PI / seats;
      seat.position.set(Math.sin(angle) * radius, 0, Math.cos(angle) * radius);
      seat.rotation.y = radius ? angle + Math.PI : 0;
      seat.updateMatrix();
      const place = (mesh: THREE.InstancedMesh, index: number, p: P3, size: P3) => {
        part.position.set(...p);
        part.scale.set(...size);
        part.updateMatrix();
        mesh.setMatrixAt(index, part.matrix.premultiply(seat.matrix));
      };
      place(wood.current!, i, [0, 0.44, 0], [0.4, 0.05, 0.4]);
      place(fabric.current!, i, [0, 0.48, 0], [0.36, 0.035, 0.36]);
      place(back.current!, i * 2, [0, 0.96, -0.19], [0.4, 0.05, 0.03]);
      place(back.current!, i * 2 + 1, [0, 0.8, -0.19], [0.3, 0.14, 0.015]);
      let index = i * 6;
      for (const x of [-0.17, 0.17]) {
        for (const z of [-0.17, 0.17]) {
          place(legs.current!, index, [x, 0.21, z], [1, 0.42, 1]);
          legs.current!.setColorAt(index++, legColor);
        }
        place(legs.current!, index, [x, 0.72, -0.19], [1, 0.5, 1]);
        legs.current!.setColorAt(index++, postColor);
      }
    }
    for (const m of [legs.current!, wood.current!, fabric.current!, back.current!]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      m.computeBoundingBox();
    }
  }, [color, radius, seats]);
  return (
    <group key={seats}>
      <instancedMesh ref={legs} args={[undefined, undefined, seats * 6]} castShadow receiveShadow>
        <cylinderGeometry args={[0.014, 0.014, 1, 6]} />
        <meshStandardMaterial metalness={0.3} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={wood} args={[undefined, undefined, seats]} castShadow receiveShadow>
        <boxGeometry /><meshStandardMaterial color="#7b4f34" roughness={0.6} />
      </instancedMesh>
      <instancedMesh ref={fabric} args={[undefined, undefined, seats]} castShadow receiveShadow>
        <boxGeometry /><meshStandardMaterial color={color} roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={back} args={[undefined, undefined, seats * 2]} castShadow receiveShadow>
        <boxGeometry /><meshStandardMaterial color="#e8dcc0" roughness={0.5} />
      </instancedMesh>
    </group>
  );
}

export function Banquet({ o }: { o: SceneObj }) {
  const p = o.params;
  const n = Math.round(p.seats as number);
  const D = p.diameter as number;
  const centre = p.centerpiece as string;
  const chair = p.chairColor as string;
  const pal = PALETTES[p.palette as string] ?? PALETTES.blush;
  const fp = useMemo(() => scatter(36, 3, (r) => {
    const a = r() * 6.28;
    const rr = Math.sqrt(r()) * 0.17;
    return [Math.cos(a) * rr, 0.14 + Math.sqrt(Math.max(0, 0.03 - rr * rr)) * 0.9 + r() * 0.03, Math.sin(a) * rr];
  }), []);
  const gp = useMemo(() => fp.filter((_, i) => i % 3 === 0).map((q): P3 => [q[0], q[1] - 0.04, q[2]]), [fp]);
  const R = D / 2;
  return (
    <G>
      <Cy r0={R} h={0.04} p={[0, 0.75, 0]} seg={40} color="#ffffff" rough={0.9} />
      <Cy rt={R + 0.01} rb={R + 0.05} h={0.74} p={[0, 0.37, 0]} seg={40} color={o.color} rough={0.85} />
      <Cy r0={R - 0.04} h={0.012} p={[0, 0.775, 0]} seg={40} color={o.color} rough={0.85} />
      <Chiavari color={chair} seats={n} radius={R + 0.34} />
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2;
        const sx = Math.sin(a);
        const sz = Math.cos(a);
        return (
          <G key={i}>
            {!!p.settings && (
              <G p={[sx * (R - 0.28), 0.78, sz * (R - 0.28)]} r={[0, a, 0]}>
                <Cy rt={0.13} rb={0.09} h={0.014} color="#f4f4f1" rough={0.2} />
                <Cy r0={0.05} h={0.003} p={[0, 0.009, 0]} color="#d8c28a" metal={0.6} rough={0.3} />
                <Bx size={[0.06, 0.008, 0.1]} p={[0, 0.02, -0.0]} r={[0, 0, 0]} color={pal[1]} rough={0.9} />
                <Cy rt={0.032} rb={0.01} h={0.1} p={[0.12, 0.055, -0.1]} color="#e8f0f2" rough={0.05} opacity={0.5} seg={10} />
                <Bx size={[0.01, 0.003, 0.14]} p={[-0.16, 0.01, 0]} color="#c9ccd1" metal={0.9} />
                <Bx size={[0.01, 0.003, 0.15]} p={[0.16, 0.01, 0]} color="#c9ccd1" metal={0.9} />
              </G>
            )}
          </G>
        );
      })}
      {centre === "flowers" && (
        <G p={[0, 0.77, 0]}>
          <Cy rt={0.08} rb={0.06} h={0.14} p={[0, 0.07, 0]} color="#e8f0f2" rough={0.05} opacity={0.6} />
          <Blossoms pts={fp} size={0.045} palette={pal} seed={3} />
          <Blossoms pts={gp} size={0.04} palette={GREENS} seed={5} />
        </G>
      )}
      {centre === "candles" && (
        <G p={[0, 0.77, 0]}>
          {[-0.2, 0, 0.2].map((x) => (
            <G key={x} p={[x, 0, (Math.abs(x) - 0.1) * 0.5]}>
              <Cy r0={0.035} h={0.2 - Math.abs(x)} p={[0, (0.2 - Math.abs(x)) / 2, 0]} color="#efe4c8" rough={0.7} />
              <Sp r0={0.01} p={[0, 0.22 - Math.abs(x), 0]} s={[1, 1.8, 1]} color="#ffb347" emissive="#ff9a1e" ei={3} cast={false} />
            </G>
          ))}
          <Blossoms pts={fp.slice(0, 14)} size={0.035} palette={pal} seed={3} />
        </G>
      )}
      {centre === "tall vase" && (
        <G p={[0, 0.77, 0]}>
          <Cy rt={0.09} rb={0.05} h={0.85} p={[0, 0.42, 0]} color="#e8f0f2" rough={0.05} opacity={0.5} />
          <G p={[0, 0.85, 0]} s={[1.4, 1.4, 1.4]}>
            <Blossoms pts={fp} size={0.05} palette={pal} seed={3} />
            <Blossoms pts={gp} size={0.04} palette={GREENS} seed={5} />
          </G>
        </G>
      )}
    </G>
  );
}

/* ----------------------------- bistro / lanterns -------------------------- */
export function StringLights({ o }: { o: SceneObj }) {
  const L = o.params.length as number;
  const sag = o.params.sag as number;
  const strands = Math.round(o.params.strands as number);
  const glow = o.params.glow as number;
  const poles = !!o.params.poles;
  const real = !!o.params.light;
  const spacing = 0.42;
  const nb = Math.floor(L / spacing);
  const ref = useRef<THREE.InstancedMesh>(null);
  const curve = useCallback((x: number) => -sag * (1 - Math.pow((2 * x) / L, 2)), [L, sag]);
  const wire = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i++) {
      const x = -L / 2 + (i / 40) * L;
      pts.push(new THREE.Vector3(x, curve(x), 0));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.004, 5, false);
  }, [L, curve]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    let k = 0;
    for (let s = 0; s < strands; s++)
      for (let i = 0; i < nb; i++) {
        const x = -L / 2 + ((i + 0.5) * L) / nb;
        d.position.set(x, curve(x) - 0.06, s * 0.9);
        d.scale.setScalar(1);
        d.updateMatrix();
        m.setMatrixAt(k++, d.matrix);
      }
    m.instanceMatrix.needsUpdate = true;
  }, [L, curve, strands, nb]);
  const col = useMemo(() => new THREE.Color("#ffd9a0").multiplyScalar(glow), [glow]);
  return (
    <G>
      {Array.from({ length: strands }, (_, s) => (
        <mesh key={s} geometry={wire} position={[0, 0, s * 0.9]}>
          <meshStandardMaterial color="#17181b" roughness={0.7} />
        </mesh>
      ))}
      <instancedMesh key={nb * strands} ref={ref} args={[undefined, undefined, nb * strands]} frustumCulled={false}>
        <sphereGeometry args={[0.035, 10, 8]} />
        <meshBasicMaterial color={col} toneMapped={false} />
      </instancedMesh>
      {poles &&
        [-1, 1].map((s) => (
          <G key={s} p={[(s * L) / 2, 0, 0]}>
            <Cy r0={0.04} h={Math.max(0.5, (o.position[1] || 3) + 0.05)} p={[0, -(o.position[1] || 3) / 2, 0]} color="#2a2420" rough={0.8} />
          </G>
        ))}
      {real &&
        [-0.3, 0, 0.3].map((f) => (
          <pointLight key={f} position={[f * L, curve(f * L) - 0.15, ((strands - 1) * 0.9) / 2]} color="#ffcf8a" intensity={glow * 7} distance={9} decay={2} />
        ))}
    </G>
  );
}

export function Lanterns({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.count as number);
  const W = o.params.width as number;
  const D = o.params.depth as number;
  const top = o.params.drop as number;
  const items = useMemo(() => {
    const r = rng(n * 13 + 5);
    return Array.from({ length: n }, () => ({ x: (r() - 0.5) * W, z: (r() - 0.5) * D, y: -top * (0.35 + r() * 0.6), s: 0.7 + r() * 0.6 }));
  }, [n, W, D, top]);
  return (
    <G>
      {items.map((it, i) => (
        <G key={i} p={[it.x, it.y, it.z]} s={it.s}>
          <Cy r0={0.003} h={-it.y / it.s + 0.2} p={[0, (-it.y / it.s + 0.2) / 2 + 0.2, 0]} color="#222" />
          <Sp r0={0.18} s={[1, 1.15, 1]} color="#fff6e8" emissive={o.color} ei={1.4} rough={0.9} seg={14} cast={false} />
          <Cy r0={0.05} h={0.03} p={[0, 0.2, 0]} color="#d9b45a" metal={0.6} />
          <Cy r0={0.05} h={0.03} p={[0, -0.2, 0]} color="#d9b45a" metal={0.6} />
          <Bx size={[0.004, 0.05, 0.004]} p={[0, -0.26, 0]} color="#d9b45a" />
        </G>
      ))}
    </G>
  );
}

/* ------------------------------------ Piano -------------------------------- */
export function Piano({ o }: { o: SceneObj }) {
  const body = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-0.7, -0.72);
    s.lineTo(0.7, -0.72);
    s.lineTo(0.7, -0.1);
    s.bezierCurveTo(0.7, 0.35, 0.42, 0.45, 0.3, 0.85);
    s.bezierCurveTo(0.2, 1.2, -0.4, 1.3, -0.7, 1.22);
    s.lineTo(-0.7, -0.72);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2, curveSegments: 20 });
    g.rotateX(-PI2);
    return g;
  }, []);
  const lid = useMemo(() => {
    const g = body.clone();
    g.scale(1, 0.12, 1);
    return g;
  }, [body]);
  const keyTex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 64;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f7f4ec";
    g.fillRect(0, 0, 1024, 64);
    g.strokeStyle = "#222";
    g.lineWidth = 2;
    for (let i = 0; i <= 52; i++) {
      g.beginPath();
      g.moveTo((i * 1024) / 52, 0);
      g.lineTo((i * 1024) / 52, 64);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const blacks = useMemo(() => {
    const out: number[] = [];
    for (let i = 0; i < 52; i++) if ([0, 2, 3, 5, 6].includes(i % 7)) out.push(i);
    return out.filter((i) => i < 51);
  }, []);
  const c = o.color;
  return (
    <G>
      <mesh geometry={body} position={[0, 0.7, 0]} castShadow receiveShadow>
        <meshPhysicalMaterial color={c} roughness={0.18} metalness={0.2} clearcoat={1} clearcoatRoughness={0.06} />
      </mesh>
      <G p={[-0.7, 0.98, 0]} r={[0, 0, 0.62]}>
        <mesh geometry={lid} position={[0.7, 0, 0]} castShadow>
          <meshPhysicalMaterial color={c} roughness={0.18} metalness={0.2} clearcoat={1} />
        </mesh>
      </G>
      <Cy r0={0.01} h={0.4} p={[-0.45, 1.08, 0.2]} r={[0, 0, -0.35]} color="#222" />
      {[[-0.6, -0.6], [0.6, -0.6], [0.0, 0.85]].map(([x, z], i) => (
        <G key={i} p={[x, 0, z]}>
          <Cy rt={0.045} rb={0.03} h={0.7} p={[0, 0.35, 0]} color={c} rough={0.2} />
          <Sp r0={0.045} p={[0, 0.03, 0]} color="#b59a63" metal={0.9} rough={0.3} />
        </G>
      ))}
      <Bx size={[1.3, 0.035, 0.18]} p={[0, 0.71, -0.82]} color={c} rough={0.2} />
      <mesh position={[0, 0.752, -0.88]} rotation={[-PI2, 0, 0]}>
        <planeGeometry args={[1.22, 0.1]} />
        <meshStandardMaterial map={keyTex} roughness={0.3} />
      </mesh>
      {blacks.map((i) => (
        <Bx key={i} size={[0.013, 0.02, 0.06]} p={[-0.61 + (i + 1) * (1.22 / 52), 0.762, -0.9]} color="#0a0a0b" rough={0.3} cast={false} />
      ))}
      <Bx size={[0.9, 0.1, 0.02]} p={[0, 1.12, -0.5]} r={[-0.3, 0, 0]} color={c} rough={0.2} />
      <G p={[0, 0, -1.55]}>
        <Bx size={[0.7, 0.06, 0.32]} p={[0, 0.5, 0]} color="#16171a" rough={0.5} />
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} r0={0.022} h={0.48} p={[sx * 0.3, 0.24, sz * 0.12]} color="#16171a" rough={0.4} />))}
      </G>
    </G>
  );
}

/* -------------------------------- Dance floor ---------------------------- */
export function DanceFloor({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.tiles as number);
  const mode = o.params.mode as string;
  const tile = 0.6;
  const ref = useRef<THREE.InstancedMesh>(null);
  const d = useMemo(() => new THREE.Object3D(), []);
  const c = useMemo(() => new THREE.Color(), []);
  const base = useMemo(() => new THREE.Color(o.color), [o.color]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < n * n; i++) {
      d.position.set((i % n) * tile - ((n - 1) * tile) / 2, 0.075, Math.floor(i / n) * tile - ((n - 1) * tile) / 2);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, c.set("#ffffff"));
    }
    m.instanceMatrix.needsUpdate = true;
  }, [n, tile, d, c]);
  useFrame((st) => {
    const m = ref.current;
    if (!m || !m.instanceColor) return;
    const t = st.clock.elapsedTime;
    for (let i = 0; i < n * n; i++) {
      const x = i % n;
      const z = Math.floor(i / n);
      if (mode === "rainbow") c.setHSL((x * 0.07 + z * 0.05 + t * 0.15) % 1, 0.9, 0.55);
      else if (mode === "checker") c.copy(base).multiplyScalar(((x + z) % 2 ? 0.25 : 1) * (0.7 + 0.3 * Math.sin(t * 3 + x)));
      else c.copy(base).multiplyScalar(0.6 + 0.4 * Math.sin(t * 2 + (x + z) * 0.6));
      m.setColorAt(i, c);
    }
    m.instanceColor.needsUpdate = true;
  });
  const W = n * tile + 0.2;
  return (
    <G>
      <Bx size={[W, 0.06, W]} p={[0, 0.03, 0]} color="#0e0f12" rough={0.4} />
      <instancedMesh key={n} ref={ref} args={[undefined, undefined, n * n]} frustumCulled={false} receiveShadow>
        <boxGeometry args={[tile - 0.04, 0.03, tile - 0.04]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </G>
  );
}
