import * as THREE from "three";
import {
  AssetDef, D, box, cyl, def, grp, mat, rbox, sph, tube, torus, lathe, woodTex, rng, checkerTex, repeat, mesh,
} from "../kit";

const wood = (c = "#9b6b3f", t = true) => mat(0xffffff, { rough: 0.55, map: woodTex(c), tint: t });
const fabric = (c: number) => mat(c, { rough: 1.0, tint: true });
const dkMetal = () => mat(0x2a2c30, { rough: 0.4, metal: 0.8 });

function diningChair(): THREE.Group {
  const g = grp();
  const w = wood();
  g.add(box(0.44, 0.04, 0.44, w, [0, 0.45, 0]));
  for (const x of [-0.2, 0.2]) for (const z of [-0.2, 0.2]) g.add(box(0.04, 0.45, 0.04, w, [x, 0.225, z]));
  for (const x of [-0.2, 0.2]) g.add(box(0.04, 0.5, 0.04, w, [x, 0.7, -0.2]));
  g.add(box(0.44, 0.07, 0.03, w, [0, 0.93, -0.2]));
  for (const y of [0.62, 0.78]) g.add(box(0.36, 0.05, 0.02, w, [0, y, -0.2]));
  return g;
}

function armchair(): THREE.Group {
  const g = grp();
  const f = fabric(0x7a4f3a);
  g.add(rbox(0.9, 0.22, 0.85, 0.06, f, [0, 0.3, 0]));
  g.add(rbox(0.58, 0.16, 0.6, 0.07, f, [0, 0.46, 0.08]));
  g.add(rbox(0.9, 0.62, 0.2, 0.08, f, [0, 0.66, -0.34], [-8 * D, 0, 0]));
  for (const s of [-1, 1]) g.add(rbox(0.16, 0.34, 0.85, 0.06, f, [s * 0.37, 0.5, 0]));
  for (const x of [-0.35, 0.35]) for (const z of [-0.32, 0.32]) g.add(cyl(0.025, 0.018, 0.14, wood("#4a3020", false), [x, 0.07, z], undefined, 8));
  return g;
}

function sofa(): THREE.Group {
  const g = grp();
  const f = fabric(0x4d5f73);
  g.add(rbox(2.2, 0.24, 0.95, 0.06, f, [0, 0.28, 0]));
  for (const x of [-0.7, 0, 0.7]) g.add(rbox(0.7, 0.16, 0.7, 0.07, f, [x, 0.48, 0.08]));
  g.add(rbox(2.2, 0.6, 0.22, 0.08, f, [0, 0.68, -0.36], [-6 * D, 0, 0]));
  for (const s of [-1, 1]) g.add(rbox(0.2, 0.45, 0.95, 0.07, f, [s * 1.05, 0.5, 0]));
  for (const x of [-0.7, 0.7]) g.add(rbox(0.4, 0.4, 0.12, 0.05, fabric(0xd9b45a), [x, 0.66, -0.12], [-12 * D, 0.2 * (x > 0 ? 1 : -1), 0]));
  for (const x of [-1, 1]) for (const z of [-0.4, 0.4]) g.add(cyl(0.03, 0.02, 0.16, wood("#2a1c12", false), [x * 1.0, 0.08, z], undefined, 8));
  return g;
}

function diningTable(): THREE.Group {
  const g = grp();
  const w = wood("#8a5a35");
  g.add(rbox(1.8, 0.05, 0.9, 0.01, w, [0, 0.75, 0]));
  for (const x of [-0.82, 0.82]) for (const z of [-0.37, 0.37]) g.add(box(0.07, 0.73, 0.07, w, [x, 0.365, z]));
  g.add(box(1.6, 0.08, 0.04, w, [0, 0.68, 0.38]), box(1.6, 0.08, 0.04, w, [0, 0.68, -0.38]));
  return g;
}

