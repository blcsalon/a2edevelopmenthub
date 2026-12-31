import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj, Vec3 } from "../../types";
import { Bx, Cn, Cp, Cy, G, Sp, usePreview } from "../prims";
import { useStore } from "../../store";
import { DEG, rng } from "../../utils/math";

type J = Vec3;
interface Pose {
  hipY: number;
  hips?: J;
  spine?: J;
  chest?: J;
  neck?: J;
  head?: J;
  shL?: J;
  elL?: J;
  wrL?: J;
  shR?: J;
  elR?: J;
  wrR?: J;
  hpL?: J;
  knL?: J;
  anL?: J;
  hpR?: J;
  knR?: J;
  anR?: J;
}
const JOINTS = ["hips", "spine", "chest", "neck", "head", "shL", "elL", "wrL", "shR", "elR", "wrR", "hpL", "knL", "anL", "hpR", "knR", "anR"] as const;
type JK = (typeof JOINTS)[number];

const D = (x = 0, y = 0, z = 0): J => [x * DEG, y * DEG, z * DEG];
const ZERO: J = [0, 0, 0];
const STAND: Pose = { hipY: 0.96, shL: D(0, 0, 7), shR: D(0, 0, -7), elL: D(-8), elR: D(-8), wrL: D(0, 0, 0), wrR: D(0, 0, 0) };

const STATIC: Record<string, Pose> = {
  stand: STAND,
  sit: {
    hipY: 0.5,
    hpL: D(-90, 0, -3),
    hpR: D(-90, 0, 3),
    knL: D(90),
    knR: D(90),
    shL: D(-28, 0, 4),
    shR: D(-28, 0, -4),
    elL: D(-78),
    elR: D(-78),
    spine: D(-4),
  },
  drive: {
    hipY: 0.5,
    hpL: D(-84, 0, -3),
    hpR: D(-84, 0, 3),
    knL: D(84),
    knR: D(84),
    anL: D(6),
    anR: D(6),
    shL: D(-62, 0, 8),
    shR: D(-62, 0, -8),
    elL: D(-32),
    elR: D(-32),
    spine: D(-6),
  },
  crouch: {
    hipY: 0.52,
    hpL: D(-105, 0, -8),
    hpR: D(-105, 0, 8),
    knL: D(125),
    knR: D(125),
    anL: D(-20),
    anR: D(-20),
    spine: D(24),
    chest: D(12),
    head: D(-22),
    shL: D(-35, 0, 8),
    shR: D(-35, 0, -8),
    elL: D(-50),
    elR: D(-50),
  },
  point: {
    hipY: 0.96,
    shR: D(-88, 0, -6),
    elR: D(-3),
    wrR: D(0),
    shL: D(0, 0, 8),
    elL: D(-10),
    head: D(0, -8),
    chest: D(0, -6),
  },
  crossed: {
    hipY: 0.96,
    shL: D(-30, -52, 8),
    shR: D(-30, 52, -8),
    elL: D(-128),
    elR: D(-128),
    head: D(3),
  },
  handsup: {
    hipY: 0.96,
    shL: D(-10, 0, 152),
    shR: D(-10, 0, -152),
    elL: D(-25),
    elR: D(-25),
    head: D(-6),
  },
  phone: {
    hipY: 0.96,
    shR: D(-30, 0, -14),
    elR: D(-135),
    wrR: D(0, 0, 0),
    shL: D(-18, 0, 12),
    elL: D(-100),
    head: D(0, -6, -7),
    spine: D(2),
  },
  fight: {
    hipY: 0.88,
    hips: D(0, 28),
    hpL: D(-24, 0, -7),
    hpR: D(18, 0, 7),
    knL: D(30),
    knR: D(26),
    spine: D(10),
    chest: D(0, -14),
    shL: D(-62, 0, 14),
    shR: D(-70, 0, -10),
    elL: D(-105),
    elR: D(-115),
    head: D(-8),
  },
  operate: {
    hipY: 0.9,
    hpL: D(-12, 0, -6),
    hpR: D(10, 0, 6),
    knL: D(22),
    knR: D(18),
    spine: D(6),
    head: D(-4, -10),
    shL: D(-62, 0, 10),
    shR: D(-48, 0, -14),
    elL: D(-88),
    elR: D(-100),
  },
  boom: {
    hipY: 0.94,
    hpL: D(-6),
    hpR: D(6),
    shL: D(-135, 0, -25),
    shR: D(-135, 0, 25),
    elL: D(-18),
    elR: D(-18),
    head: D(-14),
    spine: D(-4),
  },
  cheer: {
    hipY: 0.96,
    shL: D(-6, 0, 165),
    shR: D(-6, 0, -165),
    elL: D(-12),
    elR: D(-12),
    head: D(-10),
  },
  floor: {
    hipY: 0.1,
    hpL: D(-88, 0, -8),
    hpR: D(-88, 0, 8),
    knL: D(4),
    knR: D(4),
    anL: D(-8),
    anR: D(-8),
    spine: D(-3),
    shL: D(-12, 0, 10),
    shR: D(-12, 0, -10),
    elL: D(-30),
    elR: D(-30),
  },
  lying: {
    hipY: 0.14,
    hips: D(-90),
    shL: D(0, 0, 12),
    shR: D(0, 0, -12),
    elL: D(-6),
    elR: D(-6),
    head: D(0, 8),
  },
  tpose: { hipY: 0.96, shL: D(0, 0, 90), shR: D(0, 0, -90) },
};

