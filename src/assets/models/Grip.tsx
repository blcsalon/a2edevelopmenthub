import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import type { SceneObj } from "../../types";
import { Bx, Cy, G, GroundAnchor, Helper, Sp, Tr, noRaycast, placeBar } from "../prims";
import { makeTextTexture, screenTexture } from "../textures";
import { Chair } from "./Furniture";
import { getLive } from "../../scene/live";
import { useStore } from "../../store";
import { DEG, rng } from "../../utils/math";

const PI2 = Math.PI / 2;

/* ---------------------------------- Sign --------------------------------- */
export function Sign({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const text = (o.params.text as string) || " ";
  const w = o.params.width as number;
  const glow = o.params.glow as number;
  const c = o.color;
  const tex = useMemo(() => {
    if (kind === "neon") return makeTextTexture(text, "#ffffff", null, 1024, 256, "bold 150px 'Brush Script MT', 'Segoe Script', cursive");
    if (kind === "board") return makeTextTexture(text, "#16181d", null, 1024, 512);
    if (kind === "marquee") return makeTextTexture(text, "#16181d", null, 1024, 256);
    return makeTextTexture(text, "#ffffff", null, 1024, 512);
  }, [text, kind]);
  const h = kind === "billboard" ? w * 0.45 : kind === "board" ? w * 0.5 : kind === "marquee" ? w * 0.28 : w * 0.25;
  if (kind === "neon")
    return (
      <G>
        <Bx size={[w, h, 0.03]} p={[0, 0, -0.02]} color="#101114" rough={0.8} />
        <mesh position={[0, 0, 0.002]}>
          <planeGeometry args={[w * 0.96, h * 0.96]} />
          <meshBasicMaterial map={tex} color={new THREE.Color(c).multiplyScalar(glow)} transparent toneMapped={false} />
        </mesh>
      </G>
    );
  if (kind === "marquee") {
    const n = Math.round(w / 0.16);
    return (
      <G>
        <Bx size={[w, h, 0.2]} color="#222" rough={0.5} />
        <mesh position={[0, 0, 0.101]}>
          <planeGeometry args={[w - 0.2, h - 0.2]} />
          <meshStandardMaterial map={tex} color="#fff" emissive={c} emissiveMap={tex} emissiveIntensity={0.4} roughness={0.6} />
        </mesh>
        <Bx size={[w - 0.2, h - 0.2, 0.004]} p={[0, 0, 0.1]} color={c} />
        {Array.from({ length: n }, (_, i) => (
          <G key={i}>
            <Sp r0={0.025} p={[-w / 2 + 0.08 + (i * (w - 0.16)) / (n - 1), h / 2 - 0.05, 0.11]} color="#fff" emissive="#ffd88a" ei={glow * 1.4} seg={8} cast={false} />
            <Sp r0={0.025} p={[-w / 2 + 0.08 + (i * (w - 0.16)) / (n - 1), -h / 2 + 0.05, 0.11]} color="#fff" emissive="#ffd88a" ei={glow * 1.4} seg={8} cast={false} />
          </G>
        ))}
      </G>
    );
  }
  if (kind === "billboard")
    return (
      <G>
        <Bx size={[w, h, 0.25]} p={[0, 0, 0]} color="#1b1c20" rough={0.6} />
        <mesh position={[0, 0, 0.13]}>
          <planeGeometry args={[w - 0.2, h - 0.2]} />
          <meshStandardMaterial color={c} roughness={0.7} />
        </mesh>
        <mesh position={[0, 0, 0.131]}>
          <planeGeometry args={[w - 0.4, (h - 0.2) * 0.8]} />
          <meshStandardMaterial map={tex} transparent roughness={0.7} />
        </mesh>
        {[-1, 1].map((s) => (
          <Cy key={s} r0={0.14} h={5} p={[s * w * 0.3, -h / 2 - 2.5 + 0.0, -0.1]} color="#3a3d44" metal={0.6} rough={0.5} />
        ))}
        <Bx size={[w, 0.08, 0.5]} p={[0, -h / 2 - 0.05, -0.2]} color="#3a3d44" metal={0.6} />
      </G>
    );
  return (
    <G>
      <Cy r0={0.03} h={1.2} p={[-w * 0.3, -h / 2 - 0.3, 0]} color="#5a4130" />
      <Cy r0={0.03} h={1.2} p={[w * 0.3, -h / 2 - 0.3, 0]} color="#5a4130" />
      <Bx size={[w, h, 0.04]} color={c} rough={0.6} />
      <mesh position={[0, 0, 0.022]}>
        <planeGeometry args={[w * 0.92, h * 0.9]} />
        <meshStandardMaterial map={tex} transparent roughness={0.6} />
      </mesh>
    </G>
  );
}

/* --------------------------------- C-Stand ------------------------------- */
export function CStand({ o }: { o: SceneObj }) {
  const H = o.params.height as number;
  const att = o.params.attach as string;
  const ang = (o.params.armAngle as number) * DEG;
  const c = o.color;
  const steel = { color: "#9aa0a8", metal: 0.9, rough: 0.3 };
  return (
    <G>
      {[0, 1, 2].map((i) => {
        const a = (i * Math.PI * 2) / 3 + 0.4;
        return (
          <G key={i} r={[0, a, 0]}>
            <Cy r0={0.012} h={0.62} p={[0, 0.2, 0.28]} r={[1.0, 0, 0]} {...steel} />
            <Sp r0={0.028} p={[0, 0.03, 0.52]} color="#0a0a0b" />
          </G>
        );
      })}
      <Cy r0={0.03} h={0.2} p={[0, 0.3, 0]} color="#b72c2c" rough={0.6} />
      <Cy r0={0.018} h={H} p={[0, H / 2 + 0.1, 0]} {...steel} />
      <Cy r0={0.03} h={0.06} p={[0, H * 0.45, 0]} color="#111" />
      <G p={[0, H + 0.1, 0]}>
        <Cy r0={0.04} h={0.06} r={[0, 0, PI2]} color="#d0d3d8" metal={0.9} rough={0.3} />
        <G r={[0, 0, ang]}>
          <Cy r0={0.011} h={1.1} p={[0.5, 0, 0]} r={[0, 0, PI2]} {...steel} />
          <Sp r0={0.022} p={[1.05, 0, 0]} color="#d0d3d8" metal={0.9} rough={0.3} />
          <G p={[0.95, 0, 0]} r={[0, 0, -ang]}>
            {att === "flag" && (
              <G>
                <Bx size={[0.46, 0.62, 0.012]} p={[0, 0.0, 0]} color={c} rough={0.95} />
                <Bx size={[0.48, 0.02, 0.02]} p={[0, 0.31, 0]} color="#777" metal={0.8} />
                <Bx size={[0.48, 0.02, 0.02]} p={[0, -0.31, 0]} color="#777" metal={0.8} />
              </G>
            )}
            {att === "floppy" && <Bx size={[1.2, 1.2, 0.01]} color={c} rough={0.95} />}
            {att === "silk" && (
              <G>
                <Bx size={[1.15, 1.15, 0.006]} color="#f3efe4" rough={1} opacity={0.55} />
                {[-1, 1].map((s) => (
                  <G key={s}>
                    <Bx size={[1.2, 0.025, 0.025]} p={[0, s * 0.59, 0]} color="#777" metal={0.8} />
                    <Bx size={[0.025, 1.2, 0.025]} p={[s * 0.59, 0, 0]} color="#777" metal={0.8} />
                  </G>
                ))}
              </G>
            )}
            {att === "net" && (
              <G>
                <Bx size={[0.9, 0.9, 0.006]} color={c} rough={1} opacity={0.5} />
                <Bx size={[0.92, 0.025, 0.025]} p={[0, 0.45, 0]} color="#777" metal={0.8} />
                <Bx size={[0.92, 0.025, 0.025]} p={[0, -0.45, 0]} color="#777" metal={0.8} />
              </G>
            )}
            {att === "bounce" && <Bx size={[0.8, 0.8, 0.012]} color="#f1f1ee" rough={0.9} />}
            {att === "scrim" && <Cy r0={0.3} h={0.01} r={[PI2, 0, 0]} color="#f3efe4" opacity={0.5} />}
          </G>
        </G>
      </G>
    </G>
  );
}

/* ---------------------------------- Bounce ------------------------------- */
const BOUNCE: Record<string, { color: string; metal: number; rough: number; opacity?: number; emissive?: string }> = {
  white: { color: "#f4f4f1", metal: 0, rough: 0.9 },
  silver: { color: "#d6dade", metal: 1, rough: 0.12 },
  gold: { color: "#e0b84e", metal: 1, rough: 0.2 },
  black: { color: "#0e0e10", metal: 0, rough: 1 },
  silk: { color: "#f2eee3", metal: 0, rough: 1, opacity: 0.55 },
};
export function Bounce({ o }: { o: SceneObj }) {
  const w = o.params.width as number;
  const h = o.params.height as number;
  const lift = o.params.lift as number;
  const b = BOUNCE[o.params.kind as string] ?? BOUNCE.white;
  return (
    <G>
      <G p={[0, lift + h / 2, 0]}>
        <Bx size={[w, h, 0.03]} color={b.color} metal={b.metal} rough={b.rough} opacity={b.opacity} />
        <Bx size={[w + 0.03, 0.03, 0.04]} p={[0, h / 2, 0]} color={o.color} metal={0.4} />
        <Bx size={[w + 0.03, 0.03, 0.04]} p={[0, -h / 2, 0]} color={o.color} metal={0.4} />
        <Bx size={[0.03, h, 0.04]} p={[w / 2, 0, 0]} color={o.color} metal={0.4} />
        <Bx size={[0.03, h, 0.04]} p={[-w / 2, 0, 0]} color={o.color} metal={0.4} />
      </G>
      {!!o.params.stands &&
        [-1, 1].map((s) => (
          <G key={s} p={[s * w * 0.32, 0, -0.18]}>
            <Cy r0={0.016} h={lift + h * 0.8} p={[0, (lift + h * 0.8) / 2, 0]} color="#9aa0a8" metal={0.9} rough={0.3} />
            {[0, 1, 2].map((i) => (
              <Cy key={i} r0={0.012} h={0.55} p={[Math.cos(i * 2.09) * 0.2, 0.15, Math.sin(i * 2.09) * 0.2]} r={[Math.sin(i * 2.09) * 0.9, 0, -Math.cos(i * 2.09) * 0.9]} color="#9aa0a8" metal={0.9} />
            ))}
            <Cy r0={0.014} h={0.2} p={[0, lift + h * 0.55, 0.1]} r={[PI2, 0, 0]} color="#9aa0a8" metal={0.9} />
          </G>
        ))}
    </G>
  );
}

/* --------------------------------- misc gear ----------------------------- */
export function AppleBox({ o }: { o: SceneObj }) {
  const c = o.color;
  const box = (h: number, y: number, rot = 0, key?: string) => (
    <G key={key} p={[0, y + h / 2, 0]} r={[0, rot, 0]}>
      <Bx size={[0.51, h, 0.31]} color={c} rough={0.6} />
      {h > 0.04 && <Bx size={[0.12, h * 0.35, 0.002]} p={[0, 0, 0.1555]} color="#111" cast={false} />}
      {h > 0.04 && <Bx size={[0.12, h * 0.35, 0.002]} p={[0, 0, -0.1555]} color="#111" cast={false} />}
    </G>
  );
  switch (o.params.kind as string) {
    case "full":
      return box(0.2, 0);
    case "half":
      return box(0.1, 0);
    case "quarter":
      return box(0.05, 0);
    case "pancake":
      return box(0.025, 0);
    default:
      return (
        <G>
          {box(0.2, 0, 0, "a")}
          {box(0.1, 0.2, 0.15, "b")}
          {box(0.05, 0.3, -0.1, "c")}
          {box(0.025, 0.35, 0.3, "d")}
        </G>
      );
  }
}

export function Sandbag({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.count as number);
  return (
    <G>
      {Array.from({ length: n }, (_, i) => (
        <Sp key={i} r0={1} s={[0.26, 0.07, 0.15]} p={[(i % 2) * 0.05, 0.07 + Math.floor(i / 2) * 0.12, 0]} r={[0, i * 0.7, 0]} color={o.color} rough={1} seg={16} />
      ))}
    </G>
  );
}

export function MonitorCart({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.monitors as number);
  const tex = screenTexture("bars");
  const w = 0.9;
  return (
    <G>
      {[-1, 1].map((s) => (
        <Bx key={s} size={[0.04, 1.4, 0.04]} p={[s * w * 0.5, 0.78, 0]} color={o.color} metal={0.5} />
      ))}
      {[0.28, 0.75, 1.3].map((y) => (
        <Bx key={y} size={[w + 0.1, 0.03, 0.6]} p={[0, y, 0]} color="#2a2d33" rough={0.5} metal={0.4} />
      ))}
      {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} r0={0.06} h={0.04} p={[sx * w * 0.5, 0.06, sz * 0.25]} r={[0, 0, PI2]} color="#0a0a0b" />))}
      {Array.from({ length: n }, (_, i) => {
        const mw = Math.min(0.5, (w - 0.1) / n);
        const x = -w / 2 + 0.1 + mw / 2 + (i * (w - 0.1)) / n;
        return (
          <G key={i} p={[x, 1.32, 0.05]} r={[-0.15, 0, 0]}>
            <Bx size={[mw, mw * 0.62, 0.04]} p={[0, mw * 0.31 + 0.03, 0]} color="#111216" />
            <mesh position={[0, mw * 0.31 + 0.03, 0.021]}>
              <planeGeometry args={[mw - 0.03, mw * 0.62 - 0.03]} />
              <meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={1} />
            </mesh>
          </G>
        );
      })}
      <Bx size={[0.4, 0.14, 0.3]} p={[0, 0.85, 0]} color="#17181b" />
      {!!o.params.chairs && [-0.5, 0.5].map((x) => (
        <G key={x} p={[x, 0, 1.0]} r={[0, Math.PI, 0]}>
          <Chair o={{ ...o, params: { kind: "directors" }, color: "#1d1d20" }} />
        </G>
      ))}
    </G>
  );
}

