import * as THREE from "three";
import {
  AssetDef, D, V3, box, cyl, def, editorOnly, grp, mat, rbox, sph, tube, torus, glow, lathe, disc, cone, plane,
} from "../kit";

export interface LightInfo {
  light: THREE.SpotLight | THREE.PointLight;
  kind: "spot" | "point";
  glow: THREE.MeshStandardMaterial[];
  beam?: THREE.Mesh;
  mount: THREE.Object3D;
  beamPos: V3;
  range: number;
  kelvin: number;
}

export function kelvinToColor(k: number): THREE.Color {
  const t = k / 100;
  let r: number, g: number, b: number;
  if (t <= 66) {
    r = 255;
    g = 99.4708025861 * Math.log(t) - 161.1195681661;
    b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
  } else {
    r = 329.698727446 * Math.pow(t - 60, -0.1332047592);
    g = 288.1221695283 * Math.pow(t - 60, -0.0755148492);
    b = 255;
  }
  const c = (v: number) => Math.min(255, Math.max(0, v)) / 255;
  return new THREE.Color().setRGB(c(r), c(g), c(b), THREE.SRGBColorSpace);
}

export function mkSpot(o: { kelvin: number; intensity: number; angle: number; penumbra: number; shadow: boolean }) {
  const l = new THREE.SpotLight(kelvinToColor(o.kelvin), o.intensity, 0, o.angle * D, o.penumbra, 2);
  l.castShadow = o.shadow;
  l.shadow.mapSize.set(1024, 1024);
  l.shadow.bias = -0.0002;
  l.shadow.normalBias = 0.03;
  l.shadow.camera.near = 0.3;
  l.shadow.camera.far = 60;
  return l;
}

export function attachLight(
  root: THREE.Group,
  mount: THREE.Object3D,
  light: THREE.SpotLight | THREE.PointLight,
  pos: V3,
  glowMats: THREE.MeshStandardMaterial[],
  kelvin: number,
  range = 8
) {
  light.position.set(...pos);
  mount.add(light);
  if ((light as THREE.SpotLight).isSpotLight) {
    // target is a child of the light at (0,0,-1) so exporters keep the direction
    const tgt = new THREE.Object3D();
    tgt.position.set(0, 0, -1);
    light.add(tgt);
    (light as THREE.SpotLight).target = tgt;
  }
  const info: LightInfo = {
    light, kind: (light as THREE.SpotLight).isSpotLight ? "spot" : "point",
    glow: glowMats, mount, beamPos: pos, range, kelvin,
  };
  root.userData.light = info;
  applyLight(root);
}

export function applyLight(root: THREE.Object3D) {
  const li = root.userData.light as LightInfo | undefined;
  if (!li) return;
  const col = li.light.color;
  const k = Math.min(1, 0.25 + li.light.intensity / 600);
  li.glow.forEach((m) => {
    m.color.copy(col);
    m.emissive.copy(col);
    m.emissiveIntensity = li.light.intensity > 0 ? 1 + k * 2.2 : 0;
  });
  if (li.kind === "spot") {
    const s = li.light as THREE.SpotLight;
    if (li.beam) {
      li.mount.remove(li.beam);
      li.beam.geometry.dispose();
      (li.beam.material as THREE.Material).dispose();
    }
    const r = Math.tan(s.angle) * li.range;
    const g = new THREE.ConeGeometry(r, li.range, 40, 1, true);
    g.translate(0, -li.range / 2, 0);
    g.rotateX(90 * D);
    const beam = editorOnly(
      new THREE.Mesh(
        g,
        new THREE.MeshBasicMaterial({
          color: col, transparent: true, opacity: 0.06, depthWrite: false, side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending, fog: false,
        })
      )
    );
    beam.userData.beam = true;
    beam.position.set(...li.beamPos);
    li.mount.add(beam);
    li.beam = beam;
  }
}

