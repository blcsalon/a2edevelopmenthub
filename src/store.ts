import type { Quality } from "./scene/quality";
import { create } from "zustand";
import * as THREE from "three";
import type {
  GizmoMode,
  Interp,
  Keyframe,
  SceneObj,
  SceneSettings,
  Shot,
  ViewMode,
  Vec3,
} from "./types";
import { makeSampled, sampleObject, sortKeys } from "./anim";
import { clamp, uid } from "./utils/math";
import { createObject } from "./scene/factory";
import { MODEL_META, getAsset } from "./assets/meta";
import { ALL_TEMPLATES as TEMPLATES } from "./scene/packs";

export const spawn = { x: 0, z: 0 };

export const DEFAULT_SETTINGS: SceneSettings = {
  name: "Untitled Production",
  floor: "studio",
  sky: false,
  sunAz: 140,
  sunEl: 45,
  sunIntensity: 2.2,
  ambient: 0.35,
  exposure: 1,
  fog: false,
  fogDensity: 0.02,
  fogColor: "#8895a8",
  shadows: true,
  grid: true,
  bg: "#14171d",
};

interface Snapshot {
  templateId?: string;
  objects: SceneObj[];
  settings: SceneSettings;
  shots: Shot[];
  activeCameraId: string | null;
  duration: number;
}

export interface Guides {
  thirds: boolean;
  center: boolean;
  safe: boolean;
  mask: boolean;
  info: boolean;
  overscan: boolean;
}

export interface Store {
  objects: SceneObj[];
  selectedId: string | null;
  settings: SceneSettings;
  shots: Shot[];
  activeCameraId: string | null;

  quality: Quality;
  view: ViewMode;
  gizmo: GizmoMode;
  snap: { on: boolean; move: number; rot: number; scl: number };
  showHelpers: boolean;
  pip: boolean;
  guides: Guides;
  leftTab: "assets" | "outliner" | "scenes";
  rightTab: "inspector" | "scene" | "shots";
  leftOpen: boolean;
  rightOpen: boolean;
  timelineOpen: boolean;
  dragging: boolean;
  toastMsg: string | null;
  frameToken: number;
  templateId?: string;

  time: number;
  duration: number;
  fps: number;
  playing: boolean;
  recording: boolean;
  loop: boolean;
  autoCut: boolean;

  past: Snapshot[];
  future: Snapshot[];

  // actions
  toast: (m: string) => void;
  snapshot: (key?: string) => void;
  undo: () => void;
  redo: () => void;

  addObject: (assetId: string, overrides?: Partial<SceneObj>) => string | null;
  removeObject: (id: string) => void;
  duplicateObject: (id: string) => void;
  select: (id: string | null) => void;
  updateObject: (id: string, patch: Partial<SceneObj>, coalesce?: string) => void;
  setTransform: (id: string, patch: { position?: Vec3; rotation?: Vec3; scale?: Vec3 }) => void;
  setParam: (id: string, key: string, value: number | string | boolean) => void;
  setActiveCamera: (id: string | null) => void;

  addKey: (id: string) => void;
  deleteKey: (id: string, keyId: string) => void;
  moveKey: (id: string, keyId: string, t: number) => void;
  setKeyInterp: (id: string, keyId: string, interp: Interp) => void;
  clearKeys: (id: string) => void;

  addShot: (p?: Partial<Shot>) => string;
  cacheThumbnail: (shot: Shot, url: string) => void;
  updateShot: (id: string, patch: Partial<Shot>) => void;
  removeShot: (id: string) => void;
  moveShot: (id: string, dir: -1 | 1) => void;

  setSettings: (patch: Partial<SceneSettings>) => void;
  setView: (v: ViewMode) => void;
  set: (patch: Partial<Store>) => void;
  setTime: (t: number) => void;
  setDuration: (d: number) => void;
  loadTemplate: (id: string) => void;
  loadScene: (data: any) => void;
  newScene: () => void;
  serialize: () => any;
}

