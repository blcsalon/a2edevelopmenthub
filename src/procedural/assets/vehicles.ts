import * as THREE from "three";
import {
  AssetDef, D, V3, box, cyl, def, grp, mat, rbox, sph, tube, torus, lathe, glass, glow, cone, cap, mesh,
} from "../kit";
import { attachShot, cineBody } from "./camera";

interface CarOpts {
  L: number; W: number; belt: number; roof: number; clr: number; wr: number; wb: number;
  wsB: number; rearB: number; rakeF: number; rakeR: number; color: number; kind: "sedan" | "suv" | "coupe" | "van" | "pickup";
}

function wheel(r: number, w: number): THREE.Group {
  const g = grp();
  const tire = mat(0x141517, { rough: 0.9 });
  const rim = mat(0xb9bdc4, { rough: 0.25, metal: 1 });
  g.add(cyl(r, r, w, tire, [0, 0, 0], [0, 0, 90 * D], 28));
  g.add(cyl(r * 0.66, r * 0.66, w + 0.01, rim, [0, 0, 0], [0, 0, 90 * D], 22));
  g.add(cyl(r * 0.45, r * 0.45, w + 0.02, mat(0x23262b, { rough: 0.4, metal: 0.6 }), [0, 0, 0], [0, 0, 90 * D], 16));
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    g.add(box(w + 0.03, r * 0.09, r * 0.5, rim, [0, Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45], [a, 0, 0]));
  }
  return g;
}

export function makeCar(o: CarOpts, extras?: (g: THREE.Group, o: CarOpts) => void): THREE.Group {
  const g = grp();
  const paint = mat(o.color, { rough: 0.28, metal: 0.55, tint: true });
  const dark = mat(0x111214, { rough: 0.6 });
  const gl = glass(0x0e141b, 0.85);
  const bodyH = o.belt - o.clr;
  g.add(rbox(o.W, bodyH, o.L, 0.2, paint, [0, o.clr + bodyH / 2, 0]));
  // cabin
  const cw = o.W * 0.9;
  const sh = new THREE.Shape();
  const frontTop = o.wsB - o.rakeF;
  const rearTop = o.rearB + o.rakeR;
  sh.moveTo(o.wsB, o.belt);
  sh.lineTo(frontTop, o.roof);
  sh.lineTo(rearTop, o.roof);
  sh.lineTo(o.rearB, o.belt);
  sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: cw, bevelEnabled: false });
  geo.translate(0, 0, -cw / 2);
  geo.rotateY(-Math.PI / 2);
  const cabinM = o.kind === "van" ? paint : gl;
  g.add(mesh(geo, cabinM));
  g.add(box(cw + 0.02, 0.05, frontTop - rearTop + 0.05, paint, [0, o.roof - 0.02, (frontTop + rearTop) / 2]));
  for (const s of [-1, 1]) {
    g.add(tube([s * cw / 2, o.belt, o.wsB], [s * cw / 2, o.roof, frontTop], 0.028, paint, 6));
    g.add(tube([s * cw / 2, o.belt, o.rearB], [s * cw / 2, o.roof, rearTop], 0.035, paint, 6));
    const mid = (o.wsB + o.rearB) / 2;
    g.add(box(0.02, o.roof - o.belt - 0.02, 0.05, paint, [s * (cw / 2 + 0.005), (o.belt + o.roof) / 2, mid - (o.kind === "van" ? 0 : 0.1)]));
    g.add(box(0.012, 0.01, o.wsB - o.rearB, dark, [s * (o.W / 2 + 0.002), o.belt - 0.05, mid]));
    g.add(rbox(0.12, 0.08, 0.16, 0.02, paint, [s * (o.W / 2 + 0.02), o.belt + 0.05, o.wsB - 0.05]));
    // wheels
    for (const z of [o.wb / 2, -o.wb / 2]) {
      const w = wheel(o.wr, 0.24);
      w.position.set(s * (o.W / 2 - 0.12), o.wr, z);
      g.add(w);
      g.add(cyl(o.wr * 1.12, o.wr * 1.12, 0.1, dark, [s * (o.W / 2 - 0.2), o.wr, z], [0, 0, 90 * D], 24));
    }
    // lights
    g.add(rbox(0.38, 0.1, 0.05, 0.02, glow(0xfff4d0, 2.2), [s * (o.W / 2 - 0.3), o.belt - 0.12, o.L / 2 - 0.01]));
    g.add(rbox(0.34, 0.09, 0.05, 0.02, glow(0xff2a2a, 1.6), [s * (o.W / 2 - 0.28), o.belt - 0.1, -o.L / 2 + 0.01]));
  }
  g.add(box(o.W * 0.55, 0.14, 0.06, dark, [0, o.belt - 0.2, o.L / 2 - 0.005]));
  g.add(rbox(o.W * 0.98, 0.22, 0.14, 0.06, dark, [0, o.clr + 0.12, o.L / 2 - 0.05]));
  g.add(rbox(o.W * 0.98, 0.22, 0.14, 0.06, dark, [0, o.clr + 0.12, -o.L / 2 + 0.05]));
  g.add(box(0.5, 0.12, 0.01, mat(0xf2f2ee, { rough: 0.4 }), [0, o.clr + 0.28, -o.L / 2 - 0.005]));
  extras?.(g, o);
  return g;
}

