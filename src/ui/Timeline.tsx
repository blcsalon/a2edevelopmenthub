import { useMemo, useRef, useState } from "react";
import { Diamond, Pause, Play, Repeat, Scissors, SkipBack, SkipForward, Square } from "lucide-react";
import { useStore } from "../store";
import { getAsset } from "../assets/meta";
import { fmtTC } from "../utils/math";
import { NumField, useResize } from "./kit";
import { cn } from "../utils/cn";

const LEFT = 176;
const SHOT_COLORS = ["#f59e0b", "#38bdf8", "#a78bfa", "#34d399", "#fb7185", "#facc15", "#60a5fa"];

function Playhead({ pps }: { pps: number }) {
  const time = useStore((s) => s.time);
  return (
    <div className="pointer-events-none absolute bottom-0 top-0 z-20" style={{ left: LEFT + time * pps }}>
      <div className="absolute -left-[5px] top-0 h-3 w-[11px] rounded-b-sm bg-amber-400" style={{ clipPath: "polygon(0 0,100% 0,100% 60%,50% 100%,0 60%)" }} />
      <div className="h-full w-px bg-amber-400/90 shadow-[0_0_8px_rgba(251,191,36,.7)]" />
    </div>
  );
}

function Transport() {
  const playing = useStore((s) => s.playing);
  const loop = useStore((s) => s.loop);
  const time = useStore((s) => s.time);
  const duration = useStore((s) => s.duration);
  const fps = useStore((s) => s.fps);
  const set = useStore((s) => s.set);
  const setTime = useStore((s) => s.setTime);
  const sel = useStore((s) => s.selectedId);
  const addKey = useStore((s) => s.addKey);
  const b = "flex h-7 w-7 items-center justify-center rounded-md text-zinc-300 hover:bg-[#1d2430] hover:text-white";
  return (
    <div className="flex h-10 shrink-0 items-center gap-1.5 border-b border-[#1d232d] bg-[#0f1319] px-3">
      <button className={b} title="Go to start (Home)" onClick={() => setTime(0)}>
        <SkipBack size={14} />
      </button>
      <button
        className={cn("flex h-7 w-9 items-center justify-center rounded-md", playing ? "bg-amber-400 text-black" : "bg-[#1d2430] text-amber-300 hover:bg-[#252d3b]")}
        title="Play / Pause (Space)"
        onClick={() => {
          if (!playing && time >= duration - 0.01) setTime(0);
          set({ playing: !playing });
        }}
      >
        {playing ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
      </button>
      <button className={b} title="Stop" onClick={() => set({ playing: false, time: 0 })}>
        <Square size={12} fill="currentColor" />
      </button>
      <button className={b} title="Go to end" onClick={() => setTime(duration)}>
        <SkipForward size={14} />
      </button>
      <button className={cn(b, loop && "!text-amber-300")} title="Loop" onClick={() => set({ loop: !loop })}>
        <Repeat size={14} />
      </button>
      <div className="ml-2 rounded-md border border-[#232a35] bg-black/40 px-3 py-1 font-mono text-[15px] font-semibold tracking-wider text-amber-300">{fmtTC(time, fps)}</div>
      <div className="font-mono text-[10px] text-zinc-500">
        {time.toFixed(2)}s / {duration}s · {fps}fps · f{Math.round(time * fps)}
      </div>
      <div className="flex-1" />
      <button
        disabled={!sel}
        onClick={() => sel && addKey(sel)}
        className="flex h-7 items-center gap-1.5 rounded-md border border-[#2a3242] bg-[#161b24] px-2.5 text-xs font-medium text-zinc-200 hover:border-amber-400/60 hover:text-amber-200 disabled:opacity-40"
        title="Set key on selection (K)"
      >
        <Diamond size={12} className="fill-amber-400 text-amber-400" /> Set key
      </button>
      <div className="flex items-center gap-1.5 pl-2 text-[10px] text-zinc-500">
        <span>Length</span>
        <div className="w-[70px]">
          <NumField value={duration} min={1} max={600} step={1} unit="s" digits={0} onChange={(v) => useStore.getState().setDuration(v)} />
        </div>
      </div>
    </div>
  );
}

export default function Timeline() {
  const duration = useStore((s) => s.duration);
  const objects = useStore((s) => s.objects);
  const selectedId = useStore((s) => s.selectedId);
  const shots = useStore((s) => s.shots);
  const [wrap, size] = useResize<HTMLDivElement>();
  const [zoom, setZoom] = useState(1);
  const st = useStore.getState();
  const avail = Math.max(300, size.w - LEFT - 24);
  const pps = (avail / duration) * zoom;
  const width = duration * pps;
  const rows = useMemo(() => objects.filter((o) => o.keys.length > 0 || o.id === selectedId), [objects, selectedId]);
  const tAt = (e: React.PointerEvent, el: HTMLElement) => (e.clientX - el.getBoundingClientRect().left) / pps;
  const scrubbing = useRef(false);
  const step = pps >= 90 ? 0.25 : pps >= 45 ? 0.5 : 0;
  const major = pps >= 28 ? 1 : pps >= 12 ? 2 : 5;
  const ticks = useMemo(() => {
    const out: { t: number; major: boolean }[] = [];
    const minor = step || 1;
    for (let t = 0; t <= duration + 1e-6; t += minor) out.push({ t, major: Math.abs(t / major - Math.round(t / major)) < 1e-6 });
    return out;
  }, [duration, step, major]);

  const scrubProps = {
    onPointerDown: (e: React.PointerEvent<HTMLDivElement>) => {
      scrubbing.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      st.set({ playing: false });
      st.setTime(tAt(e, e.currentTarget));
    },
    onPointerMove: (e: React.PointerEvent<HTMLDivElement>) => {
      if (scrubbing.current) st.setTime(tAt(e, e.currentTarget));
    },
    onPointerUp: () => {
      scrubbing.current = false;
    },
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#0d1015]">
      <Transport />
      <div ref={wrap} className="relative min-h-0 flex-1 overflow-auto">
        <div className="relative" style={{ width: LEFT + width + 24, minHeight: "100%" }}>
          {/* ruler */}
          <div className="sticky top-0 z-30 flex h-6 bg-[#0f1319]">
            <div className="sticky left-0 z-30 flex shrink-0 items-center justify-between border-b border-r border-[#1d232d] bg-[#0f1319] px-3 text-[10px] uppercase tracking-wider text-zinc-600" style={{ width: LEFT }}>
              <span>Tracks</span>
              <input type="range" min={1} max={6} step={0.1} value={zoom} onChange={(e) => setZoom(parseFloat(e.target.value))} className="h-1 w-14 accent-amber-400" title="Zoom" />
            </div>
            <div className="relative cursor-col-resize border-b border-[#1d232d]" style={{ width: width + 24 }} {...scrubProps}>
              {ticks.map((t) => (
                <div key={t.t} className="pointer-events-none absolute bottom-0" style={{ left: t.t * pps }}>
                  <div className={cn("w-px", t.major ? "h-3 bg-zinc-500" : "h-1.5 bg-zinc-700")} />
                  {t.major && <div className="absolute -top-[15px] left-1 font-mono text-[9px] text-zinc-500">{t.t}s</div>}
                </div>
              ))}
            </div>
          </div>

          {/* shots lane */}
          <div className="flex h-7 border-b border-[#171c24]">
            <div className="sticky left-0 z-20 flex shrink-0 items-center gap-1.5 border-r border-[#1d232d] bg-[#0d1015] px-3 text-[11px] text-zinc-400" style={{ width: LEFT }}>
              <Scissors size={11} className="text-cyan-400" /> Shots / Cuts
            </div>
            <div className="relative" style={{ width: width + 24 }}>
              {shots.map((sh, i) => {
                const c = SHOT_COLORS[i % SHOT_COLORS.length];
                return (
                  <button
                    key={sh.id}
                    title={`${sh.name} · ${sh.size} · ${sh.move}`}
                    onClick={() => st.set({ time: sh.start, activeCameraId: sh.cameraId ?? st.activeCameraId })}
                    className="absolute top-1 h-5 overflow-hidden rounded px-1.5 text-left text-[10px] font-semibold text-black/80 hover:brightness-110"
                    style={{ left: sh.start * pps, width: Math.max(8, (sh.end - sh.start) * pps - 2), background: c }}
                  >
                    {i + 1}. {sh.name.replace(/^Shot \d+ ?·? ?/, "")}
                  </button>
                );
              })}
            </div>
          </div>

          {rows.length === 0 && <div className="px-4 py-5 text-xs text-zinc-600">Select an object, move the playhead and transform it — keyframes appear here. Press <b className="text-zinc-400">K</b> to set a key.</div>}
          {rows.map((o) => (
            <div key={o.id} className={cn("flex h-8 border-b border-[#151a22]", selectedId === o.id && "bg-amber-400/[0.05]")}>
              <button
                onClick={() => st.select(o.id)}
                className={cn("sticky left-0 z-20 flex shrink-0 items-center gap-2 truncate border-r border-[#1d232d] px-3 text-left text-[11px]", selectedId === o.id ? "bg-[#1b1a14] text-amber-200" : "bg-[#0d1015] text-zinc-400 hover:text-zinc-200")}
                style={{ width: LEFT }}
              >
                <span>{getAsset(o.assetId)?.icon}</span>
                <span className="truncate">{o.name}</span>
              </button>
              <div className="relative" style={{ width: width + 24 }} {...scrubProps}>
                {o.keys.length > 1 && <div className="pointer-events-none absolute top-1/2 h-[3px] -translate-y-1/2 rounded bg-amber-400/20" style={{ left: o.keys[0].t * pps, width: (o.keys[o.keys.length - 1].t - o.keys[0].t) * pps }} />}
                {o.keys.map((k) => (
                  <KeyDot key={k.id} oid={o.id} kid={k.id} t={k.t} pps={pps} interp={k.interp} />
                ))}
              </div>
            </div>
          ))}
          <Playhead pps={pps} />
        </div>
      </div>
    </div>
  );
}

function KeyDot({ oid, kid, t, pps, interp }: { oid: string; kid: string; t: number; pps: number; interp: string }) {
  const drag = useRef(false);
  return (
    <button
      className="absolute top-1/2 z-10 -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing"
      style={{ left: t * pps }}
      title={`${t.toFixed(2)}s · ${interp} (drag to retime · right-click to delete)`}
      onPointerDown={(e) => {
        e.stopPropagation();
        drag.current = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        useStore.getState().set({ playing: false, time: t });
      }}
      onPointerMove={(e) => {
        if (!drag.current) return;
        const cell = (e.currentTarget as HTMLElement).parentElement!;
        const nt = (e.clientX - cell.getBoundingClientRect().left) / pps;
        useStore.getState().moveKey(oid, kid, Math.round(nt * 24) / 24);
      }}
      onPointerUp={() => (drag.current = false)}
      onContextMenu={(e) => {
        e.preventDefault();
        useStore.getState().deleteKey(oid, kid);
      }}
    >
      <Diamond size={14} className={cn("fill-amber-400 text-amber-200 drop-shadow", interp === "step" && "fill-zinc-300", interp === "linear" && "fill-sky-400 text-sky-200", interp === "spline" && "fill-violet-400 text-violet-200")} />
    </button>
  );
}