export function Boom({ o }: { o: SceneObj }) {
  const L = o.params.pole as number;
  return (
    <G>
      <Cy r0={0.05} h={0.3} p={[0, 0, 0.12]} r={[PI2, 0, 0]} color="#9a9a96" rough={1} />
      <Cy r0={0.058} h={0.26} p={[0, 0, 0.12]} r={[PI2, 0, 0]} color="#7d7d79" rough={1} opacity={0.55} />
      <Tr R={0.065} r0={0.006} p={[0, 0, 0.3]} color="#17181b" />
      <Cy r0={0.013} h={L} p={[0, 0, 0.3 + L / 2]} r={[PI2, 0, 0]} color={o.color} metal={0.7} rough={0.35} />
      <Cy r0={0.02} h={0.3} p={[0, 0, 0.3 + L - 0.15]} r={[PI2, 0, 0]} color="#111" rough={0.9} />
    </G>
  );
}

export function Clapper({ o }: { o: SceneObj }) {
  const stick = useRef<THREE.Group>(null);
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 384;
    const g = c.getContext("2d")!;
    g.fillStyle = "#15161a";
    g.fillRect(0, 0, 512, 384);
    g.strokeStyle = "#fff";
    g.lineWidth = 3;
    g.fillStyle = "#fff";
    g.font = "bold 26px monospace";
    const rows = ["PROD", "SCENE", "TAKE", "ROLL", "DIR", "CAM"];
    const vals: Record<string, string> = { SCENE: String(o.params.scene), TAKE: String(o.params.take), PROD: "PREVIZ STUDIO" };
    rows.forEach((r, i) => {
      const y = 10 + i * 61;
      g.strokeRect(8, y, 496, 56);
      g.fillText(r, 18, y + 38);
      g.font = "bold 36px monospace";
      g.fillText(vals[r] ?? "", 150, y + 40);
      g.font = "bold 26px monospace";
    });
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [o.params.scene, o.params.take]);
  const stripes = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 32;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 256, 32);
    g.fillStyle = "#111";
    for (let i = -2; i < 10; i++) {
      g.beginPath();
      g.moveTo(i * 32, 32);
      g.lineTo(i * 32 + 16, 32);
      g.lineTo(i * 32 + 48, 0);
      g.lineTo(i * 32 + 32, 0);
      g.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useFrame(() => {
    const clap = getLive(o.id).params.clap ?? (o.params.clap as number);
    if (stick.current) stick.current.rotation.z = (1 - clap) * 0.5;
  });
  return (
    <G>
      <mesh position={[0, 0, 0]} castShadow>
        <boxGeometry args={[0.3, 0.225, 0.014]} />
        <meshStandardMaterial map={tex} roughness={0.7} />
      </mesh>
      <Bx size={[0.3, 0.03, 0.016]} p={[0, 0.1275, 0]} color="#15161a" />
      <group ref={stick} position={[-0.15, 0.1425, 0]}>
        <mesh position={[0.15, 0.015, 0]} castShadow>
          <boxGeometry args={[0.3, 0.03, 0.016]} />
          <meshStandardMaterial map={stripes} roughness={0.6} />
        </mesh>
      </group>
      <Sp r0={0.01} p={[-0.15, 0.1425, 0.0]} color="#888" metal={0.9} />
    </G>
  );
}

