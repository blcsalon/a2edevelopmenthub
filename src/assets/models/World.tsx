import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { Bx, Cn, Cy, G, Pl, Sp } from "../prims";
import { facadeTextures, makeTextTexture, softSprite, useTex, type FacadeStyle } from "../textures";
import { useStore } from "../../store";
import { rng } from "../../utils/math";

const PI2 = Math.PI / 2;

/* ---------------------------------- Trees -------------------------------- */
function Blob({ p, r, color, seed = 1 }: { p: [number, number, number]; r: number; color: string; seed?: number }) {
  return (
    <mesh position={p} rotation={[seed, seed * 2, 0]} scale={[1, 0.85, 1]} castShadow receiveShadow>
      <icosahedronGeometry args={[r, 1]} />
      <meshStandardMaterial color={color} roughness={0.9} flatShading />
    </mesh>
  );
}

export function Tree({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const H = o.params.height as number;
  const seed = o.params.seed as number;
  const bark = useTex("bark", 1, 2);
  const c = useMemo(() => new THREE.Color(o.color), [o.color]);
  const shade = (d: number) => "#" + c.clone().offsetHSL(0, 0, d).getHexString();
  const parts = useMemo(() => {
    const r = rng(seed * 977);
    if (kind === "dead") {
      const out: { a: [number, number, number]; b: [number, number, number]; r: number }[] = [];
      const grow = (p: THREE.Vector3, d: THREE.Vector3, len: number, rad: number, depth: number) => {
        const e = p.clone().add(d.clone().multiplyScalar(len));
        out.push({ a: p.toArray(), b: e.toArray(), r: rad });
        if (depth <= 0) return;
        const n = depth > 2 ? 2 : 3;
        for (let i = 0; i < n; i++) {
          const nd = d.clone().add(new THREE.Vector3((r() - 0.5) * 1.3, r() * 0.3, (r() - 0.5) * 1.3)).normalize();
          grow(e, nd, len * (0.65 + r() * 0.15), rad * 0.62, depth - 1);
        }
      };
      grow(new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 1, 0), H * 0.38, H * 0.025, 4);
      return out;
    }
    const blobs: { p: [number, number, number]; r: number; s: number }[] = [];
    const n = kind === "birch" ? 7 : 8;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2;
      const d = r() * H * (kind === "birch" ? 0.12 : 0.2);
      blobs.push({ p: [Math.cos(a) * d, H * (0.62 + r() * 0.35), Math.sin(a) * d], r: H * (kind === "birch" ? 0.11 : 0.16) * (0.7 + r() * 0.5), s: r() * 6 });
    }
    return blobs;
  }, [kind, H, seed]);
  if (kind === "cypress")
    return (
      <G>
        <Cy r0={H * 0.012} h={H * 0.12} p={[0, H * 0.06, 0]} color="#4a3626" rough={1} seg={6} />
        <mesh position={[0, H * 0.5, 0]} scale={[H * 0.085, H * 0.48, H * 0.085]} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={shade(-0.04)} roughness={0.95} flatShading />
        </mesh>
        <mesh position={[0, H * 0.78, 0]} scale={[H * 0.055, H * 0.25, H * 0.055]} castShadow>
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color={shade(0.0)} roughness={0.95} flatShading />
        </mesh>
      </G>
    );
  if (kind === "pine") {
    const tiers = 5;
    return (
      <G>
        <Cy rt={H * 0.015} rb={H * 0.03} h={H * 0.35} p={[0, H * 0.175, 0]} color="#4a3626" rough={1} seg={8} />
        {Array.from({ length: tiers }, (_, i) => {
          const f = i / tiers;
          return <Cn key={i} r0={H * (0.2 - f * 0.13)} h={H * 0.32} p={[0, H * (0.22 + f * 0.58), 0]} seg={9} color={shade(-0.03 * i)} rough={0.95} flat />;
        })}
      </G>
    );
  }
  if (kind === "palm") {
    const fronds = 10;
    return (
      <G>
        <mesh position={[H * 0.06, H * 0.45, 0]} rotation={[0, 0, -0.14]} castShadow>
          <cylinderGeometry args={[H * 0.018, H * 0.03, H * 0.9, 10]} />
          <meshStandardMaterial map={bark} color="#a58862" roughness={1} />
        </mesh>
        <G p={[H * 0.12, H * 0.9, 0]}>
          {Array.from({ length: fronds }, (_, i) => (
            <G key={i} r={[0, (i / fronds) * Math.PI * 2, 0]}>
              <mesh position={[H * 0.17, -H * 0.02, 0]} rotation={[0, 0, -1.2]} scale={[1, 1, 0.3]} castShadow>
                <coneGeometry args={[H * 0.045, H * 0.4, 4]} />
                <meshStandardMaterial color={i % 2 ? shade(0.03) : o.color} roughness={0.8} side={THREE.DoubleSide} />
              </mesh>
            </G>
          ))}
          <Sp r0={H * 0.03} p={[0, -H * 0.02, 0]} color="#5a4a32" />
        </G>
      </G>
    );
  }
  if (kind === "dead")
    return (
      <G>
        {(parts as { a: [number, number, number]; b: [number, number, number]; r: number }[]).map((s, i) => {
          const A = new THREE.Vector3(...s.a);
          const B = new THREE.Vector3(...s.b);
          const d = B.clone().sub(A);
          const m = A.clone().add(B).multiplyScalar(0.5);
          const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
          return (
            <mesh key={i} position={m} quaternion={q} castShadow>
              <cylinderGeometry args={[s.r * 0.65, s.r, d.length(), 6]} />
              <meshStandardMaterial map={bark} color="#6b5a4a" roughness={1} />
            </mesh>
          );
        })}
      </G>
    );
  const birch = kind === "birch";
  return (
    <G>
      <mesh position={[0, H * 0.35, 0]} castShadow>
        <cylinderGeometry args={[H * (birch ? 0.018 : 0.03), H * (birch ? 0.03 : 0.05), H * 0.7, 10]} />
        <meshStandardMaterial map={birch ? null : bark} color={birch ? "#e8e4da" : "#8a6f55"} roughness={1} />
      </mesh>
      {birch &&
        [0.1, 0.22, 0.3, 0.42, 0.5, 0.6].map((y, i) => <Bx key={i} size={[H * 0.03, H * 0.012, H * 0.03]} p={[0, H * y, 0]} r={[0, i, 0]} color="#222" cast={false} />)}
      {!birch && (
        <>
          <Cy r0={H * 0.012} h={H * 0.3} p={[H * 0.07, H * 0.6, 0]} r={[0, 0, -0.7]} color="#6a5340" rough={1} />
          <Cy r0={H * 0.012} h={H * 0.3} p={[-H * 0.07, H * 0.58, 0]} r={[0, 0, 0.7]} color="#6a5340" rough={1} />
        </>
      )}
      {(parts as { p: [number, number, number]; r: number; s: number }[]).map((b, i) => (
        <Blob key={i} p={b.p} r={b.r} color={shade((i % 3) * 0.03 - 0.02)} seed={b.s} />
      ))}
    </G>
  );
}

