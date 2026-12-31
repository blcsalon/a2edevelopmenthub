import * as THREE from "three";
import {
  AssetDef, D, V3, box, cyl, def, grp, mat, sph, tube, torus, lathe, cone, ico, rockGeo, mesh, rng, hash3, extrude, polyShape,
  windowTex, repeat, noiseTex, glow, rbox, glass, editorOnly, woodTex,
} from "../kit";
import { attachLight, kelvinToColor, mkSpot } from "./lighting";

const flatM = (c: number, tint = true) => mat(c, { rough: 0.9, flat: true, tint });

function pine(h = 1, seed = 1): THREE.Group {
  const g = grp();
  const r = rng(seed);
  g.add(cyl(0.12 * h, 0.2 * h, 1.4 * h, mat(0x5a3d26, { rough: 1 }), [0, 0.7 * h, 0], undefined, 8));
  const n = 5;
  for (let i = 0; i < n; i++) {
    const t = i / n;
    const rad = (1.7 - t * 1.25) * h;
    const col = new THREE.Color(0x244d2e).offsetHSL((r() - 0.5) * 0.02, 0, (r() - 0.5) * 0.04);
    g.add(cone(rad, 1.8 * h, flatM(col.getHex()), [0, (1.5 + t * 3.4) * h, 0], [0, r() * 3, 0], 9));
  }
  return g;
}

function oak(): THREE.Group {
  const g = grp();
  const bark = mat(0x5a4330, { rough: 1, flat: true });
  g.add(tube([0, 0, 0], [0, 2.2, 0], 0.3, bark, 9, 0.2));
  g.add(tube([0, 1.7, 0], [-0.9, 3.0, 0.2], 0.12, bark, 6, 0.08));
  g.add(tube([0, 1.9, 0], [0.9, 3.1, -0.3], 0.12, bark, 6, 0.08));
  g.add(tube([0, 2.1, 0], [0.1, 3.4, 0.8], 0.1, bark, 6, 0.07));
  const leaf = [0x3f7a35, 0x4a8a3c, 0x356b30];
  const blobs: [number, number, number, number][] = [[0, 3.8, 0, 1.5], [-1.2, 3.3, 0.3, 1.1], [1.2, 3.5, -0.3, 1.2], [0.2, 3.5, 1.0, 1.0], [-0.2, 4.7, -0.2, 1.0], [0.6, 3.2, -1.1, 0.95]];
  blobs.forEach(([x, y, z, r], i) => g.add(ico(r, 1, flatM(leaf[i % 3]), [x, y, z], [1, 0.85, 1])));
  return g;
}

function palm(): THREE.Group {
  const g = grp();
  const bark = mat(0x8a6b4a, { rough: 1, flat: true });
  const pts: V3[] = [];
  for (let i = 0; i <= 8; i++) pts.push([Math.sin(i / 8 * 1.1) * 0.9, i * 0.8, 0]);
  for (let i = 0; i < 8; i++) g.add(tube(pts[i], pts[i + 1], 0.2 - i * 0.012, bark, 8, 0.2 - (i + 1) * 0.012));
  const top = pts[8];
  const leaf = mat(0x3d8a3a, { rough: 0.8, side: THREE.DoubleSide, flat: true });
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const f = grp([], [top[0], top[1], top[2]], [0, a, 0]);
    for (let k = 0; k < 5; k++) {
      const seg = sph(0.5, leaf, [0.6 + k * 0.55, 0.2 - k * k * 0.07, 0], [1.0, 0.04, 0.34 - k * 0.04], 8);
      seg.rotation.z = -0.15 - k * 0.14;
      f.add(seg);
    }
    g.add(f);
  }
  for (let i = 0; i < 4; i++) g.add(sph(0.12, mat(0x5a3a1c, { rough: 1 }), [top[0] + Math.cos(i * 1.6) * 0.18, top[1] - 0.12, Math.sin(i * 1.6) * 0.18], undefined, 8));
  return g;
}