function animPose(name: string, t: number, speed: number): Pose | null {
  const sp = Math.max(0.05, speed);
  if (name === "walk" || name === "run") {
    const run = name === "run";
    const ph = t * Math.PI * 2 * (run ? 1.35 : 0.9) * sp;
    const s = Math.sin(ph);
    const c = Math.cos(ph);
    const A = run ? 50 : 27;
    const K = run ? 100 : 52;
    const B = run ? 52 : 24;
    return {
      hipY: (run ? 0.9 : 0.945) - (run ? 0.055 : 0.028) * Math.abs(s) + (run ? 0.04 * Math.abs(c) : 0),
      hips: D(run ? 9 : 2, -s * (run ? 6 : 4), s * 1.5),
      spine: D(run ? 6 : 1, s * (run ? 6 : 5)),
      chest: D(0, -s * (run ? 10 : 7)),
      head: D(run ? -9 : -1, s * 2),
      hpL: D(-A * s),
      hpR: D(A * s),
      knL: D((run ? 12 : 5) + K * Math.max(0, c)),
      knR: D((run ? 12 : 5) + K * Math.max(0, -c)),
      anL: D(A * s * 0.3),
      anR: D(-A * s * 0.3),
      shL: D(B * s, 0, 7),
      shR: D(-B * s, 0, -7),
      elL: D(-(run ? 88 : 12) - (run ? 8 : 12) * Math.max(0, -s)),
      elR: D(-(run ? 88 : 12) - (run ? 8 : 12) * Math.max(0, s)),
    };
  }
  if (name === "idle") {
    const ph = t * Math.PI * 2 * 0.3 * sp;
    return {
      hipY: 0.96,
      hips: D(0, 0, Math.sin(ph * 0.5) * 1.6),
      chest: D(Math.sin(ph * 4) * 1.3, Math.sin(ph) * 2),
      head: D(Math.sin(ph * 1.3) * 2, Math.sin(ph * 0.7) * 6),
      shL: D(Math.sin(ph * 4) * 2, 0, 7),
      shR: D(Math.sin(ph * 4 + 1) * 2, 0, -7),
      elL: D(-8),
      elR: D(-8),
      hpL: D(-2),
      knL: D(4),
    };
  }
  if (name === "talk" || name === "seated-talk") {
    const ph = t * Math.PI * 2 * 0.75 * sp;
    return {
      ...(name === "seated-talk" ? STATIC.sit : { hipY: 0.96 }),
      hips: D(0, 0, Math.sin(ph * 0.4) * 1.5),
      chest: D(0, Math.sin(ph * 0.8) * 5),
      neck: D(Math.sin(ph * 1.7) * 4),
      head: D(Math.sin(ph * 2.3) * 4, Math.sin(ph * 0.9) * 10),
      shR: D(-38 + Math.sin(ph * 2.3) * 14, Math.sin(ph) * 10, -12),
      elR: D(-78 + Math.sin(ph * 3.1 + 1) * 24),
      wrR: D(Math.sin(ph * 4) * 14),
      shL: D(-22 + Math.sin(ph * 1.9 + 2) * 10, 0, 10),
      elL: D(-62 + Math.sin(ph * 2.7) * 20),
    };
  }
  if (name === "wave") {
    const ph = t * Math.PI * 2 * 1.8 * sp;
    return {
      hipY: 0.96,
      shR: D(-8, 0, -152),
      elR: D(0, 0, -22 + Math.sin(ph * 2) * 24),
      shL: D(0, 0, 8),
      elL: D(-8),
      head: D(0, 0, Math.sin(ph) * 3),
      chest: D(0, 0, Math.sin(ph) * 1.5),
    };
  }
  if (name === "cheer") {
    const ph = t * Math.PI * 2 * 1.6 * sp;
    const b = Math.abs(Math.sin(ph));
    return {
      hipY: 0.96 + 0.05 * b,
      shL: D(-6 + Math.sin(ph) * 10, 0, 160 + b * 12),
      shR: D(-6 - Math.sin(ph) * 10, 0, -160 - b * 12),
      elL: D(-12),
      elR: D(-12),
      head: D(-12),
      knL: D(8 * b),
      knR: D(8 * b),
    };
  }
  return null;
}