export function Cable({ o }: { o: SceneObj }) {
  const L = o.params.length as number;
  const sag = o.params.sag as number;
  const geo = useMemo(() => {
    const r = rng(Math.round(L * 7));
    const pts: THREE.Vector3[] = [];
    const n = Math.max(6, Math.round(L * 1.5));
    for (let i = 0; i <= n; i++) {
      pts.push(new THREE.Vector3(-L / 2 + (i * L) / n, 0.014, Math.sin(i * 0.8) * sag + (r() - 0.5) * sag * 0.6));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 6, 0.012, 8, false);
  }, [L, sag]);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial color={o.color} roughness={0.6} />
    </mesh>
  );
}

export function Ladder({ o }: { o: SceneObj }) {
  const H = o.params.height as number;
  const t = 0.3;
  const len = H / Math.cos(t);
  const rungs = Math.max(3, Math.floor(H / 0.28));
  return (
    <G>
      {[-1, 1].map((s) => (
        <G key={s}>
          <Bx size={[0.045, len, 0.02]} p={[s * 0.22, H / 2, 0.15 - 0.0]} r={[-t * 0.0, 0, 0]} color={o.color} metal={0.8} rough={0.35} />
        </G>
      ))}
      <G p={[0, H / 2, 0]} r={[t, 0, 0]}>
        {[-1, 1].map((s) => (
          <Bx key={s} size={[0.045, len, 0.03]} p={[s * 0.22, 0, 0.12]} color={o.color} metal={0.8} rough={0.35} />
        ))}
        {Array.from({ length: rungs }, (_, i) => (
          <Bx key={i} size={[0.44, 0.025, 0.1]} p={[0, -len / 2 + 0.25 + (i * (len - 0.5)) / (rungs - 1), 0.14]} color="#c9ccd1" metal={0.8} rough={0.35} />
        ))}
      </G>
      <Bx size={[0.5, 0.03, 0.32]} p={[0, H, 0.0]} color="#222" />
    </G>
  );
}

