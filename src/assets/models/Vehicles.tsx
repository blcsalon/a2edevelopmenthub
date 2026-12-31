import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj, Vec3 } from "../../types";
import { Bx, Cy, G, Sp, Tr } from "../prims";
import { makeTextTexture } from "../textures";
import { Figure } from "./Mannequin";

const PI2 = Math.PI / 2;
type P = [number, number]; // [z, y]

interface Style {
  W: number;
  body: P[];
  wheelR: number;
  wheelZ: [number, number]; // front, rear
  glass?: { ws: [P, P]; rw: [P, P]; side: P[] };
  extra?: "taxi" | "police" | "cargo" | "bus" | "pickup" | "sports";
  hl: number; // headlight height
  front: number; // z of front
  rear: number;
}

const STYLES: Record<string, Style> = {
  sedan: {
    W: 1.84,
    wheelR: 0.33,
    wheelZ: [1.4, -1.35],
    front: 2.3,
    rear: -2.3,
    hl: 0.7,
    body: [[-2.3, 0.28], [-2.3, 0.9], [-1.4, 0.96], [-0.85, 1.42], [0.3, 1.42], [0.98, 0.96], [2.15, 0.86], [2.3, 0.6], [2.3, 0.3], [1.9, 0.22], [-1.9, 0.22]],
    glass: { ws: [[0.3, 1.4], [0.96, 0.98]], rw: [[-0.85, 1.4], [-1.38, 0.98]], side: [[-0.8, 1.36], [0.27, 1.36], [0.82, 1.0], [-1.25, 1.0]] },
  },
  taxi: {
    W: 1.84,
    wheelR: 0.33,
    wheelZ: [1.4, -1.35],
    front: 2.3,
    rear: -2.3,
    hl: 0.7,
    extra: "taxi",
    body: [[-2.3, 0.28], [-2.3, 0.9], [-1.4, 0.96], [-0.85, 1.42], [0.3, 1.42], [0.98, 0.96], [2.15, 0.86], [2.3, 0.6], [2.3, 0.3], [1.9, 0.22], [-1.9, 0.22]],
    glass: { ws: [[0.3, 1.4], [0.96, 0.98]], rw: [[-0.85, 1.4], [-1.38, 0.98]], side: [[-0.8, 1.36], [0.27, 1.36], [0.82, 1.0], [-1.25, 1.0]] },
  },
  police: {
    W: 1.86,
    wheelR: 0.34,
    wheelZ: [1.4, -1.35],
    front: 2.3,
    rear: -2.3,
    hl: 0.7,
    extra: "police",
    body: [[-2.3, 0.28], [-2.3, 0.92], [-1.4, 0.98], [-0.85, 1.44], [0.3, 1.44], [0.98, 0.98], [2.15, 0.88], [2.3, 0.6], [2.3, 0.3], [1.9, 0.22], [-1.9, 0.22]],
    glass: { ws: [[0.3, 1.42], [0.96, 1.0]], rw: [[-0.85, 1.42], [-1.38, 1.0]], side: [[-0.8, 1.38], [0.27, 1.38], [0.82, 1.02], [-1.25, 1.02]] },
  },
  suv: {
    W: 1.94,
    wheelR: 0.38,
    wheelZ: [1.45, -1.4],
    front: 2.4,
    rear: -2.4,
    hl: 0.85,
    body: [[-2.4, 0.38], [-2.4, 1.55], [-2.1, 1.78], [0.45, 1.78], [1.1, 1.15], [2.25, 1.05], [2.4, 0.75], [2.4, 0.4], [2.0, 0.3], [-2.0, 0.3]],
    glass: { ws: [[0.45, 1.76], [1.1, 1.17]], rw: [[-2.1, 1.76], [-2.38, 1.5]], side: [[-2.05, 1.72], [0.42, 1.72], [0.98, 1.2], [-2.3, 1.2]] },
  },
  van: {
    W: 2.0,
    wheelR: 0.36,
    wheelZ: [1.6, -1.55],
    front: 2.65,
    rear: -2.65,
    hl: 0.8,
    body: [[-2.65, 0.36], [-2.65, 2.15], [1.4, 2.15], [2.0, 1.4], [2.5, 1.05], [2.65, 0.7], [2.65, 0.38], [2.2, 0.3], [-2.2, 0.3]],
    glass: { ws: [[1.4, 2.12], [2.0, 1.45]], rw: [[-2.65, 1.9], [-2.65, 1.9]], side: [[1.35, 2.0], [1.35, 1.5], [1.9, 1.5], [1.38, 2.0]] },
  },
  pickup: {
    W: 2.0,
    wheelR: 0.4,
    wheelZ: [1.6, -1.6],
    front: 2.65,
    rear: -2.65,
    hl: 0.9,
    extra: "pickup",
    body: [[-2.65, 0.4], [-2.65, 1.12], [-0.45, 1.12], [-0.45, 1.85], [0.65, 1.85], [1.25, 1.2], [2.5, 1.12], [2.65, 0.85], [2.65, 0.42], [2.2, 0.32], [-2.2, 0.32]],
    glass: { ws: [[0.65, 1.83], [1.25, 1.22]], rw: [[-0.45, 1.83], [-0.45, 1.3]], side: [[-0.4, 1.8], [0.62, 1.8], [1.12, 1.25], [-0.4, 1.25]] },
  },
  sports: {
    W: 1.92,
    wheelR: 0.34,
    wheelZ: [1.3, -1.3],
    front: 2.2,
    rear: -2.2,
    hl: 0.52,
    extra: "sports",
    body: [[-2.2, 0.22], [-2.2, 0.82], [-1.5, 0.9], [-0.7, 1.2], [0.15, 1.2], [0.9, 0.82], [2.1, 0.62], [2.2, 0.42], [2.2, 0.26], [1.8, 0.16], [-1.8, 0.16]],
    glass: { ws: [[0.15, 1.18], [0.9, 0.84]], rw: [[-0.7, 1.18], [-1.4, 0.92]], side: [[-0.6, 1.14], [0.1, 1.14], [0.7, 0.86], [-1.0, 0.9]] },
  },
  bus: {
    W: 2.55,
    wheelR: 0.5,
    wheelZ: [3.3, -3.2],
    front: 5.5,
    rear: -5.5,
    hl: 0.8,
    extra: "bus",
    body: [[-5.5, 0.5], [-5.5, 3.1], [5.2, 3.1], [5.5, 2.8], [5.5, 0.6], [5.0, 0.45], [-5.0, 0.45]],
    glass: { ws: [[5.4, 2.9], [5.5, 1.5]], rw: [[-5.5, 2.8], [-5.5, 2.8]], side: [[-5.2, 2.85], [5.2, 2.85], [5.2, 1.5], [-5.2, 1.5]] },
  },
  "box truck": {
    W: 2.4,
    wheelR: 0.48,
    wheelZ: [2.2, -1.9],
    front: 3.6,
    rear: -3.6,
    hl: 0.9,
    extra: "cargo",
    body: [[-3.6, 0.7], [-3.6, 3.3], [0.5, 3.3], [0.5, 2.6], [1.8, 2.6], [2.5, 1.5], [3.5, 1.2], [3.6, 0.9], [3.6, 0.55], [3.0, 0.5], [-3.2, 0.5]],
    glass: { ws: [[1.8, 2.55], [2.5, 1.55]], rw: [[0.5, 2.5], [0.5, 2.5]], side: [[0.8, 2.45], [1.75, 2.45], [2.3, 1.65], [0.8, 1.65]] },
  },
};

