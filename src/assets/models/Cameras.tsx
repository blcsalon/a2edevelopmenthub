import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { Bx, Cy, G, GroundAnchor, Helper, Sp, Tr, noRaycast, placeBar } from "../prims";
import { getLive } from "../../scene/live";
import { DEG, frameAspect, frameVFov } from "../../utils/math";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/* ------------------------------ camera bodies ---------------------------- */
function CamBody({ body, color }: { body: string; color: string }) {
  const metal = { color: "#8a8f98", metal: 0.9, rough: 0.35 };
  const black = { color: "#101114", rough: 0.6 };
  if (body === "compact") {
    return (
      <G>
        <Bx size={[0.14, 0.09, 0.075]} p={[0, 0, 0.06]} color={color} rough={0.5} metal={0.3} />
        <Bx size={[0.04, 0.04, 0.05]} p={[0, 0.065, 0.075]} color={color} rough={0.5} />
        <Bx size={[0.035, 0.1, 0.06]} p={[0.07, -0.0, 0.055]} {...black} />
        <Cy r0={0.036} h={0.1} p={[0, 0, -0.04]} r={[Math.PI / 2, 0, 0]} color="#17181b" rough={0.5} />
        <Cy r0={0.04} h={0.03} p={[0, 0, -0.095]} r={[Math.PI / 2, 0, 0]} color="#222" rough={0.4} />
        <Cy r0={0.03} h={0.003} p={[0, 0, -0.112]} r={[Math.PI / 2, 0, 0]} color="#1b2a44" rough={0.05} metal={0.9} />
        <Bx size={[0.02, 0.012, 0.004]} p={[-0.04, 0.052, -0.0]} color="#f43" emissive="#f22" ei={1.5} />
      </G>
    );
  }
  const large = body === "large";
  const k = large ? 1.35 : 1;
  return (
    <G s={k}>
      {/* lens */}
      <Cy r0={0.058} h={0.22} p={[0, 0, 0.12]} r={[Math.PI / 2, 0, 0]} color="#16171a" rough={0.45} metal={0.3} />
      <Cy r0={0.064} h={0.05} p={[0, 0, 0.04]} r={[Math.PI / 2, 0, 0]} color="#1d1e22" rough={0.5} />
      <Cy r0={0.05} h={0.004} p={[0, 0, -0.002]} r={[Math.PI / 2, 0, 0]} color="#13213a" rough={0.05} metal={0.95} />
      {/* focus / iris rings */}
      <Cy r0={0.067} h={0.03} p={[0, 0, 0.12]} r={[Math.PI / 2, 0, 0]} color="#0d0e10" rough={0.9} />
      <Bx size={[0.004, 0.01, 0.03]} p={[0, 0.067, 0.12]} color="#f4f4f4" />
      {/* matte box */}
      <Bx size={[0.2, 0.012, 0.16]} p={[0, 0.098, -0.07]} color="#0b0b0d" />
      <Bx size={[0.2, 0.012, 0.16]} p={[0, -0.098, -0.07]} color="#0b0b0d" />
      <Bx size={[0.012, 0.2, 0.16]} p={[0.098, 0, -0.07]} color="#0b0b0d" />
      <Bx size={[0.012, 0.2, 0.16]} p={[-0.098, 0, -0.07]} color="#0b0b0d" />
      <Bx size={[0.23, 0.002, 0.1]} p={[0, 0.125, -0.06]} r={[-0.1, 0, 0]} color="#050506" />
      {/* rods */}
      <Cy r0={0.007} h={0.45} p={[0.042, -0.085, 0.17]} r={[Math.PI / 2, 0, 0]} {...metal} />
      <Cy r0={0.007} h={0.45} p={[-0.042, -0.085, 0.17]} r={[Math.PI / 2, 0, 0]} {...metal} />
      <Bx size={[0.14, 0.03, 0.08]} p={[0, -0.095, 0.06]} {...black} />
      {/* body */}
      <Bx size={[0.14, 0.17, 0.3]} p={[0, 0.0, 0.34]} color={color} rough={0.45} metal={0.35} />
      <Bx size={[0.15, 0.02, 0.2]} p={[0, 0.095, 0.3]} color="#17181b" />
      <Cy r0={0.012} h={0.2} p={[0, 0.125, 0.3]} r={[Math.PI / 2, 0, 0]} {...metal} />
      <Bx size={[0.02, 0.1, 0.14]} p={[0.09, 0.02, 0.35]} {...black} />
      <Bx size={[0.004, 0.08, 0.11]} p={[0.101, 0.02, 0.35]} color="#0a1018" emissive="#1e5fa8" ei={0.5} />
      {/* battery */}
      <Bx size={[0.11, 0.15, 0.07]} p={[0, -0.01, 0.55]} color="#1d1e22" rough={0.5} />
      <Bx size={[0.02, 0.05, 0.005]} p={[0.03, 0.03, 0.588]} color="#f9c300" />
      {/* tally */}
      <Sp r0={0.006} p={[0, 0.06, 0.2]} color="#f00" emissive="#f22" ei={2} />
      {large && <Bx size={[0.1, 0.16, 0.34]} p={[0, 0.17, 0.4]} color="#141518" rough={0.5} />}
    </G>
  );
}

