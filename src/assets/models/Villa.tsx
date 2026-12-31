import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { Bx, Cn, Cy, G, Sp, Tr, noRaycast } from "../prims";
import { baseTexture, softSprite, type TexKind } from "../textures";
import { useStore } from "../../store";
import { getLive } from "../../scene/live";
import { Blossoms, PALETTES } from "./Wedding";
import { DEG, rng } from "../../utils/math";

const PI2 = Math.PI / 2;

/* ------------------------------ textured box ----------------------------- */
function useBoxMats(w: number, h: number, d: number, kind: TexKind, tile: number, color: string, rough = 0.9) {
  return useMemo(() => {
    const mk = (a: number, b: number) => {
      const t = baseTexture(kind).clone();
      t.repeat.set(Math.max(0.1, a / tile), Math.max(0.1, b / tile));
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, color, roughness: rough });
    };
    const side = mk(d, h);
    const front = mk(w, h);
    const top = mk(w, d);
    return [side, side, top, top, front, front];
  }, [w, h, d, kind, tile, color, rough]);
}
function TexBox({ size, p, kind = "plaster", tile = 2.4, color = "#ffffff" }: { size: [number, number, number]; p?: [number, number, number]; kind?: TexKind; tile?: number; color?: string }) {
  const mats = useBoxMats(size[0], size[1], size[2], kind, tile, color);
  return (
    <mesh position={p} material={mats} castShadow receiveShadow>
      <boxGeometry args={size} />
    </mesh>
  );
}

function louverTex() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#cfcfcf";
  g.fillRect(0, 0, 64, 128);
  for (let i = 0; i < 16; i++) {
    g.fillStyle = "rgba(0,0,0,0.38)";
    g.fillRect(0, i * 8 + 5, 64, 2);
    g.fillStyle = "rgba(255,255,255,0.35)";
    g.fillRect(0, i * 8 + 1, 64, 1.5);
  }
  g.strokeStyle = "rgba(0,0,0,0.4)";
  g.lineWidth = 3;
  g.strokeRect(1, 1, 62, 126);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let _louver: THREE.CanvasTexture | null = null;
const louver = () => (_louver ??= louverTex());

function archShape(w: number, h: number, ox = 0, oy = 0) {
  const s = new THREE.Shape();
  s.moveTo(ox - w / 2, oy);
  s.lineTo(ox - w / 2, oy + h - w / 2);
  s.absarc(ox, oy + h - w / 2, w / 2, Math.PI, 0, true);
  s.lineTo(ox + w / 2, oy);
  s.lineTo(ox - w / 2, oy);
  return s;
}

/* --------------------------------- windows ------------------------------- */
function VWindow({ w = 1.1, h = 1.8, arch = false, shutter = "#4b6b4a", lit = false, p, shutters = true }: { w?: number; h?: number; arch?: boolean; shutter?: string; lit?: boolean; p: [number, number, number]; shutters?: boolean }) {
  const glassGeo = useMemo(() => {
    if (!arch) return null;
    const g = new THREE.ExtrudeGeometry(archShape(w, h), { depth: 0.05, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -0.01);
    return g;
  }, [arch, w, h]);
  const frame = "#f2eee4";
  const lt = louver();
  return (
    <G p={p}>
      {glassGeo ? (
        <mesh geometry={glassGeo}>
          <meshStandardMaterial color="#141c24" metalness={0.7} roughness={0.08} emissive={lit ? "#ffcf7a" : "#000"} emissiveIntensity={lit ? 0.9 : 0} />
        </mesh>
      ) : (
        <Bx size={[w, h, 0.05]} p={[0, h / 2, 0.015]} color="#141c24" metal={0.7} rough={0.08} emissive={lit ? "#ffcf7a" : undefined} ei={0.9} cast={false} />
      )}
      <Bx size={[0.05, h, 0.07]} p={[-w / 2, h / 2, 0.04]} color={frame} rough={0.6} />
      <Bx size={[0.05, h, 0.07]} p={[w / 2, h / 2, 0.04]} color={frame} rough={0.6} />
      <Bx size={[w, 0.05, 0.07]} p={[0, 0.0, 0.04]} color={frame} rough={0.6} />
      {!arch && <Bx size={[w, 0.05, 0.07]} p={[0, h, 0.04]} color={frame} rough={0.6} />}
      <Bx size={[0.03, h, 0.05]} p={[0, h / 2, 0.05]} color={frame} rough={0.6} />
      <Bx size={[w, 0.03, 0.05]} p={[0, h * 0.55, 0.05]} color={frame} rough={0.6} />
      {arch && (
        <mesh position={[0, h - w / 2, 0.05]} scale={[1, 1, 1]}>
          <torusGeometry args={[w / 2, 0.03, 8, 24, Math.PI]} />
          <meshStandardMaterial color={frame} roughness={0.6} />
        </mesh>
      )}
      <Bx size={[w + 0.24, 0.07, 0.2]} p={[0, -0.04, 0.1]} color="#e3ddcf" rough={0.8} />
      {shutters &&
        [-1, 1].map((s) => (
          <mesh key={s} position={[s * (w / 2 + w * 0.26), h / 2, 0.05]} castShadow>
            <boxGeometry args={[w * 0.5, h, 0.04]} />
            <meshStandardMaterial map={lt} color={shutter} roughness={0.7} />
          </mesh>
        ))}
    </G>
  );
}

function VDoor({ p, w = 1.9, h = 3.0 }: { p: [number, number, number]; w?: number; h?: number }) {
  const arch = useMemo(() => {
    const s = archShape(w + 0.5, h + 0.25);
    s.holes.push(archShape(w, h));
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: false, curveSegments: 18 });
    return g;
  }, [w, h]);
  const leaf = useMemo(() => new THREE.ExtrudeGeometry(archShape(w / 2 - 0.02, h), { depth: 0.07, bevelEnabled: false, curveSegments: 12 }), [w, h]);
  return (
    <G p={p}>
      <mesh geometry={arch} position={[0, 0, -0.04]} castShadow>
        <meshStandardMaterial color="#e6dfcf" roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={leaf} position={[s * (w / 4 + 0.01), 0, -0.02]} castShadow>
          <meshStandardMaterial color="#4a2e1c" roughness={0.6} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <G key={s}>
          <Bx size={[w * 0.18, h * 0.3, 0.02]} p={[s * w * 0.25, h * 0.22, 0.06]} color="#5b3a24" rough={0.6} />
          <Bx size={[w * 0.18, h * 0.3, 0.02]} p={[s * w * 0.25, h * 0.6, 0.06]} color="#5b3a24" rough={0.6} />
          <Sp r0={0.04} p={[s * 0.12, h * 0.45, 0.1]} color="#c9a95a" metal={0.9} rough={0.25} />
        </G>
      ))}
      <Bx size={[w + 1.2, 0.15, 1.2]} p={[0, 0.075, 0.55]} color="#d8d2c4" rough={0.9} />
      <Bx size={[w + 0.7, 0.15, 0.8]} p={[0, 0.225, 0.4]} color="#d8d2c4" rough={0.9} />
      {[-1, 1].map((s) => (
        <G key={s} p={[s * (w / 2 + 0.55), 2.3, 0.1]}>
          <Bx size={[0.08, 0.3, 0.1]} p={[0, 0.2, -0.02]} color="#1c1d21" metal={0.6} />
          <Sp r0={0.1} p={[0, 0, 0.06]} s={[1, 1.4, 1]} color="#fff6d8" emissive="#ffd9a0" ei={1.3} cast={false} />
        </G>
      ))}
    </G>
  );
}