/* ------------------------------------------------------------------ */
const alu = () => mat(0xaab0b8, { rough: 0.3, metal: 0.9 });
const black = () => mat(0x15171a, { rough: 0.55, metal: 0.35 });

function stand(h: number, spread = 0.65, wheels = false): THREE.Group {
  const g = grp();
  const a = alu(), b = black();
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.5;
    const foot: V3 = [Math.sin(ang) * spread, 0.05, Math.cos(ang) * spread];
    g.add(tube(foot, [0, 0.45, 0], 0.014, b, 6));
    g.add(tube([foot[0] * 0.55, 0.28, foot[2] * 0.55], [0, 0.55, 0], 0.007, b, 5));
    if (wheels) g.add(cyl(0.04, 0.04, 0.03, b, foot, [0, 0, 90 * D], 10));
    else g.add(sph(0.02, b, foot, undefined, 8));
  }
  g.add(cyl(0.035, 0.04, 0.5, b, [0, 0.55, 0], undefined, 12));
  g.add(cyl(0.025, 0.025, h - 0.6, a, [0, 0.35 + (h - 0.35) / 2, 0], undefined, 12));
  return g;
}

interface HeadOpts { r: number; len: number; kelvin: number; doors?: boolean; body?: number; lensR?: number }
function spotHead(o: HeadOpts) {
  const g = grp();
  const body = mat(o.body ?? 0x1c1e22, { rough: 0.5, metal: 0.45 });
  const glowM = glow(0xffe0b0, 2.5);
  g.add(cyl(o.r, o.r, o.len, body, [0, 0, 0], [90 * D, 0, 0], 28));
  g.add(cyl(o.r * 1.04, o.r * 1.04, 0.025, alu(), [0, 0, -o.len / 2], [90 * D, 0, 0], 28));
  g.add(cyl(o.r * 0.7, o.r * 1.0, o.len * 0.3, body, [0, 0, o.len * 0.62], [90 * D, 0, 0], 24));
  for (let i = 0; i < 5; i++) g.add(box(o.r * 1.6, 0.008, 0.012, alu(), [0, o.r * 0.82, -o.len * 0.25 + i * o.len * 0.12]));
  g.add(disc(o.lensR ?? o.r * 0.88, glowM, [0, 0, -o.len / 2 - 0.002], [0, Math.PI, 0], 28));
  if (o.doors) {
    const dm = mat(0x0b0c0e, { rough: 0.7, metal: 0.3 });
    const dz = -o.len / 2 - 0.01;
    g.add(box(o.r * 2.2, 0.006, o.r * 1.3, dm, [0, o.r * 1.1, dz - o.r * 0.55], [-28 * D, 0, 0]));
    g.add(box(o.r * 2.2, 0.006, o.r * 1.3, dm, [0, -o.r * 1.1, dz - o.r * 0.55], [28 * D, 0, 0]));
    g.add(box(0.006, o.r * 2.2, o.r * 1.3, dm, [o.r * 1.1, 0, dz - o.r * 0.55], [0, 28 * D, 0]));
    g.add(box(0.006, o.r * 2.2, o.r * 1.3, dm, [-o.r * 1.1, 0, dz - o.r * 0.55], [0, -28 * D, 0]));
  }
  // yoke
  g.add(tube([-o.r * 1.12, 0, 0], [-o.r * 1.12, -o.r * 1.5, 0.0], 0.01, alu()));
  g.add(tube([o.r * 1.12, 0, 0], [o.r * 1.12, -o.r * 1.5, 0.0], 0.01, alu()));
  g.add(box(o.r * 2.3, 0.015, 0.03, alu(), [0, -o.r * 1.5, 0]));
  g.add(cyl(0.018, 0.018, o.r * 2.4, black(), [0, 0, 0], [0, 0, 90 * D], 8));
  return { g, glowM };
}

