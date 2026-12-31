import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { SceneObj } from "../../types";
import { Bx, Cy, G, Pl, Sp } from "../prims";
import { useTex, type TexKind } from "../textures";
import { getLive } from "../../scene/live";
import { DEG } from "../../utils/math";

const PI2 = Math.PI / 2;
const STYLE_TEX: Record<string, { kind: TexKind; tile: number }> = {
  plaster: { kind: "plaster", tile: 2 },
  brick: { kind: "brick", tile: 1 },
  concrete: { kind: "concrete", tile: 2 },
  wood: { kind: "wood", tile: 1.2 },
  tile: { kind: "tile", tile: 1 },
  metal: { kind: "metal", tile: 1.5 },
  carpet: { kind: "carpet", tile: 1.2 },
  checker: { kind: "checker", tile: 1.6 },
  asphalt: { kind: "asphalt", tile: 3 },
};
const SIDE_COL: Record<string, string> = {
  wood: "#7a5a3b",
  concrete: "#8f9093",
  tile: "#c9ccd0",
  carpet: "#7f8591",
  checker: "#2c2c30",
  metal: "#8d939b",
  plaster: "#d9d4ca",
  brick: "#9a4a38",
  asphalt: "#3b3d42",
};

/* --------------------------------- Wall ---------------------------------- */
const OPEN: Record<string, { w: number; h: number; sill: number }> = {
  door: { w: 0.95, h: 2.1, sill: 0 },
  "double door": { w: 1.9, h: 2.2, sill: 0 },
  window: { w: 1.2, h: 1.25, sill: 0.9 },
  "wide window": { w: 3.2, h: 1.4, sill: 0.9 },
  arch: { w: 2.4, h: 2.6, sill: 0 },
  garage: { w: 3.4, h: 2.5, sill: 0 },
};

export function WallMesh({
  w,
  h,
  t,
  style,
  color,
  opening,
  p,
  r,
}: {
  w: number;
  h: number;
  t: number;
  style: string;
  color: string;
  opening: string;
  p?: [number, number, number];
  r?: [number, number, number];
}) {
  const st = STYLE_TEX[style] ?? STYLE_TEX.plaster;
  const tex = useTex(st.kind, 1 / st.tile, 1 / st.tile);
  const op = OPEN[opening];
  const ow = op ? Math.min(op.w, w - 0.5) : 0;
  const oh = op ? Math.min(op.h, h - 0.3) : 0;
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    const hw = w / 2;
    if (op && op.sill === 0) {
      const x0 = -ow / 2;
      const x1 = ow / 2;
      s.moveTo(-hw, 0);
      s.lineTo(x0, 0);
      if (opening === "arch") {
        s.lineTo(x0, oh - ow / 2);
        s.absarc(0, oh - ow / 2, ow / 2, Math.PI, 0, true);
      } else {
        s.lineTo(x0, oh);
        s.lineTo(x1, oh);
      }
      s.lineTo(x1, 0);
      s.lineTo(hw, 0);
      s.lineTo(hw, h);
      s.lineTo(-hw, h);
      s.lineTo(-hw, 0);
    } else {
      s.moveTo(-hw, 0);
      s.lineTo(hw, 0);
      s.lineTo(hw, h);
      s.lineTo(-hw, h);
      s.lineTo(-hw, 0);
      if (op) {
        const hole = new THREE.Path();
        const y0 = op.sill;
        const y1 = Math.min(op.sill + oh, h - 0.15);
        hole.moveTo(-ow / 2, y0);
        hole.lineTo(ow / 2, y0);
        hole.lineTo(ow / 2, y1);
        hole.lineTo(-ow / 2, y1);
        hole.lineTo(-ow / 2, y0);
        s.holes.push(hole);
      }
    }
    const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 18 });
    g.translate(0, 0, -t / 2);
    return g;
  }, [w, h, t, opening, ow, oh, op]);
  const trim = "#efece4";
  const isDoor = op && op.sill === 0 && opening !== "arch" && opening !== "garage";
  return (
    <group position={p} rotation={r}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={color} map={tex} roughness={0.9} />
      </mesh>
      {isDoor && (
        <>
          <Bx size={[0.06, oh, t + 0.05]} p={[-ow / 2 - 0.03, oh / 2, 0]} color={trim} />
          <Bx size={[0.06, oh, t + 0.05]} p={[ow / 2 + 0.03, oh / 2, 0]} color={trim} />
          <Bx size={[ow + 0.12, 0.06, t + 0.05]} p={[0, oh + 0.03, 0]} color={trim} />
        </>
      )}
      {op && op.sill > 0 && (
        <>
          <Bx size={[0.05, oh, t + 0.04]} p={[-ow / 2 - 0.025, op.sill + oh / 2, 0]} color={trim} />
          <Bx size={[0.05, oh, t + 0.04]} p={[ow / 2 + 0.025, op.sill + oh / 2, 0]} color={trim} />
          <Bx size={[ow + 0.1, 0.05, t + 0.04]} p={[0, op.sill + oh + 0.025, 0]} color={trim} />
          <Bx size={[ow + 0.2, 0.05, t + 0.14]} p={[0, op.sill - 0.025, 0.05]} color={trim} />
          <Bx size={[0.03, oh, 0.03]} p={[0, op.sill + oh / 2, 0]} color={trim} />
          <Bx size={[ow, 0.03, 0.03]} p={[0, op.sill + oh / 2, 0]} color={trim} />
          <Bx size={[ow, oh, 0.01]} p={[0, op.sill + oh / 2, 0]} color="#bcd7e6" opacity={0.18} rough={0.05} metal={0.2} cast={false} />
        </>
      )}
      {opening === "garage" && <Bx size={[ow + 0.2, 0.2, t + 0.05]} p={[0, oh + 0.1, 0]} color="#555" />}
    </group>
  );
}

