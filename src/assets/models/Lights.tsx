import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import type { SceneObj } from "../../types";
import { Bx, Cn, Cy, G, GroundAnchor, Helper, Sp, Tr, noRaycast, placeBar } from "../prims";
import { getLive } from "../../scene/live";
import { useStore } from "../../store";
import { DEG, kelvinToColor } from "../../utils/math";

RectAreaLightUniformsLib.init();

const PI2 = Math.PI / 2;
const SPOT_KINDS = ["fresnel", "leko", "par", "street"];
const POINT_KINDS = ["ball", "lamp", "floorlamp", "chandelier", "sconce"];
const RECT_KINDS = ["softbox", "panel", "tube", "neon", "troffer"];
const FACTOR: Record<string, number> = {
  fresnel: 55,
  leko: 75,
  par: 70,
  street: 90,
  ball: 28,
  lamp: 14,
  floorlamp: 16,
  ring: 16,
  softbox: 11,
  panel: 12,
  tube: 16,
  neon: 12,
  troffer: 10,
  chandelier: 26,
  sconce: 9,
  sun: 0.7,
};

/* ------------------------------ real lights ------------------------------ */
function LightSource({ o, kind, color, on, shadows, pos }: { o: SceneObj; kind: string; color: THREE.Color; on: boolean; shadows: boolean; pos?: [number, number, number] }) {
  const spot = useRef<THREE.SpotLight>(null);
  const point = useRef<THREE.PointLight>(null);
  const rect = useRef<THREE.RectAreaLight>(null);
  const dir = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => {
    const t = new THREE.Object3D();
    t.position.set(0, 0, -6);
    return t;
  }, []);
  const p = o.params;
  const F = FACTOR[kind] ?? 20;
  useFrame(() => {
    const live = getLive(o.id);
    const i = (live.params.intensity ?? (p.intensity as number)) * (on ? 1 : 0) * F;
    if (spot.current) {
      spot.current.intensity = i;
      const a = kind === "ring" ? 80 : live.params.angle ?? (p.angle as number);
      spot.current.angle = Math.min(1.5, (a * DEG) / 2);
    }
    if (point.current) point.current.intensity = i;
    if (rect.current) rect.current.intensity = i;
    if (dir.current) dir.current.intensity = i;
  });
  if (SPOT_KINDS.includes(kind) || kind === "ring")
    return (
      <group position={pos}>
        <primitive object={target} />
        <spotLight
          ref={spot}
          color={color}
          target={target}
          angle={((p.angle as number) * DEG) / 2}
          penumbra={kind === "ring" ? 1 : (p.penumbra as number)}
          decay={2}
          intensity={0}
          castShadow={shadows}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
          shadow-camera-near={0.3}
          shadow-camera-far={45}
        />
      </group>
    );
  if (POINT_KINDS.includes(kind))
    return (
      <pointLight
        ref={point}
        position={pos}
        color={color}
        decay={2}
        intensity={0}
        castShadow={shadows}
        shadow-mapSize-width={512}
        shadow-mapSize-height={512}
        shadow-bias={-0.0006}
        shadow-camera-far={30}
      />
    );
  if (RECT_KINDS.includes(kind))
    return <rectAreaLight ref={rect} position={pos} color={color} width={p.width as number} height={p.height as number} intensity={0} />;
  if (kind === "sun")
    return (
      <group position={pos}>
        <primitive object={target} />
        <directionalLight
          ref={dir}
          color={color}
          target={target}
          intensity={0}
          castShadow={shadows}
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-camera-near={0.5}
          shadow-camera-far={70}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
        />
      </group>
    );
  return null;
}

/* -------------------------------- helpers -------------------------------- */
function SpotCone({ angle, color }: { angle: number; color: string }) {
  const L = 3;
  const r = Math.tan((angle * DEG) / 2) * L;
  return (
    <Helper>
      <mesh rotation={[PI2, 0, 0]} position={[0, 0, -L / 2]} raycast={noRaycast}>
        <coneGeometry args={[Math.min(r, 8), L, 20, 1, true]} />
        <meshBasicMaterial color={color} wireframe transparent opacity={0.22} depthWrite={false} />
      </mesh>
    </Helper>
  );
}

