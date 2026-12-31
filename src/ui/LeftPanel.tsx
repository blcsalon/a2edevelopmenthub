import { retainModelResources } from "../assets/shared";
import { Suspense, useLayoutEffect, useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { Diamond, Eye, EyeOff, Lock, Plus, Search, Star, Trash2, Unlock } from "lucide-react";
import { CATALOG, CATEGORIES, getAsset } from "../assets/meta";
import { MODEL_COMPONENTS } from "../assets/registry";
import { PreviewContext } from "../assets/prims";
import { createObject } from "../scene/factory";
import { ALL_TEMPLATES, PACK_INFO } from "../scene/packs";
import { computeBounds } from "../scene/bounds";
import { useStore } from "../store";
import { cn } from "../utils/cn";
import { Btn, inputCls } from "./kit";
import type { AssetDef, Category } from "../types";

/* ------------------------------ 3D preview ------------------------------- */
function PreviewModel({ asset }: { asset: AssetDef }) {
  const obj = useMemo(() => createObject(asset.id)!, [asset.id]);
  const outer = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Group>(null);
  const frames = useRef(0);
  const box = useMemo(() => new THREE.Box3(), []);
  useEffect(() => {
    frames.current = 0;
  }, [asset.id]);
  const Comp = MODEL_COMPONENTS[asset.model];
  useLayoutEffect(() => {
    if (inner.current && asset.model !== "proc") return retainModelResources(inner.current);
  }, [asset]);
  useFrame(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i || frames.current > 8) return;
    frames.current++;
    o.scale.setScalar(1);
    o.position.set(0, 0, 0);
    computeBounds(i, box);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const m = Math.max(size.x, size.y, size.z, 0.01);
    const sc = Math.min(4, 2.6 / m);
    o.scale.setScalar(sc);
    o.position.set(-c.x * sc, -c.y * sc, -c.z * sc);
  });
  if (!Comp) return null;
  return (
    <group ref={outer}>
      <group ref={inner} position={[0, obj.position[1], 0]}>
        <Comp o={obj} preview />
      </group>
    </group>
  );
}