export function resolvePose(name: string, t: number, speed: number): Pose {
  return animPose(name, t, speed) ?? STATIC[name] ?? STAND;
}

const BUILD: Record<string, number> = { slim: 0.86, average: 1, athletic: 1.1, heavy: 1.32 };

/* ----------------------------- hats / held ------------------------------ */
function Hat({ kind, color }: { kind: string; color: string }) {
  switch (kind) {
    case "cap":
      return (
        <G p={[0, 0.15, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.108, 20, 12, 0, 6.283, 0, 1.45]} />
            <meshStandardMaterial color={color} roughness={0.8} />
          </mesh>
          <Bx size={[0.15, 0.012, 0.11]} p={[0, -0.005, 0.12]} color={color} rough={0.8} />
        </G>
      );
    case "fedora":
      return (
        <G p={[0, 0.2, 0]}>
          <Cy rt={0.19} rb={0.19} h={0.012} color="#3a3026" rough={0.9} />
          <Cy rt={0.088} rb={0.1} h={0.1} p={[0, 0.05, 0]} color="#3a3026" rough={0.9} />
          <Cy rt={0.101} rb={0.101} h={0.025} p={[0, 0.02, 0]} color="#161210" rough={0.9} />
        </G>
      );
    case "hardhat":
      return (
        <G p={[0, 0.17, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.12, 20, 12, 0, 6.283, 0, 1.6]} />
            <meshStandardMaterial color="#f5c400" roughness={0.45} />
          </mesh>
          <Cy rt={0.15} rb={0.15} h={0.012} p={[0, -0.01, 0.02]} color="#f5c400" rough={0.45} />
          <Bx size={[0.03, 0.03, 0.22]} p={[0, 0.115, 0]} color="#f5c400" rough={0.45} />
        </G>
      );
    case "beanie":
      return (
        <G p={[0, 0.15, 0]}>
          <mesh>
            <sphereGeometry args={[0.112, 20, 12, 0, 6.283, 0, 1.75]} />
            <meshStandardMaterial color={color} roughness={1} />
          </mesh>
          <Sp r0={0.025} p={[0, 0.115, 0]} color={color} rough={1} />
        </G>
      );
    case "headset":
      return (
        <G p={[0, 0.12, 0]}>
          <mesh rotation={[0, 0, 0]}>
            <torusGeometry args={[0.108, 0.008, 8, 24, Math.PI]} />
            <meshStandardMaterial color="#17181b" />
          </mesh>
          <Cy r0={0.03} h={0.03} p={[0.108, 0, 0]} r={[0, 0, Math.PI / 2]} color="#17181b" />
          <Cy r0={0.03} h={0.03} p={[-0.108, 0, 0]} r={[0, 0, Math.PI / 2]} color="#17181b" />
          <Cy r0={0.004} h={0.1} p={[0.1, -0.04, 0.05]} r={[0.9, 0, 0]} color="#17181b" />
          <Sp r0={0.01} p={[0.09, -0.08, 0.09]} color="#17181b" />
        </G>
      );
    case "veil":
      return (
        <G p={[0, 0.17, -0.05]}>
          <Cy rt={0.1} rb={0.1} h={0.012} p={[0, 0.0, 0.05]} color="#e9d9a6" metal={0.8} rough={0.3} />
          {[-1, 1].map((sx) => (
            <Sp key={sx} r0={0.018} p={[sx * 0.05, 0.01, 0.1]} color="#fff" rough={0.4} />
          ))}
          <mesh position={[0, -0.42, -0.1]} rotation={[0.12, 0, 0]}>
            <planeGeometry args={[0.46, 1.0, 1, 1]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.34} side={THREE.DoubleSide} roughness={1} depthWrite={false} />
          </mesh>
        </G>
      );
    case "sunhat":
      return (
        <G p={[0, 0.17, 0]}>
          <Cy rt={0.3} rb={0.32} h={0.012} color="#e6cf9a" rough={1} />
          <Cy rt={0.1} rb={0.115} h={0.1} p={[0, 0.05, 0]} color="#e6cf9a" rough={1} />
          <Cy rt={0.117} rb={0.117} h={0.025} p={[0, 0.02, 0]} color={color} rough={0.8} />
        </G>
      );
    case "visor":
      return (
        <G p={[0, 0.2, 0]}>
          <Cy rt={0.105} rb={0.11} h={0.035} color={color} rough={0.7} />
          <Bx size={[0.17, 0.008, 0.11]} p={[0, -0.01, 0.13]} r={[0.1, 0, 0]} color={color} rough={0.7} />
        </G>
      );
    case "helmet":
      return (
        <G p={[0, 0.115, 0.005]}>
          <Sp r0={0.135} s={[1, 1.05, 1.1]} color={color} rough={0.25} metal={0.2} />
          <Bx size={[0.17, 0.05, 0.05]} p={[0, 0.0, 0.13]} color="#101216" rough={0.1} metal={0.6} />
        </G>
      );
    default:
      return null;
  }
}