export function Bush({ o }: { o: SceneObj }) {
  const s = o.params.size as number;
  const r = useMemo(() => rng((o.params.seed as number) * 13), [o.params.seed]);
  const blobs = useMemo(() => Array.from({ length: 6 }, () => ({ p: [(r() - 0.5) * s * 0.9, s * (0.25 + r() * 0.3), (r() - 0.5) * s * 0.9] as [number, number, number], r: s * (0.28 + r() * 0.18), s: r() * 6 })), [r, s]);
  return (
    <G>
      {blobs.map((b, i) => (
        <Blob key={i} p={b.p} r={b.r} color={o.color} seed={b.s} />
      ))}
    </G>
  );
}

export function Rock({ o }: { o: SceneObj }) {
  const s = o.params.size as number;
  const tex = useTex("stone", 1, 1);
  const geo = useMemo(() => {
    const g = new THREE.IcosahedronGeometry(1, 3);
    const r = rng((o.params.seed as number) * 71);
    const ph = [r() * 9, r() * 9, r() * 9, r() * 9];
    const p = g.attributes.position;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const n = Math.sin(v.x * 2.1 + ph[0]) * Math.cos(v.y * 2.4 + ph[1]) * 0.22 + Math.sin(v.z * 3.1 + ph[2] + v.x) * 0.12 + Math.sin(v.x * 5 + v.y * 4 + ph[3]) * 0.05;
      v.multiplyScalar(1 + n);
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  }, [o.params.seed]);
  return (
    <mesh geometry={geo} position={[0, s * 0.35, 0]} scale={[s, s * 0.7, s * 0.85]} castShadow receiveShadow>
      <meshStandardMaterial map={tex} color={o.color} roughness={0.95} flatShading />
    </mesh>
  );
}

/* -------------------------------- Building ------------------------------- */
export function Building({ o }: { o: SceneObj }) {
  const p = o.params;
  const W = p.width as number;
  const D = p.depth as number;
  const F = Math.round(p.floors as number);
  const style = p.style as FacadeStyle;
  const fh = style === "industrial" ? 4.4 : style === "glass tower" ? 3.6 : 3.2;
  const H = F * fh + (style === "shopfront" ? 1 : 0);
  const night = useStore((s) => s.settings.sky && s.settings.sunEl < 6);
  const mats = useMemo(() => {
    const f = facadeTextures(style);
    const mk = (rx: number, ry: number) => {
      const m = f.map.clone();
      m.repeat.set(rx, ry);
      m.needsUpdate = true;
      const e = f.emit.clone();
      e.repeat.set(rx, ry);
      e.needsUpdate = true;
      return new THREE.MeshStandardMaterial({
        map: m,
        emissiveMap: e,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0,
        color: o.color,
        roughness: style === "glass tower" ? 0.18 : 0.85,
        metalness: style === "glass tower" ? 0.6 : 0,
      });
    };
    const bay = 12;
    const side = mk(D / bay, (F * fh) / bay);
    const front = mk(W / bay, (F * fh) / bay);
    const roof = new THREE.MeshStandardMaterial({ color: "#3a3d42", roughness: 0.95 });
    return [side, side, roof, roof, front, front];
  }, [style, W, D, F, fh, o.color]);
  useEffect(() => {
    mats.forEach((m, i) => {
      if (i < 2 || i > 3) (m as THREE.MeshStandardMaterial).emissiveIntensity = night ? 1.25 : 0;
    });
  }, [mats, night]);
  const ry = style === "shopfront" ? 1 : 0;
  return (
    <G>
      <mesh position={[0, (F * fh) / 2 + ry, 0]} material={mats} castShadow receiveShadow>
        <boxGeometry args={[W, F * fh, D]} />
      </mesh>
      {style === "shopfront" && (
        <G>
          <Bx size={[W, 1, D]} p={[0, 0.5, 0]} color="#2a2d33" rough={0.7} />
          <Bx size={[W - 1, 3.2, 0.1]} p={[0, 1.6, D / 2 + 0.01]} color="#bcd7e6" opacity={0.25} rough={0.05} metal={0.3} cast={false} />
          <Bx size={[W, 0.2, 1.4]} p={[0, 3.3, D / 2 + 0.7]} r={[0.2, 0, 0]} color="#b52a1e" rough={0.8} />
          <Bx size={[W - 3, 0.9, 0.08]} p={[0, 3.9, D / 2 + 0.05]} color="#f4f0e2" rough={0.6} />
        </G>
      )}
      <Bx size={[W + 0.4, 0.5, D + 0.4]} p={[0, H + 0.25, 0]} color="#53575e" rough={0.9} />
      {style === "glass tower" && <Cy r0={0.12} h={6} p={[W * 0.2, H + 3.2, 0]} color="#c5c9cf" metal={0.9} />}
      {(style === "apartment" || style === "brick") && (
        <G>
          <Bx size={[2.4, 1.2, 1.8]} p={[W * 0.25, H + 1.1, 0]} color="#8f949b" metal={0.4} />
          <Cy r0={1} h={1.8} p={[-W * 0.25, H + 1.4, 0]} s={[1, 1, 1]} color="#6a5a48" rough={0.9} />
        </G>
      )}
    </G>
  );
}