function coffeeTable(): THREE.Group {
  const g = grp();
  g.add(rbox(1.1, 0.04, 0.6, 0.01, mat(0x9fc4de, { rough: 0.05, opacity: 0.5, metal: 0.4 }), [0, 0.42, 0]));
  const m = dkMetal();
  for (const x of [-0.5, 0.5]) for (const z of [-0.25, 0.25]) g.add(tube([x, 0, z], [x * 0.95, 0.42, z * 0.95], 0.016, m, 8));
  g.add(box(1.0, 0.02, 0.5, wood("#6a4a30"), [0, 0.12, 0]));
  return g;
}

function desk(): THREE.Group {
  const g = grp();
  const w = wood("#b08a5a");
  g.add(box(1.5, 0.04, 0.75, w, [0, 0.74, 0]));
  g.add(box(0.04, 0.72, 0.7, w, [-0.72, 0.36, 0]));
  g.add(box(0.04, 0.72, 0.7, w, [0.72, 0.36, 0]));
  g.add(box(1.4, 0.5, 0.02, w, [0, 0.45, -0.34]));
  for (const y of [0.55, 0.42, 0.29]) {
    g.add(box(0.46, 0.11, 0.02, w, [0.46, y, 0.34]));
    g.add(box(0.1, 0.012, 0.012, dkMetal(), [0.46, y, 0.355]));
  }
  g.add(box(0.5, 0.5, 0.68, w, [0.47, 0.45, 0.0]));
  const b = mat(0x0d0e10, { rough: 0.4 });
  g.add(box(0.55, 0.32, 0.025, b, [-0.1, 1.05, -0.2]));
  g.add(box(0.5, 0.27, 0.005, mat(0x1c3a5c, { rough: 0.1, emissive: 0x2f6dae, ei: 0.8 }), [-0.1, 1.05, -0.185]));
  g.add(box(0.04, 0.2, 0.03, b, [-0.1, 0.86, -0.22]), box(0.2, 0.012, 0.14, b, [-0.1, 0.766, -0.2]));
  g.add(rbox(0.42, 0.015, 0.14, 0.005, mat(0x2b2d31, { rough: 0.5 }), [-0.1, 0.77, 0.0]));
  g.add(rbox(0.06, 0.03, 0.1, 0.012, mat(0x2b2d31, { rough: 0.5 }), [0.22, 0.77, 0.0]));
  return g;
}

function bed(): THREE.Group {
  const g = grp();
  const w = wood("#6a4a30");
  g.add(rbox(1.6, 0.25, 2.1, 0.02, w, [0, 0.2, 0]));
  g.add(rbox(1.5, 0.22, 2.0, 0.07, mat(0xf2f0ea, { rough: 1 }), [0, 0.45, 0.02]));
  g.add(rbox(1.52, 0.06, 1.2, 0.03, fabric(0x4a6a8a), [0, 0.58, 0.45]));
  g.add(rbox(1.7, 0.95, 0.07, 0.02, w, [0, 0.7, -1.08]));
  g.add(rbox(1.7, 0.5, 0.07, 0.02, w, [0, 0.45, 1.08]));
  for (const x of [-0.38, 0.38]) g.add(rbox(0.55, 0.12, 0.35, 0.05, mat(0xffffff, { rough: 1 }), [x, 0.62, -0.78]));
  return g;
}

function bookshelf(): THREE.Group {
  const g = grp();
  const w = wood("#6f4a2d");
  const W = 1.1, H = 2.0, Dp = 0.32;
  g.add(box(0.03, H, Dp, w, [-W / 2, H / 2, 0]), box(0.03, H, Dp, w, [W / 2, H / 2, 0]));
  g.add(box(W, H, 0.01, w, [0, H / 2, -Dp / 2]));
  const r = rng(9);
  const cols = [0xb23a3a, 0x3a5fb2, 0x3ab26a, 0xd8b04a, 0x7a4fb2, 0x2a2a2a, 0xe8e0d0, 0xb2703a];
  for (let s = 0; s < 6; s++) {
    const y = 0.02 + s * 0.38;
    g.add(box(W, 0.03, Dp, w, [0, y, 0]));
    if (s === 5) break;
    let x = -W / 2 + 0.05;
    while (x < W / 2 - 0.08) {
      const bw = 0.025 + r() * 0.035;
      const bh = 0.2 + r() * 0.13;
      g.add(box(bw, bh, 0.2 + r() * 0.05, mat(cols[(r() * cols.length) | 0], { rough: 0.8 }), [x + bw / 2, y + 0.015 + bh / 2, 0.0], [0, 0, r() > 0.93 ? 0.2 : 0]));
      x += bw + 0.003;
    }
  }
  g.add(box(W + 0.04, 0.03, Dp + 0.02, w, [0, H, 0]));
  return g;
}

