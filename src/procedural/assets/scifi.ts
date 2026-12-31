import * as THREE from "three";
import {
  AssetDef, D, V3, box, cyl, def, grp, mat, rbox, sph, tube, torus, lathe, cone, ico, mesh, rng, extrude, polyShape, glow, glass, disc, cap,
} from "../kit";

const hull = (c = 0xc9ced6) => mat(c, { rough: 0.35, metal: 0.75, tint: true });
const dkm = () => mat(0x1b1e24, { rough: 0.5, metal: 0.7 });

function radialTex(inner = "rgba(120,220,255,0.0)", outer = "rgba(120,220,255,0.9)") {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const x = c.getContext("2d")!;
  const gr = x.createRadialGradient(128, 128, 20, 128, 128, 128);
  gr.addColorStop(0, inner);
  gr.addColorStop(0.7, "rgba(60,160,255,0.35)");
  gr.addColorStop(1, outer);
  x.fillStyle = gr;
  x.fillRect(0, 0, 256, 256);
  x.strokeStyle = "rgba(200,240,255,0.5)";
  for (let i = 0; i < 6; i++) {
    x.beginPath();
    x.arc(128, 128, 30 + i * 18, 0, Math.PI * 2);
    x.lineWidth = 1.5;
    x.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function fighter(): THREE.Group {
  const g = grp();
  const h = hull(0xb9c0cc);
  const acc = mat(0xd24a2a, { rough: 0.4, metal: 0.3 });
  g.add(lathe([[0, -3.0], [0.4, -2.8], [0.65, -1.5], [0.7, 0], [0.55, 1.5], [0.28, 2.8], [0, 3.6]], h, [0, 1.2, 0], 24, [90 * D, 0, 0]));
  g.add(sph(0.45, glass(0x7ad0ff, 0.65), [0, 1.65, 0.9], [0.8, 0.7, 1.9], 20));
  for (const s of [-1, 1]) {
    const wing = polyShape([[0, 0], [3.6, -1.6], [3.6, -0.6], [0.2, 1.6]]);
    const w = extrude(wing, 0.1, h, 0);
    w.rotation.set(-90 * D, 0, 0);
    w.scale.x = s;
    w.position.set(s * 0.45, 1.15, -0.6);
    if (s < 0) w.material = h;
    g.add(w);
    g.add(box(0.06, 0.6, 1.2, acc, [s * 3.5, 1.35, -1.3], [0, 0, 0]));
    g.add(cyl(0.3, 0.38, 1.6, dkm(), [s * 1.0, 1.1, -2.3], [90 * D, 0, 0], 16));
    g.add(cyl(0.26, 0.26, 0.06, glow(0x4ad4ff, 4), [s * 1.0, 1.1, -3.12], [90 * D, 0, 0], 16));
    g.add(tube([s * 3.55, 1.1, 0.6], [s * 3.55, 1.1, 2.0], 0.04, dkm(), 6));
  }
  g.add(box(0.06, 0.9, 1.4, acc, [0, 1.9, -2.5], [-0.3, 0, 0]));
  g.position.y = 0;
  return g;
}

function shuttle(): THREE.Group {
  const g = grp();
  const h = hull(0xaab2bd);
  g.add(rbox(3.0, 2.2, 7.5, 0.4, h, [0, 2.0, 0]));
  g.add(rbox(2.6, 1.0, 2.0, 0.3, glass(0x7ad0ff, 0.7), [0, 2.5, 3.3]));
  g.add(box(3.1, 0.15, 5.0, mat(0xd2552a, { rough: 0.4 }), [0, 3.12, -0.6]));
  for (const s of [-1, 1]) {
    g.add(rbox(1.6, 0.25, 3.0, 0.1, h, [s * 2.2, 2.2, -1.5]));
    g.add(cyl(0.55, 0.65, 1.8, dkm(), [s * 2.2, 2.2, -3.2], [90 * D, 0, 0], 20));
    g.add(cyl(0.46, 0.46, 0.08, glow(0xff9a3a, 4), [s * 2.2, 2.2, -4.15], [90 * D, 0, 0], 20));
    for (const z of [2.0, -2.0]) {
      g.add(tube([s * 1.2, 1.0, z], [s * 1.5, 0.12, z], 0.12, dkm(), 8));
      g.add(cyl(0.45, 0.45, 0.12, dkm(), [s * 1.5, 0.06, z], undefined, 16));
    }
  }
  return g;
}

function portal(): THREE.Group {
  const g = grp();
  const ring = mat(0x1a2230, { rough: 0.35, metal: 0.8 });
  const gl = glow(0x4ad4ff, 3);
  g.add(torus(1.6, 0.16, ring, [0, 1.9, 0], undefined, 16, 56));
  g.add(torus(1.45, 0.04, gl, [0, 1.9, 0], undefined, 8, 64));
  const inner = new THREE.Mesh(
    new THREE.CircleGeometry(1.45, 48),
    new THREE.MeshBasicMaterial({ map: radialTex(), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  inner.position.set(0, 1.9, 0);
  g.add(inner);
  for (const s of [-1, 1]) g.add(box(0.5, 0.35, 0.8, ring, [s * 1.7, 0.18, 0]));
  const sparks = grp([], [0, 1.9, 0]);
  const r = rng(2);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    sparks.add(box(0.05, 0.25 + r() * 0.2, 0.05, gl, [Math.cos(a) * 1.78, Math.sin(a) * 1.78, 0], [0, 0, a]));
  }
  g.add(sparks);
  g.userData.tick = (t: number) => {
    sparks.rotation.z = t * 0.8;
    inner.rotation.z = -t * 0.5;
  };
  return g;
}

function hologram(): THREE.Group {
  const g = grp();
  g.add(cyl(0.45, 0.55, 0.18, dkm(), [0, 0.09, 0], undefined, 28));
  g.add(torus(0.35, 0.02, glow(0x4ad4ff, 3), [0, 0.2, 0], [90 * D, 0, 0], 6, 32));
  const holo = new THREE.MeshBasicMaterial({ color: 0x4ad4ff, wireframe: true, transparent: true, opacity: 0.55 });
  const globe = grp([], [0, 1.25, 0]);
  globe.add(mesh(new THREE.IcosahedronGeometry(0.7, 2), holo));
  globe.add(mesh(new THREE.TorusGeometry(0.95, 0.008, 6, 64), new THREE.MeshBasicMaterial({ color: 0x9fe8ff }), [0, 0, 0], [70 * D, 0, 0]));
  g.add(globe);
  g.add(mesh(new THREE.ConeGeometry(0.4, 0.8, 28, 1, true), new THREE.MeshBasicMaterial({ color: 0x4ad4ff, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), [0, 0.6, 0], [Math.PI, 0, 0]));
  g.userData.tick = (t: number) => (globe.rotation.y = t * 0.9);
  return g;
}

function energyOrb(): THREE.Group {
  const g = grp();
  const core = sph(0.4, glow(0xb26aff, 4), [0, 1.2, 0], undefined, 28);
  g.add(core);
  g.add(sph(0.62, new THREE.MeshBasicMaterial({ color: 0xb26aff, transparent: true, opacity: 0.2, depthWrite: false, blending: THREE.AdditiveBlending }) as unknown as THREE.Material, [0, 1.2, 0], undefined, 24));
  const rings: THREE.Object3D[] = [];
  for (let i = 0; i < 3; i++) {
    const r = torus(0.8, 0.015, glow(0xd9b3ff, 3), [0, 1.2, 0], [i * 60 * D, i * 40 * D, 0], 6, 48);
    g.add(r);
    rings.push(r);
  }
  g.add(cyl(0.2, 0.3, 0.1, dkm(), [0, 0.05, 0], undefined, 20));
  const l = new THREE.PointLight(0xb26aff, 24, 0, 2);
  l.position.set(0, 1.2, 0);
  g.add(l);
  g.userData.tick = (t: number) => {
    rings.forEach((r, i) => (r.rotation.z = t * (0.6 + i * 0.3)));
    core.scale.setScalar(1 + Math.sin(t * 4) * 0.08);
  };
  return g;
}

function reactor(): THREE.Group {
  const g = grp();
  const m = hull(0x8a919c);
  g.add(cyl(1.3, 1.5, 0.4, dkm(), [0, 0.2, 0], undefined, 32));
  g.add(cyl(0.95, 0.95, 3.2, glass(0x69c8ff, 0.3), [0, 2.0, 0], undefined, 32));
  g.add(cyl(0.22, 0.22, 3.0, glow(0x38d9ff, 4), [0, 2.0, 0], undefined, 16));
  for (const y of [0.6, 1.6, 2.6, 3.5]) g.add(torus(0.98, 0.05, m, [0, y, 0], [90 * D, 0, 0], 8, 40));
  g.add(cyl(1.2, 1.0, 0.4, dkm(), [0, 3.8, 0], undefined, 32));
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    g.add(tube([Math.cos(a) * 1.15, 0.4, Math.sin(a) * 1.15], [Math.cos(a) * 1.0, 3.6, Math.sin(a) * 1.0], 0.04, m, 6));
  }
  const l = new THREE.PointLight(0x38d9ff, 30, 0, 2);
  l.position.set(0, 2, 0);
  g.add(l);
  return g;
}

function dish(): THREE.Group {
  const g = grp();
  const m = hull(0xe5e8ec);
  g.add(cyl(0.3, 0.5, 0.8, dkm(), [0, 0.4, 0], undefined, 16));
  g.add(tube([0, 0.8, 0], [0, 1.8, 0], 0.12, dkm(), 10));
  const head = grp([], [0, 1.9, 0], [-50 * D, 0, 0]);
  const dishGeo = new THREE.SphereGeometry(2.2, 40, 16, 0, Math.PI * 2, 0, 0.55);
  dishGeo.translate(0, -2.2 + 0.12, 0);
  dishGeo.rotateX(90 * D);
  head.add(new THREE.Mesh(dishGeo, new THREE.MeshStandardMaterial({ color: 0xe5e8ec, roughness: 0.35, metalness: 0.5, side: THREE.DoubleSide })));
  head.add(tube([0.0, 0.9, 0.0], [0, 0, -1.4], 0.03, dkm(), 6), tube([0.9, 0, 0], [0, 0, -1.4], 0.03, dkm(), 6), tube([-0.9, 0, 0], [0, 0, -1.4], 0.03, dkm(), 6));
  head.add(cyl(0.1, 0.06, 0.3, m, [0, 0, -1.35], [90 * D, 0, 0], 10));
  g.add(head);
  g.userData.head = head;
  return g;
}

function cryoPod(): THREE.Group {
  const g = grp();
  const m = hull(0xdfe4ea);
  g.add(rbox(1.0, 0.5, 2.4, 0.15, m, [0, 0.55, 0]));
  g.add(rbox(0.95, 0.2, 2.2, 0.08, mat(0x16384a, { rough: 0.3, emissive: 0x1a8ab0, ei: 0.8 }), [0, 0.88, 0]));
  const lid = mesh(new THREE.SphereGeometry(0.62, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), glass(0x9fdcff, 0.35), [0, 0.8, 0], [90 * D, 0, 0], [0.82, 1.55, 0.7]);
  lid.rotation.set(0, 0, 0);
  lid.scale.set(0.8, 0.7, 1.7);
  g.add(lid);
  for (const z of [-0.8, 0.8]) for (const s of [-1, 1]) g.add(cyl(0.05, 0.05, 0.3, dkm(), [s * 0.4, 0.15, z], undefined, 8));
  g.add(box(0.5, 0.06, 0.12, glow(0x38d9ff, 3), [0, 0.65, 1.22]));
  return g;
}

function monolith(): THREE.Group {
  const g = grp();
  g.add(box(1.0, 4.0, 0.25, mat(0x050506, { rough: 0.08, metal: 0.4, tint: true }), [0, 2.0, 0]));
  return g;
}

function forceField(): THREE.Group {
  const g = grp();
  const shell = new THREE.MeshBasicMaterial({ color: 0x4ad4ff, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const wire = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, wireframe: true, transparent: true, opacity: 0.35 });
  const geo = new THREE.IcosahedronGeometry(4, 2);
  const m1 = mesh(geo, shell);
  const m2 = mesh(geo, wire);
  m1.scale.y = m2.scale.y = 0.9;
  g.add(m1, m2);
  g.children.forEach((c) => (c.position.y = 0));
  g.add(torus(4, 0.04, glow(0x4ad4ff, 3), [0, 0, 0], [90 * D, 0, 0], 6, 64));
  return g;
}

function console_(): THREE.Group {
  const g = grp();
  const m = mat(0x2b3038, { rough: 0.45, metal: 0.5, tint: true });
  g.add(rbox(2.2, 0.8, 0.9, 0.05, m, [0, 0.4, 0]));
  g.add(rbox(2.2, 0.1, 0.55, 0.03, m, [0, 0.9, 0.2], [-0.35, 0, 0]));
  const scrM = (c: number) => mat(0x0a1520, { rough: 0.1, emissive: c, ei: 1.2 });
  g.add(box(0.7, 0.4, 0.04, scrM(0x38d9ff), [-0.75, 1.3, -0.1], [-0.2, 0.3, 0]));
  g.add(box(0.7, 0.4, 0.04, scrM(0x4aff9a), [0, 1.35, -0.18], [-0.2, 0, 0]));
  g.add(box(0.7, 0.4, 0.04, scrM(0xffb03a), [0.75, 1.3, -0.1], [-0.2, -0.3, 0]));
  for (let i = 0; i < 14; i++) g.add(box(0.1, 0.02, 0.07, glow(i % 3 ? 0x38d9ff : 0xff5a3a, 1.8), [-0.9 + i * 0.14, 0.93, 0.16 + (i % 2) * 0.04], [-0.35, 0, 0]));
  g.add(cyl(0.03, 0.03, 0.4, m, [0, 1.0, -0.3], undefined, 6));
  return g;
}

function crystals(): THREE.Group {
  const g = grp();
  const m = mat(0x66e0ff, { rough: 0.1, metal: 0.1, emissive: 0x2ab8e8, ei: 1.0, flat: true, opacity: 0.88, tint: true });
  const r = rng(8);
  for (let i = 0; i < 9; i++) {
    const a = r() * Math.PI * 2, d = r() * 0.5;
    const h = 0.6 + r() * 1.6;
    const c = cone(0.12 + r() * 0.12, h, m, [Math.cos(a) * d, h / 2, Math.sin(a) * d], [(r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5], 6);
    g.add(c);
  }
  const l = new THREE.PointLight(0x38c8ff, 8, 0, 2);
  l.position.set(0, 0.8, 0);
  g.add(l);
  return g;
}

function hoverDrone(): THREE.Group {
  const g = grp();
  const m = hull(0xe8ebef);
  const body = grp([], [0, 1.2, 0]);
  body.add(sph(0.32, m, [0, 0, 0], [1, 0.85, 1], 28));
  body.add(torus(0.4, 0.045, dkm(), [0, 0, 0], [90 * D, 0, 0], 10, 32));
  body.add(sph(0.12, glow(0xff3a3a, 4), [0, 0.02, 0.28], undefined, 14));
  body.add(sph(0.13, dkm(), [0, 0.02, 0.26], undefined, 14).translateZ(-0.01));
  body.children[3].scale.setScalar(0.9);
  for (const s of [-1, 1]) body.add(tube([s * 0.3, 0, 0], [s * 0.55, -0.1, 0], 0.025, dkm(), 6));
  g.add(body);
  g.add(cyl(0.3, 0.3, 0.01, new THREE.MeshBasicMaterial({ color: 0x38d9ff, transparent: true, opacity: 0.2 }) as unknown as THREE.Material, [0, 0.01, 0], undefined, 20));
  g.userData.tick = (t: number) => (body.position.y = 1.2 + Math.sin(t * 2.2) * 0.06);
  return g;
}

function antennaTower(): THREE.Group {
  const g = grp();
  const m = mat(0xc13a2a, { rough: 0.5, metal: 0.5, tint: true });
  const H = 24;
  const level = (y: number) => 2.0 * (1 - y / (H * 1.2));
  const n = 8;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(tube([Math.cos(a) * level(0), 0, Math.sin(a) * level(0)], [Math.cos(a) * level(H), H, Math.sin(a) * level(H)], 0.06, m, 6));
  }
  for (let k = 0; k < n; k++) {
    const y0 = (k / n) * H, y1 = ((k + 1) / n) * H;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2, b = ((i + 1) / 3) * Math.PI * 2;
      g.add(tube([Math.cos(a) * level(y0), y0, Math.sin(a) * level(y0)], [Math.cos(b) * level(y1), y1, Math.sin(b) * level(y1)], 0.03, m, 4));
      g.add(tube([Math.cos(a) * level(y1), y1, Math.sin(a) * level(y1)], [Math.cos(b) * level(y1), y1, Math.sin(b) * level(y1)], 0.03, m, 4));
    }
  }
  g.add(sph(0.2, glow(0xff2a2a, 4), [0, H + 0.2, 0], undefined, 10));
  return g;
}

function mech(): THREE.Group {
  const g = grp();
  const h = hull(0x5a6b52);
  const dk = dkm();
  const glw = glow(0xff7a1a, 3);
  const hip = grp([], [0, 3.4, 0]);
  hip.add(rbox(2.0, 0.8, 1.6, 0.12, h));
  g.add(hip);
  for (const s of [-1, 1]) {
    const hipJ: V3 = [s * 0.9, 3.2, 0];
    const knee: V3 = [s * 1.0, 1.8, 0.8];
    const ankle: V3 = [s * 1.0, 0.45, 0.2];
    g.add(sph(0.35, dk, hipJ, undefined, 14), tube(hipJ, knee, 0.3, h, 10, 0.26), sph(0.28, dk, knee, undefined, 14), tube(knee, ankle, 0.24, h, 10, 0.2));
    g.add(rbox(1.0, 0.4, 1.8, 0.1, h, [s * 1.0, 0.2, 0.55]));
  }
  const torso = grp([], [0, 4.5, 0]);
  torso.add(rbox(2.6, 1.8, 1.9, 0.2, h));
  torso.add(rbox(1.2, 0.7, 1.0, 0.15, glass(0xff9a3a, 0.7), [0, 0.35, 0.85]));
  torso.add(box(1.1, 0.06, 0.04, glw, [0, 0.55, 1.35]));
  for (const s of [-1, 1]) {
    torso.add(sph(0.45, dk, [s * 1.5, 0.5, 0], undefined, 14));
    torso.add(tube([s * 1.6, 0.4, 0], [s * 1.7, -0.9, 0.3], 0.28, h, 10, 0.22));
    torso.add(cyl(0.22, 0.22, 2.0, dk, [s * 1.7, -1.2, 1.2], [90 * D, 0, 0], 12));
    torso.add(cyl(0.12, 0.12, 0.6, dk, [s * 1.7, -1.2, 2.4], [90 * D, 0, 0], 10));
  }
  g.add(torso);
  return g;
}

export const scifiAssets: AssetDef[] = [
  def("scifi", "sf-fighter", "Star Fighter", "Single-seat interceptor with swept wings and glowing thrusters.", fighter, ["spaceship", "space", "action"]),
  def("scifi", "sf-shuttle", "Cargo Shuttle", "Boxy utility shuttle with twin thruster pods and landing gear.", shuttle, ["spaceship", "landing", "industrial"]),
  def("scifi", "sf-mech", "Mech Walker", "Bipedal combat mech with cockpit glass and arm cannons, 7 m tall.", mech, ["robot", "giant", "action"]),
  def("scifi", "sf-portal", "Portal Ring", "Animated glowing ring gate with swirling energy disc.", portal, ["fx", "teleport", "magic"]),
  def("scifi", "sf-holo", "Hologram Projector", "Pedestal projecting a spinning wireframe globe.", hologram, ["fx", "ui", "tech"]),
  def("scifi", "sf-orb", "Energy Orb", "Pulsing violet plasma sphere with orbiting rings and point light.", energyOrb, ["fx", "magic", "power"]),
  def("scifi", "sf-reactor", "Reactor Core", "Glass containment cylinder with glowing rod, 3.9 m.", reactor, ["tech", "industrial", "glow"]),
  def("scifi", "sf-dish", "Radar Dish", "Large parabolic dish on a pan-tilt mount. Use tilt to aim.", dish, ["tech", "antenna", "outpost"]),
  def("scifi", "sf-cryo", "Cryo Pod", "Stasis bed with glass canopy and glowing interior.", cryoPod, ["interior", "spaceship"]),
  def("scifi", "sf-monolith", "Monolith", "Perfectly black 1:4:9 slab. Tintable.", monolith, ["mystery", "landmark"]),
  def("scifi", "sf-field", "Force-Field Dome", "8 m translucent energy dome with wireframe lattice.", forceField, ["fx", "shield", "volume"]),
  def("scifi", "sf-console", "Command Console", "Bridge console with three angled emissive screens and key rows.", console_, ["interior", "spaceship", "ui"]),
  def("scifi", "sf-crystals", "Crystal Cluster", "Emissive alien crystals with cyan glow light. Tintable.", crystals, ["alien", "cave", "glow"]),
  def("scifi", "sf-drone", "Hover Drone", "Floating sentinel drone with red optic and bobbing motion.", hoverDrone, ["robot", "security", "animated"]),
  def("scifi", "sf-antenna", "Antenna Mast", "24 m lattice tower with beacon light.", antennaTower, ["tower", "outpost", "tech"]),
];

void disc; void ico; void cap;