const SEDAN: CarOpts = { L: 4.7, W: 1.85, belt: 0.95, roof: 1.45, clr: 0.2, wr: 0.33, wb: 2.8, wsB: 0.85, rearB: -0.95, rakeF: 0.7, rakeR: 0.45, color: 0x8c1c1c, kind: "sedan" };

function taxi() {
  return makeCar({ ...SEDAN, color: 0xf2b51a }, (g, o) => {
    g.add(rbox(0.6, 0.14, 0.22, 0.03, mat(0xf2f2ee, { rough: 0.5 }), [0, o.roof + 0.09, -0.2]));
    g.add(box(0.5, 0.06, 0.225, glow(0xffe9a0, 1.8), [0, o.roof + 0.09, -0.2]));
    const chk = mat(0x0c0c0c, { rough: 0.5 });
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) if (i % 2) g.add(box(0.005, 0.05, 0.14, chk, [s * (o.W / 2 + 0.004), o.belt - 0.28, -1.8 + i * 0.3]));
  });
}

function police() {
  return makeCar({ ...SEDAN, color: 0x14161a }, (g, o) => {
    const wh = mat(0xf2f2f2, { rough: 0.4 });
    for (const s of [-1, 1]) g.add(box(0.01, 0.38, 1.9, wh, [s * (o.W / 2 + 0.002), o.belt - 0.28, -0.3]));
    g.add(box(0.9, 0.03, 0.15, mat(0x22252a), [0, o.roof + 0.03, 0.1]));
    g.add(box(0.42, 0.06, 0.12, glow(0xff1a1a, 3.2), [-0.23, o.roof + 0.07, 0.1]));
    g.add(box(0.42, 0.06, 0.12, glow(0x1a4aff, 3.2), [0.23, o.roof + 0.07, 0.1]));
  });
}

function van() {
  return makeCar({ L: 5.3, W: 2.0, belt: 1.0, roof: 2.4, clr: 0.25, wr: 0.37, wb: 3.4, wsB: 1.9, rearB: -2.65, rakeF: 0.55, rakeR: 0, color: 0xe8e8e6, kind: "van" }, (g, o) => {
    g.add(mesh(new THREE.PlaneGeometry(1.75, 0.82), glass(0x0e141b, 0.9), [0, 1.62, 2.18], [-0.52, 0, 0]));
    const pm = mat(0x1d1f22);
    for (const s of [-1, 1]) g.add(box(0.012, 0.5, 0.8, glass(0x0e141b, 0.9), [s * (o.W / 2 + 0.003), 1.58, 1.55]));
    g.add(box(o.W, 0.02, 0.02, pm, [0, 1.5, -o.L / 2 - 0.002]));
  });
}

