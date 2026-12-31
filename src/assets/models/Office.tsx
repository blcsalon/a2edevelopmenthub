import { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { Bx, Cy, G, Sp } from "../prims";
import { makeTextTexture, screenTexture } from "../textures";
import { Chair } from "./Furniture";
import { getLive } from "../../scene/live";
import { rng } from "../../utils/math";

const PI2 = Math.PI / 2;

function Monitor({ w = 0.56, screen = "gradient", p, r }: { w?: number; screen?: string; p: [number, number, number]; r?: [number, number, number] }) {
  const tex = screenTexture(screen);
  const h = w * 0.58;
  return (
    <G p={p} r={r}>
      <Cy r0={0.12} h={0.012} p={[0, 0.006, 0]} color="#1b1c20" metal={0.6} rough={0.4} />
      <Cy r0={0.02} h={0.2} p={[0, 0.1, 0]} color="#1b1c20" metal={0.6} rough={0.4} />
      <Bx size={[w, h, 0.025]} p={[0, 0.2 + h / 2, 0]} color="#101114" rough={0.4} />
      <mesh position={[0, 0.2 + h / 2, 0.0135]}>
        <planeGeometry args={[w - 0.025, h - 0.025]} />
        <meshStandardMaterial map={tex} emissive="#fff" emissiveMap={tex} emissiveIntensity={0.9} roughness={0.2} />
      </mesh>
    </G>
  );
}

const SCREENS = ["gradient", "blue", "bars", "gradient", "gradient"];

export function Workstation({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.monitors as number);
  const seed = Math.round(o.params.seed as number);
  const r = useMemo(() => rng(seed * 19 + 3), [seed]);
  const papers = useMemo(() => Array.from({ length: 3 }, () => ({ x: (r() - 0.5) * 0.5, z: (r() - 0.5) * 0.2, rot: (r() - 0.5) * 0.6 })), [r]);
  const mug = useMemo(() => ({ x: 0.55 + r() * 0.1, c: ["#e8e8e8", "#c43d3d", "#2d6fb8", "#2f8f5a"][Math.floor(r() * 4)] }), [r]);
  const desk = o.color;
  return (
    <G>
      <Bx size={[1.6, 0.04, 0.8]} p={[0, 0.74, 0]} color={desk} rough={0.55} />
      {[-1, 1].map((s) => (
        <Bx key={s} size={[0.04, 0.72, 0.74]} p={[s * 0.76, 0.36, 0]} color="#d8dade" rough={0.5} metal={0.2} />
      ))}
      <Bx size={[1.48, 0.4, 0.02]} p={[0, 0.5, -0.3]} color="#d8dade" rough={0.5} />
      {Array.from({ length: n }, (_, i) => (
        <Monitor key={i} w={n === 1 ? 0.62 : 0.52} screen={SCREENS[(seed + i) % 5]} p={[(i - (n - 1) / 2) * (n === 1 ? 0 : 0.54), 0.76, 0.18]} r={[0, Math.PI, 0]} />
      ))}
      <Bx size={[0.44, 0.015, 0.14]} p={[0, 0.765, -0.14]} color="#202226" rough={0.5} />
      <Bx size={[0.4, 0.004, 0.1]} p={[0, 0.775, -0.14]} color="#3a3d44" rough={0.7} cast={false} />
      <Sp r0={0.035} s={[0.8, 0.5, 1.3]} p={[0.35, 0.775, -0.12]} color="#202226" rough={0.4} seg={10} />
      <Bx size={[0.2, 0.002, 0.18]} p={[0.35, 0.762, -0.12]} color="#2a2c31" cast={false} />
      <Bx size={[0.17, 0.07, 0.2]} p={[-0.62, 0.795, 0.05]} r={[0, 0.3, 0]} color="#d5d7db" rough={0.4} />
      <Bx size={[0.16, 0.03, 0.05]} p={[-0.62, 0.84, -0.03]} r={[0.3, 0.3, 0]} color="#17181b" />
      <G p={[mug.x, 0.76, 0.05]}>
        <Cy rt={0.04} rb={0.033} h={0.09} p={[0, 0.045, 0]} color={mug.c} rough={0.4} />
      </G>
      {papers.map((q, i) => (
        <Bx key={i} size={[0.21, 0.004 + i * 0.003, 0.3]} p={[-0.45 + q.x * 0.4, 0.763 + i * 0.003, 0.12 + q.z]} r={[0, q.rot, 0]} color="#f7f6f1" rough={0.9} cast={false} />
      ))}
      <Bx size={[0.14, 0.02, 0.1]} p={[0.2, 0.77, 0.06]} color="#f4d35e" cast={false} />
      <G p={[0, 0, -0.78]}>
        <Chair o={{ ...o, params: { kind: "office" }, color: "#2c2f36" }} />
      </G>
    </G>
  );
}

export function Cubicle({ o }: { o: SceneObj }) {
  const c = o.color;
  const H = 1.55;
  const panel = (size: [number, number, number], p: [number, number, number]) => (
    <G p={p}>
      <Bx size={size} color={c} rough={1} />
      <Bx size={[size[0] + 0.02, 0.05, size[2] + 0.02]} p={[0, size[1] / 2, 0]} color="#8d939b" metal={0.7} rough={0.35} />
    </G>
  );
  const notes = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 9 }, () => ({ x: (r() - 0.5) * 1.6, y: 1.0 + r() * 0.35, c: ["#f4d35e", "#ee6c4d", "#98c1d9", "#8ac926"][Math.floor(r() * 4)], rot: (r() - 0.5) * 0.4 }));
  }, []);
  return (
    <G>
      {panel([2.4, H, 0.07], [0, H / 2, 1.2])}
      {panel([0.07, H, 2.4], [-1.2, H / 2, 0])}
      {panel([0.07, H, 2.4], [1.2, H / 2, 0])}
      <Workstation o={{ ...o, color: "#cdbb98", params: { monitors: 2, seed: 4 } }} />
      <G p={[0, 0, 0.0]} />
      <Bx size={[1.2, 0.35, 0.34]} p={[0, 1.25, 1.0]} color="#d8dade" rough={0.5} />
      {notes.map((n, i) => (
        <Bx key={i} size={[0.1, 0.1, 0.004]} p={[n.x, n.y, 1.158]} r={[0, 0, n.rot]} color={n.c} cast={false} />
      ))}
      <Bx size={[0.45, 0.65, 0.55]} p={[1.0, 0.33, 0.55]} color="#aeb3ba" rough={0.4} metal={0.5} />
    </G>
  );
}

