import * as THREE from "three";
import {
  AssetDef, D, V3, box, cyl, def, grp, mat, rbox, sph, tube, torus, cone, mesh, extrude, polyShape, glow, checkerTex, repeat, plane, disc,
} from "../kit";

function chartTexture(): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 340;
  const x = c.getContext("2d")!;
  x.fillStyle = "#111";
  x.fillRect(0, 0, 512, 340);
  const cols = [
    "#735244", "#c29682", "#627a9d", "#576c43", "#8580b1", "#67bdaa",
    "#d67e2c", "#505ba6", "#c15a63", "#5e3c6c", "#9dbc40", "#e0a32e",
    "#383d96", "#469449", "#af363c", "#e7c71f", "#bb5695", "#0885a1",
    "#f3f3f2", "#c8c8c8", "#a0a0a0", "#7a7a79", "#555555", "#343434",
  ];
  cols.forEach((col, i) => {
    const cx = i % 6, cy = Math.floor(i / 6);
    x.fillStyle = col;
    x.fillRect(12 + cx * 81, 12 + cy * 81, 73, 73);
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function rulerTexture(len: number): THREE.Texture {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 128;
  const x = c.getContext("2d")!;
  x.fillStyle = "#f2c230";
  x.fillRect(0, 0, 2048, 128);
  x.fillStyle = "#111";
  x.font = "bold 40px sans-serif";
  for (let i = 0; i <= len * 10; i++) {
    const px = (i / (len * 10)) * 2040 + 4;
    const major = i % 10 === 0;
    x.fillRect(px - 1.5, 0, 3, major ? 70 : i % 5 === 0 ? 48 : 28);
    if (major) x.fillText(String(i / 10), px + 5, 112);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function heightChart(): THREE.Group {
  const g = grp();
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 1024;
  const x = c.getContext("2d")!;
  x.fillStyle = "#e8e8e8";
  x.fillRect(0, 0, 256, 1024);
  x.fillStyle = "#111";
  x.font = "bold 34px sans-serif";
  for (let i = 0; i <= 22; i++) {
    const y = 1024 - (i / 22) * 1010 - 6;
    const major = i % 5 === 0;
    x.fillRect(0, y, major ? 110 : 60, 4);
    if (major || i === 18) x.fillText(`${(i / 10).toFixed(1)}m`, 120, y + 12);
  }
  x.fillStyle = "#d33";
  x.fillRect(0, 1024 - (18 / 22) * 1010 - 8, 256, 5);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  g.add(box(0.45, 2.3, 0.03, mat(0xffffff, { rough: 0.8, map: t }), [0, 1.15, 0]));
  g.add(box(0.7, 0.04, 0.5, mat(0x2a2d33, { rough: 0.6 }), [0, 0.02, 0.1]));
  g.add(tube([0, 0, 0.0], [0, 0.1, 0.3], 0.02, mat(0x2a2d33), 6));
  return g;
}

function silhouette(): THREE.Group {
  const g = grp();
  const s = polyShape([
    [-0.1, 0], [-0.12, 0.45], [-0.14, 0.88], [-0.22, 0.92], [-0.38, 1.3], [-0.34, 1.34], [-0.2, 1.1], [-0.17, 1.45], [-0.06, 1.5], [-0.06, 1.55],
    [-0.1, 1.6], [-0.1, 1.72], [-0.05, 1.8], [0.05, 1.8], [0.1, 1.72], [0.1, 1.6], [0.06, 1.55], [0.06, 1.5], [0.17, 1.45], [0.2, 1.1], [0.34, 1.34],
    [0.38, 1.3], [0.22, 0.92], [0.14, 0.88], [0.12, 0.45], [0.1, 0],
  ]);
  const m = mat(0x38d9ff, { rough: 0.5, emissive: 0x38d9ff, ei: 0.5, opacity: 0.55, tint: true, side: THREE.DoubleSide });
  g.add(extrude(s, 0.03, m, 0, [0, 0, 0]));
  g.add(box(0.5, 0.01, 0.3, m, [0, 0.005, 0]));
  return g;
}

function floorMark(): THREE.Group {
  const g = grp();
  const m = mat(0xf2c230, { rough: 0.7, tint: true });
  g.add(box(0.5, 0.004, 0.05, m, [0, 0.002, 0]), box(0.05, 0.004, 0.4, m, [0, 0.002, 0.225]));
  g.add(box(0.5, 0.004, 0.05, mat(0xd33a3a, { rough: 0.7 }), [0, 0.002, -0.2]));
  return g;
}

function pathArrow(): THREE.Group {
  const g = grp();
  const s = polyShape([[-0.12, 0], [0.12, 0], [0.12, 2.0], [0.4, 2.0], [0, 2.7], [-0.4, 2.0], [-0.12, 2.0]]);
  const m = mat(0x3a8bff, { rough: 0.6, emissive: 0x2a6bd8, ei: 0.5, tint: true });
  const a = mesh(new THREE.ShapeGeometry(s), m, [0, 0.01, 1.35], [-90 * D, 0, 0]);
  a.rotation.set(-90 * D, 0, Math.PI);
  g.add(a);
  (a.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  return grp([a], [0, 0, 0], [0, 0, 0]);
}

function waypoint(): THREE.Group {
  const g = grp();
  const m = mat(0xff4a8a, { rough: 0.4, emissive: 0xff2a6a, ei: 0.6, tint: true });
  g.add(cone(0.18, 0.4, m, [0, 1.3, 0], [Math.PI, 0, 0], 16));
  g.add(sph(0.12, m, [0, 1.62, 0], undefined, 14));
  g.add(torus(0.35, 0.02, m, [0, 0.02, 0], [90 * D, 0, 0], 6, 36));
  g.add(tube([0, 0.02, 0], [0, 1.1, 0], 0.006, mat(0xffffff, { opacity: 0.5 }), 4));
  return g;
}

function ruler(len = 5): THREE.Group {
  const g = grp();
  g.add(box(len, 0.01, 0.1, mat(0xffffff, { rough: 0.5, map: rulerTexture(len) }), [0, 0.005, 0]));
  for (const x of [-len / 2, len / 2]) g.add(box(0.03, 0.12, 0.12, mat(0x111214), [x, 0.06, 0]));
  return g;
}

function chromeBalls(): THREE.Group {
  const g = grp();
  const st = mat(0x2a2d33, { rough: 0.4, metal: 0.6 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(tube([Math.sin(a) * 0.4, 0.02, Math.cos(a) * 0.4], [0, 1.1, 0], 0.012, st, 6));
  }
  g.add(cyl(0.02, 0.02, 0.3, st, [0, 1.2, 0], undefined, 8));
  g.add(sph(0.11, mat(0xffffff, { rough: 0.02, metal: 1 }), [-0.13, 1.5, 0], undefined, 36));
  g.add(sph(0.11, mat(0x777777, { rough: 0.9 }), [0.13, 1.5, 0], undefined, 36));
  g.add(box(0.5, 0.02, 0.02, st, [0, 1.36, 0]));
  return g;
}

function colorChart(): THREE.Group {
  const g = grp();
  const st = mat(0x2a2d33, { rough: 0.4, metal: 0.6 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(tube([Math.sin(a) * 0.5, 0.02, Math.cos(a) * 0.5], [0, 1.0, 0], 0.012, st, 6));
  }
  g.add(cyl(0.02, 0.02, 0.6, st, [0, 1.2, 0], undefined, 8));
  g.add(box(0.6, 0.4, 0.02, mat(0xffffff, { rough: 0.8, map: chartTexture() }), [0, 1.5, 0]));
  return g;
}

function fovVolume(): THREE.Group {
  const g = grp();
  const len = 10;
  const hh = Math.tan(20 * D) * len, hw = hh * (16 / 9);
  const c: V3[] = [[-hw, hh, -len], [hw, hh, -len], [hw, -hh, -len], [-hw, -hh, -len]];
  const pos: number[] = [];
  const tri = (a: V3, b: V3, cc: V3) => pos.push(...a, ...b, ...cc);
  const o: V3 = [0, 0, 0];
  for (let i = 0; i < 4; i++) tri(o, c[i], c[(i + 1) % 4]);
  tri(c[0], c[1], c[2]);
  tri(c[0], c[2], c[3]);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  const root = grp([], [0, 1.5, 0]);
  root.add(mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.12, side: THREE.DoubleSide, depthWrite: false })));
  const lg = new THREE.BufferGeometry();
  const lp: number[] = [];
  for (const p of c) lp.push(0, 0, 0, ...p);
  for (let i = 0; i < 4; i++) lp.push(...c[i], ...c[(i + 1) % 4]);
  lg.setAttribute("position", new THREE.Float32BufferAttribute(lp, 3));
  root.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xffb020 })));
  g.add(root);
  g.add(box(0.2, 0.15, 0.3, mat(0xffb020, { rough: 0.5 }), [0, 1.5, 0.12]));
  return g;
}

