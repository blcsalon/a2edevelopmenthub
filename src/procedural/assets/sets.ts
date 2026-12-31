import * as THREE from "three";
import {
  AssetDef, D, box, cyl, def, grp, mat, rbox, sph, tube, torus, extrude, brickTex, repeat, glass, plane, woodTex, polyShape, mesh,
} from "../kit";

const plaster = () => mat(0xd8d3c8, { rough: 0.95, tint: true });
const trim = () => mat(0xf1eee6, { rough: 0.7 });
const woodM = (c = 0x7a5233) => mat(c, { rough: 0.6, map: woodTex("#a07040") });

interface Opening { x: number; w: number; h: number; sill: number }

function wallPanel(w: number, h: number, t: number, m: THREE.Material, op?: Opening): THREE.Group {
  const g = grp();
  if (!op) {
    g.add(box(w, h, t, m, [0, h / 2, 0]));
    return g;
  }
  const l = op.x - op.w / 2 + w / 2;
  const r = w - l - op.w;
  if (l > 0) g.add(box(l, h, t, m, [-w / 2 + l / 2, h / 2, 0]));
  if (r > 0) g.add(box(r, h, t, m, [w / 2 - r / 2, h / 2, 0]));
  if (op.sill > 0) g.add(box(op.w, op.sill, t, m, [op.x, op.sill / 2, 0]));
  const top = op.sill + op.h;
  if (h - top > 0) g.add(box(op.w, h - top, t, m, [op.x, top + (h - top) / 2, 0]));
  return g;
}

function doorFrame(wd: number, hd: number, t: number, leafAngle: number): THREE.Group {
  const g = grp();
  const tr = trim();
  const fw = 0.07;
  g.add(box(fw, hd, t + 0.04, tr, [-wd / 2 - fw / 2, hd / 2, 0]));
  g.add(box(fw, hd, t + 0.04, tr, [wd / 2 + fw / 2, hd / 2, 0]));
  g.add(box(wd + fw * 2, fw, t + 0.04, tr, [0, hd + fw / 2, 0]));
  const leaf = grp([], [-wd / 2, 0, 0], [0, leafAngle * D, 0]);
  leaf.add(box(wd - 0.01, hd - 0.01, 0.045, woodM(0x6a4a30), [wd / 2, hd / 2, 0]));
  leaf.add(box(wd * 0.7, hd * 0.38, 0.05, woodM(0x5d412a), [wd / 2, hd * 0.7, 0]));
  leaf.add(box(wd * 0.7, hd * 0.3, 0.05, woodM(0x5d412a), [wd / 2, hd * 0.28, 0]));
  leaf.add(sph(0.03, mat(0xc9a84a, { metal: 1, rough: 0.25 }), [wd - 0.08, hd * 0.48, 0.045], undefined, 12));
  g.add(leaf);
  return g;
}

function windowFrame(ww: number, wh: number, sill: number, t: number): THREE.Group {
  const g = grp();
  const tr = trim();
  const fw = 0.05;
  g.add(box(ww + fw * 2, fw, t + 0.04, tr, [0, sill + wh + fw / 2, 0]));
  g.add(box(ww + fw * 2 + 0.08, fw, t + 0.14, tr, [0, sill - fw / 2, 0]));
  g.add(box(fw, wh, t + 0.04, tr, [-ww / 2 - fw / 2, sill + wh / 2, 0]));
  g.add(box(fw, wh, t + 0.04, tr, [ww / 2 + fw / 2, sill + wh / 2, 0]));
  g.add(box(0.035, wh, 0.04, tr, [0, sill + wh / 2, 0]));
  g.add(box(ww, 0.035, 0.04, tr, [0, sill + wh / 2, 0]));
  g.add(box(ww, wh, 0.01, glass(0x9fc4de, 0.28), [0, sill + wh / 2, 0]));
  return g;
}

function wallPlain(brick = false): THREE.Group {
  const m = brick ? mat(0xffffff, { rough: 0.9, map: repeat(brickTex(), 4, 3.5) }) : plaster();
  const g = wallPanel(4, 2.8, 0.15, m);
  g.add(box(4, 0.12, 0.17, trim(), [0, 0.06, 0]));
  return g;
}

function wallDoor(): THREE.Group {
  const g = wallPanel(4, 2.8, 0.15, plaster(), { x: 0, w: 0.95, h: 2.1, sill: 0 });
  g.add(doorFrame(0.95, 2.1, 0.15, -78));
  g.add(box(4, 0.12, 0.17, trim(), [0, 0.06, 0]));
  return g;
}

