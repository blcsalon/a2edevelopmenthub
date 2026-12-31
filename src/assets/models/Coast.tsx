import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import type { SceneObj } from "../../types";
import { Bx, Cn, Cy, G, Sp, Tr, noRaycast } from "../prims";
import { baseTexture, softSprite, useTex } from "../textures";
import { clamp, lerp, rng } from "../../utils/math";

const PI2 = Math.PI / 2;

/* ---------------------------------- noise -------------------------------- */
function hash(x: number, y: number, s: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453;
  return n - Math.floor(n);
}
function vnoise(x: number, y: number, s: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi, s);
  const b = hash(xi + 1, yi, s);
  const c = hash(xi, yi + 1, s);
  const d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
export function fbm(x: number, y: number, s: number, oct = 4) {
  let a = 0;
  let amp = 0.5;
  let f = 1;
  for (let i = 0; i < oct; i++) {
    a += amp * vnoise(x * f, y * f, s + i * 13);
    f *= 2;
    amp *= 0.5;
  }
  return a;
}
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

/* --------------------------------- terrain ------------------------------- */
export function Hills({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const size = o.params.size as number;
  const H = o.params.height as number;
  const seed = o.params.seed as number;
  const geo = useMemo(() => {
    const seg = 128;
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-PI2);
    const pos = g.attributes.position;
    const hs: number[] = [];
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const nx = x / size;
      const nz = z / size;
      let h = 0;
      const n = fbm(nx * 4 + 10, nz * 4 + 10, seed);
      if (kind === "dunes") h = H * (0.5 + 0.5 * Math.sin(nx * 14 + n * 5)) * (0.35 + n);
      else if (kind === "cliffs") h = H * sstep(-0.05, 0.25, nz + (n - 0.5) * 0.25) * (0.7 + n * 0.6) - H * 0.05;
      else if (kind === "island") {
        const r = Math.hypot(nx, nz) * 2;
        h = H * (n * 1.4 - r * r * 1.3) - 1.0;
      } else h = H * Math.max(0, fbm(nx * 3 + 4, nz * 3 + 4, seed) * 1.6 - 0.35);
      if (kind === "rolling hills" || kind === "dunes") {
        const edge = sstep(0.0, 0.16, 0.5 - Math.max(Math.abs(nx), Math.abs(nz)));
        h = lerp(-H * 0.7 - 3, h, edge);
      }
      hs.push(h);
      pos.setY(i, h);
    }
    g.computeVertexNormals();
    const col = new Float32Array(pos.count * 3);
    const nrm = g.attributes.normal;
    const low = new THREE.Color(kind === "dunes" ? "#d7bd86" : "#6f8a4a");
    const mid = new THREE.Color(kind === "dunes" ? "#c9aa6e" : "#8a7d63");
    const rock = new THREE.Color("#7b756b");
    const high = new THREE.Color(kind === "dunes" ? "#e6d3a0" : "#b8b4aa");
    const tint = new THREE.Color(o.color);
    const c = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const h = hs[i];
      const slope = 1 - nrm.getY(i);
      c.copy(low).lerp(mid, sstep(0.1 * H, 0.5 * H, h)).lerp(high, sstep(0.6 * H, H, h));
      c.lerp(rock, clamp(slope * 2.2, 0, 1));
      if (h < 0.2 && kind === "island") c.set("#d9c38f");
      c.multiply(tint);
      c.multiplyScalar(0.92 + hash(i, 1, seed) * 0.12);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    return g;
  }, [kind, size, H, seed, o.color]);
  return (
    <mesh geometry={geo} castShadow receiveShadow>
      <meshStandardMaterial vertexColors roughness={1} />
    </mesh>
  );
}

/* --------------------------------- volcano ------------------------------- */
function volcanoH(r: number, th: number, R: number, H: number, rc: number, seed: number) {
  const cone = H * Math.pow(Math.max(0, 1 - r / R), 1.85);
  const n = fbm(Math.cos(th) * r * 0.012 + 5, Math.sin(th) * r * 0.012 + 5, seed);
  const ridges = Math.sin(th * 9 + n * 6) * 0.5 + 0.5;
  const rough = (n - 0.5) * H * 0.09 + ridges * H * 0.035 * sstep(0, R * 0.6, r) * (1 - r / R);
  const crater = -H * 0.17 * (1 - sstep(rc * 0.2, rc * 1.5, r));
  const rim = H * 0.03 * Math.exp(-Math.pow((r - rc * 1.45) / (rc * 0.5), 2));
  return cone + rough + crater + rim;
}

