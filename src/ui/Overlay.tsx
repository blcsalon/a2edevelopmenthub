import { Box, Camera, MousePointer2 } from "lucide-react";
import { useStore } from "../store";
import { ASPECTS, SENSORS, fitRect, fmtTC, frameAspect, pipRect } from "../utils/math";
import { cn } from "../utils/cn";
import { Kbd } from "./kit";

const VIEW_NAMES = { persp: "Perspective", top: "Top · Orthographic", front: "Front · Orthographic", side: "Side · Orthographic", camera: "Camera View" } as const;

function Rec() {
  const time = useStore((s) => s.time);
  const fps = useStore((s) => s.fps);
  const playing = useStore((s) => s.playing);
  return (
    <div className="flex items-center gap-2 font-mono text-[13px] font-semibold text-white">
      <span className={cn("h-2.5 w-2.5 rounded-full bg-red-500", playing && "animate-pulse")} />
      {playing ? "PLAY" : "STBY"} <span className="text-amber-300">{fmtTC(time, fps)}</span>
    </div>
  );
}

function ShotName() {
  const name = useStore((s) => {
    const t = s.time;
    return s.shots.find((x) => t >= x.start && t < x.end)?.name;
  });
  return name ? <div className="rounded bg-black/60 px-2 py-0.5 text-[11px] font-semibold text-amber-300">{name}</div> : null;
}