function tv(): THREE.Group {
  const g = grp();
  const b = mat(0x0b0b0d, { rough: 0.3 });
  g.add(rbox(1.23, 0.72, 0.04, 0.01, b, [0, 1.1, 0]));
  g.add(box(1.2, 0.69, 0.005, mat(0x101a26, { rough: 0.05, metal: 0.3, emissive: 0x2a4f7a, ei: 0.7 }), [0, 1.1, 0.022]));
  g.add(box(0.5, 0.02, 0.22, b, [0, 0.01, 0]));
  g.add(box(0.06, 0.7, 0.04, b, [0, 0.4, -0.01]));
  return g;
}

function laptop(): THREE.Group {
  const g = grp();
  const al = mat(0xc3c6cc, { rough: 0.3, metal: 0.9 });
  g.add(rbox(0.32, 0.015, 0.22, 0.006, al, [0, 0.0075, 0]));
  g.add(box(0.28, 0.002, 0.08, mat(0x16171a, { rough: 0.6 }), [0, 0.016, -0.03]));
  const lid = grp([], [0, 0.012, -0.11], [-105 * D, 0, 0]);
  lid.add(rbox(0.32, 0.01, 0.22, 0.004, al, [0, 0, 0.11]).rotateX(0));
  lid.add(box(0.3, 0.002, 0.2, mat(0x0a1a2a, { rough: 0.1, emissive: 0x3b88d6, ei: 0.8 }), [0, 0.006, 0.11]));
  g.add(lid);
  return g;
}

function suitcase(): THREE.Group {
  const g = grp();
  const m = mat(0x2d5aa0, { rough: 0.35, metal: 0.1, tint: true });
  const dk = mat(0x15171a, { rough: 0.6 });
  g.add(rbox(0.46, 0.7, 0.26, 0.05, m, [0, 0.4, 0]));
  for (const x of [-0.14, 0, 0.14]) g.add(box(0.01, 0.66, 0.27, m, [x, 0.4, 0]));
  g.add(tube([-0.1, 0.75, 0], [-0.1, 1.05, 0], 0.01, dk), tube([0.1, 0.75, 0], [0.1, 1.05, 0], 0.01, dk), box(0.24, 0.03, 0.04, dk, [0, 1.06, 0]));
  for (const x of [-0.17, 0.17]) g.add(cyl(0.035, 0.035, 0.03, dk, [x, 0.04, 0.0], [0, 0, 90 * D], 10));
  return g;
}

function crate(): THREE.Group {
  const g = grp();
  const w = wood("#a0764a");
  const s = 0.8;
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.07, s, 0.07, w, [x * (s / 2 - 0.035), s / 2, z * (s / 2 - 0.035)]));
  for (const y of [0.1, 0.4, 0.7]) {
    g.add(box(s, 0.12, 0.03, w, [0, y, s / 2 - 0.015]), box(s, 0.12, 0.03, w, [0, y, -s / 2 + 0.015]));
    g.add(box(0.03, 0.12, s, w, [s / 2 - 0.015, y, 0]), box(0.03, 0.12, s, w, [-s / 2 + 0.015, y, 0]));
  }
  g.add(box(s, 0.03, s, w, [0, 0.015, 0]), box(s, 0.03, s, w, [0, s - 0.015, 0]));
  g.add(tube([-s / 2, 0.08, s / 2 + 0.01], [s / 2, s - 0.08, s / 2 + 0.01], 0.02, w, 4));
  return g;
}