export function Volcano({ o }: { o: SceneObj }) {
  const p = o.params;
  const H = p.height as number;
  const R = p.radius as number;
  const act = p.activity as number;
  const seed = p.seed as number;
  const rivers = Math.round(p.rivers as number);
  const rc = R * 0.075;
  const lavaMap = useMemo(() => {
    const t = baseTexture("lava").clone();
    t.repeat.set(2, 6);
    t.needsUpdate = true;
    return t;
  }, []);
  const lakeMap = useMemo(() => {
    const t = baseTexture("lava").clone();
    t.repeat.set(2, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  const glow = useMemo(() => softSprite(), []);
  const { geo, ribbons, lakeY } = useMemo(() => {
    const rings = 110;
    const segs = 160;
    const pos: number[] = [];
    const col: number[] = [];
    const idx: number[] = [];
    const c = new THREE.Color();
    const base = new THREE.Color(o.color);
    for (let i = 0; i <= rings; i++) {
      const f = i / rings;
      const r = R * Math.pow(f, 1.35) * 1.0;
      for (let j = 0; j <= segs; j++) {
        const th = (j / segs) * Math.PI * 2;
        const h = volcanoH(r, th, R, H, rc, seed);
        pos.push(Math.cos(th) * r, h, Math.sin(th) * r);
        const slope = clamp(Math.abs(volcanoH(r + 3, th, R, H, rc, seed) - h) / 3, 0, 1);
        const nz = fbm(Math.cos(th) * r * 0.04, Math.sin(th) * r * 0.04, seed + 3);
        c.copy(base).multiplyScalar(0.7 + nz * 0.6);
        // ash on upper flanks, vegetation at the foot
        const up = 1 - clamp(r / R, 0, 1);
        c.lerp(new THREE.Color("#5a5650"), clamp(up * 1.2 - 0.25, 0, 0.8) * (0.6 + nz * 0.5));
        c.lerp(new THREE.Color("#3e4a2c"), clamp((r / R - 0.62) * 2.6, 0, 1) * (1 - slope * 0.5));
        c.lerp(new THREE.Color("#1b1715"), slope * 0.55);
        if (r < rc * 2.2) c.lerp(new THREE.Color("#ff5a12"), (1 - sstep(rc * 0.9, rc * 2.2, r)) * 0.6 * act);
        col.push(c.r, c.g, c.b);
      }
    }
    for (let i = 0; i < rings; i++)
      for (let j = 0; j < segs; j++) {
        const a = i * (segs + 1) + j;
        const b = a + segs + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // lava rivers
    const rr = rng(seed * 17 + 3);
    const out: THREE.BufferGeometry[] = [];
    for (let k = 0; k < rivers; k++) {
      const th0 = (k / rivers) * Math.PI * 2 + (rr() - 0.5) * 0.7;
      const N = 70;
      const P: THREE.Vector3[] = [];
      for (let j = 0; j <= N; j++) {
        const f = j / N;
        const r = rc * 1.3 + (R * (0.55 + rr() * 0.0 + 0.25 * ((k * 7) % 3) / 2) - rc * 1.3) * f;
        const th = th0 + Math.sin(f * 7 + k * 2.1) * 0.05 + Math.sin(f * 17 + k) * 0.015;
        P.push(new THREE.Vector3(Math.cos(th) * r, volcanoH(r, th, R, H, rc, seed) + 0.6, Math.sin(th) * r));
      }
      const vp: number[] = [];
      const uv: number[] = [];
      const ix: number[] = [];
      let dist = 0;
      for (let j = 0; j <= N; j++) {
        const t = P[Math.min(N, j + 1)].clone().sub(P[Math.max(0, j - 1)]).normalize();
        const side = new THREE.Vector3(-t.z, 0, t.x).normalize();
        const w = (R * 0.012 + (1 - j / N) * R * 0.01) * (0.8 + 0.5 * Math.sin(j * 0.7 + k));
        if (j) dist += P[j].distanceTo(P[j - 1]);
        const L = P[j].clone().addScaledVector(side, -w);
        const Rr = P[j].clone().addScaledVector(side, w);
        vp.push(L.x, L.y, L.z, Rr.x, Rr.y, Rr.z);
        uv.push(0, dist / 18, 1, dist / 18);
        if (j < N) {
          const a = j * 2;
          ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
        }
      }
      const rg = new THREE.BufferGeometry();
      rg.setAttribute("position", new THREE.Float32BufferAttribute(vp, 3));
      rg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      rg.setIndex(ix);
      out.push(rg);
    }
    return { geo: g, ribbons: out, lakeY: volcanoH(0, 0, R, H, rc, seed) + 0.8 };
  }, [H, R, rc, seed, rivers, act, o.color]);
  useFrame((st) => {
    const t = st.clock.elapsedTime;
    lavaMap.offset.y = -t * 0.05;
    lakeMap.offset.x = t * 0.01;
    lakeMap.offset.y = t * 0.015;
  });
  const lcol = useMemo(() => new THREE.Color("#ffb070").multiplyScalar(0.5 + act), [act]);
  return (
    <G>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshStandardMaterial vertexColors roughness={1} />
      </mesh>
      {ribbons.map((g, i) => (
        <mesh key={i} geometry={g} raycast={noRaycast}>
          <meshBasicMaterial map={lavaMap} color={lcol} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, lakeY, 0]} rotation={[-PI2, 0, 0]} raycast={noRaycast}>
        <circleGeometry args={[rc * 1.05, 40]} />
        <meshBasicMaterial map={lakeMap} color={lcol} toneMapped={false} />
      </mesh>
      <sprite position={[0, lakeY + rc * 0.6, 0]} scale={[R * 0.7 * (0.4 + act), R * 0.45 * (0.4 + act), 1]} raycast={noRaycast}>
        <spriteMaterial map={glow} color="#ff7a2a" transparent opacity={0.55 * Math.min(1, act)} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
      {act > 0 && <pointLight position={[0, lakeY + rc * 0.8, 0]} color="#ff7a2a" intensity={act * R * R * 0.55} distance={R * 2.4} decay={2} />}
    </G>
  );
}

/* ---------------------------------- eruption ----------------------------- */
export function Eruption({ o }: { o: SceneObj }) {
  const p = o.params;
  const Hc = p.column as number;
  const Hf = p.fountain as number;
  const inten = p.intensity as number;
  const wind = p.wind as number;
  const lightning = !!p.lightning;
  const N = 150;
  const sprites = useRef<(THREE.Sprite | null)[]>([]);
  const map = useMemo(() => softSprite(), []);
  const seeds = useMemo(() => {
    const r = rng(77);
    return Array.from({ length: N }, () => ({ a: r() * 6.28, d: r(), off: r(), rot: r() * 6.28 }));
  }, []);
  const NP = 320;
  const pgeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(NP * 3), 3));
    return g;
  }, []);
  const pseed = useMemo(() => {
    const r = rng(91);
    return Array.from({ length: NP }, () => ({ v: 0.35 + r() * 0.65, a: r() * 6.28, h: Math.pow(r(), 0.5) * 0.45, off: r(), spd: 0.7 + r() * 0.5 }));
  }, []);
  const bombs = useRef<(THREE.Mesh | null)[]>([]);
  const bseed = useMemo(() => {
    const r = rng(33);
    return Array.from({ length: 14 }, () => ({ v: 0.55 + r() * 0.45, a: r() * 6.28, h: 0.3 + r() * 0.5, off: r(), s: 1 + r() * 2.2 }));
  }, []);
  const boltGeo = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(64 * 3), 3));
    return g;
  }, []);
  const bolt = useRef<THREE.Line>(null);
  const flashLight = useRef<THREE.PointLight>(null);
  const light = useRef<THREE.PointLight>(null);
  const st = useRef({ next: 1.5, until: 0 });
  const g = 9.8;
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    const wob = Math.sin(t * 0.5) * 0.15;
    sprites.current.forEach((sp, i) => {
      if (!sp) return;
      const sd = seeds[i];
      const ph = (t * 0.045 + sd.off) % 1;
      const y = Math.pow(ph, 0.85) * Hc;
      const mush = Math.max(0, ph - 0.72) / 0.28;
      const rad = (0.04 + ph * 0.12) * Hc * sd.d + mush * Hc * 0.26 * sd.d;
      const lean = wind * Hc * 0.4 * ph * ph;
      sp.position.set(Math.cos(sd.a + ph * 2) * rad + lean, y + mush * Hc * 0.04, Math.sin(sd.a + ph * 2) * rad);
      const sc = Hc * (0.07 + ph * 0.17) * (1 + mush * 0.8) * (0.8 + wob);
      sp.scale.set(sc, sc, 1);
      const m = sp.material as THREE.SpriteMaterial;
      m.opacity = 0.62 * Math.pow(Math.sin(ph * Math.PI), 0.5) * Math.min(1, inten + 0.2);
      m.rotation = sd.rot + ph;
      m.color.setRGB(lerp(0.32, 0.55, ph) + (1 - ph) * 0.28, lerp(0.22, 0.54, ph) + (1 - ph) * 0.08, lerp(0.16, 0.52, ph));
    });
    const pa = pgeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < NP; i++) {
      const sd = pseed[i];
      const v = Math.sqrt(2 * g * Hf * sd.v);
      const T = (2 * v) / g;
      const tt = ((t * sd.spd * 0.9 + sd.off * T) % T) * 1;
      const lat = v * 0.32 * sd.h;
      pa.setXYZ(i, Math.cos(sd.a) * lat * tt * 0.5 + wind * tt * 2, Math.max(0, v * tt - 0.5 * g * tt * tt) + 2, Math.sin(sd.a) * lat * tt * 0.5);
    }
    pa.needsUpdate = true;
    bombs.current.forEach((m, i) => {
      if (!m) return;
      const sd = bseed[i];
      const v = Math.sqrt(2 * g * Hf * 1.25 * sd.v);
      const T = (2 * v) / g;
      const tt = (t * 0.55 + sd.off * T) % T;
      const lat = v * 0.45 * sd.h;
      m.position.set(Math.cos(sd.a) * lat * tt * 0.6, Math.max(0, v * tt - 0.5 * g * tt * tt) + 2, Math.sin(sd.a) * lat * tt * 0.6);
      m.rotation.set(tt, tt * 0.7, 0);
    });
    if (light.current) light.current.intensity = inten * Hf * Hf * 1.4 * (0.9 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04);
    if (lightning && bolt.current && flashLight.current) {
      const S = st.current;
      if (t > S.next) {
        S.until = t + 0.22;
        S.next = t + 1.6 + Math.random() * 3.5;
        const ba = boltGeo.attributes.position as THREE.BufferAttribute;
        let x = (Math.random() - 0.5) * Hc * 0.3;
        let z = (Math.random() - 0.5) * Hc * 0.3;
        let y = Hc * (0.75 + Math.random() * 0.2);
        const dx = (Math.random() - 0.5) * Hc * 0.22;
        const dz = (Math.random() - 0.5) * Hc * 0.22;
        for (let i = 0; i < 64; i++) {
          ba.setXYZ(i, x, y, z);
          y -= (Hc * 0.55) / 64;
          x += dx / 64 + (Math.random() - 0.5) * Hc * 0.03;
          z += dz / 64 + (Math.random() - 0.5) * Hc * 0.03;
        }
        ba.needsUpdate = true;
        flashLight.current.position.set(x, y + Hc * 0.15, z);
      }
      const on = t < S.until;
      bolt.current.visible = on && Math.random() > 0.2;
      flashLight.current.intensity = on ? Hc * Hc * 18 * (0.5 + Math.random() * 0.5) : 0;
    }
  });
  return (
    <G>
      {Array.from({ length: N }, (_, i) => (
        <sprite
          key={i}
          ref={(s) => {
            sprites.current[i] = s;
          }}
          raycast={noRaycast}
        >
          <spriteMaterial map={map} transparent depthWrite={false} opacity={0} fog />
        </sprite>
      ))}
      <points geometry={pgeo} frustumCulled={false} raycast={noRaycast}>
        <pointsMaterial color="#ff9a2e" size={Math.max(1.4, Hf * 0.03)} map={map} sizeAttenuation transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </points>
      {bseed.map((b, i) => (
        <mesh
          key={i}
          ref={(m) => {
            bombs.current[i] = m;
          }}
          scale={b.s * 0.45 * Math.max(1, Hf * 0.01)}
          raycast={noRaycast}
        >
          <icosahedronGeometry args={[1, 1]} />
          <meshStandardMaterial color="#2a0d05" emissive="#ff5a12" emissiveIntensity={2.2} roughness={0.9} flatShading />
        </mesh>
      ))}
      <pointLight ref={light} position={[0, Hf * 0.35, 0]} color="#ff7a2a" intensity={inten * Hf * Hf} distance={Hc * 1.6} decay={2} />
      {lightning && (
        <>
          <primitive ref={bolt} object={new THREE.Line(boltGeo, new THREE.LineBasicMaterial({ color: "#d9d4ff", toneMapped: false, linewidth: 2 }))} visible={false} frustumCulled={false} />
          <pointLight ref={flashLight} color="#c9c0ff" intensity={0} distance={Hc * 3} decay={2} />
        </>
      )}
    </G>
  );
}