function Held({ kind }: { kind: string }) {
  switch (kind) {
    case "briefcase":
      return (
        <G p={[0, -0.1, 0]}>
          <Bx size={[0.02, 0.012, 0.12]} p={[0, 0, 0]} color="#1a1410" />
          <Bx size={[0.1, 0.32, 0.46]} p={[0, -0.18, 0]} color="#3a2a20" rough={0.55} />
          <Bx size={[0.104, 0.02, 0.1]} p={[0, -0.04, 0]} color="#b9a15a" metal={0.7} rough={0.3} />
        </G>
      );
    case "phone":
      return <Bx size={[0.07, 0.014, 0.14]} p={[0, -0.05, 0.03]} r={[0.3, 0, 0]} color="#0d0e11" rough={0.2} metal={0.5} />;
    case "flashlight":
      return (
        <G p={[0, -0.06, 0.04]} r={[Math.PI / 2, 0, 0]}>
          <Cy r0={0.022} h={0.2} color="#2a2c30" metal={0.6} rough={0.3} />
          <Cy rt={0.04} rb={0.025} h={0.06} p={[0, -0.12, 0]} color="#555a62" metal={0.8} rough={0.2} />
        </G>
      );
    case "pistol":
      return (
        <G p={[0, -0.07, 0.04]}>
          <Bx size={[0.03, 0.04, 0.2]} p={[0, 0.0, 0.09]} color="#1a1b1e" metal={0.6} rough={0.35} />
          <Bx size={[0.03, 0.11, 0.045]} p={[0, -0.06, 0.0]} r={[0.2, 0, 0]} color="#1a1b1e" rough={0.6} />
        </G>
      );
    case "megaphone":
      return (
        <G p={[0, -0.06, 0.1]} r={[Math.PI / 2, 0, 0]}>
          <Cy rt={0.12} rb={0.04} h={0.3} color="#e8e8e8" rough={0.4} />
          <Cy r0={0.045} h={0.08} p={[0, -0.18, 0]} color="#222" />
          <Cy rt={0.125} rb={0.125} h={0.015} p={[0, 0.15, 0]} color="#d33" />
        </G>
      );
    case "clipboard":
      return (
        <G p={[0.03, -0.08, 0.1]} r={[0.2, 0, 0]}>
          <Bx size={[0.012, 0.3, 0.22]} color="#7a5a3b" rough={0.8} />
          <Bx size={[0.004, 0.26, 0.19]} p={[0.008, -0.01, 0]} color="#f4f3ee" />
          <Bx size={[0.016, 0.03, 0.08]} p={[0.008, 0.14, 0]} color="#999" metal={0.8} />
        </G>
      );
    case "bouquet":
      return (
        <G p={[0, -0.08, 0.1]}>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <Sp key={i} r0={0.045} p={[Math.cos(i * 0.9) * 0.05, 0.07 + Math.sin(i * 1.7) * 0.025, Math.sin(i * 0.9) * 0.05]} color={["#fff4f4", "#f6b6c6", "#ffffff", "#e8789a", "#fde4ea", "#ffffff", "#f6b6c6"][i]} rough={0.8} seg={10} />
          ))}
          <Sp r0={0.05} p={[0, 0.03, -0.05]} color="#4c8c43" rough={0.9} seg={8} />
          <Cn r0={0.035} h={0.18} p={[0, -0.04, 0]} r={[Math.PI, 0, 0]} color="#4c8c43" rough={0.9} seg={8} />
          <Cy rt={0.02} rb={0.02} h={0.03} p={[0, -0.05, 0]} color="#fff" rough={0.5} />
        </G>
      );
    case "camera":
      return (
        <G p={[0, -0.07, 0.07]}>
          <Bx size={[0.14, 0.09, 0.07]} color="#17181b" rough={0.5} />
          <Cy r0={0.04} h={0.1} p={[0, 0, 0.085]} r={[Math.PI / 2, 0, 0]} color="#0e0f11" rough={0.4} metal={0.4} />
          <Cy r0={0.033} h={0.01} p={[0, 0, 0.14]} r={[Math.PI / 2, 0, 0]} color="#13213a" rough={0.05} metal={0.9} />
        </G>
      );
    case "champagne":
      return (
        <G p={[0, -0.07, 0.04]}>
          <Cy rt={0.03} rb={0.012} h={0.12} p={[0, 0.07, 0]} color="#f3efc9" rough={0.05} opacity={0.55} />
          <Cy r0={0.004} h={0.08} p={[0, -0.01, 0]} color="#e8e8e8" rough={0.1} opacity={0.7} />
          <Cy r0={0.025} h={0.004} p={[0, -0.05, 0]} color="#e8e8e8" rough={0.1} opacity={0.7} />
        </G>
      );
    case "tablet":
      return <Bx size={[0.2, 0.012, 0.28]} p={[0, -0.06, 0.09]} r={[0.5, 0, 0]} color="#1b1c20" metal={0.6} rough={0.3} />;
    case "coffee":
      return (
        <G p={[0, -0.07, 0.03]}>
          <Cy rt={0.036} rb={0.027} h={0.09} color="#f2f2f2" rough={0.6} />
          <Cy rt={0.037} rb={0.037} h={0.02} p={[0, 0.0, 0]} color="#8a5a2b" rough={0.9} />
        </G>
      );
    case "umbrella":
      return (
        <G p={[0, -0.04, 0]}>
          <Cy r0={0.008} h={1.0} p={[0, -0.05, 0]} color="#222" metal={0.5} />
          <Cn r0={0.06} h={0.55} p={[0, 0.6, 0]} color="#1b1f33" rough={0.8} />
        </G>
      );
    default:
      return null;
  }
}