/* ----------------------------------- Roads ------------------------------- */
function Dashes({ len, x, w = 0.15, dash = 3, gap = 4.5, color = "#f4f4f2" }: { len: number; x: number; w?: number; dash?: number; gap?: number; color?: string }) {
  const n = Math.floor(len / (dash + gap));
  return (
    <>
      {Array.from({ length: n }, (_, i) => (
        <Pl key={i} w={w} h={dash} p={[x, 0.012, -len / 2 + (i + 0.5) * (len / n)]} r={[-PI2, 0, 0]} color={color} rough={0.7} recv />
      ))}
    </>
  );
}
function Zebra({ w, z = 0, x = 0, rot = 0 }: { w: number; z?: number; x?: number; rot?: number }) {
  const n = Math.floor(w / 0.9);
  return (
    <G p={[x, 0, z]} r={[0, rot, 0]}>
      {Array.from({ length: n }, (_, i) => (
        <Pl key={i} w={0.5} h={3} p={[-w / 2 + (i + 0.5) * (w / n), 0.013, 0]} r={[-PI2, 0, 0]} color="#f4f4f2" rough={0.7} recv />
      ))}
    </G>
  );
}

export function Road({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const L = p.length as number;
  const lanes = Math.round(p.lanes as number);
  const side = !!p.sidewalk;
  const asphalt = useTex("asphalt", 1, 1);
  const walk = useTex("tile", 1, 1);
  const LW = kind === "highway" ? 3.7 : 3.4;
  const asp = (w: number, l: number, pos: [number, number, number]) => {
    const t = asphalt.clone();
    t.repeat.set(w / 3, l / 3);
    t.needsUpdate = true;
    return (
      <mesh rotation={[-PI2, 0, 0]} position={pos} receiveShadow>
        <planeGeometry args={[w, l]} />
        <meshStandardMaterial map={t} color={o.color} roughness={0.92} />
      </mesh>
    );
  };
  const Walk = ({ x, z, w, l }: { x: number; z: number; w: number; l: number }) => {
    const t = walk.clone();
    t.repeat.set(w / 1.2, l / 1.2);
    t.needsUpdate = true;
    return (
      <G p={[x, 0, z]}>
        <mesh position={[0, 0.075, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 0.15, l]} />
          <meshStandardMaterial map={t} color="#cfcfcf" roughness={0.9} />
        </mesh>
      </G>
    );
  };
  if (kind === "intersection") {
    const rw = 2 * LW + 0.4;
    const arm = 14;
    const lot = arm - rw / 2;
    return (
      <G>
        {asp(rw, rw + arm * 2, [0, 0.005, 0])}
        {asp(rw + arm * 2, rw, [0, 0.006, 0])}
        {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Walk key={`${sx}${sz}`} x={sx * (rw / 2 + lot / 2 + 0.0)} z={sz * (rw / 2 + lot / 2)} w={lot} l={lot} />))}
        {[-1, 1].map((s) => (
          <G key={s}>
            <Zebra w={rw} z={s * (rw / 2 + 2.2)} />
            <Zebra w={rw} x={s * (rw / 2 + 2.2)} rot={PI2} />
            <Pl w={rw / 2} h={0.4} p={[(-s * rw) / 4, 0.013, s * (rw / 2 + 4.2)]} r={[-PI2, 0, 0]} color="#f4f4f2" recv />
            <Pl w={0.4} h={rw / 2} p={[s * (rw / 2 + 4.2), 0.013, (s * rw) / 4]} r={[-PI2, 0, 0]} color="#f4f4f2" recv />
          </G>
        ))}
        {[-1, 1].map((s) => (
          <G key={"c" + s}>
            <Pl w={0.12} h={arm - rw / 2 - 5} p={[-0.1, 0.012, s * (arm / 2 + rw / 4 + 3)]} r={[-PI2, 0, 0]} color="#e6b800" recv />
            <Pl w={0.12} h={arm - rw / 2 - 5} p={[0.1, 0.012, s * (arm / 2 + rw / 4 + 3)]} r={[-PI2, 0, 0]} color="#e6b800" recv />
            <Pl h={0.12} w={arm - rw / 2 - 5} p={[s * (arm / 2 + rw / 4 + 3), 0.012, -0.1]} r={[-PI2, 0, 0]} color="#e6b800" recv />
            <Pl h={0.12} w={arm - rw / 2 - 5} p={[s * (arm / 2 + rw / 4 + 3), 0.012, 0.1]} r={[-PI2, 0, 0]} color="#e6b800" recv />
          </G>
        ))}
      </G>
    );
  }
  if (kind === "crosswalk") return <Zebra w={L} />;
  const nl = kind === "alley" ? 1.6 : kind === "highway" ? lanes : lanes;
  const RW = kind === "alley" ? 5 : nl * LW;
  return (
    <G>
      {asp(RW, L, [0, 0.005, 0])}
      {kind !== "alley" && (
        <>
          <Pl w={0.14} h={L} p={[-RW / 2 + 0.3, 0.012, 0]} r={[-PI2, 0, 0]} color="#f4f4f2" recv />
          <Pl w={0.14} h={L} p={[RW / 2 - 0.3, 0.012, 0]} r={[-PI2, 0, 0]} color="#f4f4f2" recv />
          {nl % 2 === 0 ? (
            <>
              <Pl w={0.11} h={L} p={[-0.1, 0.012, 0]} r={[-PI2, 0, 0]} color="#e6b800" recv />
              <Pl w={0.11} h={L} p={[0.1, 0.012, 0]} r={[-PI2, 0, 0]} color="#e6b800" recv />
            </>
          ) : null}
          {Array.from({ length: Math.max(0, nl - 2) }, (_, i) => {
            const x = -RW / 2 + ((i + 1 + (nl % 2 === 0 && (i + 1) >= nl / 2 ? 1 : 0)) * RW) / nl;
            return nl % 2 === 0 && Math.abs(x) < 0.5 ? null : <Dashes key={i} len={L} x={x} />;
          })}
          {nl === 2 && null}
        </>
      )}
      {side && kind !== "highway" && (
        <>
          <Walk x={-RW / 2 - 1.5} z={0} w={3} l={L} />
          <Walk x={RW / 2 + 1.5} z={0} w={3} l={L} />
          <Bx size={[0.2, 0.18, L]} p={[-RW / 2 - 0.1, 0.09, 0]} color="#a7a9ad" rough={0.9} />
          <Bx size={[0.2, 0.18, L]} p={[RW / 2 + 0.1, 0.09, 0]} color="#a7a9ad" rough={0.9} />
        </>
      )}
      {kind === "highway" &&
        [-1, 1].map((s) => (
          <G key={s} p={[s * (RW / 2 + 0.6), 0, 0]}>
            <Bx size={[0.12, 0.3, L]} p={[0, 0.7, 0]} color="#b9bcc2" metal={0.8} rough={0.35} />
            {Array.from({ length: Math.floor(L / 4) + 1 }, (_, i) => (
              <Bx key={i} size={[0.1, 0.8, 0.1]} p={[0.1 * s, 0.4, -L / 2 + i * 4]} color="#8d9199" metal={0.7} />
            ))}
          </G>
        ))}
    </G>
  );
}