export function LavaPatch({ o }: { o: SceneObj }) {
  const p = o.params;
  const W = p.width as number;
  const L = p.length as number;
  const glow = p.glow as number;
  const map = useMemo(() => {
    const t = baseTexture("lava").clone();
    t.repeat.set(Math.max(1, W / 6), Math.max(1, L / 6));
    t.needsUpdate = true;
    return t;
  }, [W, L]);
  useFrame((s) => {
    map.offset.y = -s.clock.elapsedTime * (p.kind === "stream" ? 0.06 : 0.01);
  });
  const col = useMemo(() => new THREE.Color("#ffb070").multiplyScalar(0.5 + glow * 0.5), [glow]);
  return (
    <G>
      <mesh rotation={[-PI2, 0, 0]} position={[0, 0.08, 0]} raycast={noRaycast}>
        <planeGeometry args={[W, L]} />
        <meshBasicMaterial map={map} color={col} toneMapped={false} />
      </mesh>
      <Bx size={[W + 1.6, 0.14, L + 1.6]} p={[0, -0.05, 0]} color="#17110e" rough={1} />
      <pointLight position={[0, 2.5, 0]} color="#ff7a2a" intensity={glow * Math.sqrt(W * L) * 70} distance={Math.max(W, L) * 2.5 + 20} decay={2} />
    </G>
  );
}

/* ----------------------------------- ocean -------------------------------- */
export function Ocean({ o }: { o: SceneObj }) {
  const p = o.params;
  const size = p.size as number;
  const A = p.waves as number;
  const speed = p.speed as number;
  const shoreZ = p.foam ? (p.shoreZ as number) : 99999;
  const seg = 120;
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(size, size, seg, seg);
    g.rotateX(-PI2);
    g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
    return g;
  }, [size]);
  const base = useMemo(() => new THREE.Color(o.color), [o.color]);
  const shallow = useMemo(() => new THREE.Color(o.color).lerp(new THREE.Color("#6fd6c8"), 0.55), [o.color]);
  const foam = useMemo(() => new THREE.Color("#f4fbff"), []);
  const c = useMemo(() => new THREE.Color(), []);
  const frame = useRef(0);
  useFrame((s) => {
    const t = s.clock.elapsedTime * speed;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const col = geo.attributes.color as THREE.BufferAttribute;
    const g0 = geo.userData;
    if (!g0.xz) {
      g0.xz = new Float32Array(pos.count * 2);
      for (let i = 0; i < pos.count; i++) {
        g0.xz[i * 2] = pos.getX(i);
        g0.xz[i * 2 + 1] = pos.getZ(i);
      }
    }
    const xz = g0.xz as Float32Array;
    for (let i = 0; i < pos.count; i++) {
      const x = xz[i * 2];
      const z = xz[i * 2 + 1];
      const w = Math.sin(x * 0.07 + t * 1.1) * 0.55 + Math.sin(z * 0.1 - t * 0.9 + x * 0.02) * 0.4 + Math.sin((x + z) * 0.19 + t * 1.7) * 0.22 + Math.sin(x * 0.31 - z * 0.23 + t * 2.4) * 0.09;
      // waves grow slightly towards the shore (z+) and damp offshore swell
      const amp = A * (z > shoreZ - 40 ? 1 + 0.35 * clamp((z - (shoreZ - 40)) / 40, 0, 1) : 1);
      const y = w * amp;
      pos.setY(i, y);
      const crest = clamp((y / Math.max(0.01, A) - 0.62) * 3, 0, 1);
      const depth = clamp((shoreZ - z) / 60, 0, 1);
      c.copy(shallow).lerp(base, depth);
      c.lerp(foam, crest * 0.5);
      if (shoreZ < 5000) {
        const dz = shoreZ - z + Math.sin(t * 0.9 + x * 0.05) * 1.6;
        if (dz > -1 && dz < 5) c.lerp(foam, clamp((1 - Math.abs(dz - 1.6) / 3.2) * (0.55 + 0.45 * Math.sin(x * 0.4 + t * 2)), 0, 0.9));
      }
      col.setXYZ(i, c.r, c.g, c.b);
    }
    pos.needsUpdate = true;
    col.needsUpdate = true;
    if (frame.current++ % 2 === 0) geo.computeVertexNormals();
  });
  return (
    <mesh geometry={geo} receiveShadow frustumCulled={false}>
      <meshPhysicalMaterial vertexColors roughness={0.14} metalness={0.05} clearcoat={0.6} clearcoatRoughness={0.2} transparent opacity={0.9} envMapIntensity={1.4} />
    </mesh>
  );
}