function pickup() {
  return makeCar({ L: 5.3, W: 2.0, belt: 1.05, roof: 1.9, clr: 0.28, wr: 0.4, wb: 3.2, wsB: 0.7, rearB: -0.35, rakeF: 0.65, rakeR: 0.1, color: 0x2d4f7c, kind: "pickup" }, (g, o) => {
    const paint = mat(o.color, { rough: 0.3, metal: 0.5, tint: true });
    const dark = mat(0x16171a, { rough: 0.7 });
    g.add(box(o.W - 0.2, 0.06, 2.1, dark, [0, o.belt + 0.01, -1.6]));
    for (const s of [-1, 1]) g.add(box(0.07, 0.38, 2.1, paint, [s * (o.W / 2 - 0.035), o.belt + 0.19, -1.6]));
    g.add(box(o.W - 0.1, 0.38, 0.07, paint, [0, o.belt + 0.19, -0.6]));
    g.add(box(o.W - 0.1, 0.34, 0.06, paint, [0, o.belt + 0.17, -2.62]));
  });
}

function suv() {
  return makeCar({ L: 4.8, W: 1.95, belt: 1.05, roof: 1.78, clr: 0.25, wr: 0.38, wb: 2.9, wsB: 1.0, rearB: -2.15, rakeF: 0.75, rakeR: 0.15, color: 0x2b3a2f, kind: "suv" }, (g, o) => {
    const m = mat(0x1b1c1f, { rough: 0.4, metal: 0.6 });
    for (const s of [-1, 1]) g.add(tube([s * 0.72, o.roof + 0.03, 0.2], [s * 0.72, o.roof + 0.03, -1.95], 0.015, m, 6));
  });
}

function coupe() {
  return makeCar({ L: 4.4, W: 1.92, belt: 0.78, roof: 1.2, clr: 0.12, wr: 0.34, wb: 2.6, wsB: 0.5, rearB: -1.25, rakeF: 0.95, rakeR: 0.8, color: 0xd7a21a, kind: "coupe" }, (g, o) => {
    g.add(box(1.5, 0.03, 0.18, mat(0x111214, { rough: 0.4 }), [0, o.belt + 0.2, -2.0]));
    for (const s of [-1, 1]) g.add(box(0.03, 0.18, 0.2, mat(0x111214, { rough: 0.4 }), [s * 0.7, o.belt + 0.11, -2.0]));
    g.add(box(0.05, 0.001, 3.5, mat(0x111214), [0, o.belt + 0.001, 0.2]));
  });
}

function motorcycle(): THREE.Group {
  const g = grp();
  const tire = mat(0x141517, { rough: 0.9 });
  const metal = mat(0xb9bdc4, { rough: 0.25, metal: 1 });
  const body = mat(0xb02a1c, { rough: 0.3, metal: 0.5, tint: true });
  const dk = mat(0x1a1b1e, { rough: 0.5, metal: 0.5 });
  for (const z of [0.7, -0.7]) {
    g.add(torus(0.3, 0.07, tire, [0, 0.37, z], [0, 90 * D, 0], 12, 32));
    g.add(cyl(0.2, 0.2, 0.03, metal, [0, 0.37, z], [0, 0, 90 * D], 20));
    g.add(cyl(0.06, 0.06, 0.12, dk, [0, 0.37, z], [0, 0, 90 * D], 10));
  }
  g.add(tube([0, 1.0, 0.52], [0, 0.4, 0.72], 0.022, metal, 8), tube([0.07, 1.0, 0.52], [0.07, 0.4, 0.72], 0.022, metal, 8));
  g.add(tube([-0.07, 1.0, 0.52], [-0.07, 0.4, 0.72], 0.022, metal, 8));
  g.add(tube([-0.55, 1.05, 0.5], [0.55, 1.05, 0.5], 0.014, dk, 8));
  g.add(cap(0.18, 0.4, body, [0, 0.88, 0.1], [90 * D, 0, 0]));
  g.add(rbox(0.26, 0.1, 0.7, 0.04, dk, [0, 0.8, -0.35], [0.12, 0, 0]));
  g.add(rbox(0.36, 0.34, 0.5, 0.05, dk, [0, 0.45, 0.0]));
  g.add(cyl(0.05, 0.04, 1.1, metal, [0.18, 0.3, -0.35], [90 * D + 0.1, 0, 0], 10));
  g.add(sph(0.11, glow(0xfff4d0, 2.2), [0, 1.0, 0.65], [1, 1, 0.7], 16));
  g.add(rbox(0.2, 0.04, 0.5, 0.01, body, [0, 0.62, -0.85]));
  g.add(box(0.08, 0.04, 0.02, glow(0xff2a2a, 2), [0, 0.7, -1.1]));
  return g;
}