export default function Overlay({ w, h }: { w: number; h: number }) {
  const view = useStore((s) => s.view);
  const guides = useStore((s) => s.guides);
  const pip = useStore((s) => s.pip);
  const camObj = useStore((s) => s.objects.find((o) => o.id === s.activeCameraId && o.model === "cinecam"));
  const count = useStore((s) => s.objects.length);
  const toast = useStore((s) => s.toastMsg);
  const selName = useStore((s) => s.objects.find((o) => o.id === s.selectedId)?.name);
  const setView = useStore((s) => s.setView);
  const live = camObj?.params;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute left-3 top-3 flex items-center gap-2">
        <div className={cn("rounded-md px-2 py-1 text-[10px] font-bold uppercase tracking-[0.16em] backdrop-blur", view === "camera" ? "bg-cyan-400/90 text-black" : "bg-black/55 text-zinc-300")}>{VIEW_NAMES[view]}</div>
        {view !== "camera" && selName && <div className="rounded-md bg-black/55 px-2 py-1 text-[10px] text-amber-300 backdrop-blur">{selName}</div>}
      </div>

      {count === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="max-w-sm rounded-2xl border border-white/10 bg-black/50 p-6 text-center backdrop-blur">
            <Box className="mx-auto mb-2 text-amber-400" />
            <div className="text-sm font-semibold text-zinc-100">Empty stage</div>
            <div className="mt-1 text-xs text-zinc-400">Pick assets from the library on the left, or open the <b className="text-zinc-200">Scenes</b> tab to load a ready-made previs setup.</div>
          </div>
        </div>
      )}

      {view === "camera" && !camObj && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="rounded-2xl border border-white/10 bg-black/60 p-6 text-center backdrop-blur">
            <Camera className="mx-auto mb-2 text-cyan-400" />
            <div className="text-sm font-semibold text-zinc-100">No active camera</div>
            <div className="mt-1 text-xs text-zinc-400">Add a camera from the <b>Cameras</b> category.</div>
          </div>
        </div>
      )}

      {view === "camera" && camObj && live &&
        (() => {
          const asp = frameAspect(live.aspect as string);
          const g = fitRect(w, h, asp, guides.overscan ? 0.07 : 0);
          const thirds = guides.thirds;
          return (
            <div className="absolute" style={{ left: g.x, top: g.y, width: g.w, height: g.h, boxShadow: guides.mask ? "0 0 0 9999px rgba(4,6,10,0.72)" : undefined, outline: "1.5px solid rgba(56,212,255,.85)" }}>
              {thirds && (
                <>
                  <div className="absolute inset-y-0 left-1/3 w-px bg-white/25" />
                  <div className="absolute inset-y-0 left-2/3 w-px bg-white/25" />
                  <div className="absolute inset-x-0 top-1/3 h-px bg-white/25" />
                  <div className="absolute inset-x-0 top-2/3 h-px bg-white/25" />
                </>
              )}
              {guides.center && (
                <>
                  <div className="absolute left-1/2 top-1/2 h-px w-8 -translate-x-1/2 bg-white/70" />
                  <div className="absolute left-1/2 top-1/2 h-8 w-px -translate-y-1/2 bg-white/70" />
                </>
              )}
              {guides.safe && (
                <>
                  <div className="absolute rounded-sm border border-dashed border-white/40" style={{ inset: "5%" }} />
                  <div className="absolute rounded-sm border border-dashed border-amber-300/50" style={{ inset: "10%" }} />
                </>
              )}
              {["left-0 top-0 border-l-2 border-t-2", "right-0 top-0 border-r-2 border-t-2", "left-0 bottom-0 border-l-2 border-b-2", "right-0 bottom-0 border-r-2 border-b-2"].map((c) => (
                <div key={c} className={cn("absolute h-4 w-4 border-cyan-300", c)} />
              ))}
              {guides.info && (
                <>
                  <div className="absolute left-3 top-3 flex items-center gap-2">
                    <Rec />
                    <ShotName />
                  </div>
                  <div className="absolute right-3 top-3 rounded bg-black/55 px-2 py-0.5 font-mono text-[11px] text-cyan-200">{camObj.name}</div>
                  <div className="absolute bottom-3 left-3 flex flex-wrap gap-x-3 gap-y-1 rounded bg-black/55 px-2.5 py-1 font-mono text-[11px] text-zinc-200">
                    <span className="text-amber-300">{String(live.focal)}mm</span>
                    <span>T{String(live.tstop)}</span>
                    <span>{ASPECTS[live.aspect as string]?.label.split(" ")[0]}</span>
                    <span>{SENSORS[live.sensor as string]?.label.split(" (")[0]}</span>
                    <span>focus {Number(live.focus).toFixed(1)}m</span>
                  </div>
                </>
              )}
            </div>
          );
        })()}

      {view !== "camera" && pip && camObj && live &&
        (() => {
          const asp = frameAspect(live.aspect as string);
          const r = pipRect(w, h, asp);
          return (
            <button
              onClick={() => setView("camera")}
              className="pointer-events-auto group absolute overflow-hidden rounded-md ring-2 ring-cyan-400/80 transition-shadow hover:ring-amber-400"
              style={{ left: r.x, top: r.y, width: r.w, height: r.h }}
              title="Click to look through this camera"
            >
              <div className="absolute left-0 top-0 flex items-center gap-1.5 rounded-br bg-black/70 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                <span className="h-1.5 w-1.5 rounded-full bg-red-500" />
                {camObj.name}
              </div>
              <div className="absolute bottom-0 right-0 rounded-tl bg-black/70 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300">{String(live.focal)}mm</div>
            </button>
          );
        })()}

      <div className="absolute bottom-3 left-3 hidden items-center gap-2 rounded-md bg-black/45 px-2 py-1 text-[10px] text-zinc-400 backdrop-blur md:flex" style={view === "camera" ? { display: "none" } : undefined}>
        <MousePointer2 size={11} />
        <span>
          <Kbd>LMB</Kbd> orbit · <Kbd>RMB</Kbd> pan · <Kbd>wheel</Kbd> zoom · <Kbd>F</Kbd> focus
        </span>
        <span className="text-zinc-600">|</span>
        <span>{count} objects</span>
      </div>

      {toast && <div className="absolute left-1/2 top-4 -translate-x-1/2 rounded-full border border-amber-400/40 bg-[#16130a]/95 px-4 py-1.5 text-xs font-medium text-amber-200 shadow-lg">{toast}</div>}
    </div>
  );
}