function Balustrade({ len, h = 0.95, p }: { len: number; h?: number; p: [number, number, number] }) {
  const n = Math.floor(len / 0.17);
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < n; i++) {
      d.position.set(-len / 2 + (i + 0.5) * (len / n), h / 2 - 0.05, 0);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [n, len, h]);
  return (
    <G p={p}>
      <instancedMesh key={n} ref={ref} args={[undefined, undefined, n]} castShadow frustumCulled={false}>
        <cylinderGeometry args={[0.03, 0.04, h - 0.18, 8]} />
        <meshStandardMaterial color="#e9e3d4" roughness={0.8} />
      </instancedMesh>
      <Bx size={[len + 0.1, 0.1, 0.18]} p={[0, h - 0.04, 0]} color="#e0dac9" rough={0.8} />
      <Bx size={[len + 0.06, 0.1, 0.16]} p={[0, -0.04, 0]} color="#e0dac9" rough={0.8} />
    </G>
  );
}

function HipRoof({ W, D, h, o, color }: { W: number; D: number; h: number; o: number; color: string }) {
  const tex = useMemo(() => {
    const t = baseTexture("rooftile").clone();
    t.needsUpdate = true;
    return t;
  }, []);
  const geo = useMemo(() => {
    const hw = W / 2 + o;
    const hd = D / 2 + o;
    const rl = Math.max(0.4, (W - D) / 2);
    const A = [-hw, 0, hd];
    const B = [hw, 0, hd];
    const C = [hw, 0, -hd];
    const Dd = [-hw, 0, -hd];
    const R1 = [-rl, h, 0];
    const R2 = [rl, h, 0];
    const pos: number[] = [];
    const uv: number[] = [];
    const tile = 2.0;
    const tri = (a: number[], b: number[], c: number[]) => {
      pos.push(...a, ...b, ...c);
      const n = new THREE.Vector3().crossVectors(new THREE.Vector3(...b).sub(new THREE.Vector3(...a)), new THREE.Vector3(...c).sub(new THREE.Vector3(...a))).normalize();
      const alongX = Math.abs(n.z) > Math.abs(n.x);
      for (const v of [a, b, c]) uv.push((alongX ? v[0] : v[2]) / tile, (v[1] * 1.5) / tile);
    };
    tri(A, B, R2);
    tri(A, R2, R1);
    tri(C, Dd, R1);
    tri(C, R1, R2);
    tri(Dd, A, R1);
    tri(B, C, R2);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return { g, rl };
  }, [W, D, h, o]);
  return (
    <G>
      <mesh geometry={geo.g} castShadow receiveShadow>
        <meshStandardMaterial map={tex} color={color} roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <Cy r0={0.12} h={geo.rl * 2} p={[0, h + 0.02, 0]} r={[0, 0, PI2]} color="#8a3b1f" rough={0.85} seg={8} />
      <Bx size={[W + o * 2, 0.18, D + o * 2]} p={[0, -0.09, 0]} color="#e6dfcf" rough={0.9} />
    </G>
  );
}