function AimArrow({ color, len = 1.4 }: { color: string; len?: number }) {
  return (
    <Helper>
      <Cy r0={0.006} h={len} p={[0, 0, -len / 2]} r={[PI2, 0, 0]} color={color} emissive={color} ei={1} noRay cast={false} />
      <Cn r0={0.03} h={0.1} p={[0, 0, -len - 0.04]} r={[-PI2, 0, 0]} color={color} emissive={color} ei={1} noRay cast={false} />
    </Helper>
  );
}

function Beam({ angle, color, length = 9 }: { angle: number; color: string; length?: number }) {
  const r = Math.tan((angle * DEG) / 2) * length;
  return (
    <mesh rotation={[PI2, 0, 0]} position={[0, 0, -length / 2]} raycast={noRaycast}>
      <coneGeometry args={[r, length, 32, 1, true]} />
      <meshBasicMaterial color={color} transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* --------------------------------- stand --------------------------------- */
function LightStand() {
  const legs = useRef<(THREE.Mesh | null)[]>([]);
  const col = useRef<THREE.Mesh>(null);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const f = useMemo(() => new THREE.Vector3(), []);
  return (
    <GroundAnchor
      onUpdate={(H) => {
        a.set(0, 0.5, 0);
        b.set(0, Math.max(0.6, H - 0.17), 0);
        placeBar(col.current, a, b, 0.035, 0.035);
        for (let i = 0; i < 3; i++) {
          const ang = (i * Math.PI * 2) / 3 + 0.5;
          f.set(Math.cos(ang) * 0.5, 0.03, Math.sin(ang) * 0.5);
          placeBar(legs.current[i], a, f, 0.025, 0.025);
        }
      }}
    >
      <Cy mref={col} r0={0.5} h={1} color="#2a2c31" metal={0.7} rough={0.35} />
      {[0, 1, 2].map((i) => (
        <Cy
          key={i}
          mref={(m) => {
            legs.current[i] = m;
          }}
          r0={0.5}
          h={1}
          seg={8}
          color="#1a1b1e"
          metal={0.6}
          rough={0.4}
        />
      ))}
      {[0, 1, 2].map((i) => {
        const ang = (i * Math.PI * 2) / 3 + 0.5;
        return <Sp key={"w" + i} r0={0.03} p={[Math.cos(ang) * 0.5, 0.03, Math.sin(ang) * 0.5]} color="#0a0a0b" />;
      })}
    </GroundAnchor>
  );
}

/* --------------------------------- fixtures ------------------------------- */
const dark = { color: "#1a1b1e", rough: 0.5, metal: 0.5 };

function Yoke({ w = 0.15, h = 0.26, z = 0.1 }) {
  return (
    <G>
      <Bx size={[0.018, h, 0.018]} p={[w, 0, z]} {...dark} />
      <Bx size={[0.018, h, 0.018]} p={[-w, 0, z]} {...dark} />
      <Bx size={[w * 2 + 0.018, 0.018, 0.018]} p={[0, -h / 2, z]} {...dark} />
      <Cy r0={0.012} h={0.05} p={[0, -h / 2 - 0.03, z]} {...dark} />
    </G>
  );
}

function Fresnel({ on, col, long }: { on: boolean; col: string; long?: boolean }) {
  const L = long ? 0.5 : 0.3;
  return (
    <G>
      <Cy r0={long ? 0.09 : 0.115} h={L} p={[0, 0, L / 2 - 0.03]} r={[PI2, 0, 0]} {...dark} />
      <Cy r0={long ? 0.1 : 0.125} h={0.04} p={[0, 0, -0.025]} r={[PI2, 0, 0]} color="#0e0f11" rough={0.5} metal={0.6} />
      <Cy r0={long ? 0.08 : 0.103} h={0.008} p={[0, 0, -0.045]} r={[PI2, 0, 0]} color="#cfe0ff" rough={0.05} metal={0.2} emissive={col} ei={on ? 2.2 : 0} />
      {Array.from({ length: 6 }, (_, i) => (
        <Bx key={i} size={[0.23, 0.012, 0.014]} p={[0, 0.0, L - 0.06 - i * 0.02]} r={[0, 0, 0]} s={[1, 1.1, 1]} {...dark} />
      ))}
      <Yoke w={long ? 0.12 : 0.15} z={0.12} />
      {!long && (
        <>
          <Bx size={[0.23, 0.004, 0.1]} p={[0, 0.135, -0.085]} r={[-0.55, 0, 0]} color="#0b0b0c" />
          <Bx size={[0.23, 0.004, 0.1]} p={[0, -0.135, -0.085]} r={[0.55, 0, 0]} color="#0b0b0c" />
          <Bx size={[0.004, 0.23, 0.1]} p={[0.135, 0, -0.085]} r={[0, 0.55, 0]} color="#0b0b0c" />
          <Bx size={[0.004, 0.23, 0.1]} p={[-0.135, 0, -0.085]} r={[0, -0.55, 0]} color="#0b0b0c" />
        </>
      )}
    </G>
  );
}

function Par({ on, col }: { on: boolean; col: string }) {
  return (
    <G>
      <Cy r0={0.14} h={0.26} p={[0, 0, 0.1]} r={[PI2, 0, 0]} color="#2a2c31" rough={0.4} metal={0.7} />
      <Cy r0={0.145} h={0.03} p={[0, 0, -0.03]} r={[PI2, 0, 0]} color="#0e0f11" metal={0.6} />
      <Cy r0={0.115} h={0.006} p={[0, 0, -0.046]} r={[PI2, 0, 0]} color="#fff" emissive={col} ei={on ? 2 : 0} />
      <Yoke w={0.17} h={0.3} z={0.08} />
    </G>
  );
}

function Softbox({ w, h, on, col }: { w: number; h: number; on: boolean; col: string }) {
  const d = 0.5 * Math.max(0.5, Math.min(w, h) / 0.6 + 0.2);
  const geo = useMemo(() => {
    const g = new THREE.BoxGeometry(w, h, d);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      if (pos.getZ(i) > 0) {
        pos.setX(i, pos.getX(i) * 0.22);
        pos.setY(i, pos.getY(i) * 0.22);
      }
    }
    g.computeVertexNormals();
    return g;
  }, [w, h, d]);
  return (
    <G>
      <mesh geometry={geo} position={[0, 0, d / 2]} castShadow>
        <meshStandardMaterial color="#0d0d0f" roughness={0.85} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, -0.003]}>
        <planeGeometry args={[w - 0.01, h - 0.01]} />
        <meshStandardMaterial color="#f4f4f4" emissive={col} emissiveIntensity={on ? 1.6 : 0} side={THREE.DoubleSide} roughness={0.9} />
      </mesh>
      <Bx size={[w + 0.02, 0.02, 0.02]} p={[0, h / 2, -0.002]} color="#050506" />
      <Bx size={[w + 0.02, 0.02, 0.02]} p={[0, -h / 2, -0.002]} color="#050506" />
      <Bx size={[0.02, h, 0.02]} p={[w / 2, 0, -0.002]} color="#050506" />
      <Bx size={[0.02, h, 0.02]} p={[-w / 2, 0, -0.002]} color="#050506" />
      <Cy r0={0.07} h={0.12} p={[0, 0, d + 0.04]} r={[PI2, 0, 0]} {...dark} />
      <Bx size={[0.02, 0.2, 0.02]} p={[0, -0.1, d]} {...dark} />
    </G>
  );
}