export function Wall({ o }: { o: SceneObj }) {
  const p = o.params;
  return <WallMesh w={p.width as number} h={p.height as number} t={p.thick as number} style={p.style as string} color={o.color} opening={p.opening as string} />;
}

/* ---------------------------------- Room --------------------------------- */
export function Room({ o }: { o: SceneObj }) {
  const p = o.params;
  const W = p.width as number;
  const D = p.depth as number;
  const H = p.height as number;
  const T = 0.16;
  const open = p.openSide as string;
  const floorStyle = (p.floorStyle as string) ?? "wood";
  const fs = STYLE_TEX[floorStyle] ?? STYLE_TEX.wood;
  const ftex = useTex(fs.kind, W / fs.tile, D / fs.tile);
  const style = p.style as string;
  const hasWin = !!p.windows;
  // Existing room assets use one side window and a solid, tinted ceiling.
  const cutaway = !!p.cutaway;
  return (
    <group>
      <mesh rotation={[-PI2, 0, 0]} position={[0, 0.005, 0]} receiveShadow>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial map={ftex} roughness={floorStyle === "tile" || floorStyle === "checker" ? 0.35 : 0.7} />
      </mesh>
      <Bx size={[W + T * 2, 0.02, D + T * 2]} p={[0, -0.011, 0]} color="#3a3a3d" />
      {open !== "back" && <WallMesh w={W + T * 2} h={H} t={T} style={style} color={o.color} opening={p.doorway ? "door" : "none"} p={[0, 0, -D / 2 - T / 2]} />}
      {open !== "front" && <WallMesh w={W + T * 2} h={H} t={T} style={style} color={o.color} opening="none" p={[0, 0, D / 2 + T / 2]} />}
      {(["left", "right"] as const).map((side) => {
        if (open === side) return null;
        const nSeg = cutaway ? Math.max(1, Math.round(D / 6)) : 1;
        const segW = D / nSeg;
        const opening = !hasWin ? "none" : cutaway && segW >= 4 && H >= 3 ? "wide window" : D > 3 ? "window" : "none";
        return Array.from({ length: nSeg }, (_, k) => {
          const zc = -D / 2 + (k + 0.5) * segW;
          return side === "left" ? (
            <WallMesh key={side + k} w={segW} h={H} t={T} style={style} color={o.color} opening={opening} p={[-W / 2 - T / 2, 0, zc]} r={[0, PI2, 0]} />
          ) : (
            <WallMesh key={side + k} w={segW} h={H} t={T} style={style} color={o.color} opening={opening} p={[W / 2 + T / 2, 0, zc]} r={[0, -PI2, 0]} />
          );
        });
      })}
      {!!p.ceiling && !cutaway && <Bx size={[W + T * 2, 0.1, D + T * 2]} p={[0, H + 0.05, 0]} color={o.color} rough={0.95} />}
      {!!p.ceiling && cutaway && (
        <mesh position={[0, H, 0]} rotation={[PI2, 0, 0]} castShadow>
          <planeGeometry args={[W + T * 2, D + T * 2]} />
          <meshStandardMaterial color="#efece6" roughness={0.95} />
        </mesh>
      )}
      <Bx size={[W, 0.1, 0.02]} p={[0, 0.05, -D / 2 + 0.01]} color="#efece4" cast={false} />
    </group>
  );
}