let lastKey = "";
let lastTime = 0;

function eulerOf(q: THREE.Quaternion): Vec3 {
  const e = new THREE.Euler().setFromQuaternion(q, "XYZ");
  return [e.x, e.y, e.z];
}

const _s = makeSampled();

export function animatableKeys(model: string): string[] {
  const m = MODEL_META[model];
  if (!m) return [];
  return m.params.filter((p) => p.type === "number" && p.animatable).map((p) => p.key);
}

function makeKeyAt(o: SceneObj, t: number): Keyframe {
  sampleObject(o, t, _s);
  const p: Record<string, number> = {};
  for (const k of animatableKeys(o.model)) {
    p[k] = _s.params[k] ?? (o.params[k] as number);
  }
  return {
    id: uid("k"),
    t,
    pos: [_s.position.x, _s.position.y, _s.position.z],
    rot: eulerOf(_s.quaternion),
    scl: [_s.scale.x, _s.scale.y, _s.scale.z],
    p,
    interp: "ease",
  };
}

function upsertKey(
  o: SceneObj,
  t: number,
  patch: { position?: Vec3; rotation?: Vec3; scale?: Vec3 },
  pPatch?: Record<string, number>
): Keyframe[] {
  const existing = o.keys.find((k) => Math.abs(k.t - t) < 0.02);
  if (existing) {
    return o.keys.map((k) =>
      k === existing
        ? {
            ...k,
            pos: patch.position ?? k.pos,
            rot: patch.rotation ?? k.rot,
            scl: patch.scale ?? k.scl,
            p: pPatch ? { ...k.p, ...pPatch } : k.p,
          }
        : k
    );
  }
  const nk = makeKeyAt(o, t);
  if (patch.position) nk.pos = patch.position;
  if (patch.rotation) nk.rot = patch.rotation;
  if (patch.scale) nk.scl = patch.scale;
  if (pPatch) nk.p = { ...nk.p, ...pPatch };
  return sortKeys([...o.keys, nk]);
}

const STORAGE_KEY = "previz-studio-v2";

function loadSaved(): any | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || !Array.isArray(d.objects)) return null;
    return d;
  } catch {
    return null;
  }
}

function initial() {
  const saved = loadSaved();
  if (saved) return saved;
  return TEMPLATES.find((t) => t.id === "street")!.build();
}

const init = initial();