/* ----------------------------- marks + labels ---------------------------- */
function FlatTri({ w, l, color }: { w: number; l: number; color: string }) {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, 0);
    s.lineTo(w / 2, 0);
    s.lineTo(0, -l);
    s.lineTo(-w / 2, 0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false });
    g.rotateX(-PI2);
    return g;
  }, [w, l]);
  return (
    <mesh geometry={geo}>
      <meshStandardMaterial color={color} roughness={0.5} emissive={color} emissiveIntensity={0.25} />
    </mesh>
  );
}

export function Mark({ o }: { o: SceneObj }) {
  const k = o.params.kind as string;
  const L = o.params.length as number;
  const c = o.color;
  const m = { color: c, rough: 0.5, emissive: c, ei: 0.25, cast: false };
  const y = 0.006;
  switch (k) {
    case "t":
      return (
        <G p={[0, y, 0]}>
          <Bx size={[0.36, 0.006, 0.05]} p={[0, 0, -0.15]} {...m} />
          <Bx size={[0.05, 0.006, 0.3]} p={[0, 0, 0]} {...m} />
        </G>
      );
    case "arrow":
      return (
        <G p={[0, y, 0]}>
          <Bx size={[0.07, 0.006, L - 0.4]} p={[0, 0, -(L - 0.4) / 2]} {...m} />
          <G p={[0, 0, -(L - 0.42)]}>
            <FlatTri w={0.4} l={0.42} color={c} />
          </G>
        </G>
      );
    case "circle":
      return (
        <G p={[0, y, 0]}>
          <mesh rotation={[-PI2, 0, 0]}>
            <ringGeometry args={[0.2, 0.26, 40]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} side={THREE.DoubleSide} />
          </mesh>
          <Bx size={[0.14, 0.006, 0.03]} {...m} />
          <Bx size={[0.03, 0.006, 0.14]} {...m} />
        </G>
      );
    case "camera":
      return (
        <G p={[0, y, 0]}>
          <mesh rotation={[-PI2, 0, 0]}>
            <ringGeometry args={[0.28, 0.33, 4, 1, Math.PI / 4]} />
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.25} side={THREE.DoubleSide} />
          </mesh>
          <G p={[0, 0, -0.38]}>
            <FlatTri w={0.2} l={0.2} color={c} />
          </G>
          <Bx size={[0.2, 0.006, 0.04]} {...m} />
        </G>
      );
    default:
      return (
        <G p={[0, y, 0]}>
          <Bx size={[0.4, 0.006, 0.06]} r={[0, Math.PI / 4, 0]} {...m} />
          <Bx size={[0.4, 0.006, 0.06]} r={[0, -Math.PI / 4, 0]} {...m} />
        </G>
      );
  }
}