function fixture(o: {
  h: number; r: number; len: number; kelvin: number; intensity: number; angle: number; penumbra: number;
  shadow: boolean; doors?: boolean; spread?: number; wheels?: boolean; range?: number; hy?: number;
}): THREE.Group {
  const root = grp();
  root.add(stand(o.h, o.spread, o.wheels));
  const head = grp([], [0, o.h + o.r * 1.5, 0]);
  const { g, glowM } = spotHead({ r: o.r, len: o.len, kelvin: o.kelvin, doors: o.doors });
  head.add(g);
  root.add(head);
  const l = mkSpot({ kelvin: o.kelvin, intensity: o.intensity, angle: o.angle, penumbra: o.penumbra, shadow: o.shadow });
  attachLight(root, head, l, [0, 0, -o.len / 2 - 0.02], [glowM], o.kelvin, o.range ?? 8);
  root.userData.head = head;
  head.rotation.x = (o.hy ?? -8) * D;
  return root;
}

function ledPanel(w = 0.6, h = 0.6, intensity = 220, kelvin = 5600, tall = 2.0): THREE.Group {
  const root = grp();
  root.add(stand(tall, 0.6));
  const head = grp([], [0, tall + h / 2 + 0.05, 0]);
  const b = black();
  head.add(rbox(w, h, 0.06, 0.012, b));
  const glowM = glow(0xdfe9ff, 2);
  head.add(box(w * 0.92, h * 0.92, 0.004, glowM, [0, 0, -0.031]));
  head.add(box(w * 0.92, 0.003, 0.004, b, [0, 0, -0.033]));
  head.add(box(0.003, h * 0.92, 0.004, b, [0, 0, -0.033]));
  head.add(tube([-w / 2 - 0.02, h * 0.1, 0], [-w / 2 - 0.02, -h / 2 - 0.1, 0.0], 0.01, alu()));
  head.add(tube([w / 2 + 0.02, h * 0.1, 0], [w / 2 + 0.02, -h / 2 - 0.1, 0.0], 0.01, alu()));
  head.add(box(w + 0.05, 0.015, 0.03, alu(), [0, -h / 2 - 0.1, 0]));
  head.add(rbox(0.1, 0.08, 0.06, 0.01, b, [0, 0, 0.06]));
  root.add(head);
  const l = mkSpot({ kelvin, intensity, angle: 62, penumbra: 1, shadow: false });
  attachLight(root, head, l, [0, 0, -0.04], [glowM], kelvin, 7);
  root.userData.head = head;
  head.rotation.x = -6 * D;
  return root;
}

function softbox(): THREE.Group {
  const root = grp();
  root.add(stand(2.3, 0.7, true));
  const head = grp([], [0, 2.45, 0]);
  const b = black();
  const frontW = 0.9, frontH = 0.9, backW = 0.28, depth = 0.55;
  const fab = mat(0x1a1a1a, { rough: 0.9, side: THREE.DoubleSide });
  const geo = new THREE.CylinderGeometry(frontW / 2 * Math.SQRT2, backW / 2 * Math.SQRT2, depth, 4, 1, true);
  geo.rotateY(Math.PI / 4);
  geo.rotateX(90 * D);
  head.add(new THREE.Mesh(geo, fab).translateZ(0));
  const glowM = glow(0xfff0dd, 1.6);
  head.add(plane(frontW, frontH, glowM, [0, 0, -depth / 2], [0, Math.PI, 0]));
  head.add(box(frontW + 0.02, 0.02, 0.02, b, [0, frontH / 2, -depth / 2]), box(frontW + 0.02, 0.02, 0.02, b, [0, -frontH / 2, -depth / 2]));
  head.add(box(0.02, frontH, 0.02, b, [frontW / 2, 0, -depth / 2]), box(0.02, frontH, 0.02, b, [-frontW / 2, 0, -depth / 2]));
  head.add(cyl(0.1, 0.1, 0.1, b, [0, 0, depth / 2 + 0.02], [90 * D, 0, 0], 18));
  head.add(tube([0, -0.05, 0.3], [0, -0.3, 0.0], 0.012, alu()));
  root.add(head);
  const l = mkSpot({ kelvin: 4300, intensity: 260, angle: 55, penumbra: 1, shadow: false });
  attachLight(root, head, l, [0, 0, -depth / 2 - 0.02], [glowM], 4300, 7);
  root.userData.head = head;
  head.rotation.x = -14 * D;
  return root;
}