function zoneBox(): THREE.Group {
  const g = grp();
  const m = new THREE.MeshStandardMaterial({ color: 0x3aff9a, transparent: true, opacity: 0.14, depthWrite: false, roughness: 1 });
  m.userData.tint = true;
  g.add(mesh(new THREE.BoxGeometry(4, 2.5, 3), m, [0, 1.25, 0]));
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(4, 2.5, 3)), new THREE.LineBasicMaterial({ color: 0x3aff9a }));
  e.position.y = 1.25;
  g.add(e);
  return g;
}

function eyeline(): THREE.Group {
  const g = grp();
  const st = mat(0x2a2d33, { rough: 0.4, metal: 0.6 });
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    g.add(tube([Math.sin(a) * 0.35, 0.02, Math.cos(a) * 0.35], [0, 1.2, 0], 0.01, st, 6));
  }
  g.add(cyl(0.015, 0.015, 0.5, st, [0, 1.4, 0], undefined, 8));
  g.add(sph(0.06, glow(0xff3a8a, 2), [0, 1.7, 0], undefined, 16));
  g.add(torus(0.1, 0.006, mat(0xffffff, { emissive: 0xffffff, ei: 1 }), [0, 1.7, 0], undefined, 4, 24));
  g.add(torus(0.1, 0.006, mat(0xffffff, { emissive: 0xffffff, ei: 1 }), [0, 1.7, 0], [90 * D, 0, 0], 4, 24));
  return g;
}