function barrel(): THREE.Group {
  const g = grp();
  const m = mat(0xffffff, { rough: 0.7, map: woodTex("#7a5232"), tint: true });
  g.add(lathe([[0, 0], [0.26, 0], [0.3, 0.12], [0.34, 0.45], [0.3, 0.88], [0.26, 0.9], [0, 0.9]], m, undefined, 28));
  const band = mat(0x3a3d42, { rough: 0.4, metal: 0.8 });
  for (const [y, r] of [[0.08, 0.28], [0.25, 0.325], [0.65, 0.325], [0.82, 0.28]]) g.add(torus(r, 0.012, band, [0, y, 0], [90 * D, 0, 0], 6, 28));
  return g;
}

function bottles(): THREE.Group {
  const g = grp();
  g.add(box(0.6, 0.02, 0.38, wood("#4a3020"), [0, 0.01, 0]));
  const gm = mat(0x1f5a35, { rough: 0.08, metal: 0.1, opacity: 0.85 });
  g.add(lathe([[0, 0.02], [0.04, 0.02], [0.04, 0.2], [0.02, 0.27], [0.015, 0.34], [0.0, 0.34]], gm, [-0.15, 0, 0.0], 20));
  g.add(lathe([[0, 0.02], [0.04, 0.02], [0.04, 0.2], [0.02, 0.27], [0.015, 0.34], [0.0, 0.34]], mat(0x5a2a10, { rough: 0.1, opacity: 0.88 }), [-0.05, 0, -0.05], 20));
  const clear = mat(0xdfeaf2, { rough: 0.02, metal: 0.1, opacity: 0.4 });
  g.add(lathe([[0, 0.02], [0.03, 0.02], [0.004, 0.03], [0.004, 0.1], [0.04, 0.17], [0.036, 0.18], [0.0, 0.18]], clear, [0.1, 0, 0.1], 20));
  g.add(lathe([[0, 0.02], [0.03, 0.02], [0.004, 0.03], [0.004, 0.1], [0.04, 0.17], [0.036, 0.18]], clear, [0.2, 0, -0.05], 20));
  g.add(lathe([[0, 0], [0.035, 0], [0.037, 0.08], [0, 0.08]], mat(0xf2f2ee, { rough: 0.3 }), [0.17, 0.02, 0.08], 20));
  return g;
}

function plant(): THREE.Group {
  const g = grp();
  g.add(lathe([[0, 0], [0.14, 0], [0.19, 0.38], [0.2, 0.42], [0.17, 0.42], [0.0, 0.38]], mat(0xb5654a, { rough: 0.8, tint: true }), undefined, 24));
  g.add(cyl(0.17, 0.17, 0.02, mat(0x3a2a1c, { rough: 1 }), [0, 0.38, 0], undefined, 18));
  const leaf = mat(0x2f7a3a, { rough: 0.6 });
  const r = rng(4);
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2;
    const h = 0.55 + r() * 0.65;
    const out = 0.12 + r() * 0.3;
    g.add(tube([0, 0.4, 0], [Math.cos(a) * out * 0.5, 0.4 + h * 0.8, Math.sin(a) * out * 0.5], 0.006, mat(0x2a5a2a), 5));
    const l = sph(0.13, leaf, [Math.cos(a) * out, 0.4 + h, Math.sin(a) * out], [0.5, 1.1, 0.18], 10);
    l.rotation.set(Math.sin(a) * 0.9, -a, 0);
    g.add(l);
  }
  return g;
}

function briefcase(): THREE.Group {
  const g = grp();
  const m = mat(0x1d1d20, { rough: 0.4, metal: 0.1, tint: true });
  g.add(rbox(0.46, 0.34, 0.12, 0.025, m, [0, 0.17, 0]));
  g.add(mesh(new THREE.TorusGeometry(0.07, 0.01, 6, 20, Math.PI), mat(0x3a3a3e, { rough: 0.3, metal: 0.8 }), [0, 0.34, 0]));
  for (const x of [-0.12, 0.12]) g.add(box(0.05, 0.03, 0.01, mat(0xc9a84a, { metal: 1, rough: 0.3 }), [x, 0.28, 0.062]));
  return g;
}