export function Beach({ o }: { o: SceneObj }) {
  const W = o.params.width as number;
  const D = o.params.depth as number;
  const rise = o.params.rise as number;
  const seed = o.params.seed as number;
  const tex = useTex("sand", W / 6, D / 6);
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(W, D, 140, 90);
    g.rotateX(-PI2);
    const pos = g.attributes.position;
    const col = new Float32Array(pos.count * 3);
    const c = new THREE.Color();
    const tint = new THREE.Color(o.color);
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const f = (z + D / 2) / D;
      let y = -1.4 + f * (rise + 1.4) + Math.pow(f, 2) * 0.4;
      y += (fbm(x * 0.05, z * 0.05, seed) - 0.5) * 0.5 * sstep(0.3, 0.8, f);
      y += Math.sin(z * 1.3 + fbm(x * 0.1, z * 0.1, seed) * 6) * 0.025;
      pos.setY(i, y);
      c.set("#dcc790");
      if (y < 0.55) c.lerp(new THREE.Color("#a58e62"), 1 - sstep(-0.3, 0.55, y));
      if (y < -0.35) c.lerp(new THREE.Color("#c2b080"), sstep(-0.35, -1.2, y));
      if (y > rise * 0.7) c.lerp(new THREE.Color("#c9b58b"), 0.5);
      c.multiply(tint);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  }, [W, D, rise, seed, o.color]);
  return (
    <mesh geometry={geo} receiveShadow castShadow>
      <meshStandardMaterial map={tex} vertexColors roughness={1} />
    </mesh>
  );
}

/* ------------------------------------ pier -------------------------------- */
export function Pier({ o }: { o: SceneObj }) {
  const L = o.params.length as number;
  const W = o.params.width as number;
  const hd = o.params.deck as number;
  const wood = useTex("wood", W / 2, L / 2);
  const posts = Math.floor(L / 3.5) + 1;
  const lamps = Math.floor(L / 9);
  return (
    <G>
      <mesh position={[0, hd, -L / 2]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.16, L]} />
        <meshStandardMaterial map={wood} color={o.color} roughness={0.85} />
      </mesh>
      {Array.from({ length: posts }, (_, i) => (
        <G key={i} p={[0, 0, -i * (L / (posts - 1))]}>
          {[-1, 1].map((s) => (
            <Cy key={s} r0={0.17} h={hd + 3.2} p={[(s * W) / 2 - s * 0.2, (hd - 3.2) / 2, 0]} seg={10} color="#4a3a2a" rough={1} />
          ))}
          <Bx size={[W + 0.2, 0.16, 0.2]} p={[0, hd - 0.18, 0]} color="#5a4632" rough={0.95} />
        </G>
      ))}
      {[-1, 1].map((s) => (
        <G key={s} p={[(s * W) / 2 - s * 0.05, hd + 0.08, 0]}>
          <Bx size={[0.07, 0.07, L]} p={[0, 1.0, -L / 2]} color="#e8e1d2" rough={0.8} />
          <Bx size={[0.05, 0.05, L]} p={[0, 0.55, -L / 2]} color="#e8e1d2" rough={0.8} />
          {Array.from({ length: Math.floor(L / 2) + 1 }, (_, i) => (
            <Bx key={i} size={[0.09, 1.05, 0.09]} p={[0, 0.52, -i * 2]} color="#e8e1d2" rough={0.8} />
          ))}
        </G>
      ))}
      {Array.from({ length: lamps }, (_, i) => (
        <G key={i} p={[i % 2 ? W / 2 - 0.15 : -W / 2 + 0.15, hd + 0.08, -(i + 0.5) * (L / lamps)]}>
          <Cy r0={0.035} h={2.6} p={[0, 1.3, 0]} color="#1b1c20" metal={0.6} />
          <Sp r0={0.2} p={[0, 2.7, 0]} color="#fff4d6" emissive="#ffd9a0" ei={1.6} cast={false} />
          <Cn r0={0.26} h={0.16} p={[0, 2.95, 0]} color="#1b1c20" />
        </G>
      ))}
      <G p={[0, hd + 0.08, -L - 1.1]}>
        <Bx size={[W + 3, 0.16, 3]} p={[0, -0.08, 0]} color="#7a5a3b" rough={0.9} />
        {[-1, 1].map((s) => (
          <G key={s}>
            <Bx size={[1.6, 0.06, 0.45]} p={[s * 1.3, 0.46, 0.6]} color="#7a5a3b" rough={0.9} />
            <Bx size={[0.08, 0.44, 0.4]} p={[s * 0.7, 0.22, 0.6]} color="#4a3a2a" />
            <Bx size={[0.08, 0.44, 0.4]} p={[s * 1.9, 0.22, 0.6]} color="#4a3a2a" />
          </G>
        ))}
        <Bx size={[W + 3, 0.07, 0.07]} p={[0, 1.0, -1.45]} color="#e8e1d2" />
        {[-1, 1].map((s) => (
          <Bx key={s} size={[0.07, 0.07, 3]} p={[(s * (W + 3)) / 2, 1.0, 0]} color="#e8e1d2" />
        ))}
      </G>
    </G>
  );
}

/* ------------------------------------ boats ------------------------------- */
function hullGeo(L: number, B: number, hh: number, taper = 0.45) {
  const s = new THREE.Shape();
  s.moveTo(-B / 2, L / 2);
  s.lineTo(B / 2, L / 2);
  s.lineTo(B / 2, -L * 0.1);
  s.quadraticCurveTo(B / 2, -L * 0.38, 0, -L / 2);
  s.quadraticCurveTo(-B / 2, -L * 0.38, -B / 2, -L * 0.1);
  s.lineTo(-B / 2, L / 2);
  const g = new THREE.ExtrudeGeometry(s, { depth: hh, bevelEnabled: false, curveSegments: 14 });
  g.rotateX(-PI2); // shape y -> world -z, extrude -> +y
  const pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const f = pos.getY(i) / hh;
    pos.setX(i, pos.getX(i) * lerp(taper, 1, f));
  }
  g.computeVertexNormals();
  return g;
}
function sailGeo(pts: [number, number][]) {
  const s = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y)));
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
  g.rotateY(-PI2);
  g.translate(0.015, 0, 0);
  return g;
}