function kinoflo(): THREE.Group {
  const root = grp();
  root.add(stand(2.0, 0.6));
  const head = grp([], [0, 2.1, 0]);
  const b = black();
  head.add(rbox(0.28, 1.28, 0.1, 0.02, b));
  const glowM = glow(0xdff0ff, 1.8);
  for (let i = 0; i < 4; i++) head.add(cyl(0.012, 0.012, 1.2, glowM, [-0.09 + i * 0.06, 0, -0.052], undefined, 8));
  head.add(box(0.3, 0.015, 0.14, b, [0, 0.64, -0.06]), box(0.3, 0.015, 0.14, b, [0, -0.64, -0.06]));
  head.add(tube([0, 0.0, 0.05], [0, -0.2, 0.2], 0.01, alu()));
  root.add(head);
  const l = mkSpot({ kelvin: 5600, intensity: 170, angle: 70, penumbra: 1, shadow: false });
  attachLight(root, head, l, [0, 0, -0.06], [glowM], 5600, 6);
  root.userData.head = head;
  head.rotation.x = -4 * D;
  return root;
}

function tableLamp(): THREE.Group {
  const root = grp();
  const base = mat(0x8a5b3a, { rough: 0.3, metal: 0.1, tint: true });
  root.add(lathe([[0, 0], [0.09, 0], [0.1, 0.02], [0.06, 0.08], [0.03, 0.18], [0.03, 0.3], [0.02, 0.36], [0, 0.36]], base, undefined, 20));
  const shadeM = mat(0xf3e6c8, { rough: 0.9, side: THREE.DoubleSide, emissive: 0xffd9a0, ei: 0.6 });
  root.add(lathe([[0.1, 0.32], [0.17, 0.56]].map(([x, y]) => [x, y] as [number, number]), shadeM, undefined, 28));
  const bulbM = glow(0xffe2b0, 3);
  root.add(sph(0.03, bulbM, [0, 0.42, 0], undefined, 10));
  const l = new THREE.PointLight(kelvinToColor(2700), 22, 0, 2);
  l.castShadow = false;
  attachLight(root, root, l, [0, 0.45, 0], [bulbM, shadeM], 2700);
  return root;
}

function floorLamp(): THREE.Group {
  const root = grp();
  const m = mat(0x2a2a2d, { rough: 0.35, metal: 0.7 });
  root.add(cyl(0.16, 0.18, 0.025, m, [0, 0.012, 0], undefined, 24));
  root.add(cyl(0.012, 0.012, 1.4, m, [0, 0.72, 0], undefined, 8));
  const shadeM = mat(0xf0e4cc, { rough: 0.9, side: THREE.DoubleSide, emissive: 0xffd9a0, ei: 0.6 });
  root.add(lathe([[0.12, 1.38], [0.2, 1.65]], shadeM, undefined, 28));
  const bulbM = glow(0xffe2b0, 3);
  root.add(sph(0.035, bulbM, [0, 1.5, 0], undefined, 10));
  const l = new THREE.PointLight(kelvinToColor(2700), 32, 0, 2);
  attachLight(root, root, l, [0, 1.52, 0], [bulbM, shadeM], 2700);
  return root;
}

function chinaBall(): THREE.Group {
  const root = grp();
  const g = glow(0xfff1d8, 1.4);
  root.add(sph(0.38, g, [0, 3.0, 0], [1, 0.95, 1], 28));
  root.add(tube([0, 3.38, 0], [0, 4.4, 0], 0.004, mat(0x222222)));
  root.add(cyl(0.08, 0.08, 0.04, black(), [0, 4.42, 0], undefined, 12));
  root.add(tube([0, 2.62, 0], [0, 2.5, 0], 0.01, black()));
  const l = new THREE.PointLight(kelvinToColor(3200), 90, 0, 2);
  attachLight(root, root, l, [0, 3.0, 0], [g], 3200);
  const base = editorOnly(tube([0, 0.02, 0], [0, 2.6, 0], 0.004, mat(0xffb020, { opacity: 0.4 }), 5));
  root.add(base);
  return root;
}