/* ------------------------------------ Villa ------------------------------- */
export function Villa({ o }: { o: SceneObj }) {
  const p = o.params;
  const style = p.style as string;
  const W = p.width as number;
  const D = p.depth as number;
  const floors = Math.round(p.floors as number);
  const FH = style === "modern" ? 3.5 : 3.3;
  const Ht = FH * floors;
  const night = useStore((s) => s.settings.sky && s.settings.sunEl < 6);
  const roofC = (p.roofColor as string) ?? "#ffffff";
  const shutterC = (p.shutters as string) ?? "#4b6b4a";
  const kind: TexKind = style === "tuscan" ? "stone" : "plaster";
  const nF = Math.max(3, Math.floor(W / 3.6));
  const xs = Array.from({ length: nF }, (_, i) => -W / 2 + ((i + 0.5) * W) / nF);
  const mid = Math.floor(nF / 2);
  const r = useMemo(() => rng(Math.round(W * 7 + D * 3)), [W, D]);
  const litFlags = useMemo(() => Array.from({ length: 80 }, () => r() > 0.45), [r]);
  const wing = !!p.wing;
  const WW = W * 0.42;
  const WD = D * 0.72;
  const WH = FH * Math.max(1, floors - 1);
  const loggia = !!p.loggia && style !== "modern";
  const archesGeo = useMemo(() => {
    const bays = 5;
    const bw = 2.3;
    const pier = 0.55;
    const total = bays * bw + (bays + 1) * pier;
    const s = new THREE.Shape();
    const ah = 2.9;
    s.moveTo(0, 0);
    for (let i = 0; i < bays; i++) {
      const x0 = pier + i * (bw + pier);
      s.lineTo(x0, 0);
      s.lineTo(x0, ah - bw / 2);
      s.absarc(x0 + bw / 2, ah - bw / 2, bw / 2, Math.PI, 0, true);
      s.lineTo(x0 + bw, 0);
    }
    s.lineTo(total, 0);
    s.lineTo(total, FH);
    s.lineTo(0, FH);
    s.lineTo(0, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.5, bevelEnabled: false, curveSegments: 14 });
    g.translate(-total / 2, 0, 0);
    return { g, total };
  }, [FH]);
  return (
    <G>
      {/* plinth + terrace */}
      <TexBox size={[W + 1.6, 0.3, D + 1.6]} p={[0, 0.15, 0]} kind="pebble" tile={2} color="#d9d2c0" />
      {style === "modern" ? (
        <>
          <TexBox size={[W, FH, D]} p={[0, 0.3 + FH / 2, 0]} kind="concrete" tile={3} color="#f2f0ea" />
          <TexBox size={[W * 0.82, FH * (floors - 1), D * 0.86]} p={[-W * 0.04, 0.3 + FH + (FH * (floors - 1)) / 2, -D * 0.02]} kind="plaster" tile={3} color="#ffffff" />
          {/* glass walls */}
          <Bx size={[W * 0.7, FH * 0.8, 0.06]} p={[-W * 0.05, 0.3 + FH * 0.45, D / 2 + 0.03]} color="#9fc2d6" opacity={0.3} rough={0.04} metal={0.4} cast={false} />
          {Array.from({ length: Math.round(W * 0.7) }, (_, i) => (
            <Bx key={i} size={[0.05, FH * 0.8, 0.09]} p={[-W * 0.05 - (W * 0.7) / 2 + i * ((W * 0.7) / Math.round(W * 0.7)), 0.3 + FH * 0.45, D / 2 + 0.05]} color="#16181c" metal={0.7} rough={0.3} />
          ))}
          <Bx size={[W * 0.92, 0.35, D + 1.8]} p={[W * 0.0, 0.3 + FH + 0.18 + (floors > 1 ? 0 : 0), 0.4]} color="#f6f4ee" rough={0.8} />
          {floors > 1 && (
            <>
              <Bx size={[W * 0.62, FH * 0.75, 0.06]} p={[-W * 0.04, 0.3 + FH + 0.5 + FH * 0.38, D * 0.43 + 0.03]} color="#9fc2d6" opacity={0.3} rough={0.04} metal={0.4} cast={false} />
              <Bx size={[W * 0.86, 0.35, D * 0.9 + 1.4]} p={[-W * 0.04, 0.3 + FH * floors + 0.18, -D * 0.02 + 0.4]} color="#f6f4ee" rough={0.8} />
              <Bx size={[W * 0.5, 0.05, 1.8]} p={[-W * 0.1, 0.3 + FH + 0.4, D * 0.43 + 1.0]} color="#9fc2d6" opacity={0.28} rough={0.04} cast={false} />
              <Bx size={[W * 0.5, 0.9, 0.03]} p={[-W * 0.1, 0.3 + FH + 0.9, D * 0.43 + 1.85]} color="#bcd7e6" opacity={0.25} rough={0.04} cast={false} />
            </>
          )}
        </>
      ) : (
        <>
          <TexBox size={[W, Ht, D]} p={[0, 0.3 + Ht / 2, 0]} kind={kind} tile={style === "tuscan" ? 2.6 : 2.4} color={o.color} />
          {/* corner quoins + string course */}
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} size={[0.5, Ht, 0.5]} p={[(sx * W) / 2, 0.3 + Ht / 2, (sz * D) / 2]} color="#e6dfcf" rough={0.9} />))}
          {floors > 1 && <Bx size={[W + 0.2, 0.22, D + 0.2]} p={[0, 0.3 + FH, 0]} color="#e6dfcf" rough={0.9} cast={false} />}
          <Bx size={[W + 0.1, 0.25, D + 0.1]} p={[0, 0.3 + 0.12, 0]} color="#d6cfbf" rough={0.95} cast={false} />
        </>
      )}

      {style !== "modern" && (
        <>
          {/* front & back windows */}
          {[0, 1].map((side) =>
            Array.from({ length: floors }, (_, f) =>
              xs.map((x, i) => {
                const z = side === 0 ? D / 2 : -D / 2;
                const isMid = i === mid;
                if (side === 0 && f === 0 && isMid) return null;
                if (side === 0 && f === 0 && loggia && Math.abs(i - mid) <= 2) return null;
                return (
                  <G key={`${side}${f}${i}`} p={[x, 0, z]} r={[0, side === 0 ? 0 : Math.PI, 0]}>
                    <VWindow
                      p={[0, 0.3 + f * FH + 0.75, 0]}
                      w={1.15}
                      h={f === floors - 1 && floors > 1 && isMid && side === 0 ? 2.4 : 1.85}
                      arch={style === "mediterranean" ? true : f === 0}
                      shutter={shutterC}
                      lit={night && litFlags[(side * 40 + f * 10 + i) % 80]}
                    />
                  </G>
                );
              })
            )
          )}
          {/* side windows */}
          {[-1, 1].map((sx) =>
            Array.from({ length: floors }, (_, f) =>
              [0, 1].map((k) => (
                <G key={`${sx}${f}${k}`} p={[(sx * W) / 2, 0, k ? D * 0.25 : -D * 0.25]} r={[0, sx * PI2, 0]}>
                  <VWindow p={[0, 0.3 + f * FH + 0.75, 0]} w={1.1} h={1.8} arch={style === "mediterranean"} shutter={shutterC} lit={night && litFlags[(f * 7 + k * 3 + (sx > 0 ? 1 : 0) + 20) % 80]} />
                </G>
              ))
            )
          )}
          {/* main door or loggia */}
          {!loggia && <VDoor p={[xs[mid], 0.3, D / 2]} />}
          {loggia && (
            <G p={[xs[mid] - 0.0, 0.3, D / 2]}>
              <mesh geometry={archesGeo.g} position={[0, 0, 1.6]} castShadow receiveShadow>
                <meshStandardMaterial color="#efe6d2" roughness={0.9} />
              </mesh>
              <Bx size={[archesGeo.total + 0.6, 0.2, 3.4]} p={[0, 0.0, 1.55]} color="#d8d2c4" rough={0.9} />
              <Bx size={[archesGeo.total + 0.5, 0.25, 3.4]} p={[0, FH + 0.12, 1.55]} color="#e6dfcf" rough={0.9} />
              <Bx size={[archesGeo.total - 0.4, 0.04, 3.1]} p={[0, FH + 0.27, 1.5]} color="#c9bea6" rough={0.95} cast={false} />
              <Balustrade len={archesGeo.total} p={[0, FH + 0.3, 3.05]} />
              <VDoor p={[0, 0, 0.0]} />
              {[-1, 1].map((sx) => (
                <Balustrade key={sx} len={2.6} p={[sx * (archesGeo.total / 2 - 0.12), FH + 0.3, 1.7]} />
              ))}
              {/* inside vault ceiling shadow */}
              <Bx size={[archesGeo.total - 1.2, 0.1, 2.6]} p={[0, FH - 0.1, 1.5]} color="#cfc4ac" rough={1} cast={false} />
            </G>
          )}
          {/* balcony over entrance */}
          {!loggia && floors > 1 && (
            <G p={[xs[mid], 0.3 + FH, D / 2]}>
              <Bx size={[3.6, 0.2, 1.4]} p={[0, 0, 0.7]} color="#e6dfcf" rough={0.9} />
              <Balustrade len={3.6} p={[0, 0.1, 1.38]} />
              {[-1, 1].map((s) => (
                <Balustrade key={s} len={1.3} p={[s * 1.75, 0.1, 0.7]} />
              ))}
              {[-1, 1].map((s) => (
                <Bx key={s} size={[0.25, 0.3, 0.9]} p={[s * 1.4, -0.28, 0.5]} color="#d6cfbf" rough={0.9} />
              ))}
            </G>
          )}
        </>
      )}

      {/* roof */}
      {style === "modern" ? (
        <G p={[0, 0.3 + Ht + 0.36, 0.4]}>
          <Bx size={[W * 0.9, 0.12, D * 0.88]} p={[-W * 0.04, 0.05, 0]} color="#2a2c31" rough={0.7} />
          {Array.from({ length: 6 }, (_, i) => (
            <Bx key={i} size={[1.6, 0.04, 2.2]} p={[-W * 0.3 + i * 1.8, 0.35, -D * 0.1]} r={[-0.5, 0, 0]} color="#16233a" metal={0.7} rough={0.15} />
          ))}
        </G>
      ) : (
        <G p={[0, 0.3 + Ht, 0]}>
          <HipRoof W={W} D={D} h={style === "tuscan" ? 2.3 : 3.3} o={0.9} color={roofC} />
          {[-0.28, 0.3].map((f) => (
            <G key={f} p={[W * f, 2.6, D * 0.12]}>
              <Bx size={[0.9, 2.2, 0.9]} color="#d6cfbf" rough={0.95} />
              <Bx size={[1.1, 0.16, 1.1]} p={[0, 1.15, 0]} color="#b5a98c" rough={0.9} />
              <Bx size={[0.55, 0.1, 0.55]} p={[0, 1.3, 0]} color="#2a2420" />
            </G>
          ))}
        </G>
      )}

      {/* tower for tuscan, wing for mediterranean */}
      {style === "tuscan" && (
        <G p={[W / 2 - 1.8, 0.3, D / 2 - 1.8]}>
          <TexBox size={[3.4, Ht + 3.2, 3.4]} p={[0, (Ht + 3.2) / 2, 0]} kind="stone" tile={2.6} color={o.color} />
          <mesh position={[0, Ht + 3.2 + 1.4, 0]} castShadow>
            <coneGeometry args={[2.6, 2.8, 4]} />
            <meshStandardMaterial color="#9a4a2a" roughness={0.9} />
          </mesh>
          <mesh position={[0, Ht + 3.2 + 1.4, 0]} rotation={[0, Math.PI / 4, 0]}>
            <coneGeometry args={[2.6, 2.8, 4]} />
            <meshStandardMaterial color="#9a4a2a" roughness={0.9} />
          </mesh>
          {[0, 1, 2, 3].map((i) => (
            <G key={i} r={[0, (i * Math.PI) / 2, 0]}>
              <VWindow p={[0, Ht + 0.6, 1.7]} w={0.9} h={1.6} arch shutters={false} />
            </G>
          ))}
        </G>
      )}
      {wing && style !== "modern" && (
        <G p={[W / 2 + WW / 2 - 0.3, 0, -D / 2 + WD / 2 - 0.0]}>
          <TexBox size={[WW, WH, WD]} p={[0, 0.3 + WH / 2, 0]} kind={kind} tile={2.4} color={o.color} />
          <G p={[0, 0.3 + WH, 0]}>
            <HipRoof W={WW} D={WD} h={2.6} o={0.8} color={roofC} />
          </G>
          {[-1, 0, 1].map((k) => (
            <G key={k} p={[k * (WW / 3.2), 0, WD / 2]}>
              <VWindow p={[0, 0.3 + 0.75, 0]} w={1.1} h={1.85} arch shutter={shutterC} />
              {floors > 2 && <VWindow p={[0, 0.3 + FH + 0.75, 0]} w={1.1} h={1.85} arch shutter={shutterC} />}
            </G>
          ))}
        </G>
      )}
    </G>
  );
}