export function Boat({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const bob = !!o.params.bob;
  const c = o.color;
  const body = useRef<THREE.Group>(null);
  useFrame((s) => {
    const g = body.current;
    if (!g || !bob) return;
    const t = s.clock.elapsedTime;
    g.position.y = Math.sin(t * 1.3 + o.position[0]) * 0.1;
    g.rotation.z = Math.sin(t * 0.9 + o.position[2]) * 0.045;
    g.rotation.x = Math.sin(t * 1.1 + 1) * 0.03;
  });
  const dims = { sailboat: [9, 2.9, 1.3], fishing: [8, 2.8, 1.2], speedboat: [6.2, 2.2, 0.9], rowboat: [3.4, 1.3, 0.55], jetski: [2.8, 1.0, 0.45] }[kind] ?? [6, 2, 1];
  const [L, B, hh] = dims;
  const hull = useMemo(() => hullGeo(L, B, hh, kind === "rowboat" ? 0.4 : 0.5), [L, B, hh, kind]);
  const jib = useMemo(() => sailGeo([[-L * 0.05, 1.3], [-L * 0.05, 10.2], [-L * 0.46, 1.5]]), [L]);
  const main = useMemo(() => sailGeo([[L * 0.02, 1.7], [L * 0.02, 10.4], [L * 0.38, 1.7]]), [L]);
  return (
    <G>
      <group ref={body}>
        <mesh geometry={hull} position={[0, -hh * 0.45, 0]} castShadow receiveShadow>
          <meshPhysicalMaterial color={c} roughness={0.3} clearcoat={0.6} />
        </mesh>
        <mesh geometry={hull} position={[0, -hh * 0.45 + hh * 0.98, 0]} scale={[0.97, 0.02, 0.97]}>
          <meshStandardMaterial color="#9a7448" roughness={0.8} />
        </mesh>
        <Bx size={[B * 0.9, 0.06, L * 0.04]} p={[0, hh * 0.52, L * 0.49]} color="#fff" rough={0.4} />
        {kind === "sailboat" && (
          <>
            <Bx size={[B * 0.55, 0.55, L * 0.3]} p={[0, hh * 0.55 + 0.27, L * 0.16]} color="#f4f1ea" rough={0.5} />
            <Bx size={[B * 0.5, 0.12, 0.02]} p={[0, hh * 0.55 + 0.35, L * 0.16 - L * 0.15]} color="#1d2a3a" cast={false} />
            <Cy r0={0.07} h={11} p={[0, 5.9, -L * 0.04]} color="#d4d8de" metal={0.8} rough={0.3} />
            <Cy r0={0.05} h={L * 0.45} p={[0, 1.7, L * 0.2]} r={[PI2, 0, 0]} color="#d4d8de" metal={0.8} rough={0.3} />
            <mesh geometry={main} position={[0, 0, -L * 0.04]} castShadow>
              <meshStandardMaterial color="#fbfaf4" roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
            <mesh geometry={jib} position={[0, 0, -L * 0.04]} castShadow>
              <meshStandardMaterial color="#f1e8d2" roughness={0.9} side={THREE.DoubleSide} />
            </mesh>
            <Cy r0={0.008} h={L * 0.55} p={[0, 5.5, -L * 0.26]} r={[Math.atan2(L * 0.38, 10), 0, 0]} color="#bbb" />
            <Cy r0={0.008} h={L * 0.5} p={[0, 5.5, L * 0.22]} r={[-Math.atan2(L * 0.4, 10), 0, 0]} color="#bbb" />
          </>
        )}
        {kind === "fishing" && (
          <>
            <Bx size={[B * 0.7, 1.5, L * 0.28]} p={[0, hh * 0.5 + 0.75, L * 0.22]} color="#f1efe8" rough={0.6} />
            <Bx size={[B * 0.74, 0.1, L * 0.3]} p={[0, hh * 0.5 + 1.55, L * 0.22]} color={c} rough={0.5} />
            <Bx size={[B * 0.72, 0.5, 0.02]} p={[0, hh * 0.5 + 1.0, L * 0.22 - L * 0.14]} color="#1d2a3a" metal={0.6} rough={0.1} />
            <Cy r0={0.06} h={3.5} p={[0, hh * 0.5 + 3, L * 0.18]} color="#c9ccd1" metal={0.8} />
            <Bx size={[1.2, 0.04, 0.04]} p={[0, hh * 0.5 + 3.8, L * 0.18]} color="#c9ccd1" />
            {[-1, 1].map((s) => (
              <Cy key={s} r0={0.02} h={4.5} p={[s * 1.2, hh * 0.5 + 2.4, L * 0.05]} r={[0, 0, -s * 1.0]} color="#9aa0a8" />
            ))}
            <Bx size={[0.6, 0.4, 0.5]} p={[0.5, hh * 0.5 + 0.2, -L * 0.15]} color="#d9a400" rough={0.7} />
            <Bx size={[0.6, 0.4, 0.5]} p={[-0.4, hh * 0.5 + 0.2, -L * 0.22]} color="#c43d3d" rough={0.7} />
          </>
        )}
        {kind === "speedboat" && (
          <>
            <Bx size={[B * 0.6, 0.45, 1.4]} p={[0, hh * 0.5 + 0.2, L * 0.05]} color="#f1efe8" rough={0.35} />
            <Bx size={[B * 0.6, 0.5, 0.04]} p={[0, hh * 0.5 + 0.65, -L * 0.04]} r={[-0.6, 0, 0]} color="#1d2a3a" metal={0.6} rough={0.05} opacity={0.7} />
            <Bx size={[B * 0.7, 0.2, 1.8]} p={[0, hh * 0.5 + 0.12, L * 0.32]} color="#e9dcc0" rough={0.8} />
            <Bx size={[0.4, 0.8, 0.5]} p={[0, 0.2, L * 0.5 + 0.2]} color="#1c1d21" metal={0.6} />
          </>
        )}
        {kind === "rowboat" && (
          <>
            {[-0.7, 0.2, 1.0].map((z, i) => (
              <Bx key={i} size={[B * 0.82, 0.05, 0.3]} p={[0, hh * 0.25, z]} color="#9a7448" rough={0.9} />
            ))}
            {[-1, 1].map((s) => (
              <Cy key={s} r0={0.025} h={2.2} p={[s * (B / 2 + 0.6), hh * 0.5, 0.2]} r={[0, 0, PI2 + s * 0.2]} color="#9a7448" rough={0.9} />
            ))}
          </>
        )}
        {kind === "jetski" && (
          <>
            <Bx size={[0.4, 0.3, 1.2]} p={[0, hh * 0.5 + 0.1, L * 0.18]} color="#1c1d21" rough={0.8} />
            <Bx size={[0.7, 0.04, 0.04]} p={[0, hh * 0.5 + 0.7, -L * 0.1]} color="#222" />
            <Cy r0={0.03} h={0.5} p={[0, hh * 0.5 + 0.45, -L * 0.1]} r={[0.3, 0, 0]} color="#222" />
          </>
        )}
      </group>
    </G>
  );
}

/* ---------------------------------- lighthouse ---------------------------- */
export function Lighthouse({ o }: { o: SceneObj }) {
  const H = o.params.height as number;
  const on = !!o.params.on;
  const inten = o.params.intensity as number;
  const beam = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const t = new THREE.Object3D();
    t.position.set(0, -1, -60);
    return t;
  }, []);
  useFrame((s) => {
    if (beam.current) beam.current.rotation.y = s.clock.elapsedTime * 0.7;
    if (spot.current) spot.current.intensity = on ? inten * 3500 : 0;
  });
  const sections = 5;
  const sh = H / sections;
  return (
    <G>
      <Cy rt={3.6} rb={4.2} h={1.2} p={[0, 0.6, 0]} seg={28} color="#6a665e" rough={1} />
      {Array.from({ length: sections }, (_, i) => {
        const rb = 3.2 - (i * 1.2) / sections;
        const rt = 3.2 - ((i + 1) * 1.2) / sections;
        return <Cy key={i} rt={rt} rb={rb} h={sh} p={[0, 1.2 + sh * i + sh / 2, 0]} seg={28} color={i % 2 ? o.color : "#f4f1ea"} rough={0.8} />;
      })}
      <Bx size={[1.2, 2.2, 0.3]} p={[0, 2.3, 2.9]} color="#3a2a1c" rough={0.9} />
      {[0.35, 0.55, 0.75].map((f) => (
        <Bx key={f} size={[0.6, 0.9, 0.2]} p={[0, 1.2 + H * f, 2.3 - f * 0.9]} r={[0, 0, 0]} color="#1d2a3a" rough={0.2} cast={false} />
      ))}
      <Cy r0={2.7} h={0.35} p={[0, H + 1.4, 0]} seg={28} color="#222428" metal={0.4} />
      {Array.from({ length: 24 }, (_, i) => {
        const a = (i / 24) * Math.PI * 2;
        return <Cy key={i} r0={0.04} h={1.1} p={[Math.cos(a) * 2.6, H + 2.1, Math.sin(a) * 2.6]} color="#222428" />;
      })}
      <Tr R={2.6} r0={0.05} p={[0, H + 2.65, 0]} r={[PI2, 0, 0]} seg={28} color="#222428" />
      <Cy r0={1.65} h={2.7} p={[0, H + 3.0, 0]} seg={20} color="#bcd7e6" opacity={0.28} rough={0.05} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <Cy key={i} r0={0.05} h={2.7} p={[Math.cos(a) * 1.66, H + 3.0, Math.sin(a) * 1.66]} color="#222428" />;
      })}
      <Sp r0={0.55} p={[0, H + 3.0, 0]} color="#fff6d8" emissive="#ffe9a8" ei={on ? 3 : 0.1} cast={false} />
      <Cn r0={2.1} h={1.6} p={[0, H + 5.15, 0]} seg={20} color="#222428" metal={0.4} rough={0.5} />
      <Sp r0={0.18} p={[0, H + 6.1, 0]} color="#222428" metal={0.5} />
      <group ref={beam} position={[0, H + 3.0, 0]}>
        <primitive object={target} />
        <spotLight ref={spot} color="#fff1c8" angle={0.14} penumbra={0.5} decay={1.4} intensity={0} target={target} distance={400} />
        {on && (
          <>
            <mesh rotation={[PI2, 0, 0]} position={[0, -0.6, -80]} raycast={noRaycast}>
              <coneGeometry args={[9, 160, 20, 1, true]} />
              <meshBasicMaterial color="#fff1c8" transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
            <mesh rotation={[-PI2, 0, 0]} position={[0, -0.6, 80]} raycast={noRaycast}>
              <coneGeometry args={[9, 160, 20, 1, true]} />
              <meshBasicMaterial color="#fff1c8" transparent opacity={0.1} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
            </mesh>
          </>
        )}
      </group>
    </G>
  );
}