/* ------------------------------ frustum helper ---------------------------- */
function Frustum({ o }: { o: SceneObj }) {
  const { lines, fill, focus } = useMemo(() => {
    const mk = (n: number) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      return g;
    };
    return { lines: mk(16), fill: mk(12), focus: mk(8) };
  }, []);
  const last = useRef("");
  useFrame(() => {
    const live = getLive(o.id);
    const p = o.params;
    const focal = live.params.focal ?? (p.focal as number);
    const foc = live.params.focus ?? (p.focus as number);
    const L = p.frustumLen as number;
    const key = `${focal}|${foc}|${L}|${p.sensor}|${p.aspect}`;
    if (key === last.current) return;
    last.current = key;
    const vf = frameVFov(p.sensor as string, p.aspect as string, focal);
    const asp = frameAspect(p.aspect as string);
    const hh = Math.tan(vf / 2);
    const hw = hh * asp;
    const c = (d: number) => [
      [-hw * d, hh * d, -d],
      [hw * d, hh * d, -d],
      [hw * d, -hh * d, -d],
      [-hw * d, -hh * d, -d],
    ];
    const far = c(L);
    const lp = lines.attributes.position as THREE.BufferAttribute;
    const arr = lp.array as Float32Array;
    let i = 0;
    const push = (a: number[]) => {
      arr[i++] = a[0];
      arr[i++] = a[1];
      arr[i++] = a[2];
    };
    for (let k = 0; k < 4; k++) {
      push([0, 0, 0]);
      push(far[k]);
    }
    for (let k = 0; k < 4; k++) {
      push(far[k]);
      push(far[(k + 1) % 4]);
    }
    lp.needsUpdate = true;
    const fp = fill.attributes.position as THREE.BufferAttribute;
    const fa = fp.array as Float32Array;
    i = 0;
    const pushF = (a: number[]) => {
      fa[i++] = a[0];
      fa[i++] = a[1];
      fa[i++] = a[2];
    };
    for (let k = 0; k < 4; k++) {
      pushF([0, 0, 0]);
      pushF(far[k]);
      pushF(far[(k + 1) % 4]);
    }
    fp.needsUpdate = true;
    const fd = Math.min(foc, L);
    const fc = c(fd);
    const op = focus.attributes.position as THREE.BufferAttribute;
    const oa = op.array as Float32Array;
    i = 0;
    for (let k = 0; k < 4; k++) {
      oa[i++] = fc[k][0];
      oa[i++] = fc[k][1];
      oa[i++] = fc[k][2];
      const n = fc[(k + 1) % 4];
      oa[i++] = n[0];
      oa[i++] = n[1];
      oa[i++] = n[2];
    }
    op.needsUpdate = true;
    lines.computeBoundingSphere();
  });
  return (
    <Helper>
      <lineSegments geometry={lines} frustumCulled={false} raycast={noRaycast}>
        <lineBasicMaterial color="#38d4ff" transparent opacity={0.85} depthWrite={false} />
      </lineSegments>
      <mesh geometry={fill} frustumCulled={false} raycast={noRaycast}>
        <meshBasicMaterial color="#38d4ff" transparent opacity={0.05} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <lineSegments geometry={focus} frustumCulled={false} raycast={noRaycast}>
        <lineBasicMaterial color="#a3ff4a" transparent opacity={0.95} depthWrite={false} />
      </lineSegments>
    </Helper>
  );
}