function deadTree(): THREE.Group {
  const g = grp();
  const bark = mat(0x4a4038, { rough: 1, flat: true });
  const r = rng(12);
  const branch = (from: V3, dir: THREE.Vector3, len: number, rad: number, depth: number) => {
    const to: V3 = [from[0] + dir.x * len, from[1] + dir.y * len, from[2] + dir.z * len];
    g.add(tube(from, to, rad, bark, 6, rad * 0.65));
    if (depth <= 0) return;
    const n = depth > 2 ? 2 : 2 + ((r() * 2) | 0);
    for (let i = 0; i < n; i++) {
      const nd = dir.clone().add(new THREE.Vector3((r() - 0.5) * 1.3, r() * 0.3, (r() - 0.5) * 1.3)).normalize();
      branch(to, nd, len * (0.65 + r() * 0.15), rad * 0.62, depth - 1);
    }
  };
  branch([0, 0, 0], new THREE.Vector3(0.05, 1, 0).normalize(), 1.8, 0.22, 4);
  return g;
}

function bush(): THREE.Group {
  const g = grp();
  const cols = [0x3a7a36, 0x2f6a30, 0x468a3a];
  const r = rng(3);
  for (let i = 0; i < 6; i++) g.add(ico(0.35 + r() * 0.25, 1, flatM(cols[i % 3]), [(r() - 0.5) * 0.9, 0.38 + r() * 0.2, (r() - 0.5) * 0.7], [1, 0.85, 1]));
  return g;
}

function cactus(): THREE.Group {
  const g = grp();
  const m = mat(0x3f7a4a, { rough: 0.85, tint: true });
  g.add(mesh(new THREE.CapsuleGeometry(0.22, 2.6, 6, 16), m, [0, 1.5, 0]));
  for (const [s, y, h] of [[1, 1.2, 0.9], [-1, 1.7, 0.7]] as const) {
    g.add(tube([s * 0.15, y, 0], [s * 0.7, y, 0], 0.13, m, 12));
    g.add(mesh(new THREE.CapsuleGeometry(0.13, h, 6, 12), m, [s * 0.7, y + h / 2, 0]));
  }
  return g;
}

function rocks(): THREE.Group {
  const g = grp();
  const m = mat(0x7d7a74, { rough: 0.95, flat: true, tint: true });
  const spec: [number, number, number, number][] = [[0.7, 0, 0, 1], [0.45, 0.9, 0.3, 2], [0.35, -0.8, 0.5, 3], [0.3, 0.3, -0.8, 4], [0.22, -0.4, -0.5, 5]];
  spec.forEach(([r, x, z, s]) => g.add(mesh(rockGeo(r, s, 1, 0.75), m, [x, r * 0.55, z], [0, s, 0])));
  return g;
}

function boulder(): THREE.Group {
  const g = grp();
  g.add(mesh(rockGeo(1.8, 9, 2, 0.8), mat(0x6e6c68, { rough: 1, flat: true, tint: true }), [0, 1.2, 0]));
  return g;
}

function terrain(size: number, peak: number, sigma: number, seed: number, snowLine = 1e9): THREE.Group {
  const g = grp();
  const geo = new THREE.PlaneGeometry(size, size, 56, 56);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const col: number[] = [];
  const grass = new THREE.Color(0x4f7a3a), rock = new THREE.Color(0x77706a), snow = new THREE.Color(0xf2f4f8), dirt = new THREE.Color(0x8a7a5a);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    const d2 = x * x + z * z;
    const edge = Math.max(0, 1 - Math.pow(Math.hypot(x, z) / (size / 2), 3));
    const n = Math.sin(x * 0.21 + seed) * Math.cos(z * 0.17 - seed) * 0.5 + Math.sin(x * 0.53 + z * 0.41 + seed * 2) * 0.22 + (hash3(Math.round(x * 3), 0, Math.round(z * 3), seed) - 0.5) * 0.25;
    const h = (peak * Math.exp(-d2 / (2 * sigma * sigma)) * (1 + n * 0.55) + n * peak * 0.05) * edge;
    pos.setY(i, Math.max(0, h));
    const t = h / peak;
    if (h > snowLine) c.copy(snow);
    else if (t > 0.45) c.copy(rock).lerp(snow, Math.max(0, (h - snowLine * 0.7) / (snowLine * 0.3 + 1e-3)) * (snowLine < 1e8 ? 1 : 0));
    else if (t > 0.2) c.copy(grass).lerp(rock, (t - 0.2) / 0.25);
    else c.copy(grass).lerp(dirt, hash3(Math.round(x), 0, Math.round(z), 1) * 0.35);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const m = mat(0xffffff, { rough: 1, flat: true });
  m.vertexColors = true;
  g.add(mesh(geo, m));
  return g;
}