function wallWindow(): THREE.Group {
  const g = wallPanel(4, 2.8, 0.15, plaster(), { x: 0, w: 1.6, h: 1.3, sill: 0.95 });
  g.add(windowFrame(1.6, 1.3, 0.95, 0.15));
  return g;
}

function wallCorner(): THREE.Group {
  const g = grp();
  const m = plaster();
  g.add(box(4, 2.8, 0.15, m, [2 - 0.075, 1.4, 0]));
  g.add(box(0.15, 2.8, 4 - 0.15, m, [-0.075, 1.4, 2 + 0.075 - 0.075]));
  g.add(box(4, 0.12, 0.17, trim(), [2 - 0.075, 0.06, 0.01]));
  return g;
}

function room(): THREE.Group {
  const g = grp();
  const w = 5, d = 4, h = 2.8, t = 0.15;
  const m = plaster();
  g.add(box(w + t, 0.1, d + t, mat(0x8a6a4a, { rough: 0.55, map: repeat(woodTex("#a98050"), 3, 3) }), [0, -0.049, 0]));
  const back = wallPanel(w + t, h, t, m, { x: 1.0, w: 1.6, h: 1.3, sill: 0.95 });
  back.position.set(0, 0, -d / 2);
  back.add(windowFrame(1.6, 1.3, 0.95, t).translateX(1.0));
  g.add(back);
  const left = wallPanel(d - t, h, t, m, { x: -0.5, w: 0.95, h: 2.1, sill: 0 });
  left.position.set(-w / 2, 0, 0);
  left.rotation.y = Math.PI / 2;
  const door = doorFrame(0.95, 2.1, t, -70);
  door.position.x = -0.5;
  left.add(door);
  g.add(left);
  const right = wallPanel(d - t, h, t, m);
  right.position.set(w / 2, 0, 0);
  right.rotation.y = Math.PI / 2;
  g.add(right);
  const front = wallPanel(w + t, h, t, m, { x: -1.2, w: 2.0, h: 2.1, sill: 0 });
  front.position.set(0, 0, d / 2);
  g.add(front);
  return g;
}

function platform(w = 2, d = 2, h = 0.4): THREE.Group {
  const g = grp();
  g.add(box(w, h, d, mat(0x3a3d43, { rough: 0.8, tint: true }), [0, h / 2, 0]));
  g.add(box(w + 0.02, 0.02, d + 0.02, mat(0x9a7a50, { rough: 0.6 }), [0, h - 0.01, 0]));
  return g;
}

function stairs(n = 12, rise = 0.18, run = 0.28, w = 1.2): THREE.Group {
  const g = grp();
  const m = mat(0xbfb8aa, { rough: 0.85, tint: true });
  for (let i = 0; i < n; i++) g.add(box(w, rise * (i + 1), run, m, [0, (rise * (i + 1)) / 2, -run * i - run / 2 + (run * n) / 2]));
  const hr = mat(0x2a2a2d, { rough: 0.4, metal: 0.8 });
  for (const s of [-1, 1]) {
    g.add(tube([s * (w / 2 - 0.03), 0.9, (run * n) / 2], [s * (w / 2 - 0.03), rise * n + 0.9, -(run * n) / 2], 0.02, hr, 8));
    for (let i = 0; i <= n; i += 3) {
      const z = (run * n) / 2 - run * i;
      g.add(tube([s * (w / 2 - 0.03), rise * i, z], [s * (w / 2 - 0.03), rise * i + 0.9, z], 0.012, hr, 6));
    }
  }
  return g;
}

function spiralStairs(): THREE.Group {
  const g = grp();
  const m = mat(0xb6b9bf, { rough: 0.4, metal: 0.6, tint: true });
  const dk = mat(0x2a2d33, { rough: 0.5, metal: 0.7 });
  const n = 16, rise = 0.19, R = 1.1;
  g.add(cyl(0.09, 0.09, n * rise + 0.2, dk, [0, (n * rise + 0.2) / 2, 0], undefined, 16));
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 * 1.1;
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    s.lineTo(R * Math.cos(-0.22), R * Math.sin(-0.22));
    s.absarc(0, 0, R, -0.22, 0.22, false);
    s.lineTo(0, 0);
    const step = extrude(s, 0.04, m, 0);
    step.rotation.x = -Math.PI / 2;
    step.rotation.z = 0;
    const holder = grp([step], [0, rise * (i + 1) - 0.02, 0], [0, -a, 0]);
    g.add(holder);
    const rx = Math.cos(a) * (R - 0.03), rz = Math.sin(a) * (R - 0.03);
    g.add(tube([rx, rise * (i + 1), rz], [rx, rise * (i + 1) + 0.9, rz], 0.01, dk, 5));
  }
  return g;
}