/* ---------------------------------- rigs ---------------------------------- */
function Tripod() {
  const legs = useRef<(THREE.Mesh | null)[]>([]);
  const feet = useRef<(THREE.Mesh | null)[]>([]);
  const spreaders = useRef<THREE.Mesh | null>(null);
  const top = useMemo(() => V(0, 0, 0), []);
  const foot = useMemo(() => V(0, 0, 0), []);
  return (
    <GroundAnchor
      onUpdate={(H) => {
        const R = 0.36 + 0.1 * Math.min(H, 2.2);
        top.set(0, H - 0.2, 0);
        for (let i = 0; i < 3; i++) {
          const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
          foot.set(Math.cos(a) * R, 0.0, Math.sin(a) * R);
          placeBar(legs.current[i], top, foot, 0.03, 0.03);
          feet.current[i]?.position.set(foot.x, 0.012, foot.z);
        }
        spreaders.current?.position.set(0, H * 0.35, 0);
        spreaders.current?.scale.setScalar(0.35 + H * 0.12);
      }}
    >
      {[0, 1, 2].map((i) => (
        <Cy key={"l" + i} mref={(m) => { legs.current[i] = m; }} r0={0.5} h={1} seg={10} color="#17181b" rough={0.45} metal={0.4} />
      ))}
      {[0, 1, 2].map((i) => (
        <Cy key={"f" + i} mref={(m) => { feet.current[i] = m; }} r0={0.03} h={0.024} color="#08090a" rough={0.9} />
      ))}
      <Tr mref={(m) => { spreaders.current = m; }} R={0.2} r0={0.006} seg={3} color="#2a2c31" metal={0.6} r={[Math.PI / 2, 0, 0]} noRay />
      <HeadFloor />
    </GroundAnchor>
  );
}

/** fluid head + pan bar, placed relative to camera height in floor coords (via parent group offset trick) */
function HeadFloor() {
  const g = useRef<THREE.Group>(null);
  useFrame(() => {
    // follow the camera origin: parent floor group is at -H, so camera is at +H; derive from parent's position
    const f = g.current?.parent;
    if (g.current && f) g.current.position.y = -f.position.y - 0.2;
  });
  return (
    <group ref={g}>
      <Cy r0={0.055} h={0.09} color="#17181b" rough={0.4} metal={0.5} />
      <Bx size={[0.12, 0.016, 0.2]} p={[0, 0.05, 0.02]} color="#2a2c31" metal={0.7} rough={0.35} />
      <Cy r0={0.009} h={0.55} p={[0.08, -0.12, 0.3]} r={[1.25, 0, 0.4]} color="#17181b" />
    </group>
  );
}

function Dolly({ o }: { o: SceneObj }) {
  const trackLen = (o.params.trackLen as number) ?? 8;
  const ang = ((o.params.trackAngle as number) ?? 0) * DEG;
  const col = useRef<THREE.Mesh>(null);
  const cam = useRef<THREE.Group>(null);
  const a = useMemo(() => V(0, 0, 0), []);
  const b = useMemo(() => V(0, 0, 0), []);
  const sleepers = Math.floor(trackLen / 0.6);
  return (
    <GroundAnchor
      yawOffset={ang}
      onUpdate={(H) => {
        a.set(0, 0.45, 0);
        b.set(0, Math.max(0.5, H - 0.22), 0);
        placeBar(col.current, a, b, 0.1, 0.1);
        if (cam.current) cam.current.position.y = 0;
      }}
    >
      <group ref={cam}>
        {/* rails */}
        <Bx size={[0.05, 0.05, trackLen]} p={[0.35, 0.05, 0]} color="#8d939c" metal={0.9} rough={0.35} />
        <Bx size={[0.05, 0.05, trackLen]} p={[-0.35, 0.05, 0]} color="#8d939c" metal={0.9} rough={0.35} />
        {Array.from({ length: sleepers }, (_, i) => (
          <Bx key={i} size={[0.95, 0.025, 0.07]} p={[0, 0.012, (i - (sleepers - 1) / 2) * 0.6]} color="#5a4630" rough={0.9} />
        ))}
        {/* platform */}
        <Bx size={[0.78, 0.1, 1.0]} p={[0, 0.32, 0]} color="#2b2e35" rough={0.5} metal={0.5} />
        <Bx size={[0.7, 0.02, 0.9]} p={[0, 0.385, 0]} color="#d9a400" rough={0.7} />
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => (
            <Cy key={sx + "_" + sz} r0={0.1} h={0.07} p={[sx * 0.34, 0.12, sz * 0.38]} r={[0, 0, Math.PI / 2]} color="#111" rough={0.9} />
          ))
        )}
        <Cy r0={0.5} h={1} mref={col} seg={14} color="#caced4" metal={0.9} rough={0.3} />
        <Cy r0={0.09} h={0.05} p={[0, 0.42, 0]} color="#111" />
        <Bx size={[0.3, 0.05, 0.2]} p={[0, 0.41, -0.4]} color="#111216" />
      </group>
    </GroundAnchor>
  );
}