function rug(): THREE.Group {
  const g = grp();
  const t = checkerTex("#d9c9a8", "#8a3a2a", 10);
  g.add(box(2.4, 0.015, 1.6, mat(0xffffff, { rough: 1, map: repeat(t, 1, 1), tint: true }), [0, 0.008, 0]));
  g.add(box(2.1, 0.017, 1.3, mat(0xe9e2d0, { rough: 1 }), [0, 0.008, 0]));
  return g;
}

function trashCan(): THREE.Group {
  const g = grp();
  const m = mat(0x7d838c, { rough: 0.35, metal: 0.8 });
  g.add(lathe([[0, 0], [0.22, 0], [0.26, 0.85], [0.265, 0.88]], m, undefined, 24));
  for (const y of [0.2, 0.5, 0.8]) g.add(torus(0.245 + y * 0.02, 0.008, m, [0, y, 0], [90 * D, 0, 0], 6, 24));
  g.add(cyl(0.28, 0.28, 0.03, m, [0, 0.9, 0], undefined, 24));
  g.add(torus(0.07, 0.01, m, [0, 0.96, 0], [90 * D, 0, 0], 6, 16));
  return g;
}

function bench(): THREE.Group {
  const g = grp();
  const w = wood("#7a5232");
  const m = mat(0x1d2024, { rough: 0.4, metal: 0.8 });
  for (let i = 0; i < 4; i++) g.add(box(1.8, 0.035, 0.09, w, [0, 0.45, -0.15 + i * 0.1]));
  for (let i = 0; i < 3; i++) g.add(box(1.8, 0.09, 0.03, w, [0, 0.62 + i * 0.12, -0.25], [-12 * D, 0, 0]));
  for (const x of [-0.8, 0.8]) {
    g.add(tube([x, 0, 0.2], [x, 0.43, 0.15], 0.018, m, 8), tube([x, 0, -0.25], [x, 0.43, -0.2], 0.018, m, 8));
    g.add(tube([x, 0.43, -0.25], [x, 0.95, -0.32], 0.018, m, 8));
    g.add(tube([x, 0.6, 0.18], [x, 0.6, -0.24], 0.014, m, 8));
  }
  return g;
}

function counter(): THREE.Group {
  const g = grp();
  const cab = mat(0xe8e4dc, { rough: 0.6, tint: true });
  g.add(box(2.4, 0.85, 0.62, cab, [0, 0.45, 0]));
  g.add(box(2.4, 0.08, 0.62, mat(0x2b2d31, { rough: 0.2 }), [0, 0.04, 0.03]));
  g.add(rbox(2.46, 0.04, 0.68, 0.005, mat(0x4a4d55, { rough: 0.25, metal: 0.1 }), [0, 0.92, 0.02]));
  for (let i = 0; i < 4; i++) {
    g.add(box(0.58, 0.7, 0.01, cab, [-0.9 + i * 0.6, 0.48, 0.315]));
    g.add(box(0.12, 0.012, 0.015, dkMetal(), [-0.9 + i * 0.6 + 0.18, 0.75, 0.33]));
  }
  const steel = mat(0xc3c6cc, { rough: 0.25, metal: 1 });
  g.add(box(0.5, 0.01, 0.4, steel, [0.55, 0.945, 0.02]));
  g.add(tube([0.55, 0.95, -0.2], [0.55, 1.12, -0.2], 0.014, steel, 8), tube([0.55, 1.12, -0.2], [0.55, 1.1, -0.06], 0.012, steel, 8));
  g.add(box(2.4, 0.5, 0.02, mat(0xd8d3c8, { rough: 0.9 }), [0, 1.2, -0.3]));
  return g;
}