function streetLamp(): THREE.Group {
  const g = grp();
  const m = mat(0x2b2e33, { rough: 0.45, metal: 0.7 });
  g.add(cyl(0.12, 0.16, 0.25, m, [0, 0.125, 0], undefined, 12));
  g.add(tube([0, 0.2, 0], [0, 6.0, 0], 0.07, m, 10, 0.045));
  g.add(tube([0, 6.0, 0], [0.4, 6.35, 0], 0.04, m, 8));
  g.add(tube([0.4, 6.35, 0], [1.3, 6.35, 0], 0.035, m, 8));
  const head = grp([], [1.3, 6.35, 0]);
  head.add(rbox(0.7, 0.12, 0.28, 0.04, m, [0.0, 0.04, 0]));
  const gl = glow(0xffc880, 2.6);
  head.add(box(0.55, 0.02, 0.2, gl, [0, -0.03, 0]));
  g.add(head);
  const l = mkSpot({ kelvin: 2400, intensity: 260, angle: 62, penumbra: 0.8, shadow: false });
  const mount = grp([], [1.3, 6.3, 0], [-90 * D, 0, 0]);
  g.add(mount);
  attachLight(g, mount, l, [0, 0, 0], [gl], 2400, 7);
  g.userData.head = mount;
  return g;
}

function trafficLight(): THREE.Group {
  const g = grp();
  const m = mat(0x2b2e33, { rough: 0.45, metal: 0.6 });
  g.add(tube([0, 0, 0], [0, 4.6, 0], 0.07, m, 10));
  g.add(tube([0, 4.6, 0], [2.2, 5.0, 0], 0.05, m, 8));
  const hd = grp([], [2.2, 4.75, 0]);
  hd.add(rbox(0.36, 1.0, 0.3, 0.05, mat(0x15171a, { rough: 0.5 })));
  hd.add(mesh(new THREE.CircleGeometry(0.11, 20), glow(0xff2a1a, 3), [0, 0.3, 0.152]));
  hd.add(mesh(new THREE.CircleGeometry(0.11, 20), mat(0x4a3a10, { rough: 0.4 }), [0, 0, 0.152]));
  hd.add(mesh(new THREE.CircleGeometry(0.11, 20), mat(0x0e3a1a, { rough: 0.4 }), [0, -0.3, 0.152]));
  hd.add(mesh(new THREE.CircleGeometry(0.11, 20), glow(0xff2a1a, 3), [0, 0.3, -0.152], [0, Math.PI, 0]));
  for (const y of [0.3, 0, -0.3]) hd.add(cyl(0.13, 0.13, 0.12, mat(0x15171a), [0, y, 0.22], [90 * D, 0, 0], 14).translateZ(-0.1));
  g.add(hd);
  return g;
}

function hydrant(): THREE.Group {
  const g = grp();
  const m = mat(0xc0281c, { rough: 0.4, metal: 0.3, tint: true });
  g.add(lathe([[0, 0], [0.13, 0], [0.12, 0.08], [0.09, 0.14], [0.08, 0.55], [0.11, 0.6], [0.09, 0.66], [0.0, 0.72]], m, undefined, 20));
  g.add(cyl(0.05, 0.05, 0.4, m, [0, 0.42, 0], [0, 0, 90 * D], 12));
  for (const s of [-1, 1]) g.add(cyl(0.06, 0.06, 0.04, mat(0x8a1a12, { rough: 0.4 }), [s * 0.21, 0.42, 0], [0, 0, 90 * D], 12));
  g.add(cyl(0.035, 0.035, 0.05, m, [0, 0.74, 0], undefined, 8));
  return g;
}

function road(): THREE.Group {
  const g = grp();
  const asph = mat(0xffffff, { rough: 0.95, map: repeat(noiseTex("#3a3b3e", 26, "asphalt"), 4, 4), tint: false });
  const L = 12, W = 7;
  g.add(box(W, 0.06, L, asph, [0, 0.03, 0]));
  const paint = mat(0xe8e4d0, { rough: 0.8 });
  const yel = mat(0xd9b22a, { rough: 0.8 });
  for (let i = 0; i < 5; i++) g.add(box(0.14, 0.005, 1.6, paint, [0, 0.063, -L / 2 + 1.2 + i * 2.4]));
  for (const s of [-1, 1]) g.add(box(0.12, 0.005, L, paint, [s * (W / 2 - 0.35), 0.063, 0]));
  void yel;
  const walk = mat(0xffffff, { rough: 0.9, map: repeat(noiseTex("#9a9a96", 22, "sidewalk"), 2, 5), tint: false });
  for (const s of [-1, 1]) {
    g.add(box(2.2, 0.16, L, walk, [s * (W / 2 + 1.1), 0.08, 0]));
    g.add(box(0.18, 0.18, L, mat(0xb4b2ac, { rough: 0.8 }), [s * (W / 2 + 0.09), 0.09, 0]));
  }
  return g;
}