function Crane({ o }: { o: SceneObj }) {
  const L = (o.params.armLen as number) ?? 5;
  const arm = useRef<THREE.Mesh>(null);
  const back = useRef<THREE.Mesh>(null);
  const post = useRef<THREE.Mesh>(null);
  const neck = useRef<THREE.Mesh>(null);
  const weight = useRef<THREE.Mesh>(null);
  const base = useRef<THREE.Group>(null);
  const T = useMemo(() => V(0, 0, 0), []);
  const P = useMemo(() => V(0, 0, 0), []);
  const E = useMemo(() => V(0, 0, 0), []);
  const A = useMemo(() => V(0, 0, 0), []);
  return (
    <GroundAnchor
      onUpdate={(H) => {
        const py = 1.45;
        T.set(0, H - 0.22, 0.32);
        const dy = T.y - py;
        const d = Math.sqrt(Math.max(0.25, L * L - dy * dy));
        P.set(0, py, T.z + d);
        placeBar(arm.current, T, P, 0.09, 0.15);
        E.copy(P).sub(T).normalize().multiplyScalar(1.25).add(P);
        placeBar(back.current, P, E, 0.08, 0.12);
        weight.current?.position.copy(E);
        weight.current?.quaternion.copy(back.current!.quaternion);
        A.set(0, 0.35, P.z);
        placeBar(post.current, A, P, 0.14, 0.14);
        base.current?.position.set(0, 0, P.z);
        placeBar(neck.current, T, V(0, H - 0.04, 0.08), 0.05, 0.05);
      }}
    >
      <Bx mref={arm} size={[1, 1, 1]} color="#d9a400" rough={0.5} metal={0.5} />
      <Bx mref={back} size={[1, 1, 1]} color="#d9a400" rough={0.5} metal={0.5} />
      <Bx mref={weight} size={[0.34, 0.34, 0.5]} color="#2b2e35" rough={0.6} metal={0.6} />
      <Cy mref={post} r0={0.5} h={1} color="#2b2e35" metal={0.6} rough={0.4} />
      <Cy mref={neck} r0={0.5} h={1} color="#17181b" metal={0.6} rough={0.4} />
      <group ref={base}>
        <Bx size={[1.1, 0.3, 1.5]} p={[0, 0.2, 0]} color="#2b2e35" rough={0.5} metal={0.5} />
        <Bx size={[1.15, 0.05, 1.55]} p={[0, 0.06, 0]} color="#d9a400" />
        {[-1, 1].map((sx) =>
          [-1, 1].map((sz) => <Cy key={sx + "_" + sz} r0={0.14} h={0.1} p={[sx * 0.5, 0.14, sz * 0.62]} r={[0, 0, Math.PI / 2]} color="#0d0d0f" />)
        )}
        <Cy r0={0.2} h={0.15} p={[0, 0.4, 0]} color="#d9a400" />
      </group>
    </GroundAnchor>
  );
}