/* ------------------------------------ Pool -------------------------------- */
function causticTex() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 256);
  const r = rng(3);
  g.strokeStyle = "rgba(190,255,255,0.55)";
  for (let i = 0; i < 70; i++) {
    g.lineWidth = 0.8 + r() * 1.6;
    g.beginPath();
    const x = r() * 256;
    const y = r() * 256;
    g.moveTo(x, y);
    g.bezierCurveTo(x + (r() - 0.5) * 90, y + (r() - 0.5) * 90, x + (r() - 0.5) * 90, y + (r() - 0.5) * 90, x + (r() - 0.5) * 70, y + (r() - 0.5) * 70);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
let _caustic: THREE.CanvasTexture | null = null;

export function Pool({ o }: { o: SceneObj }) {
  const p = o.params;
  const kind = p.kind as string;
  const W = p.width as number;
  const L = p.length as number;
  const deck = p.deck as number;
  const lit = !!p.light;
  const night = useStore((s) => s.settings.sky && s.settings.sunEl < 6);
  const shape = useMemo(() => {
    const s = new THREE.Shape();
    if (kind === "lagoon") {
      const a = W / 2;
      const b = L / 2;
      s.moveTo(-a, -b * 0.3);
      s.bezierCurveTo(-a, -b, -a * 0.2, -b * 1.05, a * 0.1, -b * 0.8);
      s.bezierCurveTo(a * 0.6, -b * 0.55, a, -b * 0.7, a, -b * 0.1);
      s.bezierCurveTo(a, b * 0.6, a * 0.4, b * 0.4, a * 0.2, b * 0.75);
      s.bezierCurveTo(a * 0.05, b * 1.05, -a, b * 1.0, -a, b * 0.3);
      s.bezierCurveTo(-a * 1.05, b * 0.1, -a * 1.05, -b * 0.1, -a, -b * 0.3);
    } else {
      const r = 0.3;
      s.moveTo(-W / 2 + r, -L / 2);
      s.lineTo(W / 2 - r, -L / 2);
      s.quadraticCurveTo(W / 2, -L / 2, W / 2, -L / 2 + r);
      s.lineTo(W / 2, L / 2 - r);
      s.quadraticCurveTo(W / 2, L / 2, W / 2 - r, L / 2);
      s.lineTo(-W / 2 + r, L / 2);
      s.quadraticCurveTo(-W / 2, L / 2, -W / 2, L / 2 - r);
      s.lineTo(-W / 2, -L / 2 + r);
      s.quadraticCurveTo(-W / 2, -L / 2, -W / 2 + r, -L / 2);
    }
    return s;
  }, [kind, W, L]);
  const { deckGeo, waterGeo, copingGeo } = useMemo(() => {
    const outer = new THREE.Shape();
    const hw = W / 2 + deck;
    const hl = L / 2 + deck;
    outer.moveTo(-hw, -hl);
    outer.lineTo(hw, -hl);
    outer.lineTo(hw, hl);
    outer.lineTo(-hw, hl);
    outer.lineTo(-hw, -hl);
    outer.holes.push(new THREE.Path(shape.getPoints(32).reverse()));
    const d = new THREE.ExtrudeGeometry(outer, { depth: 0.12, bevelEnabled: false });
    d.rotateX(PI2);
    d.translate(0, 0.12, 0);
    const w = new THREE.ShapeGeometry(shape, 24);
    w.rotateX(-PI2);
    const pts = shape.getPoints(48);
    const rim = new THREE.Shape(pts);
    const hole = new THREE.Path(pts.map((q) => new THREE.Vector2(q.x * 1.0, q.y * 1.0)).reverse());
    const inner = new THREE.Shape(pts.map((q) => new THREE.Vector2(q.x * (1 + 0.5 / W), q.y * (1 + 0.5 / L))));
    inner.holes.push(hole);
    const cg = new THREE.ExtrudeGeometry(inner, { depth: 0.07, bevelEnabled: false });
    cg.rotateX(PI2);
    cg.translate(0, 0.19, 0);
    void rim;
    return { deckGeo: d, waterGeo: w, copingGeo: cg };
  }, [shape, W, L, deck]);
  const cau = (_caustic ??= causticTex());
  const cmap = useMemo(() => {
    const t = cau.clone();
    t.repeat.set(Math.max(1, W / 3), Math.max(1, L / 3));
    t.needsUpdate = true;
    return t;
  }, [cau, W, L]);
  const bottom = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d")!;
    const gr = g.createRadialGradient(64, 64, 8, 64, 64, 90);
    gr.addColorStop(0, "#0a6f9a");
    gr.addColorStop(1, "#21b8c9");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const bottomGeo = useMemo(() => {
    const g = new THREE.ShapeGeometry(shape, 24);
    g.rotateX(-PI2);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) / W + 0.5), (pos.getZ(i) / L + 0.5));
    return g;
  }, [shape, W, L]);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    cmap.offset.set(t * 0.02, t * 0.014);
  });
  const stone = useMemo(() => {
    const t = baseTexture("tile").clone();
    t.repeat.set((W + deck * 2) / 1.2, (L + deck * 2) / 1.2);
    t.needsUpdate = true;
    return t;
  }, [W, L, deck]);
  return (
    <G>
      <mesh geometry={deckGeo} receiveShadow castShadow>
        <meshStandardMaterial map={stone} color={o.color} roughness={0.85} />
      </mesh>
      <mesh geometry={copingGeo} castShadow receiveShadow>
        <meshStandardMaterial color="#f1ede2" roughness={0.6} />
      </mesh>
      <mesh geometry={bottomGeo} position={[0, 0.03, 0]} receiveShadow>
        <meshStandardMaterial map={bottom} roughness={0.5} />
      </mesh>
      <mesh geometry={waterGeo} position={[0, 0.075, 0]} raycast={noRaycast}>
        <meshStandardMaterial map={cmap} color="#5fd4e0" emissive={lit && night ? "#27c8e8" : "#0a5870"} emissiveMap={cmap} emissiveIntensity={lit && night ? 1.1 : 0.12} transparent opacity={0.68} roughness={0.04} metalness={0.1} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <Bx key={i} size={[1.6 - i * 0.3, 0.04, 0.35]} p={[W / 2 - 0.9 + i * 0.15, 0.045 + i * 0.01, -L / 2 + 0.2 + i * 0.35]} color="#bfe9ef" rough={0.5} cast={false} />
      ))}
      {[-1, 1].map((s) => (
        <G key={s} p={[s * (W / 2 - 0.25), 0.2, L / 2 - 0.1]}>
          <Tr R={0.12} r0={0.015} p={[0, 0.3, 0]} color="#c9ccd1" metal={0.9} rough={0.2} />
          <Cy r0={0.015} h={0.5} p={[0.0, 0.15, 0]} color="#c9ccd1" metal={0.9} rough={0.2} />
        </G>
      ))}
      {lit && <pointLight position={[0, 0.2, 0]} color="#3fd8f0" intensity={night ? Math.sqrt(W * L) * 90 : 0} distance={12} decay={2} />}
    </G>
  );
}