function house(): THREE.Group {
  const g = grp();
  const wall = mat(0xe3d6bd, { rough: 0.95, tint: true });
  const roof = mat(0x7a3a2a, { rough: 0.85, flat: true, tint: false });
  g.add(box(6, 3, 5, wall, [0, 1.5, 0]));
  const sh = polyShape([[-3.4, 0], [3.4, 0], [0, 2.0]]);
  const r = extrude(sh, 5.6, roof, 0);
  r.rotation.y = Math.PI / 2;
  r.position.set(0, 3.0, 0);
  g.add(r);
  g.add(box(0.6, 1.6, 0.6, mat(0x8a5a48, { rough: 1 }), [1.7, 4.2, -1.0]));
  const trim = mat(0xf4f1ea, { rough: 0.7 });
  const gl = glass(0x8fb4d0, 0.55);
  g.add(box(1.0, 2.1, 0.1, mat(0x4a3a2a, { rough: 0.6 }), [-0.8, 1.05, 2.5]));
  g.add(box(1.2, 0.08, 1.0, trim, [-0.8, 0.04, 3.0]));
  for (const x of [1.6, 3.0 - 6.0 + 4.6]) {
    void x;
  }
  for (const x of [1.4, 2.4 - 0.0]) {
    void x;
  }
  for (const x of [1.5]) {
    g.add(box(1.3, 1.2, 0.08, trim, [x, 1.7, 2.5]));
    g.add(box(1.15, 1.05, 0.1, gl, [x, 1.7, 2.51]));
    g.add(box(0.04, 1.05, 0.11, trim, [x, 1.7, 2.52]));
  }
  for (const z of [-1.0, 1.0]) for (const s of [-1, 1]) {
    g.add(box(0.08, 1.2, 1.3, trim, [s * 3.0, 1.7, z]));
    g.add(box(0.1, 1.05, 1.15, gl, [s * 3.01, 1.7, z]));
  }
  return g;
}

function apartment(): THREE.Group {
  const g = grp();
  const W = 12, H = 15, Dp = 8;
  const side = (cols: number, rows: number, seed: number) => {
    const m = mat(0xffffff, { rough: 0.9, map: windowTex(cols, rows, seed, 0.4), emissive: 0xffffff, ei: 0.35 });
    m.emissiveMap = windowTex(cols, rows, seed, 0.4, true);
    return m;
  };
  const roofM = mat(0x5a5a5c, { rough: 1 });
  const bm = mat(0xb6a58f, { rough: 0.95, tint: true });
  void bm;
  const mats = [side(4, 5, 1), side(4, 5, 2), roofM, roofM, side(6, 5, 3), side(6, 5, 4)];
  g.add(mesh(new THREE.BoxGeometry(W, H, Dp), mats as unknown as THREE.Material, [0, H / 2, 0]));
  g.add(box(W + 0.3, 0.3, Dp + 0.3, mat(0xc4b8a4, { rough: 0.9 }), [0, H + 0.15, 0]));
  g.add(box(2.4, 1.6, 2.0, mat(0x8a8a8c, { rough: 0.9 }), [2.5, H + 1.1, 0.5]));
  g.add(cyl(0.5, 0.5, 1.0, mat(0x9a9a9c, { rough: 0.5, metal: 0.6 }), [-3, H + 0.8, 1], undefined, 14));
  return g;
}