/* ------------------------------- Figure --------------------------------- */
export interface FigureProps {
  color: string;
  skin: string;
  pants: string;
  build: string;
  hat: string;
  held: string;
  pose: string;
  speed: number;
  tOffset?: number;
  outfit?: string;
}

export function Figure({ color, skin, pants, build, hat, held, pose, speed, tOffset = 0, outfit = "casual" }: FigureProps) {
  const w = BUILD[build] ?? 1;
  const ws = 0.55 + 0.45 * w; // shoulder / hip spread
  const refs = useRef<Partial<Record<JK, THREE.Object3D>>>({});
  const reg = (k: JK) => (el: THREE.Object3D | null) => {
    if (el) refs.current[k] = el;
  };
  const rLimb = 0.043 * Math.sqrt(w);
  const rLeg = 0.062 * Math.sqrt(w);

  const isPrev = usePreview();
  useFrame((st) => {
    const t = (isPrev ? st.clock.elapsedTime : useStore.getState().time) + tOffset;
    const p = resolvePose(pose, t, speed);
    const r = refs.current;
    for (const k of JOINTS) {
      const o = r[k];
      if (!o) continue;
      const v = (p as any)[k] as J | undefined;
      if (k === "hips") o.position.y = p.hipY;
      const vv = v ?? ZERO;
      o.rotation.set(vv[0], vv[1], vv[2]);
    }
  });

  const skinM = { color: skin, rough: 0.55 };
  const top = { color, rough: 0.8 };
  const pant = { color: pants, rough: 0.85 };
  const sleeveless = outfit === "swimwear" || outfit === "dress" || outfit === "gown";
  const sl = sleeveless ? skinM : top;
  const bareShin = outfit === "swimwear" || outfit === "dress";
  const shin = bareShin ? skinM : pant;
  const formal = outfit === "suit" || outfit === "tux";

  const Leg = ({ side }: { side: "L" | "R" }) => {
    const sx = side === "L" ? 1 : -1;
    return (
      <group ref={reg(("hp" + side) as JK)} position={[sx * 0.09 * ws, -0.0, 0]}>
        <Sp r0={rLeg * 1.05} {...pant} />
        <Cp r0={rLeg} len={0.47 - rLeg * 2} p={[0, -0.235, 0]} {...pant} />
        <group ref={reg(("kn" + side) as JK)} position={[0, -0.47, 0]}>
          <Sp r0={rLeg * 0.9} {...shin} />
          <Cp r0={rLeg * 0.82} len={0.43 - rLeg * 1.64} p={[0, -0.215, 0]} {...shin} />
          <group ref={reg(("an" + side) as JK)} position={[0, -0.43, 0]}>
            <Bx size={[0.085 * ws, 0.06, 0.25]} p={[0, -0.03, 0.05]} color="#1c1d21" rough={0.6} />
          </group>
        </group>
      </group>
    );
  };

  const Arm = ({ side }: { side: "L" | "R" }) => {
    const sx = side === "L" ? 1 : -1;
    return (
      <group ref={reg(("sh" + side) as JK)} position={[sx * (0.2 * ws + 0.012), 0.17, 0]}>
        <Sp r0={rLimb * 1.3} {...sl} />
        <Cp r0={rLimb} len={0.3 - rLimb * 2} p={[0, -0.15, 0]} {...sl} />
        <group ref={reg(("el" + side) as JK)} position={[0, -0.3, 0]}>
          <Sp r0={rLimb * 0.95} {...skinM} />
          <Cp r0={rLimb * 0.85} len={0.26 - rLimb * 1.7} p={[0, -0.13, 0]} {...skinM} />
          <group ref={reg(("wr" + side) as JK)} position={[0, -0.26, 0]}>
            <Bx size={[0.035, 0.09, 0.075]} p={[0, -0.045, 0]} {...skinM} />
            {side === "R" && held !== "none" && held !== "boom pole" && <Held kind={held} />}
          </group>
        </group>
      </group>
    );
  };

  return (
    <group>
      <group ref={reg("hips")} position={[0, 0.96, 0]}>
        <Sp r0={1} s={[0.155 * w * ws, 0.1, 0.1 * w]} {...pant} />
        {(outfit === "dress" || outfit === "gown") && (
          <>
            <mesh position={[0, outfit === "gown" ? -0.4 : -0.2, 0]} castShadow>
              <cylinderGeometry args={[0.16 * ws * w, outfit === "gown" ? 0.6 : 0.34, outfit === "gown" ? 1.0 : 0.62, 32, 1, true]} />
              <meshStandardMaterial color={color} roughness={0.55} side={THREE.DoubleSide} />
            </mesh>
            {outfit === "gown" && (
              <>
                <Cy rt={0.45} rb={0.6} h={0.03} p={[0, -0.9, -0.28]} s={[1, 1, 1.5]} color={color} rough={0.55} />
                <Cy rt={0.18} rb={0.6} h={0.05} p={[0, -0.88, 0]} color="#ffffff" rough={0.6} opacity={0.35} />
              </>
            )}
            <Cy rt={0.1 * ws} rb={0.1 * ws} h={0.03} p={[0, 0.1, 0]} s={[1.3 * w, 1, 0.9 * w]} color="#e9d9a6" metal={0.8} rough={0.3} />
          </>
        )}
        {outfit === "coat" && <Cy rt={0.2 * ws * w} rb={0.25 * ws * w} h={0.72} p={[0, -0.28, 0]} s={[1, 1, 0.75]} color={color} rough={0.7} />}
        {formal && <Cy rt={0.17 * ws * w} rb={0.2 * ws * w} h={0.3} p={[0, -0.1, 0]} s={[1, 1, 0.72]} color={color} rough={0.75} />}
        <Leg side="L" />
        <Leg side="R" />
        <group ref={reg("spine")} position={[0, 0.05, 0]}>
          <Cy rt={0.135} rb={0.12} h={0.27} p={[0, 0.12, 0]} s={[w * ws, 1, 0.68 * w]} {...top} />
          <group ref={reg("chest")} position={[0, 0.25, 0]}>
            <Cy rt={0.185} rb={0.14} h={0.25} p={[0, 0.1, 0]} s={[w * ws, 1, 0.62 * Math.sqrt(w)]} {...top} />
            <Sp r0={0.07} s={[1.6 * ws, 0.5, 1]} p={[0, 0.21, 0]} {...top} />
            {formal && (
              <>
                <Bx size={[0.1 * ws * w, 0.4, 0.012]} p={[0, 0.03, 0.12 * Math.sqrt(w) + 0.002]} color="#f7f7f4" rough={0.7} />
                {outfit === "tux" ? (
                  <G p={[0, 0.2, 0.132]}>
                    <Bx size={[0.035, 0.03, 0.015]} p={[-0.025, 0, 0]} r={[0, 0, 0.4]} color="#0b0b0d" />
                    <Bx size={[0.035, 0.03, 0.015]} p={[0.025, 0, 0]} r={[0, 0, -0.4]} color="#0b0b0d" />
                    <Sp r0={0.012} color="#0b0b0d" />
                  </G>
                ) : (
                  <Bx size={[0.028, 0.26, 0.014]} p={[0, 0.06, 0.133]} color="#8a1c2a" rough={0.5} />
                )}
                <Bx size={[0.035, 0.3, 0.012]} p={[-0.07 * ws, 0.04, 0.128]} r={[0, 0.2, 0.18]} color={color} rough={0.7} />
                <Bx size={[0.035, 0.3, 0.012]} p={[0.07 * ws, 0.04, 0.128]} r={[0, -0.2, -0.18]} color={color} rough={0.7} />
              </>
            )}
            {outfit === "coat" && <Cy rt={0.19} rb={0.19} h={0.26} p={[0, 0.1, 0]} s={[w * ws * 1.04, 1, 0.66 * Math.sqrt(w)]} color={color} rough={0.7} />}
            <Arm side="L" />
            <Arm side="R" />
            <group ref={reg("neck")} position={[0, 0.24, 0]}>
              <Cy r0={0.04} h={0.09} p={[0, 0.02, 0]} {...skinM} />
              <group ref={reg("head")} position={[0, 0.03, 0]}>
                <Sp r0={1} s={[0.092, 0.118, 0.105]} p={[0, 0.115, 0]} {...skinM} />
                <Cn r0={0.018} h={0.04} p={[0, 0.105, 0.108]} r={[Math.PI / 2, 0, 0]} {...skinM} />
                <Sp r0={0.012} p={[0.036, 0.135, 0.088]} color="#1b1b1f" />
                <Sp r0={0.012} p={[-0.036, 0.135, 0.088]} color="#1b1b1f" />
                <Hat kind={hat} color={color} />
              </group>
            </group>
            {held === "boom pole" && (
              <G p={[0, 0.6, 0.65]}>
                <Cy r0={0.014} h={3} r={[Math.PI / 2, 0, 0]} color="#222428" metal={0.6} rough={0.3} />
                <G p={[0, 0, 1.55]}>
                  <Cy r0={0.05} h={0.28} r={[Math.PI / 2, 0, 0]} color="#8a8a8a" rough={1} />
                </G>
              </G>
            )}
          </group>
        </group>
      </group>
    </group>
  );
}