function Shoulder() {
  return (
    <G>
      <Bx size={[0.13, 0.05, 0.24]} p={[0, -0.14, 0.38]} color="#17181b" rough={0.8} />
      <Bx size={[0.17, 0.035, 0.2]} p={[0, -0.18, 0.42]} color="#33363c" rough={0.9} />
      <Cy r0={0.01} h={0.34} p={[0.06, -0.12, -0.0]} r={[Math.PI / 2, 0, 0]} color="#8a8f98" metal={0.9} rough={0.3} />
      <Cy r0={0.01} h={0.34} p={[-0.06, -0.12, -0.0]} r={[Math.PI / 2, 0, 0]} color="#8a8f98" metal={0.9} rough={0.3} />
      <Cy r0={0.016} h={0.18} p={[0.1, -0.2, 0.0]} r={[0, 0, 0.3]} color="#17181b" />
      <Cy r0={0.016} h={0.18} p={[-0.1, -0.2, 0.0]} r={[0, 0, -0.3]} color="#17181b" />
      <Bx size={[0.1, 0.1, 0.07]} p={[0, -0.06, 0.66]} color="#17181b" />
    </G>
  );
}

function Gimbal() {
  return (
    <G>
      <Tr R={0.2} r0={0.012} p={[0, 0, 0.2]} r={[0, Math.PI / 2, 0]} color="#1c1d21" rough={0.4} metal={0.6} />
      <Tr R={0.24} r0={0.012} p={[0, 0, 0.2]} color="#26282d" rough={0.4} metal={0.6} />
      <Cy r0={0.02} h={0.34} p={[0, -0.3, 0.2]} color="#17181b" rough={0.6} />
      <Bx size={[0.34, 0.02, 0.02]} p={[0, -0.46, 0.2]} color="#17181b" />
      <Cy r0={0.022} h={0.16} p={[0.17, -0.46, 0.2]} r={[Math.PI / 2, 0, 0]} color="#17181b" rough={0.9} />
      <Cy r0={0.022} h={0.16} p={[-0.17, -0.46, 0.2]} r={[Math.PI / 2, 0, 0]} color="#17181b" rough={0.9} />
    </G>
  );
}

function Drone() {
  const rotors = useRef<(THREE.Group | null)[]>([]);
  useFrame((s) => {
    const t = s.clock.elapsedTime * 60;
    rotors.current.forEach((r, i) => r && (r.rotation.y = t * (i % 2 ? 1 : -1)));
  });
  const arms: [number, number][] = [
    [0.32, 0.32],
    [-0.32, 0.32],
    [0.32, -0.32],
    [-0.32, -0.32],
  ];
  return (
    <G p={[0, 0.22, 0.25]}>
      <Bx size={[0.22, 0.09, 0.3]} color="#2c2f36" rough={0.4} metal={0.3} />
      <Bx size={[0.16, 0.03, 0.12]} p={[0, 0.06, -0.04]} color="#d8dce2" rough={0.3} />
      <Sp r0={0.005} p={[0, 0.03, 0.15]} color="#2f2" emissive="#2f2" ei={2} />
      {arms.map(([x, z], i) => (
        <G key={i}>
          <Bx size={[0.04, 0.025, 0.5]} p={[x / 2, 0, z / 2]} r={[0, Math.atan2(x, z) + Math.PI / 2 - Math.PI / 2, 0]} s={[1, 1, 0.9]} color="#2c2f36" noRay />
          <Cy r0={0.03} h={0.05} p={[x, 0.01, z]} color="#17181b" metal={0.6} />
          <group ref={(g) => { rotors.current[i] = g; }} position={[x, 0.045, z]}>
            <Bx size={[0.3, 0.004, 0.025]} color="#0d0e10" noRay />
            <Cy r0={0.15} h={0.002} opacity={0.12} color="#fff" noRay />
          </group>
          <Cy r0={0.007} h={0.2} p={[x * 0.8, -0.1, z * 0.8]} color="#17181b" />
        </G>
      ))}
      <Bx size={[0.09, 0.05, 0.09]} p={[0, -0.14, -0.2]} color="#17181b" />
    </G>
  );
}

export default function CineCam({ o, preview }: { o: SceneObj; preview?: boolean }) {
  const rig = o.params.rig as string;
  return (
    <group>
      <CamBody body={o.params.body as string} color={o.color} />
      {rig === "tripod" && <Tripod />}
      {rig === "dolly" && <Dolly o={o} />}
      {rig === "crane" && <Crane o={o} />}
      {rig === "shoulder" && <Shoulder />}
      {rig === "gimbal" && <Gimbal />}
      {rig === "drone" && <Drone />}
      {!preview && o.params.frustum && <Frustum o={o} />}
    </group>
  );
}