function skyscraper(): THREE.Group {
  const g = grp();
  const W = 14, H = 70;
  const side = (seed: number) => {
    const m = mat(0xffffff, { rough: 0.2, metal: 0.6, map: windowTex(8, 40, seed, 0.3), emissive: 0xffffff, ei: 0.45 });
    m.emissiveMap = windowTex(8, 40, seed, 0.3, true);
    return m;
  };
  const top = mat(0x2a2d33, { rough: 0.6, metal: 0.5 });
  g.add(mesh(new THREE.BoxGeometry(W, H, W), [side(1), side(2), top, top, side(3), side(4)] as unknown as THREE.Material, [0, H / 2, 0]));
  g.add(box(W - 3, 6, W - 3, mat(0x3a3f48, { rough: 0.4, metal: 0.7 }), [0, H + 3, 0]));
  g.add(tube([0, H + 6, 0], [0, H + 16, 0], 0.18, mat(0xcccccc, { rough: 0.4, metal: 0.9 }), 8, 0.05));
  g.add(sph(0.3, glow(0xff2020, 3), [0, H + 16, 0], undefined, 8));
  g.add(box(W + 2, 3, W + 2, mat(0x3a3f48, { rough: 0.5, metal: 0.6 }), [0, 1.5, 0]));
  return g;
}

function tent(): THREE.Group {
  const g = grp();
  const fab = mat(0xd7662b, { rough: 1, side: THREE.DoubleSide, tint: true });
  const sh = polyShape([[-1.1, 0], [1.1, 0], [0, 1.3]]);
  g.add(extrude(sh, 2.2, fab, 0, [0, 0, 0]));
  const pole = mat(0x2a2d33, { metal: 0.8, rough: 0.4 });
  for (const z of [-1.1, 1.1]) g.add(tube([0, 0, z], [0, 1.4, z], 0.015, pole, 6));
  for (const s of [-1, 1]) for (const z of [-1, 1]) g.add(tube([s * 1.1, 0.02, z * 1.1], [s * 1.8, 0.02, z * 1.7], 0.004, mat(0xdddddd), 3));
  g.add(box(0.0001, 1.0, 0.9, mat(0x1a1410, { rough: 1 }), [0, 0.45, 1.101]));
  return g;
}

function campfire(): THREE.Group {
  const g = grp();
  const stone = mat(0x6e6c68, { rough: 1, flat: true });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    g.add(mesh(rockGeo(0.16, i + 1, 1, 0.8), stone, [Math.cos(a) * 0.55, 0.1, Math.sin(a) * 0.55]));
  }
  const log = mat(0x4a3220, { rough: 1 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.3;
    g.add(tube([Math.cos(a) * 0.4, 0.08, Math.sin(a) * 0.4], [-Math.cos(a) * 0.1, 0.35, -Math.sin(a) * 0.1], 0.06, log, 7));
  }
  const flames = grp();
  const f1 = glow(0xff6a1a, 3), f2 = glow(0xffc23a, 3.2), f3 = glow(0xfff0a0, 3.2);
  flames.add(cone(0.28, 0.8, f1, [0, 0.55, 0], undefined, 8), cone(0.2, 0.6, f2, [0, 0.5, 0], undefined, 8), cone(0.1, 0.4, f3, [0, 0.42, 0], undefined, 8));
  g.add(flames);
  const l = new THREE.PointLight(kelvinToColor(1800), 60, 0, 2);
  attachLight(g, g, l, [0, 0.7, 0], [f1, f2, f3], 1800);
  g.userData.tick = (t: number) => {
    flames.scale.set(1 + Math.sin(t * 13) * 0.06, 1 + Math.sin(t * 9 + 1) * 0.12, 1 + Math.sin(t * 11) * 0.06);
  };
  return g;
}

function fence(): THREE.Group {
  const g = grp();
  const w = mat(0xffffff, { rough: 0.9, map: woodTex("#a98a62"), tint: true });
  for (let i = 0; i <= 4; i++) g.add(box(0.1, 1.3, 0.1, w, [-2 + i, 0.65, 0]));
  for (const y of [0.35, 0.95]) g.add(box(4, 0.08, 0.04, w, [0, y, -0.06]));
  for (let i = 0; i < 16; i++) g.add(box(0.12, 1.1, 0.025, w, [-1.88 + i * 0.25, 0.55, 0.0]));
  return g;
}