/* --------------------------------- Slab ---------------------------------- */
export function Slab({ o }: { o: SceneObj }) {
  const p = o.params;
  const w = p.width as number;
  const d = p.depth as number;
  const h = p.height as number;
  const style = p.style as string;
  const st = STYLE_TEX[style] ?? STYLE_TEX.wood;
  const tex = useTex(st.kind, w / st.tile, d / st.tile);
  return (
    <group>
      <Bx size={[w, h, d]} p={[0, h / 2, 0]} color={SIDE_COL[style] ?? "#888"} rough={0.85} />
      <mesh rotation={[-PI2, 0, 0]} position={[0, h + 0.001, 0]} receiveShadow>
        <planeGeometry args={[w, d]} />
        <meshStandardMaterial map={tex} color={o.color} roughness={0.75} />
      </mesh>
    </group>
  );
}

/* --------------------------------- Stairs -------------------------------- */
export function Stairs({ o }: { o: SceneObj }) {
  const p = o.params;
  const n = Math.round(p.steps as number);
  const w = p.width as number;
  const rise = p.rise as number;
  const run = p.run as number;
  const st = STYLE_TEX[p.style as string] ?? STYLE_TEX.concrete;
  const tex = useTex(st.kind, w / 1.5, 0.4);
  const total = n * rise;
  const len = n * run;
  const ang = Math.atan2(total, len);
  const rl = Math.hypot(len, total);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => (
        <mesh key={i} position={[0, (rise * (i + 1)) / 2, -run * i - run / 2 + len / 2 - 0 + 0]} castShadow receiveShadow>
          <boxGeometry args={[w, rise * (i + 1), run]} />
          <meshStandardMaterial map={tex} color={o.color} roughness={0.8} />
        </mesh>
      ))}
      {!!p.rail && (
        <G p={[w / 2 + 0.03, 0, 0]}>
          {Array.from({ length: Math.max(2, Math.floor(n / 3) + 1) }, (_, i) => {
            const f = i / Math.max(1, Math.floor(n / 3));
            return <Cy key={i} r0={0.02} h={0.95} p={[0, total * f + 0.5, len / 2 - len * f - run * 0.5]} color="#2a2c31" metal={0.7} rough={0.4} />;
          })}
          <Cy r0={0.025} h={rl} p={[0, total / 2 + 0.95, -run * 0.5]} r={[ang - PI2, 0, 0]} color="#2a2c31" metal={0.7} rough={0.35} />
        </G>
      )}
    </group>
  );
}