function crashPad(): THREE.Group {
  const g = grp();
  g.add(rbox(3, 0.45, 2, 0.12, mat(0x2a5aa8, { rough: 0.8, tint: true }), [0, 0.225, 0]));
  g.add(box(2.6, 0.01, 0.04, mat(0xffffff, { rough: 0.8 }), [0, 0.455, 0]));
  return g;
}

function axisGizmo(): THREE.Group {
  const g = grp();
  const a = (c: number, dir: V3) => {
    const end: V3 = [dir[0] * 1.2, dir[1] * 1.2, dir[2] * 1.2];
    g.add(tube([0, 0, 0], end, 0.025, mat(c, { rough: 0.5, emissive: c, ei: 0.4 }), 8));
    const k = cone(0.07, 0.22, mat(c, { rough: 0.5, emissive: c, ei: 0.4 }), [dir[0] * 1.3, dir[1] * 1.3, dir[2] * 1.3]);
    k.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir));
    g.add(k);
  };
  a(0xff3a3a, [1, 0, 0]);
  a(0x3aff6a, [0, 1, 0]);
  a(0x3a8aff, [0, 0, 1]);
  g.add(sph(0.05, mat(0xffffff), [0, 0, 0], undefined, 10));
  return g;
}

function line180(): THREE.Group {
  const g = grp();
  const m = mat(0xffd02a, { rough: 0.6, emissive: 0xffa000, ei: 0.5, tint: true });
  for (let i = 0; i < 12; i++) g.add(box(0.1, 0.008, 0.55, m, [0, 0.005, -5.5 + i * 0.95]));
  for (const s of [-1, 1]) {
    const a = cone(0.35, 0.7, m, [0, 0.01, s * 6.2], [s * 90 * D, 0, 0], 3);
    a.rotation.set(s * 90 * D, 0, 0);
    g.add(a);
  }
  return g;
}