function waterTower(): THREE.Group {
  const g = grp();
  const m = mat(0x6b4a30, { rough: 0.9, tint: true });
  const st = mat(0x2a2d33, { rough: 0.5, metal: 0.7 });
  const H = 9;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(tube([Math.cos(a) * 2.2, 0, Math.sin(a) * 2.2], [Math.cos(a) * 1.7, H, Math.sin(a) * 1.7], 0.1, st, 8));
  }
  for (const y of [3, 6]) g.add(torus(1.7 + (H - y) * 0.0, 0.03, st, [0, y, 0], [90 * D, 0, 0], 4, 4));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, b = ((i + 1) / 4) * Math.PI * 2 + Math.PI / 4;
    for (const y of [3, 6]) {
      const k = 2.2 - (y / H) * 0.5;
      g.add(tube([Math.cos(a) * k, y, Math.sin(a) * k], [Math.cos(b) * k, y, Math.sin(b) * k], 0.03, st, 5));
      g.add(tube([Math.cos(a) * k, y, Math.sin(a) * k], [Math.cos(b) * (2.2 - ((y + 3) / H) * 0.5), y + 3, Math.sin(b) * (2.2 - ((y + 3) / H) * 0.5)], 0.02, st, 5));
    }
  }
  g.add(cyl(1.9, 1.9, 2.6, m, [0, H + 1.3, 0], undefined, 28));
  g.add(cone(2.0, 1.2, st, [0, H + 3.2, 0], undefined, 28));
  for (const y of [H + 0.4, H + 1.3, H + 2.2]) g.add(torus(1.92, 0.03, st, [0, y, 0], [90 * D, 0, 0], 4, 40));
  return g;
}

export const environmentAssets: AssetDef[] = [
  def("environment", "tree-pine", "Pine Tree", "Conifer with stacked flat-shaded foliage, ~8 m.", () => pine(1, 2), ["tree", "forest", "winter"]),
  def("environment", "tree-pine-sm", "Pine · Young", "Smaller pine for forest layering, ~4.5 m.", () => pine(0.55, 5), ["tree", "forest"]),
  def("environment", "tree-oak", "Oak Tree", "Broad deciduous tree with layered canopy.", oak, ["tree", "park", "summer"]),
  def("environment", "tree-palm", "Palm Tree", "Curved-trunk palm with 10 fronds.", palm, ["tree", "tropical", "beach"]),
  def("environment", "tree-dead", "Dead Tree", "Gnarled leafless tree built from recursive branches.", deadTree, ["tree", "horror", "wasteland"]),
  def("environment", "bush", "Shrub", "Rounded leafy bush.", bush, ["plant", "garden"]),
  def("environment", "cactus", "Saguaro Cactus", "Desert cactus with two arms. Tintable.", cactus, ["desert", "western"]),
  def("environment", "rocks", "Rock Cluster", "Five low-poly rocks of varying size.", rocks, ["rock", "terrain"]),
  def("environment", "boulder", "Boulder", "Large hero boulder, 3.6 m across.", boulder, ["rock", "cover"]),
  def("environment", "hill", "Rolling Hill", "40 m terrain mound with height-based colouring.", () => terrain(40, 6, 8, 3), ["terrain", "landscape"]),
  def("environment", "mountain", "Mountain Peak", "120 m snow-capped alpine peak for establishing shots.", () => terrain(120, 46, 20, 7, 28), ["terrain", "landscape", "alpine"]),
  def("environment", "road", "Road Segment · 12 m", "Two-lane asphalt street with lane markings, curbs and sidewalks.", road, ["street", "city", "chase"]),
  def("environment", "streetlamp", "Street Lamp", "Sodium-vapour lamp post with a downward spot light.", streetLamp, ["street", "night", "practical"]),
  def("environment", "traffic-light", "Traffic Light", "Pole-arm signal head with red aspect lit.", trafficLight, ["street", "city"]),
  def("environment", "hydrant", "Fire Hydrant", "Red cast-iron hydrant. Tintable.", hydrant, ["street", "city", "prop"]),
  def("environment", "house", "Suburban House", "Gabled family home with chimney, windows and door.", house, ["building", "suburb"]),
  def("environment", "apartment", "Apartment Block", "5-storey block with textured, night-lit windows.", apartment, ["building", "city"]),
  def("environment", "skyscraper", "Skyscraper · 70 m", "Glass office tower with antenna and lit windows.", skyscraper, ["building", "city", "skyline"]),
  def("environment", "tent", "Camping Tent", "A-frame tent with poles and guy lines. Tintable.", tent, ["camp", "outdoor"]),
  def("environment", "campfire", "Campfire", "Stone ring, logs, animated flames and a warm point light.", campfire, ["camp", "fire", "practical"]),
  def("environment", "fence", "Wooden Fence · 4 m", "Picket fence section with posts and rails.", fence, ["rural", "boundary"]),
  def("environment", "water-tower", "Water Tower", "Elevated wooden tank on a steel frame, 13 m.", waterTower, ["industrial", "landmark"]),
];

void editorOnly;