/* ------------------------------- beach props ------------------------------ */
function useStripeTex(a: string, b: string, n = 8) {
  return useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 64;
    const g = cv.getContext("2d")!;
    for (let i = 0; i < n; i++) {
      g.fillStyle = i % 2 ? b : a;
      g.fillRect((i * 256) / n, 0, 256 / n + 1, 64);
    }
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }, [a, b, n]);
}

export function BeachProp({ o }: { o: SceneObj }) {
  const kind = o.params.kind as string;
  const c = o.color;
  const stripes = useStripeTex(c, "#ffffff", 12);
  const towel = useStripeTex(c, "#f4f1ea", 6);
  const ball = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = 256;
    cv.height = 128;
    const g = cv.getContext("2d")!;
    const cols = ["#e53935", "#ffffff", "#1e88e5", "#ffffff", "#fdd835", "#ffffff"];
    cols.forEach((col, i) => {
      g.fillStyle = col;
      g.fillRect((i * 256) / 6, 0, 256 / 6 + 1, 128);
    });
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  const net = useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = cv.height = 64;
    const g = cv.getContext("2d")!;
    g.strokeStyle = "#f4f4f4";
    g.lineWidth = 3;
    g.strokeRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(36, 4);
    return t;
  }, []);
  const board = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, -1.0);
    s.bezierCurveTo(0.28, -0.7, 0.3, 0.7, 0.0, 1.05);
    s.bezierCurveTo(-0.3, 0.7, -0.28, -0.7, 0, -1.0);
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 20 });
    g.scale(1, 1.0, 1);
    g.rotateX(-PI2);
    return g;
  }, []);
  switch (kind) {
    case "umbrella":
      return (
        <G r={[0, 0, 0.12]}>
          <Cy r0={0.02} h={2.5} p={[0, 1.05, 0]} color="#e8e1d2" rough={0.5} />
          <mesh position={[0, 2.3, 0]} castShadow>
            <coneGeometry args={[1.15, 0.5, 12, 1, true]} />
            <meshStandardMaterial map={stripes} color="#fff" roughness={0.9} side={THREE.DoubleSide} />
          </mesh>
          <Sp r0={0.04} p={[0, 2.57, 0]} color="#e8e1d2" />
        </G>
      );
    case "lounger":
      return (
        <G>
          <Bx size={[0.7, 0.07, 1.2]} p={[0, 0.3, 0.45]} color="#f4f1ea" rough={0.8} />
          <G p={[0, 0.34, -0.15]} r={[-0.9, 0, 0]}>
            <Bx size={[0.7, 0.07, 0.8]} p={[0, 0, -0.4]} color="#f4f1ea" rough={0.8} />
          </G>
          <Bx size={[0.72, 0.03, 1.22]} p={[0, 0.265, 0.45]} color={c} rough={0.8} />
          {[-1, 1].flatMap((sx) => [0.9, -0.0].map((z) => <Cy key={`${sx}${z}`} r0={0.025} h={0.3} p={[sx * 0.3, 0.15, z]} color="#d8d4ca" />))}
        </G>
      );
    case "towel":
      return (
        <mesh position={[0, 0.012, 0]} rotation={[-PI2, 0, 0]} receiveShadow>
          <planeGeometry args={[0.9, 1.8]} />
          <meshStandardMaterial map={towel} roughness={1} />
        </mesh>
      );
    case "surfboard":
      return (
        <G>
          <mesh geometry={board} position={[0, 0.1, 0]} castShadow>
            <meshPhysicalMaterial color={c} roughness={0.2} clearcoat={1} />
          </mesh>
          <Bx size={[0.04, 0.06, 2.0]} p={[0, 0.17, 0]} color="#fff" cast={false} />
          {[0, 0.25, 0.25].map((z, i) => (
            <Bx key={i} size={[0.012, 0.16, 0.14]} p={[i === 0 ? 0 : i === 1 ? -0.07 : 0.07, 0.04, 0.82 - z * 0.3]} r={[-0.3, 0, 0]} color="#222" />
          ))}
        </G>
      );
    case "beach ball":
      return (
        <mesh position={[0, 0.26, 0]} castShadow>
          <sphereGeometry args={[0.26, 24, 16]} />
          <meshStandardMaterial map={ball} roughness={0.35} />
        </mesh>
      );
    case "sandcastle":
      return (
        <G>
          <Cy rt={0.7} rb={0.8} h={0.18} p={[0, 0.09, 0]} color="#d8c08a" rough={1} seg={24} />
          <Cy rt={0.25} rb={0.3} h={0.55} p={[0, 0.45, 0]} color="#d8c08a" rough={1} seg={16} />
          {[-0.5, 0.5].map((x) => (
            <G key={x} p={[x, 0.18, 0.1]}>
              <Cy rt={0.14} rb={0.17} h={0.45} p={[0, 0.22, 0]} color="#d8c08a" rough={1} seg={14} />
              <Cn r0={0.18} h={0.2} p={[0, 0.55, 0]} color="#d8c08a" rough={1} seg={14} />
            </G>
          ))}
          {Array.from({ length: 8 }, (_, i) => (
            <Bx key={i} size={[0.07, 0.07, 0.07]} p={[Math.cos((i / 8) * 6.28) * 0.26, 0.76, Math.sin((i / 8) * 6.28) * 0.26]} color="#d8c08a" rough={1} />
          ))}
          <Cy r0={0.004} h={0.4} p={[0, 0.9, 0]} color="#8a6a3b" />
          <Bx size={[0.12, 0.08, 0.004]} p={[0.06, 1.0, 0]} color="#c43d3d" />
        </G>
      );
    case "volleyball net":
      return (
        <G>
          {[-4.5, 4.5].map((x) => (
            <G key={x}>
              <Cy r0={0.04} h={2.45} p={[x, 1.22, 0]} color="#e8e1d2" rough={0.6} />
              <Cy r0={0.18} h={0.08} p={[x, 0.04, 0]} color="#c9ccd1" metal={0.5} />
            </G>
          ))}
          <mesh position={[0, 2.05, 0]}>
            <planeGeometry args={[9, 1.0]} />
            <meshBasicMaterial map={net} transparent alphaTest={0.3} side={THREE.DoubleSide} />
          </mesh>
          <Bx size={[9, 0.07, 0.01]} p={[0, 2.55, 0]} color="#f4f4f4" />
          <Bx size={[9, 0.07, 0.01]} p={[0, 1.55, 0]} color="#f4f4f4" />
        </G>
      );
    case "lifeguard tower":
      return (
        <G>
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} r0={0.07} h={2.4} p={[sx * 0.8, 1.2, sz * 0.8]} r={[sz * 0.08, 0, -sx * 0.08]} color="#e8e1d2" rough={0.8} />))}
          <Bx size={[2.1, 0.12, 2.1]} p={[0, 2.35, 0]} color="#e8e1d2" rough={0.8} />
          <Bx size={[1.7, 1.3, 1.7]} p={[0, 3.05, -0.1]} color={c} rough={0.8} />
          <Bx size={[1.4, 0.55, 0.04]} p={[0, 3.25, 0.76]} color="#bcd7e6" opacity={0.35} rough={0.1} cast={false} />
          <Bx size={[2.4, 0.1, 2.3]} p={[0, 3.78, 0]} color="#f4f1ea" rough={0.7} />
          <Bx size={[1.6, 0.9, 0.02]} p={[0, 2.85, 1.05]} color="#e8e1d2" cast={false} />
          <Bx size={[0.24, 0.07, 0.01]} p={[0.0, 3.45, 0.86]} color="#fff" cast={false} />
          <Bx size={[0.07, 0.24, 0.01]} p={[0.0, 3.45, 0.86]} color="#d62839" cast={false} />
          <Bx size={[0.9, 0.06, 0.5]} p={[0, 0.1, 1.6]} color="#e8e1d2" rough={0.8} />
          {Array.from({ length: 6 }, (_, i) => (
            <Bx key={i} size={[0.7, 0.05, 0.08]} p={[0, 0.3 + i * 0.4, 1.4 - i * 0.08]} r={[0, 0, 0]} color="#e8e1d2" rough={0.8} />
          ))}
          {[-0.35, 0.35].map((x) => (
            <Bx key={x} size={[0.05, 2.5, 0.05]} p={[x, 1.3, 1.1]} r={[0.35, 0, 0]} color="#e8e1d2" />
          ))}
          <Cy r0={0.02} h={1.6} p={[0.95, 4.6, 0.95]} color="#e8e1d2" />
          <Bx size={[0.6, 0.38, 0.01]} p={[1.25, 5.2, 0.95]} color="#d62839" />
        </G>
      );
    case "tiki hut":
      return (
        <G>
          {[-1, 1].flatMap((sx) => [-1, 1].map((sz) => <Cy key={`${sx}${sz}`} r0={0.1} h={2.5} p={[sx * 1.6, 1.25, sz * 1.2]} color="#6a4b2c" rough={1} seg={8} />))}
          <mesh position={[0, 3.1, 0]} castShadow>
            <coneGeometry args={[2.9, 1.7, 4, 1, false]} />
            <meshStandardMaterial color="#c9a05a" roughness={1} flatShading />
          </mesh>
          <mesh position={[0, 3.1, 0]} rotation={[0, Math.PI / 4, 0]} scale={[0.72, 1, 1.0]}>
            <coneGeometry args={[2.95, 1.72, 4, 1, false]} />
            <meshStandardMaterial color="#a9823f" roughness={1} flatShading />
          </mesh>
          <Bx size={[3.0, 1.05, 0.7]} p={[0, 0.52, 0.9]} color="#7a5a3b" rough={0.9} />
          <Bx size={[3.2, 0.08, 0.9]} p={[0, 1.08, 0.9]} color="#5a3f27" rough={0.9} />
          {[-1, -0.35, 0.35, 1].map((x) => (
            <G key={x} p={[x * 1.0, 0, 1.9]}>
              <Cy r0={0.16} h={0.04} p={[0, 0.72, 0]} color={c} />
              <Cy r0={0.03} h={0.7} p={[0, 0.35, 0]} color="#222" />
            </G>
          ))}
        </G>
      );
    case "cooler":
      return (
        <G>
          <Bx size={[0.62, 0.38, 0.38]} p={[0, 0.19, 0]} color={c} rough={0.5} />
          <Bx size={[0.64, 0.06, 0.4]} p={[0, 0.41, 0]} color="#f4f4f4" rough={0.4} />
          <Bx size={[0.2, 0.03, 0.03]} p={[0, 0.46, 0]} color="#bbb" />
        </G>
      );
    case "buoy":
      return (
        <G>
          <Cy rt={0.22} rb={0.32} h={0.8} p={[0, 0.2, 0]} color={c} rough={0.5} />
          <Cy r0={0.33} h={0.16} p={[0, 0.0, 0]} color="#f4f4f4" rough={0.5} />
          <Cy r0={0.03} h={0.7} p={[0, 0.95, 0]} color="#8a8f98" metal={0.8} />
          <Sp r0={0.07} p={[0, 1.33, 0]} color="#fff4a8" emissive="#ffd84a" ei={1.5} cast={false} />
        </G>
      );
    case "kayak":
      return (
        <G>
          <mesh position={[0, 0.2, 0]} scale={[0.34, 0.2, 1.9]} castShadow>
            <sphereGeometry args={[1, 20, 12]} />
            <meshPhysicalMaterial color={c} roughness={0.3} clearcoat={0.7} />
          </mesh>
          <Cy r0={0.2} h={0.02} p={[0, 0.37, 0.05]} s={[1, 1, 1.4]} color="#1b1c20" />
          <Cy r0={0.015} h={2.2} p={[0.2, 0.5, 0.0]} r={[0, 0, 1.4]} color="#e8e1d2" />
        </G>
      );
    default:
      return (
        <G>
          <Bx size={[0.5, 0.04, 0.4]} p={[0, 0.28, 0]} color={c} rough={0.8} />
          <G p={[0, 0.3, -0.2]} r={[-0.7, 0, 0]}>
            <Bx size={[0.5, 0.04, 0.5]} p={[0, 0, -0.2]} color={c} rough={0.8} />
          </G>
          {[-1, 1].map((s) => (
            <Bx key={s} size={[0.03, 0.3, 0.03]} p={[s * 0.24, 0.15, 0.15]} color="#d8d4ca" />
          ))}
        </G>
      );
  }
}