export default function Mannequin({ o }: { o: SceneObj }) {
  const p = o.params;
  const h = (p.height as number) ?? 1.75;
  return (
    <group scale={h / 1.75}>
      <Figure
        color={o.color}
        skin={(p.skin as string) ?? "#d9b08c"}
        pants={(p.pants as string) ?? "#2b3345"}
        build={(p.build as string) ?? "average"}
        hat={(p.hat as string) ?? "none"}
        held={(p.held as string) ?? "none"}
        pose={(p.pose as string) ?? "stand"}
        speed={(p.speed as number) ?? 1}
        outfit={(p.outfit as string) ?? "casual"}
      />
    </group>
  );
}

/* -------------------------------- Crowd --------------------------------- */
function SimplePerson({ color, skin, h, mode, phase }: { color: string; skin: string; h: number; mode: string; phase: number }) {
  const lL = useRef<THREE.Group>(null);
  const lR = useRef<THREE.Group>(null);
  const aL = useRef<THREE.Group>(null);
  const aR = useRef<THREE.Group>(null);
  const root = useRef<THREE.Group>(null);
  useFrame(() => {
    const t = useStore.getState().time;
    if (mode === "walking") {
      const s = Math.sin(t * 5.4 + phase);
      lL.current && (lL.current.rotation.x = -s * 0.5);
      lR.current && (lR.current.rotation.x = s * 0.5);
      aL.current && (aL.current.rotation.x = s * 0.4);
      aR.current && (aR.current.rotation.x = -s * 0.4);
      root.current && (root.current.position.y = Math.abs(s) * -0.02);
    } else if (mode === "cheering") {
      const b = Math.abs(Math.sin(t * 5 + phase));
      aL.current && (aL.current.rotation.z = 2.7 + b * 0.3);
      aR.current && (aR.current.rotation.z = -2.7 - b * 0.3);
      root.current && (root.current.position.y = b * 0.06);
    } else {
      const s = Math.sin(t * 1.2 + phase);
      root.current && (root.current.position.y = 0);
      aL.current && (aL.current.rotation.x = s * 0.03);
    }
  });
  const sc = h / 1.75;
  return (
    <group scale={sc}>
      <group ref={root}>
        <group ref={lL} position={[0.09, 0.95, 0]}>
          <Cp r0={0.065} len={0.75} p={[0, -0.47, 0]} color="#2c3140" rough={0.9} />
        </group>
        <group ref={lR} position={[-0.09, 0.95, 0]}>
          <Cp r0={0.065} len={0.75} p={[0, -0.47, 0]} color="#2c3140" rough={0.9} />
        </group>
        <Cp r0={0.17} len={0.38} p={[0, 1.2, 0]} s={[1, 1, 0.65]} color={color} rough={0.85} />
        <group ref={aL} position={[0.22, 1.4, 0]}>
          <Cp r0={0.045} len={0.5} p={[0, -0.3, 0]} color={color} rough={0.85} />
        </group>
        <group ref={aR} position={[-0.22, 1.4, 0]}>
          <Cp r0={0.045} len={0.5} p={[0, -0.3, 0]} color={color} rough={0.85} />
        </group>
        <Sp r0={0.105} s={[0.9, 1.15, 1]} p={[0, 1.65, 0]} color={skin} rough={0.6} />
      </group>
    </group>
  );
}