export function Ramp({ o }: { o: SceneObj }) {
  const p = o.params;
  const w = p.width as number;
  const L = p.length as number;
  const H = p.height as number;
  const st = STYLE_TEX[p.style as string] ?? STYLE_TEX.concrete;
  const tex = useTex(st.kind, 1 / st.tile, 1 / st.tile);
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(L, 0);
    s.lineTo(L, H);
    s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
    g.translate(-L / 2, 0, -w / 2);
    return g;
  }, [w, L, H]);
  return (
    <mesh geometry={geo} rotation={[0, PI2, 0]} castShadow receiveShadow>
      <meshStandardMaterial map={tex} color={o.color} roughness={0.85} />
    </mesh>
  );
}

/* --------------------------------- Column -------------------------------- */
export function Column({ o }: { o: SceneObj }) {
  const r = o.params.radius as number;
  const h = o.params.height as number;
  const kind = o.params.kind as string;
  const c = o.color;
  if (kind === "square")
    return (
      <G>
        <Bx size={[r * 2.4, 0.2, r * 2.4]} p={[0, 0.1, 0]} color={c} rough={0.85} />
        <Bx size={[r * 2, h - 0.4, r * 2]} p={[0, h / 2, 0]} color={c} rough={0.85} />
        <Bx size={[r * 2.4, 0.2, r * 2.4]} p={[0, h - 0.1, 0]} color={c} rough={0.85} />
      </G>
    );
  if (kind === "steel I-beam")
    return (
      <G>
        <Bx size={[r * 2, h, 0.025]} p={[0, h / 2, 0]} color={c} metal={0.8} rough={0.45} />
        <Bx size={[r * 2, h, 0.03]} p={[0, h / 2, r - 0.015]} color={c} metal={0.8} rough={0.45} />
        <Bx size={[r * 2, h, 0.03]} p={[0, h / 2, -r + 0.015]} color={c} metal={0.8} rough={0.45} />
        <Bx size={[r * 3, 0.03, r * 3]} p={[0, 0.015, 0]} color="#4a4d54" metal={0.7} />
      </G>
    );
  const seg = kind === "fluted" ? 20 : 36;
  return (
    <G>
      <Cy r0={r * 1.35} h={0.25} p={[0, 0.125, 0]} seg={seg} color={c} rough={0.85} />
      <Cy rt={r * 0.92} rb={r} h={h - 0.6} p={[0, h / 2, 0]} seg={seg} color={c} rough={0.85} flat={kind === "fluted"} />
      <Cy rt={r * 1.4} rb={r * 0.95} h={0.3} p={[0, h - 0.25, 0]} seg={seg} color={c} rough={0.85} />
      <Bx size={[r * 3, 0.1, r * 3]} p={[0, h - 0.05, 0]} color={c} rough={0.85} />
    </G>
  );
}

