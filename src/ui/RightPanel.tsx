import { useState } from "react";
import * as THREE from "three";
import { ArrowDown, ArrowUp, Camera, ClipboardList, Copy, Crosshair, Diamond, Download, Eye, EyeOff, Focus, ImagePlus, Lock, Play, RefreshCw, Trash2, Unlock, Video } from "lucide-react";
import { useStore } from "../store";
import { MODEL_META, getAsset } from "../assets/meta";
import { makeSampled, sampleObject } from "../anim";
import { computeBounds } from "../scene/bounds";
import { lookRot } from "../scene/templates";
import { objectRegistry, renderApi, viewApi } from "../scene/live";
import { SENSORS, deg, fmtTC, kelvinToColor, rad } from "../utils/math";
import { Btn, ColorField, IconBtn, NumField, Row, Section, Select, Slider, Toggle, inputCls } from "./kit";
import { cn } from "../utils/cn";
import type { FloorKind, Interp, ParamDef, SceneObj, ShotMove, ShotSize, Vec3 } from "../types";

const _s = makeSampled();
const _eu = new THREE.Euler();

/* ------------------------------- inspector ------------------------------- */
function CameraInfo({ o, params }: { o: SceneObj; params: Record<string, any> }) {
  const f = params.focal as number;
  const sw = SENSORS[params.sensor as string]?.w ?? 24.89;
  const hfov = deg(2 * Math.atan(sw / (2 * f)));
  const asp = { "2.39": 2.39, "2.0": 2, "1.85": 1.85, "1.78": 16 / 9, "1.33": 4 / 3, "1.0": 1, "0.56": 9 / 16 }[params.aspect as string] ?? 2.39;
  const vfov = deg(2 * Math.atan(sw / asp / (2 * f)));
  const N = params.tstop as number;
  const c = sw / 1500;
  const s = (params.focus as number) * 1000;
  const Hd = (f * f) / (N * c) + f;
  const near = (s * (Hd - f)) / (Hd + s - 2 * f);
  const far = s < Hd ? (s * (Hd - f)) / (Hd - s) : Infinity;
  const eq = f * (36 / sw);
  return (
    <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-[#222936] bg-[#0d1117] p-2 text-[10px] text-zinc-500">
      <Stat k="H-FOV" v={`${hfov.toFixed(1)}°`} />
      <Stat k="V-FOV" v={`${vfov.toFixed(1)}°`} />
      <Stat k="35mm equiv." v={`${eq.toFixed(0)}mm`} />
      <Stat k="Depth of field" v={far === Infinity ? `${(near / 1000).toFixed(2)}m → ∞` : `${(near / 1000).toFixed(2)} → ${(far / 1000).toFixed(2)}m`} />
      <div className="col-span-2 text-[10px] text-zinc-600">Camera: {o.name}</div>
    </div>
  );
}
function Stat({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2">
      <span>{k}</span>
      <span className="font-mono text-[11px] text-cyan-300">{v}</span>
    </div>
  );
}

function ParamField({ def, value, onChange }: { def: ParamDef; value: any; onChange: (v: any) => void }) {
  switch (def.type) {
    case "number":
      return <Slider value={value as number} onChange={onChange} min={def.min} max={def.max} step={def.step ?? 0.1} unit={def.unit} digits={def.step && def.step < 0.1 ? 2 : 1} />;
    case "select":
      return <Select value={String(value)} onChange={onChange} options={def.options} />;
    case "bool":
      return <Toggle value={!!value} onChange={onChange} />;
    case "color":
      return <ColorField value={String(value)} onChange={onChange} />;
    case "text":
      return <input value={String(value ?? "")} onChange={(e) => onChange(e.target.value)} className={inputCls} />;
  }
}

function Inspector() {
  const id = useStore((s) => s.selectedId);
  const obj = useStore((s) => s.objects.find((o) => o.id === s.selectedId));
  const objects = useStore((s) => s.objects);
  const activeCam = useStore((s) => s.activeCameraId);
  const time = useStore((s) => (obj && obj.keys.length ? s.time : 0));
  const st = useStore.getState();
  const [uniform, setUniform] = useState(false);

  if (!obj || !id) {
    const counts = { cams: objects.filter((o) => o.model === "cinecam").length, lights: objects.filter((o) => o.model === "light").length, actors: objects.filter((o) => o.model === "mannequin" || o.model === "crowd").length };
    return (
      <div className="flex-1 overflow-y-auto p-4 text-xs text-zinc-500">
        <div className="mb-4 rounded-xl border border-dashed border-[#2a3242] p-5 text-center">
          <Crosshair className="mx-auto mb-2 text-zinc-600" />
          <div className="font-medium text-zinc-300">Nothing selected</div>
          <div className="mt-1">Click an object in the viewport or outliner to edit its transform, parameters and keyframes.</div>
        </div>
        <div className="grid grid-cols-4 gap-2 text-center">
          {[
            ["Objects", objects.length],
            ["Cameras", counts.cams],
            ["Lights", counts.lights],
            ["Actors", counts.actors],
          ].map(([k, v]) => (
            <div key={k as string} className="rounded-lg border border-[#222936] bg-[#12161d] py-2">
              <div className="text-base font-bold text-amber-300">{v}</div>
              <div className="text-[9px] uppercase tracking-wider">{k}</div>
            </div>
          ))}
        </div>
        <div className="mt-5 space-y-1.5 text-[11px]">
          <div className="font-semibold uppercase tracking-wider text-zinc-400">Shortcuts</div>
          {[
            ["W / E / R", "Move · Rotate · Scale"],
            ["1–5", "Persp · Top · Front · Side · Camera"],
            ["F", "Focus selection"],
            ["K", "Set keyframe"],
            ["Space", "Play / pause"],
            ["Ctrl+D", "Duplicate"],
            ["Del", "Delete"],
            ["Ctrl+Z", "Undo / Redo (+Shift)"],
            ["G · H · P", "Snap · Helpers · PiP"],
          ].map(([k, v]) => (
            <div key={k} className="flex justify-between gap-2">
              <span className="font-mono text-zinc-400">{k}</span>
              <span className="text-right">{v}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const meta = MODEL_META[obj.model];
  const asset = getAsset(obj.assetId);
  const keyed = obj.keys.length > 0;
  let pos = obj.position;
  let rot = obj.rotation;
  let scl = obj.scale;
  let live: Record<string, number> = {};
  if (keyed) {
    sampleObject(obj, time, _s);
    pos = [_s.position.x, _s.position.y, _s.position.z];
    _eu.setFromQuaternion(_s.quaternion, "XYZ");
    rot = [_eu.x, _eu.y, _eu.z];
    scl = [_s.scale.x, _s.scale.y, _s.scale.z];
    live = { ..._s.params };
  }
  const setPos = (i: number, v: number) => {
    const n = [...pos] as Vec3;
    n[i] = v;
    st.setTransform(obj.id, { position: n });
  };
  const setRot = (i: number, v: number) => {
    const n = [...rot] as Vec3;
    n[i] = rad(v);
    st.setTransform(obj.id, { rotation: n });
  };
  const setScl = (i: number, v: number) => {
    const n = uniform ? ([v, v, v] as Vec3) : ([...scl] as Vec3);
    if (!uniform) n[i] = v;
    st.setTransform(obj.id, { scale: n });
  };
  const params = { ...obj.params, ...live };
  const aimAt = (tid: string) => {
    const t = objectRegistry.get(tid);
    if (!t) return;
    const box = computeBounds(t, new THREE.Box3());
    const c = box.isEmpty() ? t.position.clone() : box.getCenter(new THREE.Vector3());
    const tgt = tid && getAsset(objects.find((o) => o.id === tid)?.assetId ?? "")?.category === "Characters" ? new THREE.Vector3(c.x, Math.min(c.y + 0.1, 1.45), c.z) : c;
    st.setTransform(obj.id, { rotation: lookRot(pos, [tgt.x, tgt.y, tgt.z]) });
  };

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="border-b border-[#1d232d] p-3">
        <div className="flex items-center gap-2">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#1b2230] text-lg">{asset?.icon ?? "▫️"}</span>
          <div className="min-w-0 flex-1">
            <input value={obj.name} onChange={(e) => st.updateObject(obj.id, { name: e.target.value }, "name")} className="w-full truncate bg-transparent text-sm font-semibold text-zinc-100 outline-none focus:underline focus:decoration-amber-400/60" />
            <div className="text-[10px] uppercase tracking-wider text-zinc-500">
              {asset?.category} · {meta?.label}
              {keyed && <span className="ml-2 text-amber-400">◆ animated</span>}
            </div>
          </div>
        </div>
        <div className="mt-2.5 flex items-center gap-1">
          <IconBtn title="Focus (F)" onClick={() => viewApi.focusSelected()}>
            <Focus size={14} />
          </IconBtn>
          <IconBtn title="Duplicate (Ctrl+D)" onClick={() => st.duplicateObject(obj.id)}>
            <Copy size={14} />
          </IconBtn>
          <IconBtn title={obj.visible ? "Hide" : "Show"} onClick={() => st.updateObject(obj.id, { visible: !obj.visible })}>
            {obj.visible ? <Eye size={14} /> : <EyeOff size={14} />}
          </IconBtn>
          <IconBtn title={obj.locked ? "Unlock" : "Lock"} active={obj.locked} onClick={() => st.updateObject(obj.id, { locked: !obj.locked })}>
            {obj.locked ? <Lock size={14} /> : <Unlock size={14} />}
          </IconBtn>
          <div className="flex-1" />
          <IconBtn title="Delete (Del)" className="hover:!bg-red-500/20 hover:!text-red-300" onClick={() => st.removeObject(obj.id)}>
            <Trash2 size={14} />
          </IconBtn>
        </div>
        {obj.model === "cinecam" && (
          <div className="mt-2.5 flex gap-1.5">
            <Btn variant={activeCam === obj.id ? "primary" : "ghost"} className="flex-1" onClick={() => st.setActiveCamera(obj.id)}>
              <Video size={13} /> {activeCam === obj.id ? "Active camera" : "Make active"}
            </Btn>
            <Btn
              className="flex-1"
              onClick={() => {
                st.setActiveCamera(obj.id);
                st.setView("camera");
              }}
            >
              <Camera size={13} /> Look through
            </Btn>
          </div>
        )}
      </div>

      <Section title="Transform" right={<button className="text-[10px] text-zinc-500 hover:text-zinc-200" onClick={() => st.setTransform(obj.id, { position: [pos[0], 0, pos[2]] })}>Drop to floor</button>}>
        <Row label="Position">
          <div className="flex gap-1">
            {(["X", "Y", "Z"] as const).map((a, i) => (
              <NumField key={a} label={a} color={["text-red-400", "text-green-400", "text-blue-400"][i]} value={pos[i]} step={0.1} onChange={(v) => setPos(i, v)} />
            ))}
          </div>
        </Row>
        <Row label="Rotation">
          <div className="flex gap-1">
            {(["X", "Y", "Z"] as const).map((a, i) => (
              <NumField key={a} label={a} color={["text-red-400", "text-green-400", "text-blue-400"][i]} value={deg(rot[i])} step={1} digits={1} onChange={(v) => setRot(i, v)} />
            ))}
          </div>
        </Row>
        <Row label="Scale">
          <div className="flex gap-1">
            {(["X", "Y", "Z"] as const).map((a, i) => (
              <NumField key={a} label={a} color={["text-red-400", "text-green-400", "text-blue-400"][i]} value={scl[i]} step={0.05} onChange={(v) => setScl(i, v)} />
            ))}
          </div>
        </Row>
        <div className="flex items-center justify-between pt-0.5">
          <Toggle value={uniform} onChange={setUniform} label="Uniform scale" />
          <div className="flex gap-2 text-[10px] text-zinc-500">
            <button className="hover:text-zinc-200" onClick={() => st.setTransform(obj.id, { rotation: [0, 0, 0] })}>
              Reset rot
            </button>
            <button className="hover:text-zinc-200" onClick={() => st.setTransform(obj.id, { scale: [1, 1, 1] })}>
              Reset scale
            </button>
          </div>
        </div>
        {(obj.model === "cinecam" || obj.model === "light") && (
          <Row label="Aim at">
            <Select
              value=""
              onChange={(v) => v && aimAt(v)}
              options={[{ value: "", label: "Choose target…" }, ...objects.filter((o) => o.id !== obj.id && o.model !== "light" && o.model !== "cinecam").map((o) => ({ value: o.id, label: o.name }))]}
            />
          </Row>
        )}
      </Section>

      {obj.model === "cinecam" && (
        <Section title="Optics">
          <CameraInfo o={obj} params={params} />
        </Section>
      )}

      <Section title={meta?.label ? `${meta.label} Properties` : "Properties"}>
        <Row label={meta?.colorLabel ?? "Color"}>
          <ColorField value={obj.color} onChange={(v) => st.updateObject(obj.id, { color: v }, "color" + obj.id)} />
        </Row>
        {obj.model === "light" && (
          <div className="flex items-center gap-2 pl-[100px] text-[10px] text-zinc-500">
            <span className="h-3 w-8 rounded" style={{ background: "#" + kelvinToColor(params.temp as number).getHexString() }} />
            {params.temp}K light color
          </div>
        )}
        {meta?.params.map((p) => {
          if (p.showIf && !p.showIf[1].includes(String(params[p.showIf[0]]))) return null;
          const animated = p.type === "number" && p.animatable && keyed;
          return (
            <Row key={p.key} label={p.label + (animated ? " ◆" : "")}>
              <ParamField def={p} value={params[p.key]} onChange={(v) => st.setParam(obj.id, p.key, v)} />
            </Row>
          );
        })}
      </Section>

      <Section title={`Keyframes · ${obj.keys.length}`} right={<IconBtn title="Set key at playhead (K)" onClick={() => st.addKey(obj.id)}><Diamond size={13} /></IconBtn>}>
        <div className="text-[10px] leading-relaxed text-zinc-500">
          Move the playhead, then transform the object — keys are created automatically once an object is animated. Press <b className="text-zinc-300">K</b> to key at the playhead.
        </div>
        {obj.keys.map((k) => (
          <div key={k.id} className="flex items-center gap-1.5">
            <Diamond size={11} className="shrink-0 fill-amber-400 text-amber-400" />
            <div className="w-20">
              <NumField value={k.t} step={0.1} min={0} onChange={(v) => st.moveKey(obj.id, k.id, v)} unit="s" digits={2} />
            </div>
            <div className="min-w-0 flex-1">
              <Select value={k.interp} onChange={(v) => st.setKeyInterp(obj.id, k.id, v as Interp)} options={[{ value: "ease", label: "Ease in/out" }, { value: "linear", label: "Linear" }, { value: "spline", label: "Spline" }, { value: "step", label: "Hold" }]} />
            </div>
            <button className="text-zinc-600 hover:text-red-400" onClick={() => st.deleteKey(obj.id, k.id)}>
              <Trash2 size={12} />
            </button>
          </div>
        ))}
        {keyed && (
          <Btn className="w-full" onClick={() => st.clearKeys(obj.id)}>
            Clear animation
          </Btn>
        )}
      </Section>
    </div>
  );
}

/* ---------------------------- scene settings ----------------------------- */
const FLOORS: { value: FloorKind; label: string }[] = [
  { value: "studio", label: "Studio floor" },
  { value: "cyc-white", label: "Cyc · White" },
  { value: "cyc-black", label: "Cyc · Black" },
  { value: "green", label: "Chroma green" },
  { value: "grass", label: "Grass" },
  { value: "asphalt", label: "Asphalt" },
  { value: "concrete", label: "Concrete" },
  { value: "wood", label: "Wood" },
  { value: "sand", label: "Sand" },
  { value: "snow", label: "Snow" },
  { value: "none", label: "None (void)" },
];
const TOD = [
  { n: "Dawn", az: 95, el: 5, i: 1.6, fog: "#e9b49a" },
  { n: "Noon", az: 180, el: 68, i: 3.2, fog: "#b9cde6" },
  { n: "Golden", az: 250, el: 9, i: 2.6, fog: "#e4b894" },
  { n: "Dusk", az: 275, el: -2, i: 1.2, fog: "#5a4a68" },
  { n: "Night", az: 40, el: -22, i: 0.5, fog: "#0e1626" },
];

function SceneSettings() {
  const quality = useStore(s => s.quality);
  const s = useStore((x) => x.settings);
  const guides = useStore((x) => x.guides);
  const snap = useStore((x) => x.snap);
  const duration = useStore((x) => x.duration);
  const loop = useStore((x) => x.loop);
  const st = useStore.getState();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <Section title="Viewport">
        <Row label="Preview">
          <Select value={quality} onChange={v => st.set({ quality: v as typeof quality })}
            options={["Auto", "Performance", "Balanced", "High", "Ultra"].map(value => ({ value, label: value }))} />
        </Row>
        <p className="text-xs text-zinc-400">Preview resolution and sun shadows only. Exports use High or better.</p>
      </Section>
      <Section title="Environment">
        <Row label="Floor">
          <Select value={s.floor} onChange={(v) => st.setSettings({ floor: v as FloorKind })} options={FLOORS} />
        </Row>
        <Row label="Sky & sun">
          <Toggle value={s.sky} onChange={(v) => st.setSettings({ sky: v })} label={s.sky ? "Procedural sky" : "Studio void"} />
        </Row>
        {s.sky && (
          <>
            <div className="flex flex-wrap gap-1 pl-[100px]">
              {TOD.map((t) => (
                <button key={t.n} onClick={() => st.setSettings({ sunAz: t.az, sunEl: t.el, sunIntensity: t.i, fogColor: t.fog })} className="rounded-md border border-[#2a3242] bg-[#161b24] px-2 py-0.5 text-[10px] text-zinc-300 hover:border-amber-400/60 hover:text-amber-200">
                  {t.n}
                </button>
              ))}
            </div>
            <Row label="Sun azimuth">
              <Slider value={s.sunAz} onChange={(v) => st.setSettings({ sunAz: v })} min={0} max={360} step={1} unit="°" digits={0} />
            </Row>
            <Row label="Sun elevation">
              <Slider value={s.sunEl} onChange={(v) => st.setSettings({ sunEl: v })} min={-30} max={90} step={1} unit="°" digits={0} />
            </Row>
            <Row label="Sun intensity">
              <Slider value={s.sunIntensity} onChange={(v) => st.setSettings({ sunIntensity: v })} min={0} max={6} step={0.1} />
            </Row>
          </>
        )}
        <Row label="Ambient">
          <Slider value={s.ambient} onChange={(v) => st.setSettings({ ambient: v })} min={0} max={1.5} step={0.01} />
        </Row>
        <Row label="Exposure">
          <Slider value={s.exposure} onChange={(v) => st.setSettings({ exposure: v })} min={0.2} max={3} step={0.01} />
        </Row>
        {!s.sky && (
          <Row label="Background">
            <ColorField value={s.bg} onChange={(v) => st.setSettings({ bg: v })} />
          </Row>
        )}
      </Section>
      <Section title="Atmosphere">
        <Row label="Fog">
          <Toggle value={s.fog} onChange={(v) => st.setSettings({ fog: v })} />
        </Row>
        {s.fog && (
          <>
            <Row label="Density">
              <Slider value={s.fogDensity} onChange={(v) => st.setSettings({ fogDensity: v })} min={0.001} max={0.1} step={0.001} digits={3} />
            </Row>
            <Row label="Fog color">
              <ColorField value={s.fogColor} onChange={(v) => st.setSettings({ fogColor: v })} />
            </Row>
          </>
        )}
        <Row label="Shadows">
          <Toggle value={s.shadows} onChange={(v) => st.setSettings({ shadows: v })} />
        </Row>
      </Section>
      <Section title="Viewport & Snapping">
        <Row label="Grid">
          <Toggle value={s.grid} onChange={(v) => st.setSettings({ grid: v })} />
        </Row>
        <Row label="Snap move">
          <NumField value={snap.move} step={0.05} min={0.01} unit="m" onChange={(v) => st.set({ snap: { ...snap, move: v } })} />
        </Row>
        <Row label="Snap rotate">
          <NumField value={snap.rot} step={5} min={1} unit="°" onChange={(v) => st.set({ snap: { ...snap, rot: v } })} />
        </Row>
      </Section>
      <Section title="Camera Monitor Guides">
        {(
          [
            ["thirds", "Rule of thirds"],
            ["center", "Center cross"],
            ["safe", "Title-safe areas"],
            ["mask", "Dim outside frame"],
            ["overscan", "Show overscan"],
            ["info", "HUD info"],
          ] as const
        ).map(([k, l]) => (
          <Row key={k} label={l}>
            <Toggle value={guides[k]} onChange={(v) => st.set({ guides: { ...guides, [k]: v } })} />
          </Row>
        ))}
      </Section>
      <Section title="Timeline">
        <Row label="Duration">
          <NumField value={duration} min={1} max={600} step={1} unit="s" onChange={(v) => st.setDuration(v)} />
        </Row>
        <Row label="Loop">
          <Toggle value={loop} onChange={(v) => st.set({ loop: v })} />
        </Row>
      </Section>
    </div>
  );
}

/* --------------------------------- shots --------------------------------- */
const SIZES: ShotSize[] = ["ECU", "CU", "MCU", "MS", "MLS", "WS", "EWS", "OTS", "POV", "AERIAL"];
const MOVES: ShotMove[] = ["Static", "Pan", "Tilt", "Dolly", "Track", "Crane", "Handheld", "Zoom", "Orbit", "Drone"];

export async function refreshThumb(shotId: string) {
  const st = useStore.getState();
  const sh = st.shots.find((x) => x.id === shotId);
  if (!sh) return;
  if (st.playing || st.dragging) return;
  const url = await Promise.race([renderApi.capture(sh.cameraId ?? st.activeCameraId, 520, sh.start + 0.001), new Promise<null>((r) => setTimeout(() => r(null), 3000))]);
  if (url && useStore.getState().objects === st.objects) st.cacheThumbnail(sh, url);
}

function Shots() {
  const shots = useStore((s) => s.shots);
  const objects = useStore((s) => s.objects);
  const cams = objects.filter((o) => o.model === "cinecam");
  const duration = useStore((s) => s.duration);
  const time = useStore((s) => s.time);
  const autoCut = useStore((s) => s.autoCut);
  const st = useStore.getState();
  const total = shots.length ? Math.max(...shots.map((x) => x.end)) : 0;
  const csv = () => {
    const rows = [["#", "Name", "Camera", "Start", "End", "Duration", "Size", "Movement", "Lens", "Notes"]];
    shots.forEach((s, i) => {
      const c = objects.find((o) => o.id === s.cameraId);
      rows.push([String(i + 1), s.name, c?.name ?? "", fmtTC(s.start), fmtTC(s.end), (s.end - s.start).toFixed(2) + "s", s.size, s.move, c ? `${c.params.focal}mm` : "", s.notes]);
    });
    const text = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
    a.download = "shot_list.csv";
    a.click();
  };
  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="space-y-2 border-b border-[#1d232d] p-3">
        <div className="flex gap-1.5">
          <Btn
            variant="primary"
            className="flex-1"
            onClick={async () => {
              if (!cams.length) return st.toast("Add a camera first");
              const id = st.addShot({ start: Math.min(st.time, Math.max(0, duration - 1)) });
              await refreshThumb(id);
            }}
          >
            <ImagePlus size={13} /> Add shot
          </Btn>
          <Btn
            className="flex-1"
            onClick={() => {
              if (!shots.length) return st.toast("Add shots first");
              st.set({ autoCut: true, view: "camera", time: 0, playing: true });
            }}
          >
            <Play size={13} /> Play sequence
          </Btn>
        </div>
        <div className="flex items-center justify-between">
          <Toggle value={autoCut} onChange={(v) => st.set({ autoCut: v })} label="Auto-cut cameras on playback" />
          <IconBtn title="Export shot list (CSV)" onClick={csv}>
            <Download size={13} />
          </IconBtn>
        </div>
        <div className="flex gap-3 text-[10px] text-zinc-500">
          <span>{shots.length} shots</span>
          <span>Runtime {fmtTC(total)}</span>
        </div>
      </div>
      <div className="space-y-2.5 p-3">
        {shots.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#2a3242] p-6 text-center text-xs text-zinc-500">
            <ClipboardList className="mx-auto mb-2 text-zinc-600" />
            No shots yet. Place a camera, scrub the timeline, then press <b className="text-zinc-300">Add shot</b> to log the angle with a thumbnail.
          </div>
        )}
        {shots.map((sh, i) => {
          const active = time >= sh.start && time < sh.end;
          return (
            <div key={sh.id} className={cn("overflow-hidden rounded-xl border bg-[#12161d]", active ? "border-amber-400/60" : "border-[#222936]")}>
              <div
                className="group relative aspect-video cursor-pointer bg-black"
                onClick={() => {
                  st.set({ time: sh.start, activeCameraId: sh.cameraId ?? st.activeCameraId });
                }}
              >
                {sh.thumb ? <img src={sh.thumb} alt={sh.name} className="h-full w-full object-contain" /> : <div className="flex h-full items-center justify-center text-[10px] text-zinc-600">no thumbnail</div>}
                <div className="absolute left-2 top-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">{String(i + 1).padStart(2, "0")}</div>
                <div className="absolute bottom-2 left-2 flex gap-1">
                  <span className="rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-cyan-300">{sh.size}</span>
                  <span className="rounded bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-zinc-300">{sh.move}</span>
                </div>
                <div className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300">{(sh.end - sh.start).toFixed(1)}s</div>
              </div>
              <div className="space-y-1.5 p-2.5">
                <div className="flex items-center gap-1">
                  <input value={sh.name} onChange={(e) => st.updateShot(sh.id, { name: e.target.value })} className="min-w-0 flex-1 bg-transparent text-xs font-semibold text-zinc-100 outline-none focus:underline" />
                  <IconBtn title="Refresh thumbnail" onClick={() => refreshThumb(sh.id)}>
                    <RefreshCw size={12} />
                  </IconBtn>
                  <IconBtn title="Move up" onClick={() => st.moveShot(sh.id, -1)} disabled={i === 0}>
                    <ArrowUp size={12} />
                  </IconBtn>
                  <IconBtn title="Move down" onClick={() => st.moveShot(sh.id, 1)} disabled={i === shots.length - 1}>
                    <ArrowDown size={12} />
                  </IconBtn>
                  <IconBtn title="Delete shot" className="hover:!text-red-300" onClick={() => st.removeShot(sh.id)}>
                    <Trash2 size={12} />
                  </IconBtn>
                </div>
                <Select value={sh.cameraId ?? ""} onChange={(v) => st.updateShot(sh.id, { cameraId: v || null })} options={[{ value: "", label: "— no camera —" }, ...cams.map((c) => ({ value: c.id, label: c.name }))]} />
                <div className="grid grid-cols-2 gap-1.5">
                  <NumField label="IN" color="text-green-400" value={sh.start} step={0.1} min={0} max={duration} unit="s" digits={2} onChange={(v) => st.updateShot(sh.id, { start: v, end: Math.max(v + 0.1, sh.end) })} />
                  <NumField label="OUT" color="text-red-400" value={sh.end} step={0.1} min={0} max={duration} unit="s" digits={2} onChange={(v) => st.updateShot(sh.id, { end: Math.max(sh.start + 0.1, v) })} />
                  <Select value={sh.size} onChange={(v) => st.updateShot(sh.id, { size: v as ShotSize })} options={SIZES} />
                  <Select value={sh.move} onChange={(v) => st.updateShot(sh.id, { move: v as ShotMove })} options={MOVES} />
                </div>
                <textarea value={sh.notes} onChange={(e) => st.updateShot(sh.id, { notes: e.target.value })} placeholder="Director's notes…" rows={2} className={cn(inputCls, "resize-none")} />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* --------------------------------- panel --------------------------------- */
export default function RightPanel() {
  const tab = useStore((s) => s.rightTab);
  const set = useStore((s) => s.set);
  const nShots = useStore((s) => s.shots.length);
  const tabs = [
    { id: "inspector", label: "Inspector" },
    { id: "scene", label: "Scene" },
    { id: "shots", label: `Shots · ${nShots}` },
  ] as const;
  return (
    <aside className="flex w-[330px] shrink-0 flex-col border-l border-[#1d232d] bg-[#11141a]">
      <div className="flex shrink-0 border-b border-[#1d232d]">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => set({ rightTab: t.id })}
            className={cn("flex-1 border-b-2 px-2 py-2.5 text-[11px] font-semibold uppercase tracking-wider transition-colors", tab === t.id ? "border-amber-400 text-amber-300" : "border-transparent text-zinc-500 hover:text-zinc-300")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "inspector" && <Inspector />}
      {tab === "scene" && <SceneSettings />}
      {tab === "shots" && <Shots />}
    </aside>
  );
}