export const useStore = create<Store>((set, get) => ({
  objects: init.objects,
  selectedId: null,
  settings: { ...DEFAULT_SETTINGS, ...init.settings },
  shots: init.shots ?? [],
  activeCameraId: init.activeCameraId ?? null,

  quality: "Auto",
  view: "persp",
  gizmo: "translate",
  snap: { on: false, move: 0.25, rot: 15, scl: 0.1 },
  showHelpers: true,
  pip: true,
  guides: { thirds: true, center: false, safe: false, mask: true, info: true, overscan: true },
  leftTab: "assets",
  rightTab: "inspector",
  leftOpen: typeof window !== "undefined" ? window.innerWidth > 1000 : true,
  rightOpen: typeof window !== "undefined" ? window.innerWidth > 1000 : true,
  timelineOpen: true,
  dragging: false,
  toastMsg: null,
  frameToken: 0,
  templateId: init.templateId,

  time: 0,
  duration: init.duration ?? 12,
  fps: 24,
  playing: false,
  recording: false,
  loop: true,
  autoCut: false,

  past: [],
  future: [],

  toast: (m) => {
    set({ toastMsg: m });
    window.clearTimeout((useStore as any)._tt);
    (useStore as any)._tt = window.setTimeout(() => set({ toastMsg: null }), 2200);
  },

  snapshot: (key) => {
    const now = performance.now();
    if (key && key === lastKey && now - lastTime < 900) {
      lastTime = now;
      return;
    }
    lastKey = key ?? "";
    lastTime = now;
    const s = get();
    const snap: Snapshot = {
      templateId: s.templateId,
      objects: s.objects,
      settings: s.settings,
      shots: s.shots,
      activeCameraId: s.activeCameraId,
      duration: s.duration,
    };
    set({ past: [...s.past.slice(-60), snap], future: [] });
  },

  undo: () => {
    const s = get();
    const prev = s.past[s.past.length - 1];
    if (!prev) return;
    lastKey = "";
    const cur: Snapshot = {
      templateId: s.templateId,
      objects: s.objects,
      settings: s.settings,
      shots: s.shots,
      activeCameraId: s.activeCameraId,
      duration: s.duration,
    };
    set({
      ...prev,
      time: Math.min(s.time, prev.duration),
      frameToken: s.frameToken + Number(prev.templateId !== s.templateId),
      past: s.past.slice(0, -1),
      future: [cur, ...s.future],
      selectedId: prev.objects.some((o) => o.id === s.selectedId) ? s.selectedId : null,
    });
  },
  redo: () => {
    const s = get();
    const next = s.future[0];
    if (!next) return;
    lastKey = "";
    const cur: Snapshot = {
      templateId: s.templateId,
      objects: s.objects,
      settings: s.settings,
      shots: s.shots,
      activeCameraId: s.activeCameraId,
      duration: s.duration,
    };
    set({
      ...next,
      time: Math.min(s.time, next.duration),
      frameToken: s.frameToken + Number(next.templateId !== s.templateId),
      past: [...s.past, cur],
      future: s.future.slice(1),
      selectedId: next.objects.some((o) => o.id === s.selectedId) ? s.selectedId : null,
    });
  },

  addObject: (assetId, overrides) => {
    const def = getAsset(assetId);
    if (!def) return null;
    get().snapshot();
    const o = createObject(assetId, overrides);
    if (!o) return null;
    if (!overrides?.position) {
      const jitter = () => (Math.random() - 0.5) * 0.6;
      o.position = [spawn.x + jitter(), def.y ?? 0, spawn.z + jitter()];
    }
    const isCam = o.model === "cinecam";
    set((s) => ({
      objects: [...s.objects, o],
      selectedId: o.id,
      activeCameraId: isCam && !s.activeCameraId ? o.id : s.activeCameraId,
      rightTab: "inspector",
    }));
    get().toast(`Added ${o.name}`);
    return o.id;
  },

  removeObject: (id) => {
    get().snapshot();
    set((s) => ({
      objects: s.objects.filter((o) => o.id !== id),
      selectedId: s.selectedId === id ? null : s.selectedId,
      activeCameraId:
        s.activeCameraId === id
          ? s.objects.find((o) => o.model === "cinecam" && o.id !== id)?.id ?? null
          : s.activeCameraId,
      shots: s.shots.map((sh) => (sh.cameraId === id ? { ...sh, cameraId: null } : sh)),
    }));
  },

  duplicateObject: (id) => {
    const src = get().objects.find((o) => o.id === id);
    if (!src) return;
    get().snapshot();
    const copy: SceneObj = JSON.parse(JSON.stringify(src));
    copy.id = uid();
    copy.name = src.name.replace(/ \d+$/, "") + " " + (Math.floor(Math.random() * 90) + 10);
    copy.position = [src.position[0] + 0.6, src.position[1], src.position[2] + 0.6];
    copy.keys = copy.keys.map((k) => ({
      ...k,
      id: uid("k"),
      pos: [k.pos[0] + 0.6, k.pos[1], k.pos[2] + 0.6] as Vec3,
    }));
    set((s) => ({ objects: [...s.objects, copy], selectedId: copy.id }));
  },

  select: (id) => set({ selectedId: id }),

  updateObject: (id, patch, coalesce) => {
    get().snapshot(coalesce ?? "upd" + id);
    set((s) => ({ objects: s.objects.map((o) => (o.id === id ? { ...o, ...patch } : o)) }));
  },

  setTransform: (id, patch) => {
    get().snapshot("tf" + id + Object.keys(patch).join(","));
    set((s) => ({
      objects: s.objects.map((o) => {
        if (o.id !== id) return o;
        if (o.keys.length === 0) return { ...o, ...patch };
        return { ...o, keys: upsertKey(o, s.time, patch) };
      }),
    }));
  },

  setParam: (id, key, value) => {
    get().snapshot("pm" + id + key);
    set((s) => ({
      objects: s.objects.map((o) => {
        if (o.id !== id) return o;
        const next = { ...o, params: { ...o.params, [key]: value } };
        if (o.keys.length > 0 && typeof value === "number" && animatableKeys(o.model).includes(key)) {
          next.keys = upsertKey(o, s.time, {}, { [key]: value });
        }
        return next;
      }),
    }));
  },

  setActiveCamera: (id) => {
    if (get().activeCameraId === id) return;
    get().snapshot();
    set({ activeCameraId: id });
  },

  addKey: (id) => {
    get().snapshot();
    set((s) => ({
      objects: s.objects.map((o) => {
        if (o.id !== id) return o;
        const existing = o.keys.find((k) => Math.abs(k.t - s.time) < 0.02);
        if (existing) return o;
        return { ...o, keys: sortKeys([...o.keys, makeKeyAt(o, s.time)]) };
      }),
    }));
  },

  deleteKey: (id, keyId) => {
    get().snapshot();
    set((s) => ({
      objects: s.objects.map((o) => {
        if (o.id !== id) return o;
        const keys = o.keys.filter((k) => k.id !== keyId);
        if (keys.length === 0 && o.keys.length > 0) {
          // bake current pose
          sampleObject(o, s.time, _s);
          return {
            ...o,
            keys,
            position: [_s.position.x, _s.position.y, _s.position.z] as Vec3,
            rotation: eulerOf(_s.quaternion),
            scale: [_s.scale.x, _s.scale.y, _s.scale.z] as Vec3,
          };
        }
        return { ...o, keys };
      }),
    }));
  },

  moveKey: (id, keyId, t) => {
    get().snapshot("mk" + keyId);
    set((s) => ({
      objects: s.objects.map((o) =>
        o.id !== id
          ? o
          : { ...o, keys: sortKeys(o.keys.map((k) => (k.id === keyId ? { ...k, t: clamp(t, 0, s.duration) } : k))) }
      ),
    }));
  },

  setKeyInterp: (id, keyId, interp) => {
    get().snapshot();
    set((s) => ({
      objects: s.objects.map((o) =>
        o.id !== id ? o : { ...o, keys: o.keys.map((k) => (k.id === keyId ? { ...k, interp } : k)) }
      ),
    }));
  },

  clearKeys: (id) => {
    get().snapshot();
    set((s) => ({
      objects: s.objects.map((o) => {
        if (o.id !== id) return o;
        sampleObject(o, s.time, _s);
        return {
          ...o,
          keys: [],
          position: [_s.position.x, _s.position.y, _s.position.z] as Vec3,
          rotation: eulerOf(_s.quaternion),
          scale: [_s.scale.x, _s.scale.y, _s.scale.z] as Vec3,
        };
      }),
    }));
  },

  addShot: (p) => {
    get().snapshot();
    const s = get();
    const id = uid("s");
    const n = s.shots.length + 1;
    const lastEnd = s.shots.length ? Math.max(...s.shots.map((x) => x.end)) : 0;
    const start = p?.start ?? Math.min(s.duration - 1, lastEnd);
    const shot: Shot = {
      id,
      name: `Shot ${String(n).padStart(2, "0")}`,
      cameraId: s.activeCameraId,
      start,
      end: Math.min(s.duration, start + 4),
      size: "MS",
      move: "Static",
      notes: "",
      ...p,
    };
    set({ shots: [...s.shots, shot] });
    return id;
  },
  // Derived images must never create a user edit or invalidate redo. Identity
  // also rejects a capture completed after the shot was replaced or edited.
  cacheThumbnail: (shot, url) => {
    if (!get().shots.includes(shot)) return;
    set((s) => ({ shots: s.shots.map(x => x === shot ? { ...x, thumb: url } : x) }));
  },
  updateShot: (id, patch) => {
    get().snapshot("sh" + id);
    set((s) => ({ shots: s.shots.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  },
  removeShot: (id) => {
    get().snapshot();
    set((s) => ({ shots: s.shots.filter((x) => x.id !== id) }));
  },
  moveShot: (id, dir) => {
    get().snapshot();
    set((s) => {
      const i = s.shots.findIndex((x) => x.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= s.shots.length) return {};
      const arr = [...s.shots];
      [arr[i], arr[j]] = [arr[j], arr[i]];
      return { shots: arr };
    });
  },

  setSettings: (patch) => {
    get().snapshot("settings");
    set((s) => ({ settings: { ...s.settings, ...patch } }));
  },
  setView: (v) => set({ view: v }),
  set: (patch) => set(patch),
  setTime: (t) => set((s) => ({ time: clamp(t, 0, s.duration) })),
  setDuration: (d) => {
    get().snapshot("dur");
    set((s) => ({ duration: clamp(d, 1, 600), time: Math.min(s.time, d) }));
  },

  loadTemplate: (id) => {
    const t = TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    get().snapshot();
    const d = t.build();
    set({
      objects: d.objects,
      templateId: t.id,
      settings: { ...DEFAULT_SETTINGS, ...d.settings },
      shots: d.shots ?? [],
      activeCameraId: d.shots?.find(shot => shot.start <= 0 && shot.end > 0 && shot.cameraId)?.cameraId ?? d.activeCameraId ?? null,
      duration: d.duration ?? 12,
      selectedId: null,
      time: 0,
      playing: false,
      frameToken: get().frameToken + 1,
    });
    get().toast(`Loaded “${t.name}”`);
  },

  loadScene: (data) => {
    if (!data || !Array.isArray(data.objects)) {
      get().toast("Invalid scene file");
      return;
    }
    get().snapshot();
    set({
      objects: data.objects,
      templateId: data.templateId,
      settings: { ...DEFAULT_SETTINGS, ...data.settings },
      shots: data.shots ?? [],
      activeCameraId: data.activeCameraId ?? null,
      duration: data.duration ?? 12,
      selectedId: null,
      time: 0,
      playing: false,
      frameToken: get().frameToken + 1,
    });
    get().toast("Scene imported");
  },

  newScene: () => {
    get().snapshot();
    set({
      objects: [],
      frameToken: get().frameToken + 1,
      templateId: undefined,
      settings: { ...DEFAULT_SETTINGS },
      shots: [],
      activeCameraId: null,
      selectedId: null,
      time: 0,
      playing: false,
      duration: 12,
    });
  },

  serialize: () => {
    const s = get();
    return {
      app: "previz-studio",
      version: 2,
      templateId: s.templateId,
      objects: s.objects,
      settings: s.settings,
      shots: s.shots,
      activeCameraId: s.activeCameraId,
      duration: s.duration,
    };
  },
}));

// persistence (debounced)
let saveTimer: number | undefined;
useStore.subscribe((s, prev) => {
  if (
    s.objects === prev.objects &&
    s.settings === prev.settings &&
    s.shots === prev.shots &&
    s.activeCameraId === prev.activeCameraId &&
    s.duration === prev.duration
  )
    return;
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(useStore.getState().serialize()));
    } catch {
      /* quota */
    }
  }, 600);
});

export function getObject(id: string | null | undefined) {
  if (!id) return undefined;
  return useStore.getState().objects.find((o) => o.id === id);
}