function column(): THREE.Group {
  const g = grp();
  const m = mat(0xe3ddd0, { rough: 0.8, tint: true });
  g.add(box(0.8, 0.2, 0.8, m, [0, 0.1, 0]));
  g.add(cyl(0.34, 0.38, 0.1, m, [0, 0.25, 0], undefined, 28));
  g.add(cyl(0.28, 0.33, 3.2, m, [0, 1.9, 0], undefined, 32));
  g.add(torus(0.28, 0.035, m, [0, 3.45, 0], [90 * D, 0, 0], 8, 28));
  g.add(cyl(0.4, 0.28, 0.2, m, [0, 3.58, 0], undefined, 28));
  g.add(box(0.85, 0.18, 0.85, m, [0, 3.77, 0]));
  return g;
}

function arch(): THREE.Group {
  const w = 4, H = 4.4, a = 1.1, ha = 2.4, t = 0.5;
  const s = new THREE.Shape();
  s.moveTo(-w / 2, 0);
  s.lineTo(-a, 0);
  s.lineTo(-a, ha);
  s.absarc(0, ha, a, Math.PI, 0, true);
  s.lineTo(a, 0);
  s.lineTo(w / 2, 0);
  s.lineTo(w / 2, H);
  s.lineTo(-w / 2, H);
  s.closePath();
  const g = grp();
  g.add(extrude(s, t, mat(0xb9ad98, { rough: 0.9, tint: true }), 0, [0, 0, 0]));
  g.add(box(w + 0.2, 0.2, t + 0.2, mat(0xc9bfaa, { rough: 0.85 }), [0, H + 0.1, 0]));
  return g;
}

function greenScreen(): THREE.Group {
  const g = grp();
  const w = 6, h = 3.4;
  g.add(box(w, h, 0.02, mat(0x00b140, { rough: 1.0, tint: true }), [0, h / 2 + 0.2, 0]));
  const frame = mat(0x2a2d33, { rough: 0.4, metal: 0.8 });
  for (const x of [-w / 2, w / 2]) {
    g.add(tube([x, 0.2, 0.02], [x, h + 0.25, 0.02], 0.02, frame, 8));
    g.add(tube([x, 0.05, -0.8], [x, 0.2, 0.0], 0.02, frame, 8));
    g.add(tube([x, 0.05, 0.8], [x, 0.2, 0.0], 0.02, frame, 8));
  }
  g.add(tube([-w / 2, h + 0.25, 0.02], [w / 2, h + 0.25, 0.02], 0.02, frame, 8));
  g.add(box(w + 1.2, 0.02, 4, mat(0x00b140, { rough: 1.0, tint: true }), [0, 0.01, 1.8]));
  return g;
}

function cyc(): THREE.Group {
  const W = 10, front = 4, back = -3, wallH = 4.5, r = 1.6;
  const prof: [number, number][] = [[front, 0]];
  prof.push([back + r, 0]);
  for (let i = 1; i <= 16; i++) {
    const a = (i / 16) * Math.PI / 2;
    prof.push([back + r - r * Math.sin(a), r - r * Math.cos(a)]);
  }
  prof.push([back, wallH]);
  const pos: number[] = [];
  const idx: number[] = [];
  prof.forEach(([z, y]) => pos.push(-W / 2, y, z, W / 2, y, z));
  for (let i = 0; i < prof.length - 1; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const g = grp();
  g.add(mesh(geo, mat(0xf4f4f2, { rough: 0.95, side: THREE.DoubleSide, tint: true })));
  return g;
}

function truss(len = 4): THREE.Group {
  const g = grp();
  const m = mat(0xb0b5bc, { rough: 0.3, metal: 0.9 });
  const s = 0.15;
  for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) g.add(tube([x * s, y * s, -len / 2], [x * s, y * s, len / 2], 0.02, m, 8));
  const n = Math.round(len / 0.5);
  for (let i = 0; i <= n; i++) {
    const z = -len / 2 + (i * len) / n;
    g.add(tube([-s, -s, z], [s, -s, z], 0.008, m, 5), tube([-s, s, z], [s, s, z], 0.008, m, 5));
    g.add(tube([-s, -s, z], [-s, s, z], 0.008, m, 5), tube([s, -s, z], [s, s, z], 0.008, m, 5));
    if (i < n) {
      const z2 = z + len / n;
      const f = i % 2 ? 1 : -1;
      g.add(tube([-s, -s, z], [s * f, s, z2], 0.008, m, 5), tube([s, -s, z], [-s * f, s, z2], 0.008, m, 5));
    }
  }
  g.position.y = s + 0.02;
  return grp([g]);
}