/* ---------------------------------- Truss -------------------------------- */
function barGeo(a: THREE.Vector3, b: THREE.Vector3, r: number) {
  const len = a.distanceTo(b);
  const g = new THREE.CylinderGeometry(r, r, len, 6, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
  g.applyQuaternion(q);
  const m = a.clone().add(b).multiplyScalar(0.5);
  g.translate(m.x, m.y, m.z);
  return g;
}
function trussGeo(len: number, s = 0.3) {
  const parts: THREE.BufferGeometry[] = [];
  const h = s / 2;
  const corners: [number, number][] = [
    [-h, -h],
    [h, -h],
    [h, h],
    [-h, h],
  ];
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  corners.forEach(([x, z]) => parts.push(barGeo(V(x, 0, z), V(x, len, z), 0.017)));
  const n = Math.max(1, Math.round(len / s));
  const step = len / n;
  for (let i = 0; i < n; i++) {
    const y0 = i * step;
    const y1 = y0 + step;
    for (let k = 0; k < 4; k++) {
      const [x0, z0] = corners[k];
      const [x1, z1] = corners[(k + 1) % 4];
      const up = i % 2 === 0;
      parts.push(barGeo(V(x0, up ? y0 : y1, z0), V(x1, up ? y1 : y0, z1), 0.008));
    }
    for (let k = 0; k < 4; k++) {
      const [x, z] = corners[k];
      parts.push(barGeo(V(x, y0, z), V(x, y0, z), 0.001));
    }
  }
  const clean = parts.filter((g) => g.attributes.position.count > 0);
  clean.forEach((g) => {
    g.deleteAttribute("uv");
  });
  return mergeGeometries(clean.map((g) => g.toNonIndexed()), false)!;
}

export function Truss({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const L = o.params.length as number;
  const H = o.params.height as number;
  const lg = useMemo(() => trussGeo(L), [L]);
  const hg = useMemo(() => trussGeo(H), [H]);
  const mat = <meshStandardMaterial color={o.color} metalness={0.85} roughness={0.35} />;
  if (kind === "tower")
    return (
      <G>
        <mesh geometry={hg} castShadow receiveShadow>
          {mat}
        </mesh>
        <Bx size={[0.7, 0.03, 0.7]} p={[0, 0.015, 0]} color="#3b3e45" metal={0.8} />
      </G>
    );
  if (kind === "goalpost")
    return (
      <G>
        <mesh geometry={hg} position={[-L / 2, 0, 0]} castShadow>
          {mat}
        </mesh>
        <mesh geometry={hg} position={[L / 2, 0, 0]} castShadow>
          {mat}
        </mesh>
        <mesh geometry={lg} position={[-L / 2 - 0.0, H - 0.15, 0]} rotation={[0, 0, -PI2]} castShadow>
          {mat}
        </mesh>
        <Bx size={[0.7, 0.03, 0.7]} p={[-L / 2, 0.015, 0]} color="#3b3e45" metal={0.8} />
        <Bx size={[0.7, 0.03, 0.7]} p={[L / 2, 0.015, 0]} color="#3b3e45" metal={0.8} />
      </G>
    );
  return (
    <mesh geometry={lg} position={[-L / 2, 0.15, 0]} rotation={[0, 0, -PI2]} castShadow receiveShadow>
      {mat}
    </mesh>
  );
}

/* ------------------------------ chroma / cyc ----------------------------- */
export function Chroma({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const h = o.params.height as number;
  return (
    <G>
      <Bx size={[w, h, 0.03]} p={[0, h / 2 + 0.2, 0]} color={o.color} rough={0.95} emissive={o.color} ei={0.12} />
      {[-1, 1].map((s) => (
        <G key={s}>
          <Cy r0={0.025} h={h + 0.5} p={[(s * (w + 0.1)) / 2, (h + 0.5) / 2, -0.05]} color="#2a2c31" metal={0.7} />
          <Bx size={[0.5, 0.03, 0.5]} p={[(s * (w + 0.1)) / 2, 0.015, -0.05]} color="#2a2c31" metal={0.7} />
        </G>
      ))}
      <Cy r0={0.02} h={w + 0.1} p={[0, h + 0.45, -0.05]} r={[0, 0, PI2]} color="#2a2c31" metal={0.7} />
      {!!o.params.floor && <Pl w={w + 1} h={4} p={[0, 0.006, 2]} r={[-PI2, 0, 0]} color={o.color} rough={0.95} recv />}
    </G>
  );
}

export function Cyc({ o }: { o: SceneObj }) {
  const W = o.params.width as number;
  const D = o.params.depth as number;
  const H = o.params.height as number;
  const R = Math.min(o.params.radius as number, D, H);
  const geo = useMemo(() => {
    const pts: [number, number][] = []; // (z, y)
    pts.push([D / 2, 0]);
    pts.push([-D / 2 + R, 0]);
    const steps = 18;
    for (let i = 1; i <= steps; i++) {
      const a = (i / steps) * (Math.PI / 2);
      pts.push([-D / 2 + R - Math.sin(a) * R, R - Math.cos(a) * R]);
    }
    pts.push([-D / 2, H]);
    const pos: number[] = [];
    const idx: number[] = [];
    pts.forEach(([z, y]) => {
      pos.push(-W / 2, y, z, W / 2, y, z);
    });
    for (let i = 0; i < pts.length - 1; i++) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, [W, D, H, R]);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial color={o.color} roughness={0.95} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ----------------------------------- Door -------------------------------- */
export function Door({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const h = o.params.height as number;
  const style = o.params.style as string;
  const leaf = useRef<THREE.Group>(null);
  useFrame(() => {
    const open = getLive(o.id).params.open ?? (o.params.open as number);
    if (leaf.current) leaf.current.rotation.y = -open * DEG;
  });
  const c = o.color;
  const trim = "#efece4";
  const lw = w - 0.04;
  const lh = h - 0.02;
  return (
    <G>
      <Bx size={[0.07, h + 0.05, 0.16]} p={[-w / 2 - 0.035, (h + 0.05) / 2, 0]} color={trim} />
      <Bx size={[0.07, h + 0.05, 0.16]} p={[w / 2 + 0.035, (h + 0.05) / 2, 0]} color={trim} />
      <Bx size={[w + 0.14, 0.07, 0.16]} p={[0, h + 0.035, 0]} color={trim} />
      <group ref={leaf} position={[-w / 2 + 0.01, 0, 0]}>
        <G p={[lw / 2, lh / 2 + 0.01, 0]}>
          {style === "glass" ? (
            <>
              <Bx size={[lw, 0.1, 0.04]} p={[0, lh / 2 - 0.05, 0]} color={c} metal={0.6} rough={0.35} />
              <Bx size={[lw, 0.14, 0.04]} p={[0, -lh / 2 + 0.07, 0]} color={c} metal={0.6} rough={0.35} />
              <Bx size={[0.1, lh, 0.04]} p={[-lw / 2 + 0.05, 0, 0]} color={c} metal={0.6} rough={0.35} />
              <Bx size={[0.1, lh, 0.04]} p={[lw / 2 - 0.05, 0, 0]} color={c} metal={0.6} rough={0.35} />
              <Bx size={[lw - 0.1, lh - 0.2, 0.008]} color="#bcd7e6" opacity={0.25} rough={0.05} cast={false} />
            </>
          ) : (
            <Bx size={[lw, lh, 0.045]} color={c} rough={style === "metal" ? 0.4 : 0.75} metal={style === "metal" ? 0.7 : 0} />
          )}
          {style === "panel" &&
            [0.22, -0.22].map((dy) =>
              [-1, 1].map((sx) => <Bx key={dy + "_" + sx} size={[lw * 0.36, lh * 0.34, 0.012]} p={[sx * lw * 0.23, dy * lh + (dy > 0 ? 0.25 : -0.25) * 0, 0.025]} color={c} rough={0.7} />)
            )}
          {style === "barn" && (
            <>
              <Bx size={[0.08, Math.hypot(lw, lh) * 0.95, 0.02]} p={[0, 0, 0.03]} r={[0, 0, Math.atan2(lw, lh)]} color={c} rough={0.9} />
              <Bx size={[lw, 0.08, 0.02]} p={[0, lh / 2 - 0.1, 0.03]} color={c} rough={0.9} />
              <Bx size={[lw, 0.08, 0.02]} p={[0, -lh / 2 + 0.1, 0.03]} color={c} rough={0.9} />
            </>
          )}
          <Sp r0={0.03} p={[lw / 2 - 0.08, -0.05, 0.05]} color="#c9a95a" metal={0.9} rough={0.25} />
          <Sp r0={0.03} p={[lw / 2 - 0.08, -0.05, -0.05]} color="#c9a95a" metal={0.9} rough={0.25} />
        </G>
      </group>
    </G>
  );
}

/* --------------------------------- Blinds -------------------------------- */
export function Blinds({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const h = o.params.height as number;
  const n = Math.floor(h / 0.042);
  const ref = useRef<THREE.InstancedMesh>(null);
  const last = useRef(-1);
  const m = useMemo(() => new THREE.Matrix4(), []);
  const e = useMemo(() => new THREE.Euler(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const pos = useMemo(() => new THREE.Vector3(), []);
  const sc = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  useFrame(() => {
    const tilt = getLive(o.id).params.tilt ?? (o.params.tilt as number);
    const mesh = ref.current;
    if (!mesh || Math.abs(tilt - last.current) < 0.01) return;
    last.current = tilt;
    e.set(tilt * DEG, 0, 0);
    q.setFromEuler(e);
    for (let i = 0; i < n; i++) {
      pos.set(0, h - 0.06 - i * 0.042, 0);
      m.compose(pos, q, sc);
      mesh.setMatrixAt(i, m);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  useEffect(() => {
    last.current = -1;
  }, [n, w]);
  return (
    <G>
      <Bx size={[w + 0.04, 0.05, 0.06]} p={[0, h, 0]} color="#d8d3c6" />
      <instancedMesh key={n + "_" + w} ref={ref} args={[undefined, undefined, n]} castShadow receiveShadow>
        <boxGeometry args={[w - 0.04, 0.004, 0.058]} />
        <meshStandardMaterial color={o.color} roughness={0.5} metalness={0.1} />
      </instancedMesh>
      <Cy r0={0.003} h={h} p={[w / 2 - 0.05, h / 2, 0.02]} color="#999" />
      <Cy r0={0.003} h={h} p={[-w / 2 + 0.05, h / 2, 0.02]} color="#999" />
      <Bx size={[w - 0.04, 0.025, 0.04]} p={[0, 0.03, 0]} color="#d8d3c6" />
    </G>
  );
}

/* --------------------------------- Curtain ------------------------------- */
export function Curtain({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const h = o.params.height as number;
  const folds = o.params.folds as number;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, Math.max(24, folds * 8), 2);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      pos.setZ(i, Math.sin((x / w) * Math.PI * 2 * folds) * 0.06 * (1 - (y / h + 0.5) * 0.35));
    }
    g.computeVertexNormals();
    g.translate(0, h / 2, 0);
    return g;
  }, [w, h, folds]);
  return (
    <G>
      <Cy r0={0.014} h={w + 0.3} p={[0, h + 0.04, 0]} r={[0, 0, PI2]} color="#b59a63" metal={0.9} rough={0.3} />
      <Sp r0={0.03} p={[(w + 0.3) / 2, h + 0.04, 0]} color="#b59a63" metal={0.9} rough={0.3} />
      <Sp r0={0.03} p={[-(w + 0.3) / 2, h + 0.04, 0]} color="#b59a63" metal={0.9} rough={0.3} />
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial color={o.color} roughness={1} side={THREE.DoubleSide} />
      </mesh>
    </G>
  );
}

/* ---------------------------------- Fence -------------------------------- */
function useStripeTex() {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 32;
    const g = c.getContext("2d")!;
    for (let i = 0; i < 8; i++) {
      g.fillStyle = i % 2 ? "#ffffff" : "#e5461c";
      g.beginPath();
      g.moveTo(i * 16, 32);
      g.lineTo(i * 16 + 16, 32);
      g.lineTo(i * 16 + 32, 0);
      g.lineTo(i * 16 + 16, 0);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }, []);
}
function useChainTex(len: number) {
  return useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const g = c.getContext("2d")!;
    g.strokeStyle = "#c9ced4";
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(64, 64);
    g.moveTo(64, 0);
    g.lineTo(0, 64);
    g.stroke();
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(len / 0.08 / 1, 2.0 / 0.08);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [len]);
}

export function Fence({ o }: { o: SceneObj }) {
  const L = o.params.length as number;
  const kind = o.params.kind as string;
  const c = o.color;
  const stripe = useStripeTex();
  const chain = useChainTex(L);
  if (kind === "chain link") {
    const posts = Math.floor(L / 2.5) + 1;
    return (
      <G>
        {Array.from({ length: posts }, (_, i) => (
          <Cy key={i} r0={0.035} h={2.1} p={[-L / 2 + (i * L) / (posts - 1), 1.05, 0]} color="#8d939b" metal={0.8} rough={0.35} />
        ))}
        <Cy r0={0.025} h={L} p={[0, 2.05, 0]} r={[0, 0, PI2]} color="#8d939b" metal={0.8} />
        <mesh position={[0, 1.0, 0]} castShadow>
          <planeGeometry args={[L, 2.0]} />
          <meshStandardMaterial map={chain} transparent alphaTest={0.4} side={THREE.DoubleSide} metalness={0.7} roughness={0.4} color={c} />
        </mesh>
      </G>
    );
  }
  if (kind === "barrier") {
    const mat = <meshStandardMaterial map={stripe} roughness={0.5} />;
    return (
      <G>
        {[0.45, 0.8, 1.15].map((y) => (
          <mesh key={y} position={[0, y, 0]} castShadow>
            <boxGeometry args={[L, 0.2, 0.05]} />
            {mat}
          </mesh>
        ))}
        {[-L / 2 + 0.15, L / 2 - 0.15].map((x) => (
          <G key={x} p={[x, 0, 0]}>
            <Bx size={[0.07, 1.3, 0.05]} p={[0, 0.65, 0]} color="#e8e8e8" />
            <Bx size={[0.07, 0.05, 0.6]} p={[0, 0.025, 0]} color="#e8e8e8" />
          </G>
        ))}
      </G>
    );
  }
  if (kind === "iron") {
    const bars = Math.floor(L / 0.14);
    return (
      <G>
        <Bx size={[L, 0.04, 0.04]} p={[0, 0.12, 0]} color={c} metal={0.7} rough={0.45} />
        <Bx size={[L, 0.05, 0.05]} p={[0, 1.0, 0]} color={c} metal={0.7} rough={0.45} />
        {Array.from({ length: bars + 1 }, (_, i) => (
          <G key={i} p={[-L / 2 + (i * L) / bars, 0, 0]}>
            <Cy r0={0.01} h={1.05} p={[0, 0.55, 0]} seg={8} color={c} metal={0.7} rough={0.45} />
            <Cn_ p={[0, 1.1, 0]} color={c} />
          </G>
        ))}
        {[-L / 2, L / 2].map((x) => (
          <Bx key={x} size={[0.08, 1.2, 0.08]} p={[x, 0.6, 0]} color={c} metal={0.7} rough={0.45} />
        ))}
      </G>
    );
  }
  // picket
  const n = Math.floor(L / 0.12);
  return (
    <G>
      {[0.25, 0.7].map((y) => (
        <Bx key={y} size={[L, 0.06, 0.04]} p={[0, y, -0.04]} color={c} rough={0.7} />
      ))}
      {Array.from({ length: n + 1 }, (_, i) => (
        <Bx key={i} size={[0.08, 0.95, 0.02]} p={[-L / 2 + (i * L) / n, 0.5, 0]} color={c} rough={0.7} />
      ))}
      {Array.from({ length: Math.floor(L / 2) + 1 }, (_, i) => (
        <Bx key={"p" + i} size={[0.1, 1.05, 0.1]} p={[-L / 2 + (i * L) / Math.floor(L / 2 || 1), 0.52, -0.06]} color={c} rough={0.7} />
      ))}
    </G>
  );
}
function Cn_({ p, color }: { p: [number, number, number]; color: string }) {
  return (
    <mesh position={p} castShadow>
      <coneGeometry args={[0.018, 0.08, 6]} />
      <meshStandardMaterial color={color} metalness={0.7} roughness={0.45} />
    </mesh>
  );
}