export function DeskPod({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.stations as number);
  const per = Math.ceil(n / 2);
  const w = 1.7;
  return (
    <G>
      {Array.from({ length: per }, (_, i) => {
        const x = (i - (per - 1) / 2) * w;
        return (
          <G key={i} p={[x, 0, 0]}>
            <G p={[0, 0, -0.4]}>
              <Workstation o={{ ...o, color: o.color, params: { monitors: i % 3 === 0 ? 2 : 1, seed: i + 3 } }} />
            </G>
            {i * 2 + 1 < n && (
              <G p={[0, 0, 0.4]} r={[0, Math.PI, 0]}>
                <Workstation o={{ ...o, color: o.color, params: { monitors: i % 2 === 0 ? 1 : 2, seed: i + 11 } }} />
              </G>
            )}
          </G>
        );
      })}
      <Bx size={[per * w, 0.42, 0.04]} p={[0, 0.95, 0]} color="#7d8a9a" rough={1} />
      <Bx size={[per * w + 0.02, 0.03, 0.06]} p={[0, 1.16, 0]} color="#8d939b" metal={0.6} />
    </G>
  );
}

export function Conference({ o }: { o: SceneObj }) {
  const seats = Math.round(o.params.seats as number);
  const per = Math.ceil(seats / 2);
  const L = per * 0.85 + 0.9;
  const c = o.color;
  return (
    <G>
      <Bx size={[L - 1.4, 0.06, 1.3]} p={[0, 0.74, 0]} color={c} rough={0.3} />
      {[-1, 1].map((s) => (
        <Cy key={s} r0={0.65} h={0.06} p={[(s * (L - 1.4)) / 2, 0.74, 0]} seg={28} color={c} rough={0.3} />
      ))}
      <Bx size={[L - 1.2, 0.5, 0.5]} p={[0, 0.38, 0]} color="#2a2c31" rough={0.5} metal={0.4} />
      {Array.from({ length: per }, (_, i) => {
        const x = -((per - 1) * 0.85) / 2 + i * 0.85;
        return (
          <G key={i}>
            <G p={[x, 0, -1.0]}>
              <Chair o={{ ...o, params: { kind: "office" }, color: "#222428" }} />
            </G>
            <G p={[x, 0, 1.0]} r={[0, Math.PI, 0]}>
              <Chair o={{ ...o, params: { kind: "office" }, color: "#222428" }} />
            </G>
            {[-1, 1].map((s) => (
              <G key={s} p={[x, 0.78, s * 0.45]}>
                <Bx size={[0.22, 0.01, 0.3]} p={[0, 0, 0]} color="#f7f6f1" cast={false} />
                <Cy rt={0.035} rb={0.03} h={0.08} p={[0.14, 0.04, s * 0.1]} color="#e8f0f2" rough={0.05} opacity={0.55} />
              </G>
            ))}
          </G>
        );
      })}
      <G p={[0, 0.77, 0]}>
        <Cy r0={0.12} h={0.03} p={[0, 0.015, 0]} seg={6} color="#1b1c20" rough={0.4} />
        <Cy r0={0.14} h={0.1} p={[0.6, 0.05, 0]} seg={14} color="#e8f0f2" rough={0.05} opacity={0.5} />
      </G>
      {[-1, 1].map((s) => (
        <G key={s} p={[(s * (L - 0.5)) / 2, 0, 0]} r={[0, (-s * Math.PI) / 2, 0]}>
          <Chair o={{ ...o, params: { kind: "office" }, color: "#222428" }} />
        </G>
      ))}
    </G>
  );
}