/* ---------------------------------- Fountain ------------------------------ */
export function Fountain({ o }: { o: SceneObj }) {
  const tiers = Math.round(o.params.tiers as number);
  const spray = o.params.spray as number;
  const S = o.params.size as number;
  const ND = 160;
  const geo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(ND * 3), 3));
    return g;
  }, []);
  const seeds = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: ND }, () => ({ a: r() * 6.28, v: 0.6 + r() * 0.5, off: r(), lat: 0.2 + r() * 0.8 }));
  }, []);
  const map = useMemo(() => softSprite(), []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const a = geo.attributes.position as THREE.BufferAttribute;
    const g = 9.8;
    for (let i = 0; i < ND; i++) {
      const sd = seeds[i];
      const v = Math.sqrt(2 * g * spray * sd.v);
      const T = (2 * v) / g;
      const tt = (t * 0.9 + sd.off * T) % T;
      const lat = sd.lat * 0.9;
      a.setXYZ(i, Math.cos(sd.a) * lat * tt, tiers * 0.9 * S + Math.max(0, v * tt - 0.5 * g * tt * tt), Math.sin(sd.a) * lat * tt);
    }
    a.needsUpdate = true;
  });
  const stone = o.color;
  return (
    <G s={S}>
      <Cy rt={1.9} rb={2.1} h={0.55} p={[0, 0.27, 0]} seg={36} color={stone} rough={0.9} />
      <Cy r0={1.75} h={0.06} p={[0, 0.5, 0]} seg={36} color="#6fcfdc" opacity={0.7} rough={0.04} />
      {Array.from({ length: tiers }, (_, i) => {
        const r = 1.1 - i * 0.4;
        const y = 0.6 + i * 0.9;
        return (
          <G key={i} p={[0, y, 0]}>
            <Cy r0={0.16} h={0.8} p={[0, 0.25, 0]} seg={14} color={stone} rough={0.9} />
            <Cy rt={r} rb={r * 0.55} h={0.2} p={[0, 0.7, 0]} seg={32} color={stone} rough={0.9} />
            <Cy r0={r * 0.92} h={0.03} p={[0, 0.8, 0]} seg={32} color="#6fcfdc" opacity={0.7} rough={0.04} />
          </G>
        );
      })}
      <Sp r0={0.14} p={[0, 0.6 + tiers * 0.9 + 0.5, 0]} color={stone} rough={0.9} />
      <points geometry={geo} frustumCulled={false} raycast={noRaycast}>
        <pointsMaterial color="#dff6ff" size={0.09} map={map} sizeAttenuation transparent opacity={0.85} depthWrite={false} blending={THREE.AdditiveBlending} />
      </points>
    </G>
  );
}