function cardboardBoxes(): THREE.Group {
  const g = grp();
  const m = mat(0xb8905a, { rough: 0.9, tint: true });
  const tape = mat(0xd9c9a0, { rough: 0.5 });
  const items: [number, number, number, number, number, number, number][] = [
    [0.6, 0.45, 0.45, 0, 0, 0, 0.05], [0.5, 0.4, 0.4, 0.62, 0, 0.1, -0.2], [0.45, 0.35, 0.4, 0.05, 0.45, 0.05, 0.4], [0.7, 0.3, 0.5, -0.1, 0, 0.8, -0.1],
  ];
  items.forEach(([w, h, d, x, y, z, rot]) => {
    const b = grp([], [x, y, z], [0, rot, 0]);
    b.add(box(w, h, d, m, [0, h / 2, 0]));
    b.add(box(0.08, 0.002, d + 0.002, tape, [0, h + 0.001, 0]));
    g.add(b);
  });
  return g;
}

void mesh;

export const propAssets: AssetDef[] = [
  def("props", "chair", "Dining Chair", "Wooden chair with slatted back — pairs well with seated poses.", diningChair, ["furniture", "seat"]),
  def("props", "armchair", "Armchair", "Upholstered lounge armchair; tintable fabric.", armchair, ["furniture", "seat", "living room"]),
  def("props", "sofa", "Sofa · 3 Seater", "Three-seat couch with cushions.", sofa, ["furniture", "seat", "living room"]),
  def("props", "table", "Dining Table", "1.8 m wooden dining table.", diningTable, ["furniture", "kitchen"]),
  def("props", "coffee-table", "Coffee Table", "Glass-top low table with shelf.", coffeeTable, ["furniture", "living room"]),
  def("props", "desk", "Office Desk + PC", "Desk with drawers, glowing monitor, keyboard and mouse.", desk, ["furniture", "office", "tech"]),
  def("props", "bed", "Double Bed", "Wooden frame bed with pillows and blanket.", bed, ["furniture", "bedroom"]),
  def("props", "bookshelf", "Bookshelf", "Floor-to-ceiling shelf stocked with books.", bookshelf, ["furniture", "study", "set dressing"]),
  def("props", "counter", "Kitchen Counter", "2.4 m counter with cabinets, sink and backsplash.", counter, ["kitchen", "furniture"]),
  def("props", "tv", "Television 55\"", "Flat-screen TV on pedestal stand with emissive screen.", tv, ["tech", "living room"]),
  def("props", "laptop", "Laptop", "Open laptop with glowing screen.", laptop, ["tech", "hero prop"]),
  def("props", "suitcase", "Suitcase", "Hard-shell roller case with telescoping handle.", suitcase, ["travel", "hero prop"]),
  def("props", "briefcase", "Briefcase", "Black business briefcase with brass latches.", briefcase, ["hero prop", "spy"]),
  def("props", "crate", "Wooden Crate", "Slatted shipping crate, 0.8 m cube.", crate, ["cargo", "cover"]),
  def("props", "barrel", "Barrel", "Banded oak barrel.", barrel, ["cargo", "cover", "tavern"]),
  def("props", "boxes", "Cardboard Boxes", "Stack of four taped cardboard boxes.", cardboardBoxes, ["cargo", "storage", "set dressing"]),
  def("props", "bottles", "Bar Tray", "Wooden tray with bottles and glasses.", bottles, ["bar", "set dressing"]),
  def("props", "plant", "Potted Plant", "Leafy houseplant in terracotta pot.", plant, ["set dressing", "interior"]),
  def("props", "rug", "Area Rug", "2.4 × 1.6 m patterned floor rug.", rug, ["set dressing", "floor"]),
  def("props", "bin", "Metal Trash Can", "Galvanised bin with lid.", trashCan, ["street", "alley"]),
  def("props", "bench", "Park Bench", "Timber and cast-iron bench, 1.8 m.", bench, ["street", "park", "seat"]),
];