export function Whiteboard({ o }: { o: SceneObj }) {
  const W = o.params.width as number;
  const content = o.params.content as string;
  const stand = !!o.params.stand;
  const H = W * 0.6;
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 614;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f9fafb";
    g.fillRect(0, 0, 1024, 614);
    g.lineWidth = 5;
    g.lineCap = "round";
    g.font = "bold 34px 'Comic Sans MS', cursive";
    const ink = (col: string) => {
      g.strokeStyle = col;
      g.fillStyle = col;
    };
    if (content === "diagram") {
      ink("#1d4ed8");
      [[120, 120], [420, 120], [720, 120]].forEach(([x, y], i) => {
        g.strokeRect(x, y, 220, 100);
        g.fillText(["USERS", "API", "DB"][i], x + 50, y + 62);
      });
      ink("#dc2626");
      g.beginPath();
      g.moveTo(340, 170);
      g.lineTo(420, 170);
      g.moveTo(640, 170);
      g.lineTo(720, 170);
      g.stroke();
      ink("#16a34a");
      g.beginPath();
      g.arc(240, 420, 80, 0, 7);
      g.stroke();
      g.fillText("Q3 goals", 520, 400);
      g.beginPath();
      g.moveTo(520, 430);
      g.lineTo(760, 430);
      g.lineTo(840, 360);
      g.lineTo(930, 470);
      g.stroke();
    } else if (content === "kanban") {
      ink("#111");
      ["TODO", "DOING", "DONE"].forEach((t, i) => {
        g.fillText(t, 100 + i * 320, 80);
        g.beginPath();
        g.moveTo(40 + i * 320, 110);
        g.lineTo(40 + i * 320, 590);
        g.stroke();
      });
      const cols = ["#fde047", "#fb923c", "#86efac", "#93c5fd"];
      for (let i = 0; i < 12; i++) {
        g.fillStyle = cols[i % 4];
        g.fillRect(60 + (i % 3) * 320, 130 + Math.floor(i / 3) * 110, 160, 90);
      }
    } else if (content === "plan") {
      ink("#0f172a");
      g.strokeRect(100, 100, 800, 420);
      g.beginPath();
      g.moveTo(500, 100);
      g.lineTo(500, 520);
      g.moveTo(100, 310);
      g.lineTo(500, 310);
      g.stroke();
      ink("#dc2626");
      g.fillText("FLOOR 2", 560, 200);
      g.beginPath();
      g.arc(700, 400, 60, 0, 7);
      g.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [content]);
  return (
    <G>
      <G p={[0, stand ? 1.0 : 0, 0]}>
        <Bx size={[W + 0.06, H + 0.06, 0.04]} p={[0, H / 2 + 0.05, 0]} color="#c9ccd1" metal={0.8} rough={0.3} />
        <mesh position={[0, H / 2 + 0.05, 0.022]}>
          <planeGeometry args={[W, H]} />
          <meshStandardMaterial map={tex} roughness={0.25} />
        </mesh>
        <Bx size={[W * 0.7, 0.03, 0.08]} p={[0, -0.0, 0.05]} color="#c9ccd1" metal={0.8} rough={0.3} />
        {["#111", "#dc2626", "#1d4ed8"].map((c, i) => (
          <Cy key={c} r0={0.012} h={0.12} p={[-0.15 + i * 0.13, 0.03, 0.06]} r={[0, 0, PI2]} color={c} />
        ))}
      </G>
      {stand &&
        [-1, 1].map((s) => (
          <G key={s} p={[(s * W) / 2.2, 0, -0.15]}>
            <Cy r0={0.025} h={1.8} p={[0, 0.9, 0]} color="#8d939b" metal={0.8} rough={0.3} />
            <Bx size={[0.08, 0.04, 0.7]} p={[0, 0.03, 0.1]} color="#8d939b" metal={0.8} />
            <Cy r0={0.04} h={0.04} p={[0, 0.0, -0.2]} color="#111" />
          </G>
        ))}
    </G>
  );
}