export function TrafficLight({ o }: { o: SceneObj }) {
  const period = o.params.period as number;
  const mats = [useRef<THREE.MeshStandardMaterial>(null), useRef<THREE.MeshStandardMaterial>(null), useRef<THREE.MeshStandardMaterial>(null)];
  useFrame((st) => {
    const t = useStore.getState().playing ? useStore.getState().time : st.clock.elapsedTime;
    const ph = (t % period) / period;
    const state = ph < 0.1 ? 1 : ph < 0.5 ? 2 : 0; // 0 red, 1 yellow, 2 green
    mats.forEach((m, i) => {
      if (m.current) m.current.emissiveIntensity = i === 0 ? (state === 0 ? 4 : 0.0) : i === 1 ? (state === 1 ? 4 : 0) : state === 2 ? 4 : 0;
    });
  });
  const cols = ["#ff2a1a", "#ffc21a", "#26ff6a"];
  return (
    <G>
      <Cy r0={0.07} h={4.2} p={[0, 2.1, 0]} color={o.color} metal={0.6} rough={0.45} />
      <Cy r0={0.05} h={3.2} p={[-1.6, 4.2, 0]} r={[0, 0, PI2]} color={o.color} metal={0.6} rough={0.45} />
      <G p={[-3.1, 4.05, 0]}>
        <Bx size={[0.34, 1.0, 0.3]} color="#111216" rough={0.6} />
        {cols.map((c, i) => (
          <mesh key={c} position={[0, 0.32 - i * 0.32, 0.16]}>
            <circleGeometry args={[0.11, 20]} />
            <meshStandardMaterial ref={mats[i]} color="#1a1a1a" emissive={c} emissiveIntensity={0} />
          </mesh>
        ))}
      </G>
      <G p={[0, 3.2, 0.12]}>
        <Bx size={[0.3, 0.9, 0.24]} color="#111216" />
        {cols.slice(0, 3).map((c, i) => (
          <mesh key={c} position={[0, 0.28 - i * 0.28, 0.125]}>
            <circleGeometry args={[0.09, 16]} />
            <meshStandardMaterial color="#1a1a1a" emissive={c} emissiveIntensity={i === 0 ? 0.5 : 0} />
          </mesh>
        ))}
      </G>
    </G>
  );
}