function AssetPreview({ asset }: { asset: AssetDef }) {
  return (
    <div className="relative h-[168px] shrink-0 overflow-hidden border-b border-[#1d232d] bg-[radial-gradient(ellipse_at_50%_30%,#232b3a,#0d1016_75%)]">
      <Canvas dpr={[1, 1.5]} camera={{ position: [3.6, 2.4, 4.2], fov: 32 }} gl={{ antialias: true }} shadows={false}>
        <Suspense fallback={null}>
          <PreviewContext.Provider value={true}>
            <hemisphereLight args={["#bcd0ff", "#2a2420", 1.1]} />
            <directionalLight position={[4, 6, 5]} intensity={2.6} />
            <directionalLight position={[-5, 2, -4]} intensity={1.2} color="#7fa6ff" />
            <PreviewModel asset={asset} />
          </PreviewContext.Provider>
        </Suspense>
        <OrbitControls autoRotate autoRotateSpeed={3} enableZoom={false} enablePan={false} />
      </Canvas>
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between bg-gradient-to-t from-black/70 to-transparent p-2.5">
        <div>
          <div className="text-[13px] font-semibold text-zinc-100">
            {asset.icon} {asset.name}
          </div>
          <div className="line-clamp-1 text-[10px] text-zinc-400">{asset.desc ?? `${asset.category} · ${asset.model}`}</div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------------- asset library ----------------------------- */
function AssetLibrary() {
  const addObject = useStore((s) => s.addObject);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<Category | "All">("All");
  const [sel, setSel] = useState<AssetDef>(CATALOG[1]);
  const [hover, setHover] = useState<AssetDef | null>(null);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return CATALOG.filter((a) => (cat === "All" || a.category === cat) && (!t || a.name.toLowerCase().includes(t) || a.category.toLowerCase().includes(t) || a.tags?.some((x) => x.includes(t))));
  }, [q, cat]);
  const shown = hover ?? sel;
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <AssetPreview asset={shown} />
      <div className="space-y-2 border-b border-[#1d232d] p-2.5">
        <div className="relative">
          <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-zinc-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${CATALOG.length} assets…`} className={cn(inputCls, "pl-7")} />
        </div>
        <div className="flex flex-wrap gap-1">
          <Chip active={cat === "All"} onClick={() => setCat("All")}>
            All
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c.id} active={cat === c.id} onClick={() => setCat(c.id)}>
              <span className="mr-1">{c.icon}</span>
              {c.id}
            </Chip>
          ))}
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-2.5" onMouseLeave={() => setHover(null)}>
        <div className="grid grid-cols-2 gap-1.5">
          {list.map((a) => (
            <button
              key={a.id}
              onMouseEnter={() => setHover(a)}
              onClick={() => {
                setSel(a);
                addObject(a.id);
              }}
              className={cn(
                "group relative flex flex-col items-start gap-1 rounded-lg border p-2 text-left transition-all",
                sel.id === a.id ? "border-amber-400/60 bg-amber-400/10" : "border-[#222936] bg-[#12161d] hover:border-[#3a4559] hover:bg-[#171c26]"
              )}
            >
              <span className="text-xl leading-none">{a.icon}</span>
              <span className="line-clamp-2 text-[11px] font-medium leading-tight text-zinc-300">{a.name}</span>
              <span className="text-[9px] uppercase tracking-wider text-zinc-600">{a.category}</span>
              <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded bg-amber-400 text-black opacity-0 transition-opacity group-hover:opacity-100">
                <Plus size={11} strokeWidth={3} />
              </span>
            </button>
          ))}
        </div>
        {list.length === 0 && <div className="py-10 text-center text-xs text-zinc-600">No assets match “{q}”.</div>}
      </div>
    </div>
  );
}

function Chip({ children, active, onClick }: { children: React.ReactNode; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} className={cn("rounded-full border px-2 py-0.5 text-[10px] font-medium transition-colors", active ? "border-amber-400 bg-amber-400 text-black" : "border-[#252c39] text-zinc-400 hover:border-zinc-500 hover:text-zinc-200")}>
      {children}
    </button>
  );
}

/* -------------------------------- outliner ------------------------------- */
function Outliner() {
  const objects = useStore((s) => s.objects);
  const selectedId = useStore((s) => s.selectedId);
  const activeCam = useStore((s) => s.activeCameraId);
  const { select, updateObject, removeObject, setActiveCamera } = useStore.getState();
  const [editing, setEditing] = useState<string | null>(null);
  const groups = useMemo(() => {
    const g: Record<string, typeof objects> = {};
    for (const o of objects) {
      const c = getAsset(o.assetId)?.category ?? "Props";
      (g[c] ??= []).push(o);
    }
    return CATEGORIES.map((c) => [c, g[c.id] ?? []] as const).filter(([, l]) => l.length);
  }, [objects]);
  return (
    <div className="min-h-0 flex-1 overflow-y-auto py-1">
      {objects.length === 0 && <div className="px-4 py-10 text-center text-xs text-zinc-600">The scene is empty.<br />Add assets from the library or load a template.</div>}
      {groups.map(([c, list]) => (
        <div key={c.id}>
          <div className="sticky top-0 z-10 flex items-center gap-1.5 bg-[#11141a]/95 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-500 backdrop-blur">
            <span>{c.icon}</span>
            {c.id}
            <span className="ml-auto rounded bg-[#1b212b] px-1.5 text-zinc-500">{list.length}</span>
          </div>
          {list.map((o) => (
            <div
              key={o.id}
              onClick={() => select(o.id)}
              className={cn("group flex cursor-pointer items-center gap-1.5 px-3 py-1 text-xs", selectedId === o.id ? "bg-amber-400/15 text-amber-100" : "text-zinc-400 hover:bg-[#171c25]", !o.visible && "opacity-45")}
            >
              <span className="w-4 text-center text-[13px]">{getAsset(o.assetId)?.icon ?? "▫️"}</span>
              {editing === o.id ? (
                <input
                  autoFocus
                  defaultValue={o.name}
                  onClick={(e) => e.stopPropagation()}
                  onBlur={(e) => {
                    updateObject(o.id, { name: e.target.value || o.name });
                    setEditing(null);
                  }}
                  onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
                  className="min-w-0 flex-1 rounded bg-[#0b0e13] px-1 text-xs text-zinc-100 outline-none ring-1 ring-amber-400/60"
                />
              ) : (
                <span className="min-w-0 flex-1 truncate" onDoubleClick={() => setEditing(o.id)}>
                  {o.name}
                </span>
              )}
              {o.keys.length > 0 && <Diamond size={10} className="shrink-0 fill-amber-400 text-amber-400" />}
              {o.model === "cinecam" && (
                <button
                  title="Set as active camera"
                  onClick={(e) => {
                    e.stopPropagation();
                    setActiveCamera(o.id);
                  }}
                >
                  <Star size={12} className={cn(activeCam === o.id ? "fill-cyan-400 text-cyan-400" : "text-zinc-600 hover:text-cyan-300")} />
                </button>
              )}
              <button
                title="Visibility"
                className="text-zinc-500 opacity-0 hover:text-zinc-100 group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  updateObject(o.id, { visible: !o.visible });
                }}
              >
                {o.visible ? <Eye size={12} /> : <EyeOff size={12} />}
              </button>
              <button
                title="Lock"
                className={cn("hover:text-zinc-100 group-hover:opacity-100", o.locked ? "text-amber-400" : "text-zinc-500 opacity-0")}
                onClick={(e) => {
                  e.stopPropagation();
                  updateObject(o.id, { locked: !o.locked });
                }}
              >
                {o.locked ? <Lock size={12} /> : <Unlock size={12} />}
              </button>
              <button
                title="Delete"
                className="text-zinc-600 opacity-0 hover:text-red-400 group-hover:opacity-100"
                onClick={(e) => {
                  e.stopPropagation();
                  removeObject(o.id);
                }}
              >
                <Trash2 size={12} />
              </button>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/* -------------------------------- scenes -------------------------------- */
function Scenes() {
  const pending = useRef(0);
  const [loading, setLoading] = useState("");
  useEffect(() => () => cancelAnimationFrame(pending.current), []);
  const loadTemplate = (id: string, label: string) => {
    cancelAnimationFrame(pending.current);
    setLoading(label);
    // Give the browser a paint before synchronous model construction. The
    // newest request wins if multiple template buttons are clicked together.
    const token = useStore.getState().frameToken;
    pending.current = requestAnimationFrame(() => {
      pending.current = requestAnimationFrame(() => {
        if (token === useStore.getState().frameToken) useStore.getState().loadTemplate(id);
        pending.current = requestAnimationFrame(() => setLoading(""));
      });
    });
  };
  const newScene = useStore((s) => s.newScene);
  const name = useStore((s) => s.settings.name);
  return (
    <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
      <div className="rounded-lg border border-[#222936] bg-[#12161d] p-3 text-[11px] leading-relaxed text-zinc-400">
        <span className="font-semibold text-zinc-200">Current:</span> {name}
        <br />
        Your work is auto-saved in this browser. Load a template to see keyframed cameras, lighting and a full shot list.
      </div>
      {loading && <div role="status" className="sticky top-0 z-20 rounded bg-amber-400 p-3 text-xs font-semibold text-black">Loading {loading}?</div>}
      {ALL_TEMPLATES.map((t) => (
        <div key={t.id} className="group rounded-lg border border-[#222936] bg-[#12161d] p-3 transition-colors hover:border-amber-400/40">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#1b2230] text-xl">{t.icon}</div>
            <div className="min-w-0 flex-1">
              <div className="text-[13px] font-semibold text-zinc-100">{t.name}</div>
              {t.pack && <div className="text-[10px] text-amber-300">{PACK_INFO.name}</div>}
              <div className="mt-0.5 text-[11px] leading-snug text-zinc-500">{t.desc}</div>
              <div className="mt-1.5 flex flex-wrap gap-1">
                {t.tags.map((x) => (
                  <span key={x} className="rounded bg-[#1b212b] px-1.5 py-px text-[9px] uppercase tracking-wider text-zinc-500">
                    {x}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <Btn variant="primary" className="mt-2.5 w-full" onClick={() => loadTemplate(t.id, t.name)}>
            Load scene
          </Btn>
        </div>
      ))}
      <Btn className="w-full" onClick={() => confirm("Clear the whole scene?") && newScene()}>
        <Trash2 size={13} /> New empty scene
      </Btn>
    </div>
  );
}

/* --------------------------------- panel --------------------------------- */
export default function LeftPanel() {
  const tab = useStore((s) => s.leftTab);
  const set = useStore((s) => s.set);
  const count = useStore((s) => s.objects.length);
  const tabs = [
    { id: "assets", label: "Assets" },
    { id: "outliner", label: `Outliner · ${count}` },
    { id: "scenes", label: "Scenes" },
  ] as const;
  return (
    <aside className="flex w-[300px] shrink-0 flex-col border-r border-[#1d232d] bg-[#11141a]">
      <div className="flex shrink-0 border-b border-[#1d232d]">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => set({ leftTab: t.id })}
            className={cn("flex-1 border-b-2 px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider transition-colors", tab === t.id ? "border-amber-400 text-amber-300" : "border-transparent text-zinc-500 hover:text-zinc-300")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "assets" && <AssetLibrary />}
      {tab === "outliner" && <Outliner />}
      {tab === "scenes" && <Scenes />}
    </aside>
  );
}