export function Partition({ o }: { o: SceneObj }) {
  const W = o.params.width as number;
  const H = o.params.height as number;
  const door = !!o.params.door;
  const frost = !!o.params.frost;
  const c = o.color;
  const dw = 1.0;
  const seg = (x: number, w: number, key: string) => (
    <G key={key} p={[x, 0, 0]}>
      <Bx size={[w, H - 0.1, 0.012]} p={[0, (H - 0.1) / 2 + 0.05, 0]} color="#bcd7e6" opacity={0.2} rough={0.03} metal={0.3} cast={false} />
      {frost && <Bx size={[w, 0.45, 0.016]} p={[0, 1.15, 0]} color="#f4f7f9" opacity={0.78} rough={0.7} cast={false} />}
      <Bx size={[w, 0.05, 0.06]} p={[0, 0.025, 0]} color={c} metal={0.7} rough={0.3} />
      <Bx size={[w, 0.05, 0.06]} p={[0, H - 0.025, 0]} color={c} metal={0.7} rough={0.3} />
    </G>
  );
  return (
    <G>
      {door ? (
        <>
          {seg(-(W - dw) / 4 - dw / 2, (W - dw) / 2, "a")}
          {seg((W - dw) / 4 + dw / 2, (W - dw) / 2, "b")}
          <G p={[0, 0, 0]}>
            <Bx size={[dw, 0.05, 0.06]} p={[0, H - 0.025, 0]} color={c} metal={0.7} rough={0.3} />
            <Bx size={[dw - 0.1, 2.1, 0.012]} p={[0, 1.05, 0.0]} color="#bcd7e6" opacity={0.18} rough={0.03} cast={false} />
            {[-1, 1].map((s) => (
              <Bx key={s} size={[0.05, 2.1, 0.06]} p={[(s * (dw - 0.05)) / 2, 1.05, 0]} color={c} metal={0.7} rough={0.3} />
            ))}
            <Bx size={[0.03, 0.25, 0.04]} p={[0.35, 1.0, 0.04]} color="#c9ccd1" metal={0.9} />
          </G>
        </>
      ) : (
        seg(0, W, "all")
      )}
      {Array.from({ length: Math.max(2, Math.round(W / 1.5) + 1) }, (_, i) => (
        <Bx key={i} size={[0.05, H, 0.07]} p={[-W / 2 + (i * W) / Math.max(2, Math.round(W / 1.5) + 1 - 1), H / 2, 0]} color={c} metal={0.7} rough={0.3} />
      ))}
    </G>
  );
}