/* ------------------------------ hedges / topiary --------------------------- */
export function Hedge({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const L = o.params.length as number;
  const H = o.params.height as number;
  const pal = PALETTES[o.params.palette as string] ?? PALETTES.mixed;
  const greens = useMemo(() => {
    const c = new THREE.Color(o.color);
    return [0, 0.04, -0.04, 0.02].map((d) => "#" + c.clone().offsetHSL(0, 0, d).getHexString());
  }, [o.color]);
  const r = useMemo(() => rng(Math.round(L * 10 + H * 7)), [L, H]);
  const pts = useMemo(() => {
    if (kind !== "hedge") return [];
    const out: [number, number, number][] = [];
    const n = Math.round(L * H * 24);
    for (let i = 0; i < n; i++) {
      const face = r();
      const x = (r() - 0.5) * L;
      if (face < 0.4) out.push([x, H - 0.05 + r() * 0.12, (r() - 0.5) * 0.7]);
      else out.push([x, r() * H, (face < 0.7 ? 1 : -1) * (0.32 + r() * 0.06)]);
    }
    return out;
  }, [kind, L, H, r]);
  const flowers = useMemo(() => {
    if (kind !== "flower bed") return [];
    const out: [number, number, number][] = [];
    const n = Math.round(L * 55);
    for (let i = 0; i < n; i++) out.push([(r() - 0.5) * L, 0.28 + r() * 0.22, (r() - 0.5) * 0.9]);
    return out;
  }, [kind, L, r]);
  switch (kind) {
    case "topiary ball":
      return (
        <G>
          <Cy rt={0.38} rb={0.28} h={0.5} p={[0, 0.25, 0]} color="#b3623a" rough={0.9} />
          <Cy r0={0.04} h={0.5} p={[0, 0.75, 0]} color="#5a4130" rough={1} />
          <mesh position={[0, 1.35, 0]} castShadow>
            <icosahedronGeometry args={[0.62, 2]} />
            <meshStandardMaterial color={o.color} roughness={0.95} flatShading />
          </mesh>
        </G>
      );
    case "topiary spiral":
      return (
        <G>
          <Cy rt={0.38} rb={0.28} h={0.5} p={[0, 0.25, 0]} color="#b3623a" rough={0.9} />
          {Array.from({ length: 5 }, (_, i) => (
            <mesh key={i} position={[0, 0.7 + i * 0.4, 0]} rotation={[0, i * 0.7, 0]} castShadow>
              <coneGeometry args={[0.55 - i * 0.09, 0.55, 12]} />
              <meshStandardMaterial color={greens[i % 4]} roughness={0.95} flatShading />
            </mesh>
          ))}
        </G>
      );
    case "flower bed":
      return (
        <G>
          <Bx size={[L, 0.3, 1.1]} p={[0, 0.15, 0]} color="#3b2a1e" rough={1} />
          <Bx size={[L + 0.1, 0.1, 0.1]} p={[0, 0.33, 0.55]} color="#cfc7b2" rough={0.9} />
          <Bx size={[L + 0.1, 0.1, 0.1]} p={[0, 0.33, -0.55]} color="#cfc7b2" rough={0.9} />
          <Blossoms pts={flowers} size={0.07} palette={pal} seed={2} />
        </G>
      );
    case "planter row":
      return (
        <G>
          {Array.from({ length: Math.max(2, Math.round(L / 1.2)) }, (_, i) => {
            const n = Math.max(2, Math.round(L / 1.2));
            return (
              <G key={i} p={[-L / 2 + ((i + 0.5) * L) / n, 0, 0]}>
                <Cy rt={0.3} rb={0.2} h={0.55} p={[0, 0.27, 0]} color="#b3623a" rough={0.9} />
                <mesh position={[0, 0.75, 0]} castShadow>
                  <icosahedronGeometry args={[0.32, 1]} />
                  <meshStandardMaterial color={greens[i % 4]} roughness={0.9} flatShading />
                </mesh>
              </G>
            );
          })}
        </G>
      );
    default:
      return (
        <G>
          <Bx size={[L, H * 0.9, 0.7]} p={[0, (H * 0.9) / 2, 0]} color={greens[2]} rough={1} />
          <Blossoms pts={pts} size={0.17} palette={greens} seed={3} />
        </G>
      );
  }
}

/* ------------------------------------ Gate -------------------------------- */
export function Gate({ o }: { o: SceneObj }) {
  const W = o.params.width as number;
  const left = useRef<THREE.Group>(null);
  const right = useRef<THREE.Group>(null);
  useFrame(() => {
    const open = (getLive(o.id).params.open ?? (o.params.open as number)) * DEG;
    if (left.current) left.current.rotation.y = open;
    if (right.current) right.current.rotation.y = -open;
  });
  const H = 2.2;
  const bars = Math.round(W * 4);
  const leaf = (side: 1 | -1) => (
    <G>
      <Bx size={[W / 2 - 0.1, 0.08, 0.06]} p={[(side * (W / 2 - 0.1)) / 2, 0.2, 0]} color="#17181b" metal={0.6} rough={0.4} />
      <Bx size={[W / 2 - 0.1, 0.08, 0.06]} p={[(side * (W / 2 - 0.1)) / 2, H - 0.2, 0]} color="#17181b" metal={0.6} rough={0.4} />
      {Array.from({ length: Math.round(bars / 2) }, (_, i) => (
        <G key={i} p={[side * (0.08 + (i * (W / 2 - 0.2)) / Math.round(bars / 2)), 0, 0]}>
          <Cy r0={0.014} h={H - 0.3} p={[0, H / 2, 0]} seg={6} color="#17181b" metal={0.6} rough={0.4} />
          <Cn r0={0.03} h={0.1} p={[0, H - 0.12, 0]} seg={4} color="#b59a63" metal={0.9} rough={0.3} />
        </G>
      ))}
      <Tr R={0.38} r0={0.014} p={[side * (W / 4), H * 0.55, 0]} seg={20} color="#17181b" metal={0.6} />
      <Tr R={0.2} r0={0.012} p={[side * (W / 4), H * 0.55, 0]} seg={16} color="#b59a63" metal={0.9} rough={0.3} />
    </G>
  );
  return (
    <G>
      {[-1, 1].map((s) => (
        <G key={s} p={[(s * (W + 0.7)) / 2, 0, 0]}>
          <TexBox size={[0.7, 2.7, 0.7]} p={[0, 1.35, 0]} kind="stone" tile={1.4} color={o.color} />
          <Bx size={[0.9, 0.14, 0.9]} p={[0, 2.77, 0]} color="#d8d2c4" rough={0.9} />
          <Cn r0={0.38} h={0.5} p={[0, 3.1, 0]} seg={4} r={[0, Math.PI / 4, 0]} color="#d8d2c4" rough={0.9} />
          <Sp r0={0.14} p={[0, 3.5, 0]} color="#fff6d8" emissive="#ffd9a0" ei={1.2} cast={false} />
        </G>
      ))}
      <group ref={left} position={[-W / 2, 0, 0]}>{leaf(1)}</group>
      <group ref={right} position={[W / 2, 0, 0]}>{leaf(-1)}</group>
    </G>
  );
}

/* --------------------------------- Fireplace ------------------------------ */
export function Fireplace({ o }: { o: SceneObj }) {
  const H = o.params.height as number;
  const inten = o.params.intensity as number;
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    flames.current.forEach((m, i) => {
      if (!m) return;
      m.scale.set(1 + Math.sin(t * 8 + i * 2) * 0.12, 1 + Math.sin(t * 11 + i) * 0.2 + Math.sin(t * 19 + i * 3) * 0.08, 1 + Math.cos(t * 9 + i) * 0.1);
      m.rotation.y = t * (1 + i);
    });
    if (light.current) light.current.intensity = inten * 18 * (0.88 + Math.sin(t * 13) * 0.07 + Math.sin(t * 31) * 0.05);
  });
  const c = o.color;
  return (
    <G>
      <TexBox size={[2.6, H, 0.7]} p={[0, H / 2, -0.35]} kind="marble" tile={1.2} color={c} />
      <Bx size={[2.9, 0.12, 0.95]} p={[0, 1.38, -0.28]} color="#f1ede2" rough={0.35} />
      <Bx size={[1.4, 1.0, 0.04]} p={[0, 0.55, 0.0]} color="#0b0b0d" rough={0.9} />
      <Bx size={[1.6, 0.06, 0.06]} p={[0, 1.07, 0.0]} color="#2a2a2e" metal={0.8} rough={0.3} />
      {[-1, 1].map((s) => (
        <Bx key={s} size={[0.12, 1.0, 0.1]} p={[s * 0.7, 0.55, 0.03]} color="#d8d2c4" rough={0.4} />
      ))}
      <Bx size={[1.4, 0.1, 0.7]} p={[0, 0.06, -0.2]} color="#1a1a1c" rough={0.9} />
      {[-0.35, 0.05, 0.4].map((x, i) => (
        <Cy key={i} r0={0.09} h={0.9} p={[x, 0.16, -0.2]} r={[0, 0, PI2 + (i - 1) * 0.12]} color="#3b2a1c" rough={1} seg={8} />
      ))}
      <G p={[0, 0.2, -0.2]}>
        {[
          { c: "#ff5a12", r: 0.3, h: 0.7 },
          { c: "#ff9a1e", r: 0.22, h: 0.55 },
          { c: "#ffe27a", r: 0.12, h: 0.38 },
        ].map((f, i) => (
          <mesh
            key={i}
            ref={(m) => {
              flames.current[i] = m;
            }}
            position={[0, f.h / 2, 0]}
            raycast={noRaycast}
          >
            <coneGeometry args={[f.r, f.h, 10, 1, true]} />
            <meshBasicMaterial color={f.c} transparent opacity={0.85} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
          </mesh>
        ))}
      </G>
      <pointLight ref={light} position={[0, 0.5, 0.2]} color="#ff8a30" intensity={inten * 18} decay={2} distance={14} />
    </G>
  );
}