const SKINS = ["#f1c9a5", "#d9b08c", "#c08e6a", "#8d5d3b", "#5e3b24", "#e8bd9a"];

export function Crowd({ o }: { o: SceneObj }) {
  const count = Math.round((o.params.count as number) ?? 12);
  const spread = (o.params.spread as number) ?? 4;
  const mode = (o.params.mode as string) ?? "standing";
  const seed = (o.params.seed as number) ?? 3;
  const people = useMemo(() => {
    const r = rng(seed * 101);
    const base = new THREE.Color(o.color);
    return Array.from({ length: count }, (_, i) => {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * spread;
      const col = base.clone().offsetHSL((r() - 0.5) * 0.3, (r() - 0.5) * 0.2, (r() - 0.5) * 0.25);
      return {
        key: i,
        x: Math.cos(a) * d,
        z: Math.sin(a) * d,
        rot: mode === "walking" ? (seed % 2 ? 0.2 : -0.2) + (r() - 0.5) * 0.5 + (i % 2 ? 0 : Math.PI * 0) : r() * Math.PI * 2,
        color: "#" + col.getHexString(),
        skin: SKINS[Math.floor(r() * SKINS.length)],
        h: 1.55 + r() * 0.35,
        phase: r() * 6.28,
      };
    });
  }, [count, spread, seed, o.color, mode]);
  return (
    <group>
      {people.map((p) => (
        <group key={p.key} position={[p.x, 0, p.z]} rotation={[0, p.rot, 0]}>
          <SimplePerson color={p.color} skin={p.skin} h={p.h} mode={mode} phase={p.phase} />
        </group>
      ))}
    </group>
  );
}