export function OfficeProp({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const c = o.color;
  const doorL = useRef<THREE.Group>(null);
  const doorR = useRef<THREE.Group>(null);
  const leds = useRef<THREE.InstancedMesh>(null);
  const logo = useMemo(() => makeTextTexture("PREVIZ CORP", "#ffffff", null, 1024, 256, "bold 120px Arial"), []);
  useLayoutEffect(() => {
    const m = leds.current;
    if (!m) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < 40; i++) {
      d.position.set(-0.18 + (i % 4) * 0.06, 0.25 + Math.floor(i / 4) * 0.16, 0.405);
      d.updateMatrix();
      m.setMatrixAt(i, d.matrix);
      m.setColorAt(i, new THREE.Color("#00ff66"));
    }
    m.instanceMatrix.needsUpdate = true;
  }, [kind]);
  useFrame((s) => {
    if (kind === "elevator") {
      const open = getLive(o.id).params.open ?? (o.params.open as number);
      if (doorL.current) doorL.current.position.x = -0.55 - open * 0.55;
      if (doorR.current) doorR.current.position.x = 0.55 + open * 0.55;
    }
    const m = leds.current;
    if (kind === "server rack" && m && m.instanceColor && Math.floor(s.clock.elapsedTime * 8) % 2 === 0) {
      const col = new THREE.Color();
      for (let i = 0; i < 40; i++) {
        const on = Math.sin(s.clock.elapsedTime * (3 + (i % 5)) + i * 7.3) > -0.2;
        col.set(i % 7 === 0 ? "#ffa200" : "#00ff66").multiplyScalar(on ? 2 : 0.1);
        m.setColorAt(i, col);
      }
      m.instanceColor.needsUpdate = true;
    }
  });
  switch (kind) {
    case "copier":
      return (
        <G>
          <Bx size={[0.9, 0.75, 0.7]} p={[0, 0.375, 0]} color={c} rough={0.5} />
          <Bx size={[0.92, 0.12, 0.72]} p={[0, 0.8, 0]} color="#e8eaed" rough={0.4} />
          <Bx size={[0.8, 0.02, 0.58]} p={[0, 0.87, 0]} color="#9fc2d6" opacity={0.6} rough={0.05} cast={false} />
          <Bx size={[0.35, 0.05, 0.2]} p={[0.2, 0.78, 0.42]} r={[0.2, 0, 0]} color="#17181b" />
          <Bx size={[0.7, 0.03, 0.45]} p={[0, 0.5, 0.5]} color="#f7f6f1" cast={false} />
          <Cy r0={0.04} h={0.03} p={[-0.35, 0.02, 0.28]} color="#111" />
        </G>
      );
    case "coffee machine":
      return (
        <G>
          <Bx size={[0.32, 0.4, 0.42]} p={[0, 0.2, 0]} color={c} rough={0.3} metal={0.6} />
          <Bx size={[0.3, 0.1, 0.14]} p={[0, 0.34, 0.14]} color="#111" />
          <Cy r0={0.04} h={0.12} p={[0, 0.18, 0.16]} color="#c9ccd1" metal={0.9} />
          <Bx size={[0.25, 0.015, 0.12]} p={[0, 0.06, 0.14]} color="#c9ccd1" metal={0.9} />
          <Cy rt={0.035} rb={0.028} h={0.08} p={[0, 0.1, 0.14]} color="#f2f2f2" />
        </G>
      );
    case "water cooler":
      return (
        <G>
          <Bx size={[0.34, 0.95, 0.34]} p={[0, 0.48, 0]} color="#e8eaed" rough={0.4} />
          <Cy r0={0.17} h={0.42} p={[0, 1.2, 0]} seg={18} color="#7ec8f0" opacity={0.55} rough={0.05} />
          <Cy r0={0.07} h={0.05} p={[0, 1.44, 0]} color="#7ec8f0" opacity={0.6} />
          <Bx size={[0.12, 0.04, 0.05]} p={[-0.06, 0.8, 0.18]} color="#2d6fb8" />
          <Bx size={[0.12, 0.04, 0.05]} p={[0.06, 0.8, 0.18]} color="#c43d3d" />
          <Bx size={[0.2, 0.01, 0.1]} p={[0, 0.58, 0.2]} color="#c9ccd1" metal={0.9} />
        </G>
      );
    case "vending machine":
      return (
        <G>
          <Bx size={[0.95, 1.85, 0.8]} p={[0, 0.93, 0]} color={c} rough={0.4} />
          <Bx size={[0.62, 1.3, 0.02]} p={[-0.1, 1.05, 0.405]} color="#1c2630" emissive="#9fd0ff" ei={0.35} rough={0.1} cast={false} />
          {Array.from({ length: 5 }, (_, i) =>
            Array.from({ length: 6 }, (_, j) => (
              <Bx key={`${i}${j}`} size={[0.08, 0.13, 0.06]} p={[-0.34 + j * 0.1, 1.55 - i * 0.24, 0.43]} color={["#e53935", "#fdd835", "#1e88e5", "#43a047", "#fb8c00", "#8e24aa"][(i + j) % 6]} cast={false} />
            ))
          )}
          <Bx size={[0.2, 0.7, 0.02]} p={[0.35, 1.2, 0.405]} color="#101114" />
          <Bx size={[0.55, 0.14, 0.02]} p={[-0.1, 0.18, 0.405]} color="#101114" />
        </G>
      );
    case "server rack":
      return (
        <G>
          <Bx size={[0.62, 2.0, 0.82]} p={[0, 1.0, 0]} color="#17181b" rough={0.5} metal={0.4} />
          <Bx size={[0.56, 1.9, 0.02]} p={[0, 1.0, 0.41]} color="#0b0c0e" rough={0.3} />
          {Array.from({ length: 10 }, (_, i) => (
            <Bx key={i} size={[0.5, 0.035, 0.015]} p={[0, 0.18 + i * 0.16, 0.415]} color="#2a2c31" metal={0.6} cast={false} />
          ))}
          <instancedMesh ref={leds} args={[undefined, undefined, 40]} frustumCulled={false}>
            <boxGeometry args={[0.018, 0.018, 0.01]} />
            <meshBasicMaterial toneMapped={false} />
          </instancedMesh>
        </G>
      );
    case "reception desk":
      return (
        <G>
          <Bx size={[3.4, 1.05, 0.7]} p={[0, 0.525, 0]} color={c} rough={0.35} />
          <Bx size={[3.5, 0.06, 0.85]} p={[0, 1.08, 0.05]} color="#f4f1ea" rough={0.25} />
          <Bx size={[1.4, 1.05, 0.7]} p={[-2.05 + 0.35, 0.525, -0.7]} r={[0, 0, 0]} color={c} rough={0.35} s={[1, 1, 1]} />
          <Bx size={[3.0, 0.8, 0.02]} p={[0, 0.55, 0.36]} color="#101114" rough={0.3} cast={false} />
          <mesh position={[0, 0.55, 0.375]}>
            <planeGeometry args={[2.6, 0.65]} />
            <meshBasicMaterial map={logo} transparent toneMapped={false} />
          </mesh>
          <Monitor w={0.5} screen="gradient" p={[-0.9, 1.11, -0.1]} r={[0, Math.PI, 0]} />
          <Cy r0={0.05} h={0.04} p={[0.8, 1.13, 0.2]} color="#c9a95a" metal={0.9} rough={0.3} />
          <Bx size={[0.3, 0.2, 0.001]} p={[1.1, 1.2, 0.1]} color="#fff" cast={false} />
        </G>
      );
    case "elevator":
      return (
        <G>
          <Bx size={[2.9, 0.35, 0.3]} p={[0, 2.35, 0]} color="#d6d8dc" metal={0.5} rough={0.35} />
          {[-1, 1].map((s) => (
            <Bx key={s} size={[0.25, 2.3, 0.3]} p={[s * 1.325, 1.15, 0]} color="#d6d8dc" metal={0.5} rough={0.35} />
          ))}
          <Bx size={[2.4, 2.25, 0.2]} p={[0, 1.12, -0.12]} color="#2a2d33" rough={0.8} />
          <group ref={doorL} position={[-0.55, 0, 0]}>
            <Bx size={[1.1, 2.25, 0.07]} p={[0, 1.12, 0]} color="#b9bec6" metal={0.9} rough={0.3} />
          </group>
          <group ref={doorR} position={[0.55, 0, 0]}>
            <Bx size={[1.1, 2.25, 0.07]} p={[0, 1.12, 0]} color="#b9bec6" metal={0.9} rough={0.3} />
          </group>
          <Bx size={[0.4, 0.14, 0.02]} p={[0, 2.35, 0.16]} color="#101114" emissive="#ff3b30" ei={1.5} />
          <Bx size={[0.1, 0.22, 0.04]} p={[1.6, 1.1, 0.0]} color="#c9ccd1" metal={0.9} />
          <Sp r0={0.018} p={[1.6, 1.15, 0.03]} color="#fff" emissive="#ffd84a" ei={2} cast={false} />
          <Sp r0={0.018} p={[1.6, 1.07, 0.03]} color="#fff" emissive="#ffd84a" ei={2} cast={false} />
        </G>
      );
    case "wall clock":
      return (
        <G>
          <Cy r0={0.28} h={0.04} r={[PI2, 0, 0]} p={[0, 0, 0.02]} color="#17181b" />
          <Cy r0={0.25} h={0.01} r={[PI2, 0, 0]} p={[0, 0, 0.045]} color="#f7f6f1" />
          <Bx size={[0.012, 0.17, 0.008]} p={[0, 0.07, 0.055]} color="#111" />
          <Bx size={[0.012, 0.12, 0.008]} p={[0.05, 0, 0.055]} r={[0, 0, PI2 - 0.4]} color="#111" />
        </G>
      );
    case "shredder":
      return (
        <G>
          <Bx size={[0.4, 0.6, 0.28]} p={[0, 0.3, 0]} color={c} rough={0.5} />
          <Bx size={[0.36, 0.04, 0.03]} p={[0, 0.62, 0.0]} color="#0b0b0d" />
        </G>
      );
    default:
      return (
        <G>
          <Cy rt={0.17} rb={0.14} h={0.42} p={[0, 0.21, 0]} color={c} metal={0.5} rough={0.4} />
          <Cy r0={0.175} h={0.03} p={[0, 0.43, 0]} color="#222" />
        </G>
      );
  }
}