function balloonLight(): THREE.Group {
  const root = grp();
  const g = glow(0xdbe6ff, 1.0);
  const sky = grp([], [0, 6.4, 0]);
  sky.add(sph(1.0, g, [0, 0, 0], [1, 0.9, 1], 32));
  root.add(sky);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    root.add(tube([Math.sin(a) * 1.4, 0.02, Math.cos(a) * 1.4], [0, 5.5, 0], 0.006, mat(0x333333)));
    root.add(sph(0.12, black(), [Math.sin(a) * 1.4, 0.06, Math.cos(a) * 1.4], [1, 0.6, 1], 8));
  }
  const head = grp([], [0, 5.5, 0], [-90 * D, 0, 0]);
  const l = mkSpot({ kelvin: 4500, intensity: 1100, angle: 62, penumbra: 1, shadow: true });
  attachLight(root, head, l, [0, 0, 0], [g], 4500, 7);
  root.add(head);
  root.userData.head = head;
  return root;
}

function neonTube(): THREE.Group {
  const root = grp();
  const g = glow(0xff3fa4, 3);
  const frame = mat(0x1a1b1e, { rough: 0.6 });
  root.add(rbox(1.4, 0.9, 0.06, 0.01, frame, [0, 1.6, -0.03]));
  const tubeR = 0.014;
  root.add(torus(0.28, tubeR, g, [-0.35, 1.6, 0.02], [0, 0, 0], 8, 40));
  root.add(tube([0.05, 1.35, 0.02], [0.05, 1.85, 0.02], tubeR, g, 8));
  root.add(tube([0.05, 1.85, 0.02], [0.5, 1.85, 0.02], tubeR, g, 8));
  root.add(tube([0.05, 1.6, 0.02], [0.4, 1.6, 0.02], tubeR, g, 8));
  root.add(tube([0.05, 1.35, 0.02], [0.5, 1.35, 0.02], tubeR, g, 8));
  root.add(tube([0.6, 1.35, 0.02], [0.6, 1.85, 0.02], tubeR, g, 8));
  root.add(tube([-0.5, 0.9, -0.05], [-0.5, 1.2, -0.05], 0.015, alu()), tube([0.5, 0.9, -0.05], [0.5, 1.2, -0.05], 0.015, alu()));
  root.add(box(1.2, 0.03, 0.3, frame, [0, 0.9, 0.0]));
  const l = new THREE.PointLight(0xff3fa4, 14, 0, 2);
  attachLight(root, root, l, [0, 1.6, 0.4], [g], 3000);
  // sign faces -Z like every other fixture
  const flip = grp();
  [...root.children].forEach((c) => flip.add(c));
  flip.rotation.y = Math.PI;
  root.add(flip);
  return root;
}

function lantern(): THREE.Group {
  const root = grp();
  const m = mat(0x232426, { rough: 0.5, metal: 0.7 });
  const g = glow(0xffa94d, 3);
  root.add(cyl(0.07, 0.08, 0.02, m, [0, 0.01, 0], undefined, 8));
  root.add(cyl(0.065, 0.065, 0.2, mat(0xffd9a0, { rough: 0.1, opacity: 0.5, emissive: 0xff8a2a, ei: 0.6 }), [0, 0.12, 0], undefined, 8));
  root.add(sph(0.03, g, [0, 0.1, 0], [1, 1.5, 1], 10));
  root.add(cone(0.09, 0.07, m, [0, 0.26, 0], undefined, 8));
  root.add(torus(0.05, 0.005, m, [0, 0.31, 0], [90 * D, 0, 0], 6, 20));
  for (const a of [0, 90, 180, 270]) root.add(tube([Math.cos(a * D) * 0.07, 0.02, Math.sin(a * D) * 0.07], [Math.cos(a * D) * 0.06, 0.22, Math.sin(a * D) * 0.06], 0.004, m, 4));
  const l = new THREE.PointLight(kelvinToColor(1900), 10, 0, 2);
  attachLight(root, root, l, [0, 0.13, 0], [g], 1900);
  return root;
}