function Panel({ w, h, on, col }: { w: number; h: number; on: boolean; col: string }) {
  return (
    <G>
      <Bx size={[w + 0.04, h + 0.04, 0.06]} p={[0, 0, 0.03]} color="#1c1d21" rough={0.5} metal={0.4} />
      <mesh position={[0, 0, -0.002]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#f6f6f6" emissive={col} emissiveIntensity={on ? 1.6 : 0} roughness={0.6} side={THREE.DoubleSide} />
      </mesh>
      {Array.from({ length: Math.max(2, Math.round(w / 0.1)) }, (_, i) => (
        <Bx key={i} size={[0.004, h, 0.004]} p={[-w / 2 + ((i + 0.5) * w) / Math.max(2, Math.round(w / 0.1)), 0, -0.004]} color="#fff" opacity={0.2} noRay />
      ))}
      <Yoke w={w / 2 + 0.05} h={h * 0.6} z={0.04} />
    </G>
  );
}

function Tube({ w, h, on, col }: { w: number; h: number; on: boolean; col: string }) {
  const n = Math.max(1, Math.round(w / 0.09));
  return (
    <G>
      <Bx size={[w + 0.05, h + 0.06, 0.07]} p={[0, 0, 0.04]} color="#1c1d21" rough={0.5} metal={0.4} />
      {Array.from({ length: n }, (_, i) => (
        <Cy key={i} r0={0.016} h={h} p={[-w / 2 + ((i + 0.5) * w) / n, 0, -0.006]} color="#fff" emissive={col} ei={on ? 2.4 : 0} seg={10} />
      ))}
    </G>
  );
}

function Ring({ on, col }: { on: boolean; col: string }) {
  return (
    <G>
      <Tr R={0.22} r0={0.035} seg={40} color="#f6f6f6" emissive={col} ei={on ? 2.2 : 0} rough={0.5} />
      <Tr R={0.255} r0={0.012} seg={40} p={[0, 0, 0.02]} color="#1c1d21" />
      <Cy r0={0.04} h={0.04} p={[0, 0, 0.05]} r={[PI2, 0, 0]} {...dark} />
      <Bx size={[0.07, 0.14, 0.01]} p={[0, 0, 0.0]} color="#0a0a0b" rough={0.2} metal={0.8} />
    </G>
  );
}

function Ball({ on, col }: { on: boolean; col: string }) {
  return (
    <G>
      <mesh>
        <sphereGeometry args={[0.32, 28, 20]} />
        <meshStandardMaterial color="#fdf7e8" emissive={col} emissiveIntensity={on ? 1.5 : 0} roughness={0.9} transparent opacity={0.94} />
      </mesh>
      <Cy r0={0.035} h={0.05} p={[0, 0.32, 0]} {...dark} />
      <Cy r0={0.004} h={0.8} p={[0, 0.74, 0]} color="#111" />
    </G>
  );
}

function Sun({ on, col }: { on: boolean; col: string }) {
  return (
    <G>
      <Cy r0={0.28} h={0.45} p={[0, 0, 0.18]} r={[PI2, 0, 0]} {...dark} />
      <Cy r0={0.3} h={0.05} p={[0, 0, -0.06]} r={[PI2, 0, 0]} color="#0e0f11" />
      <Cy r0={0.24} h={0.01} p={[0, 0, -0.09]} r={[PI2, 0, 0]} color="#fff" emissive={col} ei={on ? 2.5 : 0} />
      <Yoke w={0.34} h={0.62} z={0.2} />
      <Bx size={[0.4, 0.3, 0.3]} p={[0, 0, 0.55]} color="#2a2c31" metal={0.5} rough={0.5} />
    </G>
  );
}

function Lamp({ on, col, floor }: { on: boolean; col: string; floor?: boolean }) {
  const H = floor ? 1.5 : 0.36;
  return (
    <G>
      <Cy r0={floor ? 0.16 : 0.09} h={0.03} p={[0, 0.015, 0]} color="#2a2420" rough={0.4} metal={0.5} />
      <Cy r0={0.012} h={H} p={[0, H / 2, 0]} color="#b59a63" metal={0.9} rough={0.3} />
      <mesh position={[0, H + (floor ? 0.1 : 0.06), 0]}>
        <cylinderGeometry args={[floor ? 0.17 : 0.11, floor ? 0.2 : 0.17, floor ? 0.3 : 0.22, 28, 1, true]} />
        <meshStandardMaterial color="#f3e7cf" emissive={col} emissiveIntensity={on ? 1.4 : 0} side={THREE.DoubleSide} roughness={0.9} transparent opacity={0.96} />
      </mesh>
    </G>
  );
}

function Neon({ w, h, on, col }: { w: number; h: number; on: boolean; col: string }) {
  void w;
  return (
    <G>
      <Cy r0={0.014} h={h} color="#fff" emissive={col} ei={on ? 3 : 0} seg={12} />
      <Cy r0={0.006} h={h + 0.1} p={[0, 0, 0.02]} color="#222" />
    </G>
  );
}

function Street({ on, col }: { on: boolean; col: string }) {
  return (
    <G>
      <Cy rt={0.05} rb={0.08} h={5.2} p={[0, 2.6, 0]} color="#2a2d33" metal={0.6} rough={0.45} />
      <Cy r0={0.03} h={1.2} p={[0.55, 5.18, 0]} r={[0, 0, PI2]} color="#2a2d33" metal={0.6} />
      <Bx size={[0.5, 0.07, 0.22]} p={[1.15, 5.2, 0]} color="#1c1d21" metal={0.5} rough={0.5} />
      <Bx size={[0.46, 0.006, 0.18]} p={[1.15, 5.158, 0]} color="#fff" emissive={col} ei={on ? 2.5 : 0} />
    </G>
  );
}

function Chandelier({ on, col }: { on: boolean; col: string }) {
  const arms = 8;
  return (
    <G>
      <Cy r0={0.006} h={1.2} p={[0, 0.65, 0]} color="#222" />
      <Cy r0={0.07} h={0.06} p={[0, 0.0, 0]} color="#b59a63" metal={0.9} rough={0.25} />
      <Sp r0={0.06} p={[0, -0.12, 0]} color="#b59a63" metal={0.9} rough={0.25} />
      <Tr R={0.42} r0={0.012} p={[0, -0.18, 0]} r={[PI2, 0, 0]} seg={36} color="#b59a63" metal={0.9} rough={0.25} />
      <Tr R={0.26} r0={0.01} p={[0, -0.05, 0]} r={[PI2, 0, 0]} seg={28} color="#b59a63" metal={0.9} rough={0.25} />
      {Array.from({ length: arms }, (_, i) => {
        const a = (i / arms) * Math.PI * 2;
        const x = Math.cos(a);
        const z = Math.sin(a);
        return (
          <G key={i}>
            <Cy r0={0.006} h={0.34} p={[x * 0.2, -0.1, z * 0.2]} r={[z * 0.9, 0, -x * 0.9]} color="#b59a63" metal={0.9} rough={0.25} seg={6} />
            <Cy r0={0.014} h={0.05} p={[x * 0.42, -0.14, z * 0.42]} color="#e9dcc0" rough={0.6} seg={8} />
            <Sp r0={0.022} p={[x * 0.42, -0.1, z * 0.42]} s={[1, 1.5, 1]} color="#fff" emissive={col} ei={on ? 3 : 0} seg={8} cast={false} />
            <Sp r0={0.018} p={[x * 0.42, -0.3, z * 0.42]} s={[1, 1.8, 1]} color="#eaf4ff" rough={0.05} opacity={0.6} seg={8} cast={false} />
            <Sp r0={0.014} p={[x * 0.26, -0.22, z * 0.26]} s={[1, 1.8, 1]} color="#eaf4ff" rough={0.05} opacity={0.6} seg={8} cast={false} />
          </G>
        );
      })}
      <Sp r0={0.05} p={[0, -0.3, 0]} s={[1, 1.6, 1]} color="#eaf4ff" rough={0.05} opacity={0.6} cast={false} />
      <Sp r0={0.09} p={[0, -0.1, 0]} color="#fff" emissive={col} ei={on ? 1.6 : 0} cast={false} />
    </G>
  );
}

function Troffer({ w, h, on, col }: { w: number; h: number; on: boolean; col: string }) {
  return (
    <G>
      <Bx size={[w + 0.04, h + 0.04, 0.012]} p={[0, 0, 0.006]} color="#d6d8dc" rough={0.5} metal={0.3} />
      <mesh position={[0, 0, -0.001]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#f6f6f6" emissive={col} emissiveIntensity={on ? 1.5 : 0} side={THREE.DoubleSide} />
      </mesh>
    </G>
  );
}

function Sconce({ on, col }: { on: boolean; col: string }) {
  return (
    <G>
      <Bx size={[0.08, 0.2, 0.012]} p={[0, 0, 0.006]} color="#b59a63" metal={0.9} rough={0.3} />
      <Cy rt={0.045} rb={0.07} h={0.16} p={[0, 0.05, 0.08]} color="#f3e7cf" emissive={col} ei={on ? 1.3 : 0} rough={0.9} seg={16} />
      <Cy r0={0.008} h={0.1} p={[0, -0.04, 0.05]} r={[PI2, 0, 0]} color="#b59a63" metal={0.9} />
    </G>
  );
}

/* ---------------------------------- main --------------------------------- */
export default function LightModel({ o, preview }: { o: SceneObj; preview?: boolean }) {
  const p = o.params;
  const kind = p.kind as string;
  const on = p.on !== false;
  const globalShadows = useStore((s) => s.settings.shadows);
  const color = useMemo(() => kelvinToColor(p.temp as number).multiply(new THREE.Color(o.color)), [p.temp, o.color]);
  const hex = "#" + color.getHexString();
  const shadows = globalShadows && !!p.shadows && !preview;
  const w = p.width as number;
  const h = p.height as number;
  const stand = !!p.stand && ["fresnel", "leko", "par", "softbox", "panel", "tube", "ring"].includes(kind);
  const angle = p.angle as number;
  const rectOffset: [number, number, number] = [0, 0, -0.012];

  let fixture: React.ReactNode = null;
  let src: React.ReactNode = null;
  let srcPos: [number, number, number] | undefined = [0, 0, -0.06];
  switch (kind) {
    case "fresnel":
      fixture = <Fresnel on={on} col={hex} />;
      break;
    case "leko":
      fixture = <Fresnel on={on} col={hex} long />;
      break;
    case "par":
      fixture = <Par on={on} col={hex} />;
      break;
    case "softbox":
      fixture = <Softbox w={w} h={h} on={on} col={hex} />;
      srcPos = rectOffset;
      break;
    case "panel":
      fixture = <Panel w={w} h={h} on={on} col={hex} />;
      srcPos = rectOffset;
      break;
    case "tube":
      fixture = <Tube w={w} h={h} on={on} col={hex} />;
      srcPos = [0, 0, -0.03];
      break;
    case "ring":
      fixture = <Ring on={on} col={hex} />;
      srcPos = [0, 0, 0.02];
      break;
    case "ball":
      fixture = <Ball on={on} col={hex} />;
      srcPos = [0, 0, 0];
      break;
    case "sun":
      fixture = <Sun on={on} col={hex} />;
      srcPos = [0, 0, -0.1];
      break;
    case "lamp":
      fixture = <Lamp on={on} col={hex} />;
      srcPos = [0, 0.4, 0];
      break;
    case "floorlamp":
      fixture = <Lamp on={on} col={hex} floor />;
      srcPos = [0, 1.55, 0];
      break;
    case "neon":
      fixture = <Neon w={w} h={h} on={on} col={hex} />;
      srcPos = [0, 0, -0.04];
      break;
    case "street":
      fixture = <Street on={on} col={hex} />;
      srcPos = [1.15, 5.1, 0];
      break;
    case "chandelier":
      fixture = <Chandelier on={on} col={hex} />;
      srcPos = [0, -0.2, 0];
      break;
    case "troffer":
      fixture = <Troffer w={w} h={h} on={on} col={hex} />;
      srcPos = [0, 0, -0.012];
      break;
    case "sconce":
      fixture = <Sconce on={on} col={hex} />;
      srcPos = [0, 0.1, 0.12];
      break;
  }
  const isStreet = kind === "street";
  if (!preview) {
    src = isStreet ? (
      <group position={srcPos} rotation={[-PI2, 0, 0]}>
        <LightSource o={o} kind={kind} color={color} on={on} shadows={shadows} />
      </group>
    ) : (
      <LightSource o={o} kind={kind} color={color} on={on} shadows={shadows} pos={srcPos} />
    );
  }
  const showCone = !preview && SPOT_KINDS.includes(kind) && !isStreet;
  const showArrow = !preview && !POINT_KINDS.includes(kind) && !isStreet && kind !== "neon" && kind !== "troffer";
  return (
    <group rotation={kind === "troffer" ? [-PI2, 0, 0] : undefined}>
      {fixture}
      {stand && <LightStand />}
      {src}
      {showCone && <SpotCone angle={angle} color={hex} />}
      {showArrow && <AimArrow color={hex} len={kind === "sun" ? 4 : 1.2} />}
      {!preview && !!p.beam && on && SPOT_KINDS.includes(kind) && !isStreet && <Beam angle={angle} color={hex} />}
      {!preview && !!p.beam && on && isStreet && (
        <group position={srcPos} rotation={[-PI2, 0, 0]}>
          <Beam angle={angle} color={hex} length={5.2} />
        </group>
      )}
    </group>
  );
}