export function Label({ o }: { o: SceneObj }) {
  const hide = useStore((s) => s.view === "camera" || !s.showHelpers);
  const line = useRef<THREE.Mesh>(null);
  const a = useMemo(() => new THREE.Vector3(), []);
  const b = useMemo(() => new THREE.Vector3(), []);
  const size = o.params.size as number;
  return (
    <Helper>
      {!hide && (
        <Html center distanceFactor={9 / size} zIndexRange={[30, 0]} style={{ pointerEvents: "none" }}>
          <div
            style={{
              background: o.color,
              color: "#111",
              padding: "6px 12px",
              borderRadius: 6,
              font: "700 28px/1.1 ui-sans-serif, system-ui",
              whiteSpace: "pre",
              boxShadow: "0 6px 24px rgba(0,0,0,.45)",
              border: "2px solid rgba(0,0,0,.25)",
              userSelect: "none",
            }}
          >
            {String(o.params.text)}
          </div>
        </Html>
      )}
      <Sp r0={0.07} color={o.color} emissive={o.color} ei={0.8} noRay />
      {!!o.params.pin && (
        <GroundAnchor
          followYaw={false}
          onUpdate={(H) => {
            a.set(0, 0.01, 0);
            b.set(0, Math.max(0.02, H - 0.07), 0);
            placeBar(line.current, a, b, 0.008, 0.008);
          }}
        >
          <mesh ref={line} raycast={noRaycast}>
            <cylinderGeometry args={[0.5, 0.5, 1, 6]} />
            <meshBasicMaterial color={o.color} transparent opacity={0.8} />
          </mesh>
          <mesh rotation={[-PI2, 0, 0]} position={[0, 0.01, 0]} raycast={noRaycast}>
            <ringGeometry args={[0.1, 0.14, 24]} />
            <meshBasicMaterial color={o.color} transparent opacity={0.8} side={THREE.DoubleSide} />
          </mesh>
        </GroundAnchor>
      )}
    </Helper>
  );
}