/* ---------- Grip ---------- */
function cStand(withFlag = true): THREE.Group {
  const g = grp();
  const b = black(), a = alu();
  for (let i = 0; i < 3; i++) {
    const ang = (i / 3) * Math.PI * 2 + 0.4;
    g.add(tube([Math.sin(ang) * 0.7, 0.03, Math.cos(ang) * 0.7], [0, 0.4, 0], 0.012, a, 6));
    g.add(sph(0.025, b, [Math.sin(ang) * 0.7, 0.03, Math.cos(ang) * 0.7], undefined, 8));
  }
  g.add(cyl(0.03, 0.035, 0.42, a, [0, 0.52, 0], undefined, 10));
  g.add(cyl(0.022, 0.022, 1.0, a, [0, 1.2, 0], undefined, 10));
  g.add(cyl(0.016, 0.016, 0.8, a, [0, 1.6, 0], undefined, 10));
  g.add(cyl(0.04, 0.04, 0.05, b, [0, 1.92, 0], undefined, 10));
  g.add(tube([0, 1.92, 0], [0.6, 1.92, 0], 0.013, a, 8));
  g.add(cyl(0.035, 0.035, 0.06, b, [0.6, 1.92, 0], [90 * D, 0, 0], 10));
  if (withFlag) {
    const fr = grp([], [0.6, 1.92, 0]);
    fr.add(box(0.014, 0.6, 0.9, mat(0x08090a, { rough: 1.0, tint: true }), [0, 0, 0]));
    for (const sg of [-1, 1]) {
      fr.add(tube([0, 0.3 * sg, -0.45], [0, 0.3 * sg, 0.45], 0.007, a, 6));
      fr.add(tube([0, -0.3, 0.45 * sg], [0, 0.3, 0.45 * sg], 0.007, a, 6));
    }
    g.add(fr);
  }
  return g;
}

function bounceBoard(): THREE.Group {
  const root = grp();
  root.add(stand(1.6, 0.6));
  const head = grp([], [0, 1.45, 0], [-6 * D, 0, 0]);
  head.add(box(1.2, 1.2, 0.02, mat(0xe9ecef, { rough: 0.12, metal: 1.0 }), [0, 0.2, -0.0]));
  head.add(box(1.22, 0.02, 0.03, black(), [0, 0.8, 0]), box(1.22, 0.02, 0.03, black(), [0, -0.4, 0]));
  head.add(box(0.02, 1.22, 0.03, black(), [0.6, 0.2, 0]), box(0.02, 1.22, 0.03, black(), [-0.6, 0.2, 0]));
  head.add(cyl(0.025, 0.025, 0.1, black(), [0, -0.1, 0.06], [90 * D, 0, 0], 8));
  root.add(head);
  root.userData.head = head;
  return root;
}

function butterfly(): THREE.Group {
  const g = grp();
  const a = alu();
  const sx = 1.8;
  for (const x of [-sx, sx]) g.add(grp([stand(4.2, 1.0, true)], [x, 0, 0]));
  const y = 4.2, s = 1.8;
  const silk = mat(0xf4f4f0, { rough: 1.0, opacity: 0.55, side: THREE.DoubleSide });
  g.add(plane(s * 2, s * 2, silk, [0, y, 0], [-90 * D, 0, 0]));
  for (const z of [-s, s]) g.add(tube([-s, y, z], [s, y, z], 0.02, a, 8));
  for (const x of [-s, s]) g.add(tube([x, y, -s], [x, y, s], 0.02, a, 8));
  g.add(tube([-s, y, 0], [s, y, 0], 0.012, a, 6));
  return g;
}