function trussArch(): THREE.Group {
  const g = grp();
  const t = truss(5.6);
  t.rotation.y = Math.PI / 2;
  t.position.y = 4.4;
  g.add(t);
  for (const x of [-2.8, 2.8]) {
    const v = truss(4.4);
    v.rotation.x = Math.PI / 2;
    v.position.set(x, 2.2, 0);
    g.add(v);
    g.add(box(0.7, 0.03, 0.7, mat(0x23262b, { rough: 0.5, metal: 0.6 }), [x, 0.015, 0]));
  }
  return g;
}

function railing(): THREE.Group {
  const g = grp();
  const m = mat(0x2d3036, { rough: 0.4, metal: 0.7, tint: true });
  const L = 3;
  g.add(tube([-L / 2, 1.0, 0], [L / 2, 1.0, 0], 0.025, m, 10));
  g.add(tube([-L / 2, 0.5, 0], [L / 2, 0.5, 0], 0.015, m, 8));
  g.add(tube([-L / 2, 0.1, 0], [L / 2, 0.1, 0], 0.012, m, 8));
  for (let i = 0; i <= 12; i++) g.add(tube([-L / 2 + (i * L) / 12, 0, 0], [-L / 2 + (i * L) / 12, 1.0, 0], i % 4 === 0 ? 0.03 : 0.012, m, 8));
  return g;
}

function ramp(): THREE.Group {
  const s = polyShape([[0, 0], [3, 0], [3, 0.7], [0, 0.0]]);
  const g = grp();
  const w = extrude(s, 1.6, mat(0x555a62, { rough: 0.75, tint: true }), 0, [-1.5, 0, 0]);
  g.add(w);
  return g;
}

function container(): THREE.Group {
  const g = grp();
  const m = mat(0xb23a2a, { rough: 0.6, metal: 0.3, tint: true });
  const L = 6.1, W = 2.44, H = 2.6;
  g.add(box(W, H, L, m, [0, H / 2 + 0.05, 0]));
  for (let i = 0; i < 40; i++) {
    const z = -L / 2 + 0.2 + i * ((L - 0.4) / 39);
    for (const s of [-1, 1]) g.add(box(0.04, H - 0.2, 0.08, m, [s * (W / 2 + 0.012), H / 2 + 0.05, z]));
  }
  const frame = mat(0x2b2d31, { rough: 0.5, metal: 0.6 });
  for (const x of [-1, 1]) for (const y of [0, 1]) g.add(box(0.12, 0.12, L, frame, [x * (W / 2), y * H + 0.05, 0]));
  g.add(box(W, 0.1, 0.1, frame, [0, 0.05, L / 2]), box(W, 0.1, 0.1, frame, [0, H + 0.05, L / 2]));
  for (const x of [-0.5, 0.5]) g.add(tube([x * 0.9, 0.3, L / 2 + 0.03], [x * 0.9, H - 0.1, L / 2 + 0.03], 0.018, mat(0xd0d0d0, { metal: 1, rough: 0.3 }), 6));
  g.add(box(W - 0.2, 0.03, 0.02, frame, [0, H / 2, L / 2 + 0.01]));
  return g;
}

function flat(): THREE.Group {
  const g = grp();
  const m = mat(0xd9d4c8, { rough: 0.95, tint: true });
  g.add(box(1.22, 2.44, 0.04, m, [0, 1.22, 0]));
  const wd = woodM(0x9a7a50);
  g.add(box(0.06, 2.44, 0.03, wd, [-0.58, 1.22, 0.035]), box(0.06, 2.44, 0.03, wd, [0.58, 1.22, 0.035]));
  g.add(box(1.22, 0.06, 0.03, wd, [0, 2.41, 0.035]), box(1.22, 0.06, 0.03, wd, [0, 0.03, 0.035]), box(1.22, 0.06, 0.03, wd, [0, 1.2, 0.035]));
  g.add(tube([0.3, 2.0, 0.05], [0.9, 0, 1.1], 0.02, wd, 6));
  g.add(box(0.1, 0.04, 0.6, wd, [0.9, 0.02, 0.95]));
  return g;
}