function bicycle(): THREE.Group {
  const g = grp();
  const tire = mat(0x1a1a1c, { rough: 0.9 });
  const frame = mat(0x2a6ac0, { rough: 0.3, metal: 0.6, tint: true });
  const metal = mat(0xb9bdc4, { rough: 0.25, metal: 1 });
  for (const z of [0.55, -0.55]) {
    g.add(torus(0.34, 0.017, tire, [0, 0.36, z], [0, 90 * D, 0], 8, 40));
    g.add(torus(0.3, 0.004, metal, [0, 0.36, z], [0, 90 * D, 0], 4, 32));
    g.add(sph(0.025, metal, [0, 0.36, z], undefined, 8));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI;
      g.add(tube([0, 0.36 + Math.cos(a) * 0.3, z + Math.sin(a) * 0.3], [0, 0.36 - Math.cos(a) * 0.3, z - Math.sin(a) * 0.3], 0.002, metal, 3));
    }
  }
  const bb: V3 = [0, 0.3, 0.0], seat: V3 = [0, 0.88, -0.2], head: V3 = [0, 0.92, 0.42], hub1: V3 = [0, 0.36, -0.55], hub2: V3 = [0, 0.36, 0.55];
  g.add(tube(bb, seat, 0.016, frame), tube(seat, head, 0.016, frame), tube(bb, head, 0.018, frame), tube(bb, hub1, 0.012, frame), tube(seat, hub1, 0.012, frame));
  g.add(tube(head, hub2, 0.012, metal), tube([0, 0.98, 0.42], [0, 1.02, 0.4], 0.015, metal));
  g.add(tube([-0.22, 1.03, 0.4], [0.22, 1.03, 0.4], 0.01, metal));
  g.add(rbox(0.12, 0.04, 0.26, 0.015, mat(0x1a1a1c, { rough: 0.7 }), [0, 0.93, -0.22]));
  g.add(tube(seat, [0, 0.92, -0.2], 0.012, metal));
  g.add(torus(0.07, 0.008, metal, [0.03, 0.3, 0], [0, 90 * D, 0], 6, 20));
  g.add(tube([0.06, 0.3, 0.0], [0.06, 0.2, 0.1], 0.006, metal), tube([0.06, 0.3, 0.0], [0.06, 0.4, -0.1], 0.006, metal));
  return g;
}