export const lightingAssets: AssetDef[] = [
  def("lighting", "lt-fresnel2k", "Tungsten Fresnel 2K", "Classic 2 kW fresnel with barn doors on a heavy stand. Shadow-casting spot light.",
    () => fixture({ h: 2.1, r: 0.15, len: 0.34, kelvin: 3200, intensity: 420, angle: 26, penumbra: 0.55, shadow: true, doors: true, spread: 0.75, wheels: true }), ["spot", "tungsten", "key"]),
  def("lighting", "lt-baby", "Baby Fresnel 1K", "Compact 1 kW fresnel on a baby stand for accents and kickers.",
    () => fixture({ h: 1.4, r: 0.1, len: 0.24, kelvin: 3200, intensity: 200, angle: 30, penumbra: 0.6, shadow: true, doors: true, spread: 0.5 }), ["spot", "tungsten", "accent"]),
  def("lighting", "lt-hmi", "HMI Par 1.2K", "Daylight-balanced 5600 K par with hard narrow beam and shadows.",
    () => fixture({ h: 2.4, r: 0.19, len: 0.42, kelvin: 5600, intensity: 900, angle: 18, penumbra: 0.25, shadow: true, doors: false, spread: 0.85, wheels: true, range: 12 }), ["spot", "daylight", "sun"]),
  def("lighting", "lt-led", "LED Panel · 60 cm", "Soft bi-colour LED panel on stand, 62° wide beam.", () => ledPanel(0.6, 0.6, 220, 5600), ["soft", "led", "fill"]),
  def("lighting", "lt-led-big", "LED Panel · 1.2 m", "Large LED soft source for wrap-around key light.", () => ledPanel(1.2, 0.6, 380, 4300, 2.2), ["soft", "led", "key"]),
  def("lighting", "lt-softbox", "Softbox · Chimera", "Pyramid softbox with fabric skirt on a wheeled stand.", softbox, ["soft", "portrait", "key"]),
  def("lighting", "lt-kino", "Kino Flo 4-Bank", "4 ft fluorescent tube bank — flattering, wide fill.", kinoflo, ["soft", "fluorescent", "fill"]),
  def("lighting", "lt-balloon", "Helium Balloon Light", "Tethered 2 m balloon with powerful top-down moonlight source at 5.5 m.", balloonLight, ["night", "exterior", "soft"]),
  def("lighting", "lt-china", "China Ball · Overhead", "Paper lantern on a boom — omni-directional soft practical.", chinaBall, ["practical", "soft", "overhead"]),
  def("lighting", "lt-table", "Practical · Table Lamp", "Warm 2700 K tungsten table lamp, glowing shade.", tableLamp, ["practical", "set dressing"]),
  def("lighting", "lt-floor", "Practical · Floor Lamp", "Standing lamp with cream shade and warm bulb.", floorLamp, ["practical", "set dressing"]),
  def("lighting", "lt-neon", "Neon Sign Box", "Magenta neon tubing on a black backing with a magenta spill light.", neonTube, ["practical", "night", "city"]),
  def("lighting", "lt-lantern", "Hurricane Lantern", "Small flame lantern with 1900 K candle-colour glow.", lantern, ["practical", "period", "fire"]),
  def("lighting", "gr-flag", "C-Stand + 2×3 Flag", "Century stand with grip arm and black solid flag for cutting light.", () => cStand(true), ["grip", "negative fill"]),
  def("lighting", "gr-bounce", "Bounce Board · Silver", "4×4 silver reflector on a stand, tiltable.", bounceBoard, ["grip", "reflector", "fill"]),
  def("lighting", "gr-silk", "12×12 Butterfly Silk", "Overhead diffusion frame on two wheeled stands at 4.2 m.", butterfly, ["grip", "overhead", "diffusion"]),
];