/* ---------------------------------- birds -------------------------------- */
export function Birds({ o }: { o: SceneObj }) {
  const n = Math.round(o.params.count as number);
  const R = o.params.radius as number;
  const Hh = o.params.height as number;
  const spd = o.params.speed as number;
  const refs = useRef<(THREE.Group | null)[]>([]);
  const wings = useRef<{ l: THREE.Group | null; r: THREE.Group | null }[]>([]);
  const seeds = useMemo(() => {
    const r = rng(n * 5 + 1);
    return Array.from({ length: n }, () => ({ ph: r() * 6.28, rr: R * (0.5 + r() * 0.6), hh: Hh * (0.75 + r() * 0.5), sp: 0.5 + r() * 0.5, fl: 5 + r() * 3 }));
  }, [n, R, Hh]);
  useFrame((s) => {
    const t = s.clock.elapsedTime * spd;
    seeds.forEach((b, i) => {
      const g = refs.current[i];
      if (!g) return;
      const a = t * b.sp * 0.25 + b.ph;
      g.position.set(Math.cos(a) * b.rr, b.hh + Math.sin(t * 0.7 + b.ph) * 1.2, Math.sin(a) * b.rr);
      g.rotation.set(0, -a + Math.PI, Math.sin(t * 0.7 + b.ph) * 0.3);
      const f = Math.sin(t * b.fl + b.ph) * 0.5;
      const w = wings.current[i];
      if (w?.l) w.l.rotation.z = f;
      if (w?.r) w.r.rotation.z = -f;
    });
  });
  const c = o.color;
  return (
    <G>
      {seeds.map((_, i) => (
        <group
          key={i}
          ref={(g) => {
            refs.current[i] = g;
          }}
        >
          <Sp r0={0.18} s={[0.8, 0.7, 2.0]} color={c} rough={0.8} seg={8} cast={false} />
          <Sp r0={0.1} p={[0, 0.06, 0.32]} color="#f1f1ee" rough={0.8} seg={8} cast={false} />
          <Cn r0={0.025} h={0.14} p={[0, 0.04, 0.46]} r={[PI2, 0, 0]} color="#e8a317" cast={false} seg={5} />
          <Bx size={[0.12, 0.03, 0.2]} p={[0, 0.0, -0.4]} color="#2a2d33" cast={false} />
          {[-1, 1].map((s) => (
            <group
              key={s}
              position={[s * 0.1, 0.05, 0]}
              ref={(g) => {
                if (!wings.current[i]) wings.current[i] = { l: null, r: null };
                if (s < 0) wings.current[i].l = g;
                else wings.current[i].r = g;
              }}
            >
              <Bx size={[0.7, 0.015, 0.26]} p={[s * 0.36, 0, 0]} color={c} cast={false} />
              <Bx size={[0.3, 0.016, 0.16]} p={[s * 0.8, 0, -0.04]} color="#2a2d33" cast={false} />
            </group>
          ))}
        </group>
      ))}
    </G>
  );
}