function appleBoxes(): THREE.Group {
  const g = grp();
  const m = mat(0xc99a5b, { rough: 0.7, tint: true, map: woodTex("#c99a5b") });
  const dk = mat(0x6d4a28, { rough: 0.7 });
  const items: [number, number, number, number, number][] = [[0.5, 0.2, 0.3, -0.45, -0.3], [0.5, 0.1, 0.3, 0.2, -0.3], [0.5, 0.05, 0.3, 0.85, -0.3], [0.5, 0.2, 0.3, -0.2, 0.2]];
  items.forEach(([w, h, d, x, z], i) => {
    g.add(box(w, h, d, m, [x, h / 2, z], [0, (i - 1) * 0.1, 0]));
    g.add(box(0.12, 0.012, 0.012, dk, [x, h + 0.001, z], [0, (i - 1) * 0.1, 0]));
  });
  g.add(box(0.5, 0.2, 0.3, m, [-0.2, 0.3, 0.2], [0, 0.4, 0]));
  return g;
}

function standaloneDoor(): THREE.Group {
  const g = grp();
  g.add(doorFrame(0.95, 2.1, 0.14, -55));
  const wd = woodM(0x4b4e55);
  g.add(box(0.06, 0.3, 0.5, wd, [-0.9, 0.15, 0.1]));
  g.add(box(0.06, 0.3, 0.5, wd, [0.9, 0.15, 0.1]));
  return g;
}

void rbox; void plane;

export const setAssets: AssetDef[] = [
  def("sets", "wall", "Wall · Plain 4 m", "Plaster wall section with skirting board, 4 × 2.8 m.", () => wallPlain(false), ["wall", "interior", "flat"]),
  def("sets", "wall-brick", "Wall · Brick 4 m", "Textured red brick wall section.", () => wallPlain(true), ["wall", "exterior", "brick"]),
  def("sets", "wall-door", "Wall · Door", "Wall with framed door and an ajar leaf.", wallDoor, ["wall", "door", "entrance"]),
  def("sets", "wall-window", "Wall · Window", "Wall with window frame and glazing.", wallWindow, ["wall", "window"]),
  def("sets", "wall-corner", "Wall · Corner", "L-shaped corner for assembling rooms.", wallCorner, ["wall", "corner"]),
  def("sets", "room", "Room · 5 × 4 m", "Open-top interior room with window, door and entry opening plus wood floor.", room, ["interior", "location", "room"]),
  def("sets", "flat", "Hollywood Flat", "Theatrical wall flat with timber frame and jack brace.", flat, ["stage", "wall"]),
  def("sets", "platform", "Rostrum 2 × 2 m", "Stage riser platform, 0.4 m high.", () => platform(2, 2, 0.4), ["stage", "riser", "deck"]),
  def("sets", "apple-boxes", "Apple Box Set", "Full, half, quarter and pancake apple boxes.", appleBoxes, ["grip", "set"]),
  def("sets", "stairs", "Staircase · Straight", "12-step staircase with metal handrails.", () => stairs(), ["stairs", "vertical"]),
  def("sets", "stairs-spiral", "Staircase · Spiral", "Spiral metal stair with central column, 16 steps.", spiralStairs, ["stairs", "vertical"]),
  def("sets", "ramp", "Ramp · Wedge", "3 × 1.6 m wedge ramp, 0.7 m rise.", ramp, ["stunt", "ramp"]),
  def("sets", "column", "Column · Doric", "Classical stone column with base and capital, 3.9 m.", column, ["classical", "temple", "architecture"]),
  def("sets", "arch", "Stone Archway", "Massive stone gateway with semi-circular opening.", arch, ["architecture", "gate", "fantasy"]),
  def("sets", "door", "Door + Frame (Free)", "Free-standing door in frame with floor braces.", standaloneDoor, ["door", "portal"]),
  def("sets", "greenscreen", "Green Screen 6 × 3.4", "Chroma-key backing on a frame with green floor cloth. Tint for blue screen.", greenScreen, ["vfx", "chroma", "keying"]),
  def("sets", "cyc", "Cyclorama · 10 m", "Seamless white cove with curved floor-to-wall transition.", cyc, ["studio", "infinity", "cove"]),
  def("sets", "truss", "Box Truss · 4 m", "Aluminium square truss section, 4 m.", () => truss(4), ["rigging", "lighting"]),
  def("sets", "truss-arch", "Truss Goal Post", "5.6 m wide × 4.4 m tall truss portal for lighting rigs.", trussArch, ["rigging", "stage"]),
  def("sets", "railing", "Railing · 3 m", "Industrial guard rail section.", railing, ["safety", "balcony"]),
  def("sets", "container", "Shipping Container", "20 ft ribbed steel container with locking bars.", container, ["industrial", "port", "cover"]),
];