/* --------------------------- skyline / ground ---------------------------- */
export function Skyline({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const R = p.radius as number;
  const count = Math.round(p.count as number);
  const arc = ((p.arc as number) * Math.PI) / 180;
  const ref = useRef<THREE.InstancedMesh>(null);
  const night = useStore((s) => s.settings.sky && s.settings.sunEl < 6);
  const items = useMemo(() => {
    const r = rng((p.seed as number) * 131);
    return Array.from({ length: count }, (_, i) => {
      const a = -arc / 2 + (i / Math.max(1, count - 1)) * arc + (r() - 0.5) * 0.05;
      const rr = R * (0.92 + r() * 0.16);
      const w = kind === "city" ? 5 + r() * 12 : kind === "mountains" ? R * (0.18 + r() * 0.2) : 2 + r() * 3;
      const h = kind === "city" ? 12 + Math.pow(r(), 2.2) * 80 : kind === "mountains" ? R * (0.12 + r() * 0.22) : 6 + r() * 8;
      return { x: Math.sin(a) * rr, z: -Math.cos(a) * rr, w, h, d: kind === "city" ? 5 + r() * 10 : w, rot: -a, tone: r() };
    });
  }, [kind, R, count, arc, p.seed]);
  const base = useMemo(() => new THREE.Color(o.color), [o.color]);
  useEffect(() => {
    const m = ref.current;
    if (!m) return;
    const dummy = new THREE.Object3D();
    const col = new THREE.Color();
    items.forEach((it, i) => {
      dummy.position.set(it.x, kind === "mountains" ? it.h / 2 : it.h / 2, it.z);
      dummy.rotation.set(0, kind === "city" ? it.rot : it.rot + it.tone * 3, 0);
      dummy.scale.set(it.w, it.h, it.d);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      col.copy(base).offsetHSL(0, 0, (it.tone - 0.5) * 0.12);
      m.setColorAt(i, col);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.computeBoundingBox();
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [items, base, kind]);
  const fac = useMemo(() => facadeTextures("glass tower"), []);
  return (
    <instancedMesh key={kind + count} ref={ref} args={[undefined, undefined, count]}>
      {kind === "city" ? <boxGeometry args={[1, 1, 1]} /> : kind === "mountains" ? <coneGeometry args={[0.5, 1, 5]} /> : <coneGeometry args={[0.5, 1, 7]} />}
      <meshStandardMaterial
        roughness={1}
        flatShading
        map={kind === "city" ? fac.map : null}
        emissiveMap={kind === "city" ? fac.emit : null}
        emissive={kind === "city" ? "#ffffff" : "#000000"}
        emissiveIntensity={night ? 0.9 : 0}
        fog
      />
    </instancedMesh>
  );
}

export function Ground({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const size = o.params.size as number;
  const map = { grass: "grass", sand: "sand", water: "water", snow: "snow", dirt: "dirt", concrete: "concrete", asphalt: "asphalt", wood: "wood" }[kind] as any;
  const tex = useTex(map, size / 4, size / 4);
  useFrame((st) => {
    if (kind === "water") {
      tex.offset.x = st.clock.elapsedTime * 0.02;
      tex.offset.y = st.clock.elapsedTime * 0.012;
    }
  });
  return (
    <mesh rotation={[-PI2, 0, 0]} position={[0, 0.004, 0]} receiveShadow>
      <planeGeometry args={[size, size]} />
      <meshStandardMaterial map={tex} color={o.color} roughness={kind === "water" ? 0.08 : 0.95} metalness={kind === "water" ? 0.5 : 0} transparent={kind === "water"} opacity={kind === "water" ? 0.9 : 1} />
    </mesh>
  );
}

/* ------------------------------ street props ----------------------------- */
export function StreetProp({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const c = o.color;
  const sign = useMemo(
    () => (kind === "stop sign" ? makeTextTexture("STOP", "#fff", "#c4281c", 256, 256, "bold 90px Arial") : kind === "street sign" ? makeTextTexture("MAIN ST", "#fff", "#1f6a3a", 512, 128, "bold 70px Arial") : null),
    [kind]
  );
  const steel = { color: "#2a2d33", metal: 0.7, rough: 0.4 };
  switch (kind) {
    case "mailbox":
      return (
        <G>
          <Bx size={[0.4, 0.9, 0.4]} p={[0, 0.45, 0]} color="#2a2d33" metal={0.6} />
          <Cy r0={0.2} h={0.4} p={[0, 1.0, 0]} r={[PI2, 0, 0]} color={c} metal={0.4} rough={0.4} />
          <Bx size={[0.3, 0.04, 0.02]} p={[0, 0.7, 0.21]} color="#111" />
        </G>
      );
    case "park bench":
      return (
        <G>
          {[0.43, 0.5, 0.57].map((z, i) => (
            <Bx key={i} size={[1.6, 0.04, 0.1]} p={[0, 0.45, z - 0.5 + 0.2]} color={c} rough={0.85} />
          ))}
          {[0.62, 0.74, 0.86].map((y, i) => (
            <Bx key={i} size={[1.6, 0.1, 0.03]} p={[0, y, -0.18 - (y - 0.62) * 0.2]} r={[-0.2, 0, 0]} color={c} rough={0.85} />
          ))}
          {[-0.7, 0.7].map((x) => (
            <G key={x} p={[x, 0, 0]}>
              <Bx size={[0.05, 0.45, 0.45]} p={[0, 0.23, 0.03]} {...steel} />
              <Bx size={[0.05, 0.5, 0.05]} p={[0, 0.7, -0.22]} r={[-0.2, 0, 0]} {...steel} />
            </G>
          ))}
        </G>
      );
    case "trash bin":
      return (
        <G>
          <Cy rt={0.27} rb={0.22} h={0.85} p={[0, 0.425, 0]} color={c} metal={0.5} rough={0.5} />
          <Cy r0={0.285} h={0.06} p={[0, 0.88, 0]} color="#222" />
          {[0.2, 0.4, 0.6].map((y) => (
            <Cy key={y} r0={0.265} h={0.02} p={[0, y, 0]} color="#222" />
          ))}
        </G>
      );
    case "dumpster":
      return (
        <G>
          <Bx size={[1.8, 1.0, 1.1]} p={[0, 0.75, 0]} color={c} metal={0.3} rough={0.6} />
          <Bx size={[1.84, 0.06, 0.6]} p={[0, 1.28, -0.28]} r={[-0.18, 0, 0]} color="#1a1c1e" />
          <Bx size={[1.84, 0.06, 0.6]} p={[0, 1.28, 0.3]} r={[0.18, 0, 0]} color="#1a1c1e" />
          {[-0.7, 0.7].map((x) => (
            <Cy key={x} r0={0.1} h={0.06} p={[x, 0.1, 0.4]} r={[0, 0, PI2]} color="#111" />
          ))}
          <Bx size={[1.8, 0.08, 1.1]} p={[0, 0.25, 0]} color="#111" />
        </G>
      );
    case "bus stop":
      return (
        <G>
          <Bx size={[3.2, 0.1, 1.5]} p={[0, 2.5, 0]} color={c} metal={0.5} />
          {[-1.5, 1.5].map((x) => (
            <Bx key={x} size={[0.08, 2.5, 0.08]} p={[x, 1.25, -0.65]} {...steel} />
          ))}
          <Bx size={[3.0, 2.2, 0.04]} p={[0, 1.3, -0.7]} color="#bcd7e6" opacity={0.25} rough={0.05} cast={false} />
          <Bx size={[2.0, 0.06, 0.45]} p={[0, 0.5, -0.45]} color="#7a5a3b" />
          <Cy r0={0.04} h={3} p={[2.0, 1.5, 0.4]} {...steel} />
          <Bx size={[0.5, 0.5, 0.04]} p={[2.0, 3.0, 0.4]} color="#1d6fb8" />
        </G>
      );
    case "stop sign":
      return (
        <G>
          <Cy r0={0.03} h={2.4} p={[0, 1.2, 0]} {...steel} />
          <mesh position={[0, 2.2, 0.04]} rotation={[0, 0, Math.PI / 8]} castShadow>
            <cylinderGeometry args={[0.38, 0.38, 0.03, 8]} />
            <meshStandardMaterial color="#c4281c" />
          </mesh>
          <mesh position={[0, 2.2, 0.058]}>
            <planeGeometry args={[0.6, 0.6]} />
            <meshBasicMaterial map={sign} transparent alphaTest={0.5} />
          </mesh>
        </G>
      );
    case "street sign":
      return (
        <G>
          <Cy r0={0.04} h={3.2} p={[0, 1.6, 0]} {...steel} />
          {[0, 90].map((a, i) => (
            <G key={a} p={[0, 3.0 - i * 0.0, 0]} r={[0, (a * Math.PI) / 180, 0]}>
              <mesh position={[0.4, 0, 0.05]}>
                <boxGeometry args={[0.8, 0.2, 0.02]} />
                <meshStandardMaterial map={sign} />
              </mesh>
            </G>
          ))}
        </G>
      );
    case "phone booth":
      return (
        <G>
          <Bx size={[0.95, 0.1, 0.95]} p={[0, 0.05, 0]} color={c} />
          <Bx size={[1.05, 0.15, 1.05]} p={[0, 2.35, 0]} color={c} />
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} size={[0.06, 2.3, 0.06]} p={[sx * 0.46, 1.2, sz * 0.46]} color={c} rough={0.4} />))}
          {[[0, 0.48, 0], [0, -0.48, 0], [0.48, 0, PI2], [-0.48, 0, PI2]].map(([x, z, r], i) => (
            <Bx key={i} size={[0.86, 2.1, 0.01]} p={[r ? x : 0, 1.2, r ? 0 : z]} r={[0, r, 0]} color="#bcd7e6" opacity={0.25} rough={0.05} cast={false} />
          ))}
          <Bx size={[0.5, 0.18, 0.02]} p={[0, 2.35, 0.53]} color="#fff" emissive="#fff" ei={0.4} />
          <Bx size={[0.25, 0.4, 0.12]} p={[0, 1.3, -0.4]} color="#2a2d33" metal={0.7} />
        </G>
      );
    case "traffic cone":
      return (
        <G>
          <Bx size={[0.4, 0.03, 0.4]} p={[0, 0.015, 0]} color="#17181b" />
          <Cn r0={0.15} h={0.7} p={[0, 0.38, 0]} seg={20} color={c} rough={0.6} />
          <Cy rt={0.088} rb={0.1} h={0.1} p={[0, 0.4, 0]} seg={20} color="#f4f4f4" rough={0.5} />
        </G>
      );
    case "bollard":
      return (
        <G>
          <Cy r0={0.08} h={0.9} p={[0, 0.45, 0]} color={c} metal={0.3} rough={0.5} />
          <Cy r0={0.082} h={0.12} p={[0, 0.7, 0]} color="#111" />
          <Sp r0={0.08} p={[0, 0.9, 0]} color={c} metal={0.3} rough={0.5} />
        </G>
      );
    case "newsstand":
      return (
        <G>
          <Bx size={[1.8, 1.0, 1.0]} p={[0, 0.5, 0]} color={c} rough={0.6} />
          <Bx size={[1.8, 1.3, 0.1]} p={[0, 1.65, -0.45]} color={c} rough={0.6} />
          <Bx size={[2.1, 0.08, 1.4]} p={[0, 2.35, 0.0]} r={[0.08, 0, 0]} color="#c4281c" rough={0.7} />
          {Array.from({ length: 9 }, (_, i) => (
            <Bx key={i} size={[0.18, 0.25, 0.01]} p={[-0.8 + i * 0.2, 1.2, 0.3 + (i % 2) * 0.01]} r={[-0.5, 0, 0]} color={`hsl(${i * 43},60%,55%)`} cast={false} />
          ))}
        </G>
      );
    default:
      return (
        <G>
          <Cy r0={0.12} h={0.55} p={[0, 0.275, 0]} color={c} metal={0.3} rough={0.45} />
          <Cy r0={0.09} h={0.12} p={[0, 0.6, 0]} color={c} metal={0.3} rough={0.45} />
          <Sp r0={0.1} p={[0, 0.68, 0]} s={[1, 0.85, 1]} color={c} metal={0.3} rough={0.45} />
          <Cy r0={0.05} h={0.14} p={[0.14, 0.42, 0]} r={[0, 0, PI2]} color={c} />
          <Cy r0={0.05} h={0.14} p={[-0.14, 0.42, 0]} r={[0, 0, PI2]} color={c} />
          <Cy r0={0.14} h={0.04} p={[0, 0.02, 0]} color={c} />
        </G>
      );
  }
}

/* ------------------------------------ FX --------------------------------- */
export function Smoke({ o }: { o: SceneObj }) {
  const size = o.params.size as number;
  const n = Math.round(o.params.count as number);
  const speed = o.params.speed as number;
  const op = o.params.opacity as number;
  const sprites = useRef<(THREE.Sprite | null)[]>([]);
  const seeds = useMemo(() => {
    const r = rng(n * 7 + 3);
    return Array.from({ length: n }, () => ({ a: r() * 6.28, d: r(), off: r(), rot: r() * 6.28 }));
  }, [n]);
  const map = useMemo(() => softSprite(), []);
  useFrame((st) => {
    const t = st.clock.elapsedTime * speed * 0.25;
    sprites.current.forEach((s, i) => {
      if (!s) return;
      const sd = seeds[i];
      const ph = (t + sd.off) % 1;
      const rad = size * (0.15 + ph * 0.55) * sd.d;
      s.position.set(Math.cos(sd.a + ph) * rad, ph * size * 1.2, Math.sin(sd.a + ph) * rad);
      const sc = size * (0.35 + ph * 0.9);
      s.scale.set(sc, sc, 1);
      (s.material as THREE.SpriteMaterial).opacity = op * Math.sin(ph * Math.PI) ** 1.5;
      (s.material as THREE.SpriteMaterial).rotation = sd.rot + ph;
    });
  });
  return (
    <G>
      {seeds.map((_, i) => (
        <sprite
          key={i}
          ref={(s) => {
            sprites.current[i] = s;
          }}
          raycast={() => null}
        >
          <spriteMaterial map={map} color={o.color} transparent depthWrite={false} opacity={0} />
        </sprite>
      ))}
      <mesh visible={false}>
        <cylinderGeometry args={[size * 0.3, size * 0.3, size, 6]} />
      </mesh>
      <Bx size={[0.5, 0.35, 0.4]} p={[0, 0.175, 0]} color="#1f2126" rough={0.5} metal={0.4} />
      <Cy r0={0.05} h={0.12} p={[0, 0.4, 0.1]} r={[0.3, 0, 0]} color="#8a8f98" metal={0.8} />
    </G>
  );
}

export function Fire({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const s = o.params.size as number;
  const inten = o.params.intensity as number;
  const shadows = useStore((st) => st.settings.shadows) && !!o.params.shadows;
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  const embers = useRef<THREE.Points>(null);
  const emberGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(30 * 3), 3));
    return g;
  }, []);
  const stone = useTex("stone", 1, 1);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    flames.current.forEach((m, i) => {
      if (!m) return;
      const f = 1 + Math.sin(t * (9 + i * 3.1) + i) * 0.14 + Math.sin(t * (17 + i) + i * 2) * 0.08;
      m.scale.set((1 + Math.sin(t * 7 + i) * 0.08) * (1 - i * 0.18), f * (1 - i * 0.12), (1 + Math.cos(t * 8 + i) * 0.08) * (1 - i * 0.18));
      m.rotation.y = t * (1 + i);
    });
    if (light.current) light.current.intensity = inten * 14 * s * (0.85 + Math.sin(t * 13) * 0.08 + Math.sin(t * 29) * 0.07);
    const p = emberGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < 30; i++) {
      const ph = (t * 0.4 + i / 30) % 1;
      p.setXYZ(i, Math.sin(i * 12.3 + t) * 0.25 * ph * s, 0.3 * s + ph * 1.6 * s, Math.cos(i * 7.7 + t * 0.8) * 0.25 * ph * s);
    }
    p.needsUpdate = true;
  });
  const base = kind === "barrel fire" ? 0.9 : kind === "torch" ? 0.0 : 0.15;
  const fl = [
    { c: "#ff5a12", r: 0.28, h: 0.75 },
    { c: "#ff9a1e", r: 0.2, h: 0.62 },
    { c: "#ffe27a", r: 0.11, h: 0.45 },
  ];
  return (
    <G s={s}>
      {kind === "campfire" && (
        <>
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <Sp key={i} r0={0.1} p={[Math.cos(a) * 0.5, 0.06, Math.sin(a) * 0.5]} s={[1, 0.7, 1]} seg={6} color="#7a7c80" rough={1} />;
          })}
          {[0, 1, 2, 3].map((i) => (
            <Cy key={i} r0={0.05} h={0.8} p={[0, 0.16, 0]} r={[PI2 - 0.4, (i * Math.PI) / 2 + 0.3, 0]} color="#3b2a1c" rough={1} seg={8} />
          ))}
        </>
      )}
      {kind === "barrel fire" && (
        <>
          <Cy r0={0.29} h={0.88} p={[0, 0.44, 0]} color="#5a3a24" metal={0.6} rough={0.7} />
          <Cy r0={0.26} h={0.01} p={[0, 0.85, 0]} color="#ff5a12" emissive="#ff5a12" ei={1.5} />
          <mesh visible={false}>
            <boxGeometry />
            <meshBasicMaterial map={stone} />
          </mesh>
        </>
      )}
      {kind === "torch" && (
        <>
          <Cy rt={0.03} rb={0.025} h={0.8} p={[0, 0.4, 0]} color="#4a3626" rough={1} />
          <Cy rt={0.06} rb={0.03} h={0.15} p={[0, 0.85, 0]} color="#2a2420" rough={1} />
        </>
      )}
      <G p={[0, base + (kind === "torch" ? 0.9 : 0.1), 0]}>
        {fl.map((f, i) => (
          <mesh key={i} ref={(m) => { flames.current[i] = m; }} position={[0, f.h / 2, 0]} raycast={() => null}>
            <coneGeometry args={[f.r * (kind === "torch" ? 0.45 : 1), f.h * (kind === "torch" ? 0.7 : 1), 10, 1, true]} />
            <meshBasicMaterial color={f.c} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        ))}
        <points ref={embers} geometry={emberGeo} frustumCulled={false}>
          <pointsMaterial color="#ffb347" size={0.035} sizeAttenuation transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </points>
        <pointLight ref={light} position={[0, 0.5, 0]} color="#ff8a30" intensity={inten * 14 * s} decay={2} distance={22} castShadow={shadows} shadow-bias={-0.0008} shadow-mapSize-width={512} shadow-mapSize-height={512} />
      </G>
    </G>
  );
}