/* -------------------------------- helicopter ------------------------------ */
export function Helicopter({ o }: { o: SceneObj }) {
  const rotor = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Group>(null);
  const c = o.color;
  const light = !!o.params.searchlight;
  const inten = o.params.intensity as number;
  const spot = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => {
    const t = new THREE.Object3D();
    t.position.set(0, -30, 6);
    return t;
  }, []);
  useFrame((s) => {
    const t = s.clock.elapsedTime;
    if (rotor.current) rotor.current.rotation.y = t * 45;
    if (tail.current) tail.current.rotation.x = t * 60;
    if (spot.current) spot.current.intensity = light ? inten * 9000 : 0;
  });
  return (
    <G>
      <Sp r0={1} s={[1.05, 1.0, 2.3]} p={[0, 0.2, 0.2]} color={c} rough={0.25} metal={0.3} seg={24} />
      <Sp r0={1} s={[0.95, 0.75, 1.1]} p={[0, 0.32, -1.5]} color="#10161f" rough={0.05} metal={0.8} seg={20} opacity={0.85} />
      <Bx size={[0.04, 0.5, 1.4]} p={[0.96, 0.3, -0.9]} r={[0, -0.2, 0]} color="#10161f" metal={0.8} rough={0.05} cast={false} />
      <Cn r0={0.45} h={5.4} p={[0, 0.6, 3.8]} r={[PI2, 0, 0]} color={c} rough={0.3} seg={14} />
      <Bx size={[0.06, 1.3, 0.8]} p={[0, 1.2, 6.3]} color={c} rough={0.3} />
      <Bx size={[1.4, 0.05, 0.5]} p={[0, 0.7, 5.6]} color={c} rough={0.3} />
      <group ref={tail} position={[0.1, 1.5, 6.3]}>
        <Bx size={[0.02, 1.1, 0.07]} color="#222" />
        <Bx size={[0.02, 0.07, 1.1]} color="#222" />
      </group>
      <Cy r0={0.12} h={0.7} p={[0, 1.4, 0]} color="#2a2d33" metal={0.6} />
      <group ref={rotor} position={[0, 1.78, 0]}>
        <Cy r0={0.2} h={0.12} color="#2a2d33" metal={0.6} />
        {[0, 1, 2, 3].map((i) => (
          <Bx key={i} size={[7, 0.035, 0.3]} p={[Math.cos((i * Math.PI) / 2) * 3.5, 0, Math.sin((i * Math.PI) / 2) * 3.5]} r={[0, -(i * Math.PI) / 2, 0]} color="#17181b" cast={false} />
        ))}
        <Cy r0={7.2} h={0.01} color="#111" opacity={0.08} cast={false} />
      </group>
      {[-1, 1].map((s) => (
        <G key={s}>
          <Cy r0={0.04} h={3.6} p={[s * 1.05, -1.0, 0.3]} r={[PI2, 0, 0]} color="#17181b" metal={0.5} />
          <Cy r0={0.04} h={0.9} p={[s * 0.98, -0.6, -0.9]} r={[0, 0, s * 0.2]} color="#17181b" />
          <Cy r0={0.04} h={0.9} p={[s * 0.98, -0.6, 1.4]} r={[0, 0, s * 0.2]} color="#17181b" />
        </G>
      ))}
      <Bx size={[0.9, 0.25, 0.04]} p={[0, 0.0, -2.35]} color="#fff" emissive="#fff" ei={0.6} cast={false} />
      <Sp r0={0.06} p={[0, -0.9, -1.0]} color="#d62839" emissive="#ff2a3a" ei={2} cast={false} />
      {light && (
        <G p={[0, -0.9, -1.2]}>
          <Cy r0={0.14} h={0.2} color="#2a2d33" />
          <primitive object={target} />
          <spotLight ref={spot} color="#fff6e0" angle={0.24} penumbra={0.6} decay={1.2} intensity={0} target={target} distance={200} castShadow={false} />
          <mesh rotation={[PI2 + 0.2, 0, 0]} position={[0, -15, 3]} raycast={noRaycast}>
            <coneGeometry args={[7, 30, 24, 1, true]} />
            <meshBasicMaterial color="#fff6e0" transparent opacity={0.07} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} />
          </mesh>
        </G>
      )}
    </G>
  );
}