function bodyGeo(pts: P[], W: number, bevel = 0.05) {
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: W - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 4 });
  g.translate(0, 0, -(W - bevel * 2) / 2);
  g.rotateY(-PI2);
  return g;
}

function Glass({ a, b, W, inset = 0.14 }: { a: P; b: P; W: number; inset?: number }) {
  const dz = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dz, dy);
  if (len < 0.05) return null;
  const ang = Math.atan2(dy, dz);
  return <Bx size={[W - inset * 2, 0.012, len]} p={[0, (a[1] + b[1]) / 2 + 0.006, (a[0] + b[0]) / 2]} r={[-ang, 0, 0]} color="#0e1218" rough={0.05} metal={0.8} cast={false} />;
}

export function Car({ o }: { o: SceneObj }) {
  const style = (o.params.style as string) ?? "sedan";
  const S = STYLES[style] ?? STYLES.sedan;
  const lights = !!o.params.lights;
  const geo = useMemo(() => bodyGeo(S.body, S.W), [S]);
  const sideGeo = useMemo(() => (S.glass ? bodyGeo(S.glass.side, S.W + 0.02, 0.01) : null), [S]);
  const wheels = useRef<(THREE.Group | null)[]>([]);
  const prev = useRef<THREE.Vector3 | null>(null);
  const root = useRef<THREE.Group>(null);
  const redL = useRef<THREE.MeshStandardMaterial>(null);
  const blueL = useRef<THREE.MeshStandardMaterial>(null);
  const pr = useRef<THREE.PointLight>(null);
  const pb = useRef<THREE.PointLight>(null);
  const wp = useMemo(() => new THREE.Vector3(), []);
  const fw = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const taxi = useMemo(() => (S.extra === "taxi" ? makeTextTexture("TAXI", "#111", "#fff4c0", 256, 96, "bold 70px Arial") : null), [S]);
  useFrame((st) => {
    const g = root.current;
    if (g) {
      g.updateWorldMatrix(true, false);
      g.getWorldPosition(wp);
      g.getWorldQuaternion(q);
      fw.set(0, 0, 1).applyQuaternion(q);
      if (prev.current) {
        const d = wp.clone().sub(prev.current);
        const dz = d.dot(fw);
        if (Math.abs(dz) < 3) wheels.current.forEach((w) => w && (w.rotation.x += dz / S.wheelR));
      }
      prev.current = wp.clone();
    }
    if (S.extra === "police") {
      const t = st.clock.elapsedTime * 6;
      const a = Math.sin(t) > 0 ? 1 : 0;
      const b = Math.sin(t + Math.PI) > 0 ? 1 : 0;
      if (redL.current) redL.current.emissiveIntensity = a * 4;
      if (blueL.current) blueL.current.emissiveIntensity = b * 4;
      if (pr.current) pr.current.intensity = a * 30;
      if (pb.current) pb.current.intensity = b * 30;
    }
  });
  const hw = S.W / 2;
  return (
    <group ref={root}>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial color={o.color} metalness={0.45} roughness={0.28} clearcoat={0.8} clearcoatRoughness={0.15} />
      </mesh>
      {sideGeo && (
        <mesh geometry={sideGeo}>
          <meshStandardMaterial color="#0e1218" roughness={0.05} metalness={0.8} />
        </mesh>
      )}
      {S.glass && style !== "van" && <Glass a={S.glass.ws[0]} b={S.glass.ws[1]} W={S.W} />}
      {S.glass && <Glass a={S.glass.rw[0]} b={S.glass.rw[1]} W={S.W} />}
      {style === "van" && S.glass && <Glass a={S.glass.ws[0]} b={S.glass.ws[1]} W={S.W} />}
      {/* wheels */}
      {[1, -1].flatMap((sx) =>
        S.wheelZ.map((z, zi) => (
          <G key={`${sx}${zi}`} p={[sx * (hw - 0.12), S.wheelR, z]}>
            <Cy r0={S.wheelR + 0.07} h={0.18} r={[0, 0, PI2]} p={[sx * 0.1, 0, 0]} color="#060607" rough={1} />
            <group ref={(w) => {
              wheels.current[(sx > 0 ? 0 : 2) + zi] = w;
            }}>
              <Cy r0={S.wheelR} h={0.26} r={[0, 0, PI2]} seg={28} color="#111214" rough={0.9} />
              <Cy r0={S.wheelR * 0.62} h={0.27} r={[0, 0, PI2]} seg={20} color="#c5c9cf" metal={0.95} rough={0.25} />
              <Bx size={[0.275, S.wheelR * 1.2, 0.04]} color="#3d4046" />
              <Bx size={[0.275, 0.04, S.wheelR * 1.2]} color="#3d4046" />
            </group>
          </G>
        ))
      )}
      {/* lights + details */}
      {[-1, 1].map((sx) => (
        <G key={sx}>
          <Bx size={[0.34, 0.1, 0.05]} p={[sx * (hw - 0.3), S.hl, S.front - 0.02]} color="#fff" emissive={lights ? "#fff6d2" : "#cfd8e0"} ei={lights ? 4 : 0.15} rough={0.1} />
          <Bx size={[0.3, 0.1, 0.05]} p={[sx * (hw - 0.28), S.hl, S.rear + 0.02]} color="#a01010" emissive="#ff1c1c" ei={lights ? 3 : 0.35} rough={0.2} />
          <Bx size={[0.1, 0.1, 0.16]} p={[sx * (hw + 0.07), S.hl + (style === "bus" ? 1.4 : 0.55), S.glass ? S.glass.ws[0][0] + 0.15 : S.front - 0.9]} color={o.color} rough={0.3} />
        </G>
      ))}
      <Bx size={[S.W - 0.2, 0.2, 0.08]} p={[0, 0.38, S.front + 0.0]} color="#17181b" rough={0.6} />
      <Bx size={[S.W - 0.2, 0.2, 0.08]} p={[0, 0.38, S.rear]} color="#17181b" rough={0.6} />
      <Bx size={[0.7, 0.16, 0.03]} p={[0, S.hl - 0.1, S.front + 0.01]} color="#101114" rough={0.4} metal={0.6} />
      {lights && (
        <>
          {[-1, 1].map((sx) => (
            <mesh key={sx} position={[sx * (hw - 0.3), S.hl, S.front + 3.5]} rotation={[PI2, 0, 0]}>
              <coneGeometry args={[1.5, 7, 24, 1, true]} />
              <meshBasicMaterial color="#fff2c8" transparent opacity={0.05} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </>
      )}
      {S.extra === "taxi" && (
        <G p={[0, 1.5, -0.3]}>
          <Bx size={[0.7, 0.18, 0.28]} color="#fff4c0" emissive="#ffe27a" ei={0.6} />
          {taxi && (
            <mesh position={[0, 0, 0.142]}>
              <planeGeometry args={[0.6, 0.14]} />
              <meshBasicMaterial map={taxi} />
            </mesh>
          )}
        </G>
      )}
      {S.extra === "police" && (
        <G p={[0, 1.49, -0.2]}>
          <Bx size={[1.2, 0.08, 0.28]} color="#111" />
          <mesh position={[-0.3, 0.07, 0]}>
            <boxGeometry args={[0.5, 0.08, 0.26]} />
            <meshStandardMaterial ref={redL} color="#400" emissive="#ff1010" emissiveIntensity={0} />
          </mesh>
          <mesh position={[0.3, 0.07, 0]}>
            <boxGeometry args={[0.5, 0.08, 0.26]} />
            <meshStandardMaterial ref={blueL} color="#004" emissive="#1030ff" emissiveIntensity={0} />
          </mesh>
          <pointLight ref={pr} position={[-0.4, 0.3, 0]} color="#ff2020" intensity={0} distance={14} decay={2} />
          <pointLight ref={pb} position={[0.4, 0.3, 0]} color="#2040ff" intensity={0} distance={14} decay={2} />
        </G>
      )}
      {S.extra === "police" && <Bx size={[S.W + 0.005, 0.28, 2.0]} p={[0, 0.7, -0.3]} color="#f2f2f2" rough={0.35} cast={false} />}
      {S.extra === "sports" && (
        <G>
          <Bx size={[1.7, 0.04, 0.35]} p={[0, 1.0, -2.15]} color="#111" />
          {[-1, 1].map((s) => (
            <Bx key={s} size={[0.04, 0.2, 0.3]} p={[s * 0.7, 0.9, -2.1]} color="#111" />
          ))}
        </G>
      )}
      {S.extra === "cargo" && <Bx size={[S.W + 0.04, 0.1, 4.1]} p={[0, 0.55, -1.55]} color="#222" />}
      {S.extra === "bus" &&
        [-1, 1].map((sx) => (
          <G key={sx}>
            <Bx size={[0.01, 0.9, 9.4]} p={[sx * (hw + 0.005), 2.25, -0.2]} color="#0e1218" rough={0.05} metal={0.8} cast={false} />
            <Bx size={[0.01, 1.3, 1.1]} p={[sx * (hw + 0.005), 1.3, 3.6]} color="#0e1218" rough={0.05} metal={0.8} cast={false} />
            <Bx size={[0.012, 0.18, 10.6]} p={[sx * (hw + 0.006), 0.95, 0]} color="#f4f4f4" cast={false} />
          </G>
        ))}
      {S.extra === "pickup" && <Bx size={[S.W - 0.2, 0.1, 1.9]} p={[0, 0.98, -1.55]} color="#222" rough={0.9} />}
    </group>
  );
}

/* --------------------------------- Bikes --------------------------------- */
function Rod({ a, b, r, color = "#2a2c31", metal = 0.6 }: { a: Vec3; b: Vec3; r: number; color?: string; metal?: number }) {
  const { pos, quat, len } = useMemo(() => {
    const A = new THREE.Vector3(...a);
    const B = new THREE.Vector3(...b);
    const d = B.clone().sub(A);
    return { pos: A.clone().add(B).multiplyScalar(0.5), quat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()), len: d.length() };
  }, [a, b]);
  return (
    <mesh position={pos} quaternion={quat} castShadow>
      <cylinderGeometry args={[r, r, len, 8]} />
      <meshStandardMaterial color={color} metalness={metal} roughness={0.4} />
    </mesh>
  );
}

function RollingWheel({ R, r, p, spokes = true, tire = "#101113", rim = "#c5c9cf" }: { R: number; r: number; p: Vec3; spokes?: boolean; tire?: string; rim?: string }) {
  const g = useRef<THREE.Group>(null);
  const prev = useRef<THREE.Vector3 | null>(null);
  const wp = useMemo(() => new THREE.Vector3(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  const fw = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const w = g.current;
    if (!w) return;
    w.updateWorldMatrix(true, false);
    w.getWorldPosition(wp);
    w.parent!.getWorldQuaternion(q);
    fw.set(0, 0, 1).applyQuaternion(q);
    if (prev.current) {
      const dz = wp.clone().sub(prev.current).dot(fw);
      if (Math.abs(dz) < 3) w.rotation.x += dz / R;
    }
    prev.current = wp.clone();
  });
  return (
    <group position={p}>
      <group ref={g}>
        <Tr R={R} r0={r} r={[0, PI2, 0]} seg={32} color={tire} rough={0.9} />
        {spokes && <Cy r0={R - r} h={0.005} r={[0, 0, PI2]} color={rim} metal={0.8} opacity={0.35} />}
        <Cy r0={0.04} h={0.06} r={[0, 0, PI2]} color={rim} metal={0.9} rough={0.3} />
        {spokes && [0, 1, 2, 3, 4, 5].map((i) => <Bx key={i} size={[0.004, (R - r) * 2, 0.004]} r={[(i * Math.PI) / 6, 0, 0]} color={rim} metal={0.9} />)}
      </group>
    </group>
  );
}

export function Motorbike({ o }: { o: SceneObj }) {
  const c = o.color;
  return (
    <G>
      <RollingWheel R={0.31} r={0.1} p={[0, 0.41, 0.72]} spokes={false} />
      <RollingWheel R={0.31} r={0.11} p={[0, 0.41, -0.72]} spokes={false} />
      <Rod a={[0.1, 0.45, 0.72]} b={[0.07, 1.1, 0.42]} r={0.018} color="#9aa0a8" metal={0.9} />
      <Rod a={[-0.1, 0.45, 0.72]} b={[-0.07, 1.1, 0.42]} r={0.018} color="#9aa0a8" metal={0.9} />
      <Bx size={[0.7, 0.04, 0.04]} p={[0, 1.12, 0.4]} color="#17181b" />
      <Cy r0={0.07} h={0.12} p={[0, 1.0, 0.55]} r={[PI2 - 0.3, 0, 0]} color="#d8d8d8" emissive="#fff6d2" ei={0.2} />
      <Sp r0={0.2} s={[0.9, 0.7, 1.4]} p={[0, 0.95, 0.12]} color={c} rough={0.25} metal={0.5} />
      <Bx size={[0.2, 0.08, 0.65]} p={[0, 0.88, -0.38]} color="#17181b" rough={0.8} />
      <Bx size={[0.34, 0.34, 0.45]} p={[0, 0.52, 0.0]} color="#3a3d44" metal={0.8} rough={0.4} />
      <Cy r0={0.04} h={0.8} p={[0.2, 0.36, -0.28]} r={[PI2 + 0.05, 0, 0]} color="#b9bec6" metal={0.95} rough={0.2} />
      <Rod a={[0, 0.5, -0.1]} b={[0, 0.5, -0.72]} r={0.02} />
      <Bx size={[0.14, 0.03, 0.3]} p={[0, 0.78, -0.95]} color={c} rough={0.3} />
      {!!o.params.rider && (
        <G p={[0, 0.34, -0.3]} s={0.95}>
          <Figure color="#222" skin="#d9b08c" pants="#1c1d22" build="athletic" hat="helmet" held="none" pose="drive" speed={1} />
        </G>
      )}
    </G>
  );
}

export function Bicycle({ o }: { o: SceneObj }) {
  const c = o.color;
  return (
    <G>
      <RollingWheel R={0.34} r={0.018} p={[0, 0.36, 0.55]} tire="#18191c" />
      <RollingWheel R={0.34} r={0.018} p={[0, 0.36, -0.55]} tire="#18191c" />
      <Rod a={[0, 0.36, -0.55]} b={[0, 0.6, -0.15]} r={0.014} color={c} />
      <Rod a={[0, 0.6, -0.15]} b={[0, 0.9, -0.2]} r={0.014} color={c} />
      <Rod a={[0, 0.36, -0.55]} b={[0, 0.9, -0.2]} r={0.014} color={c} />
      <Rod a={[0, 0.6, -0.15]} b={[0, 0.9, 0.38]} r={0.016} color={c} />
      <Rod a={[0, 0.9, 0.38]} b={[0, 0.36, 0.55]} r={0.014} color={c} />
      <Rod a={[0, 0.9, 0.38]} b={[0, 0.98, 0.4]} r={0.012} color="#222" />
      <Bx size={[0.5, 0.02, 0.02]} p={[0, 1.0, 0.4]} color="#222" />
      <Bx size={[0.07, 0.025, 0.2]} p={[0, 0.96, -0.2]} color="#17181b" />
      <Cy r0={0.05} h={0.02} p={[0, 0.36, -0.1]} r={[0, 0, PI2]} color="#444" metal={0.8} />
    </G>
  );
}