export function Precip({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const W = o.params.width as number;
  const H = o.params.height as number;
  const n = Math.round(o.params.density as number);
  const speed = o.params.speed as number;
  const seeds = useMemo(() => {
    const r = rng(n + 17);
    return Array.from({ length: n }, () => [(r() - 0.5) * W, r(), (r() - 0.5) * W, r()]);
  }, [n, W]);
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * (kind === "rain" ? 6 : 3)), 3));
    if (kind === "confetti") {
      const r = rng(n + 5);
      const cols = ["#ff4d6d", "#ffd166", "#06d6a0", "#4cc9f0", "#c77dff", "#ffffff", "#ff9f1c"];
      const ca = new Float32Array(n * 3);
      const c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        c.set(cols[Math.floor(r() * cols.length)]);
        ca[i * 3] = c.r;
        ca[i * 3 + 1] = c.g;
        ca[i * 3 + 2] = c.b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(ca, 3));
    }
    return g;
  }, [n, kind]);
  const map = useMemo(() => softSprite(), []);
  useFrame((st) => {
    const t = st.clock.elapsedTime * speed;
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < n; i++) {
      const [x, ph, z, v] = seeds[i];
      if (kind === "rain") {
        const y = H - (((ph + t * (1.1 + v * 0.3)) % 1) * H);
        a.setXYZ(i * 2, x, y, z);
        a.setXYZ(i * 2 + 1, x - 0.02, y + 0.5, z);
      } else if (kind === "embers") {
        const f = (ph + t * 0.07 * (0.5 + v)) % 1;
        a.setXYZ(i, x * (0.6 + f) + Math.sin(t * 2 + i) * 0.6, f * H, z * (0.6 + f) + Math.cos(t * 1.7 + i * 1.3) * 0.6);
      } else if (kind === "ash") {
        const y = H - (((ph + t * 0.09 * (0.6 + v * 0.8)) % 1) * H);
        a.setXYZ(i, x + Math.sin(t * 0.8 + i) * 0.9 + t * 0.0, y, z + Math.cos(t * 0.7 + i * 1.7) * 0.9);
      } else if (kind === "confetti") {
        const y = H - (((ph + t * 0.14 * (0.6 + v * 0.7)) % 1) * H);
        a.setXYZ(i, x + Math.sin(t * 3 + i * 2) * 0.35, y, z + Math.cos(t * 2.6 + i) * 0.35);
      } else {
        const y = H - (((ph + t * 0.12 * (0.6 + v * 0.6)) % 1) * H);
        a.setXYZ(i, x + Math.sin(t * 2 + i) * 0.25, y, z + Math.cos(t * 1.6 + i * 1.3) * 0.25);
      }
    }
    a.needsUpdate = true;
  });
  if (kind === "rain")
    return (
      <lineSegments geometry={geo} frustumCulled={false} raycast={() => null}>
        <lineBasicMaterial color={o.color} transparent opacity={0.45} depthWrite={false} />
      </lineSegments>
    );
  const additive = kind === "embers";
  return (
    <points geometry={geo} frustumCulled={false} raycast={() => null}>
      <pointsMaterial
        color={kind === "confetti" ? "#ffffff" : o.color}
        vertexColors={kind === "confetti"}
        size={kind === "ash" ? 0.16 : kind === "confetti" ? 0.075 : kind === "embers" ? 0.12 : 0.09}
        map={kind === "confetti" ? null : map}
        sizeAttenuation
        transparent
        depthWrite={false}
        alphaTest={0.02}
        blending={additive ? THREE.AdditiveBlending : THREE.NormalBlending}
        toneMapped={!additive}
      />
    </points>
  );
}