function gridPlate(): THREE.Group {
  const g = grp();
  const t = repeat(checkerTex("#e6e6e6", "#4a4d55", 2), 2, 2);
  g.add(box(4, 0.02, 4, mat(0xffffff, { rough: 0.9, map: t }), [0, 0.01, 0]));
  return g;
}

function sunMarker(): THREE.Group {
  const g = grp();
  const m = glow(0xffd24a, 2.5);
  g.add(sph(0.35, m, [0, 3, 0], undefined, 20));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.add(tube([Math.cos(a) * 0.5, 3 + Math.sin(a) * 0.5, 0], [Math.cos(a) * 0.8, 3 + Math.sin(a) * 0.8, 0], 0.02, m, 4));
  }
  g.add(tube([0, 0, 0], [0, 2.6, 0], 0.006, mat(0xffd24a, { opacity: 0.5 }), 4));
  g.add(disc(0.3, mat(0xffd24a, { opacity: 0.4, side: THREE.DoubleSide }), [0, 0.01, 0], [-90 * D, 0, 0], 24));
  return g;
}

export const markerAssets: AssetDef[] = [
  def("markers", "mk-scale", "Scale Silhouette · 1.8 m", "Translucent human silhouette for checking scale at a glance.", silhouette, ["scale", "reference"]),
  def("markers", "mk-height", "Height Chart", "2.3 m board with 10 cm graduations and a 1.8 m reference line.", heightChart, ["scale", "reference", "measure"]),
  def("markers", "mk-ruler", "Ruler · 5 m", "Yellow measuring tape lying on the floor with metre labels.", () => ruler(5), ["scale", "measure"]),
  def("markers", "mk-spike", "Spike Marks", "Actor T-mark in tape colours. Tintable.", floorMark, ["blocking", "floor"]),
  def("markers", "mk-arrow", "Movement Arrow", "3 m ground arrow showing direction of travel.", pathArrow, ["blocking", "path"]),
  def("markers", "mk-waypoint", "Waypoint Pin", "Pin marker for key positions and camera targets.", waypoint, ["blocking", "path"]),
  def("markers", "mk-180", "180° Action Line", "Dashed axis line with arrowheads — keep cameras on one side.", line180, ["continuity", "coverage"]),
  def("markers", "mk-eyeline", "Eyeline Target", "Ball on a stand marking where actors should look.", eyeline, ["blocking", "performance"]),
  def("markers", "mk-chrome", "Chrome + Grey Ball", "VFX lighting reference: mirror sphere and 18% grey sphere on a stand.", chromeBalls, ["vfx", "reference", "lighting"]),
  def("markers", "mk-chart", "Colour Chart", "24-patch colour checker on a tripod stand.", colorChart, ["vfx", "reference", "colour"]),
  def("markers", "mk-fov", "Field-of-View Cone", "10 m translucent frustum (40° vertical) to plan coverage.", fovVolume, ["camera", "coverage"]),
  def("markers", "mk-zone", "Zone Volume", "Translucent 4×2.5×3 m box to define action zones. Tintable.", zoneBox, ["blocking", "volume"]),
  def("markers", "mk-pad", "Stunt Crash Pad", "3 × 2 m impact mat for falls and jumps.", crashPad, ["stunt", "safety"]),
  def("markers", "mk-grid", "Calibration Plate", "4 × 4 m checker plate with 1 m squares.", gridPlate, ["scale", "reference"]),
  def("markers", "mk-axes", "Axis Gizmo", "RGB XYZ axes marker (X red · Y green · Z blue).", axisGizmo, ["reference", "orientation"]),
  def("markers", "mk-sun", "Sun Direction Marker", "Floating sun icon for noting key-light direction in the plan.", sunMarker, ["lighting", "reference"]),
];

void plane;