function helicopter(): THREE.Group {
  const g = grp();
  const paint = mat(0x2b3f66, { rough: 0.3, metal: 0.5, tint: true });
  const dark = mat(0x16171a, { rough: 0.5, metal: 0.5 });
  g.add(sph(1.0, paint, [0, 1.45, 0], [0.95, 0.9, 1.5], 32));
  g.add(sph(0.9, glass(0x0e141b, 0.8), [0, 1.62, 0.78], [0.9, 0.78, 1.0], 28));
  g.add(tube([0, 1.55, -1.1], [0, 1.85, -4.7], 0.34, paint, 14, 0.1));
  g.add(box(0.05, 0.9, 0.55, paint, [0, 2.2, -4.55], [0.15, 0, 0]));
  g.add(box(1.1, 0.04, 0.35, paint, [0, 1.9, -4.3]));
  const tailRotor = grp([], [0.12, 2.3, -4.6]);
  tailRotor.add(box(0.02, 0.9, 0.1, dark), box(0.02, 0.1, 0.9, mat(0x16171a, { opacity: 0.5 })));
  g.add(tailRotor);
  g.add(cyl(0.12, 0.2, 0.35, dark, [0, 2.55, 0.0], undefined, 12));
  g.add(cyl(0.05, 0.05, 0.3, dark, [0, 2.7, 0.0], undefined, 8));
  const rotor = grp([], [0, 2.88, 0]);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const b = box(5.2, 0.025, 0.28, dark, [Math.cos(a) * 2.6, 0, -Math.sin(a) * 2.6], [0, a, 0]);
    rotor.add(b);
  }
  g.add(rotor);
  for (const s of [-1, 1]) {
    g.add(tube([s * 0.85, 0.12, 1.2], [s * 0.85, 0.12, -1.4], 0.04, dark, 8));
    g.add(tube([s * 0.85, 0.12, 0.7], [s * 0.55, 0.85, 0.6], 0.035, dark, 8));
    g.add(tube([s * 0.85, 0.12, -0.7], [s * 0.55, 0.85, -0.6], 0.035, dark, 8));
    g.add(tube([s * 0.85, 0.12, 1.2], [s * 0.85, 0.2, 1.5], 0.04, dark, 8));
  }
  g.add(sph(0.08, glow(0xff2a2a, 2), [0, 2.0, -4.8], undefined, 8));
  g.userData.tick = (t: number) => {
    rotor.rotation.y = t * 38;
    tailRotor.rotation.x = t * 50;
  };
  return g;
}

function airplane(): THREE.Group {
  const g = grp();
  const paint = mat(0xf2f0ea, { rough: 0.3, metal: 0.3, tint: true });
  const red = mat(0xc12a2a, { rough: 0.35 });
  const dark = mat(0x16171a, { rough: 0.5, metal: 0.5 });
  const fus = lathe([[0, -3.2], [0.1, -3.0], [0.3, -2.0], [0.55, -0.6], [0.62, 0.4], [0.55, 1.2], [0.42, 1.8], [0.0, 2.05]], paint, [0, 1.4, 0], 28, [90 * D, 0, 0]);
  g.add(fus);
  g.add(sph(0.5, glass(0x0e141b, 0.8), [0, 1.8, 0.15], [0.9, 0.7, 1.7], 24));
  g.add(box(11, 0.08, 1.5, paint, [0, 2.0, 0.2]));
  g.add(box(11.01, 0.02, 0.4, red, [0, 2.0, -0.2]));
  for (const s of [-1, 1]) g.add(tube([s * 0.5, 1.2, 0.2], [s * 2.8, 2.0, 0.2], 0.03, dark, 8));
  g.add(box(3.4, 0.06, 0.9, paint, [0, 1.55, -2.9]));
  g.add(box(0.06, 1.1, 1.1, red, [0, 2.0, -2.8], [-0.2, 0, 0]));
  g.add(box(0.2, 0.2, 0.5, dark, [0, 1.4, 2.0]));
  g.add(cone(0.18, 0.4, red, [0, 1.4, 2.35], [90 * D, 0, 0], 16));
  const prop = grp([], [0, 1.4, 2.55]);
  prop.add(box(0.14, 2.1, 0.03, dark), box(2.1, 0.14, 0.03, dark).rotateZ(0));
  prop.children[1].visible = false;
  g.add(prop);
  const tire = mat(0x141517, { rough: 0.9 });
  for (const s of [-1, 1]) {
    g.add(tube([s * 0.5, 1.0, 0.6], [s * 0.9, 0.3, 0.9], 0.035, dark, 8));
    g.add(cyl(0.3, 0.3, 0.14, tire, [s * 0.9, 0.3, 0.9], [0, 0, 90 * D], 20));
  }
  g.add(tube([0, 1.0, 1.6], [0, 0.2, 1.8], 0.03, dark, 8));
  g.add(cyl(0.16, 0.16, 0.08, tire, [0, 0.2, 1.8], [0, 0, 90 * D], 16));
  g.add(cyl(0.12, 0.12, 0.08, tire, [0, 0.12, -2.8], [0, 0, 90 * D], 12));
  g.userData.tick = (t: number) => (prop.rotation.z = t * 60);
  return g;
}

function cameraCar(): THREE.Group {
  const g = makeCar({ L: 5.3, W: 2.0, belt: 1.05, roof: 1.9, clr: 0.28, wr: 0.4, wb: 3.2, wsB: 0.7, rearB: -0.35, rakeF: 0.65, rakeR: 0.1, color: 0x15171a, kind: "pickup" }, (gg, o) => {
    const dk = mat(0x2a2d33, { rough: 0.5, metal: 0.6 });
    gg.add(box(o.W - 0.1, 0.5, 2.3, mat(0x15171a, { rough: 0.7 }), [0, o.belt + 0.25, -1.5]));
    gg.add(cyl(0.3, 0.35, 0.5, dk, [0, o.belt + 0.7, -0.7], undefined, 20));
  });
  const dk = mat(0x2a2d33, { rough: 0.5, metal: 0.6 });
  const arm = grp([], [0, 2.0, -0.7]);
  arm.add(box(0.2, 0.2, 0.5, dk, [0, 0, 0.0]));
  arm.add(tube([0, 0, 0], [0, 0.35, 5.8], 0.07, dk, 10, 0.05));
  const headGroup = grp([], [0, 0.35, 5.9]);
  headGroup.add(tube([0, 0, 0], [0, -0.35, 0], 0.03, dk, 8));
  headGroup.add(sph(0.1, dk, [0, -0.38, 0], undefined, 12));
  const cam = cineBody(0.9);
  cam.rotation.y = Math.PI;
  cam.position.set(0, -0.55, 0);
  headGroup.add(cam);
  arm.add(headGroup);
  g.add(arm);
  attachShot(g, { mount: cam, pos: [0, 0, -0.2], hide: cam, head: headGroup, focal: 28 });
  return g;
}

export const vehicleAssets: AssetDef[] = [
  def("vehicles", "car-sedan", "Sedan", "Mid-size four-door saloon, 4.7 m. Tintable paint.", () => makeCar(SEDAN), ["car", "civilian"]),
  def("vehicles", "car-suv", "SUV", "Large 4×4 with roof rails, 4.8 m.", suv, ["car", "off-road", "family"]),
  def("vehicles", "car-coupe", "Sports Coupe", "Low-slung two-door sports car with rear spoiler.", coupe, ["car", "chase", "sport"]),
  def("vehicles", "car-taxi", "Taxi", "Yellow cab with roof light and checker stripe.", taxi, ["car", "city", "new york"]),
  def("vehicles", "car-police", "Police Cruiser", "Patrol car with emissive red/blue light bar.", police, ["car", "chase", "law"]),
  def("vehicles", "van", "Cargo Van", "High-roof delivery van, 5.3 m.", van, ["truck", "delivery", "surveillance"]),
  def("vehicles", "pickup", "Pickup Truck", "Double-cab pickup with open load bed.", pickup, ["truck", "rural"]),
  def("vehicles", "motorcycle", "Motorcycle", "Sport bike with tank, forks and headlamp.", motorcycle, ["bike", "chase"]),
  def("vehicles", "bicycle", "Bicycle", "City bike with spoked wheels.", bicycle, ["bike", "street"]),
  def("vehicles", "helicopter", "Helicopter", "Light utility helicopter with animated main and tail rotors (plays on the timeline).", helicopter, ["air", "aerial", "rescue"]),
  def("vehicles", "plane", "Light Aircraft", "Single-prop high-wing plane with animated propeller.", airplane, ["air", "bush"]),
  def("vehicles", "camera-car", "Camera Car · Arm", "Black camera-car with a 6 m crane arm and gyro head — a shot camera.", cameraCar, ["shot", "camera", "chase", "move"]),
];
