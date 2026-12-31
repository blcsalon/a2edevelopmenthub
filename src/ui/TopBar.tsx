import { exportGlb } from "../scene/export";
import { useShallow } from "zustand/react/shallow";
import { useRef } from "react";
import {
  Camera,
  Clapperboard,
  Download,
  Eye,
  EyeOff,
  Magnet,
  Maximize,
  Move3d,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PictureInPicture2,
  Redo2,
  Rotate3d,
  Scale3d,
  Undo2,
  Upload,
  Video, Box } from "lucide-react";
import { useStore } from "../store";
import { IconBtn } from "./kit";
import { cn } from "../utils/cn";
import { renderApi } from "../scene/live";
import type { ViewMode } from "../types";

const VIEWS: { id: ViewMode; label: string; key: string }[] = [
  { id: "persp", label: "Persp", key: "1" },
  { id: "top", label: "Top", key: "2" },
  { id: "front", label: "Front", key: "3" },
  { id: "side", label: "Side", key: "4" },
  { id: "camera", label: "Camera", key: "5" },
];

function download(name: string, text: string, mime = "application/json") {
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export default function TopBar() {
  const s = useStore(useShallow(st => ({
    settings: st.settings, past: st.past, future: st.future, gizmo: st.gizmo,
    snap: st.snap, view: st.view, pip: st.pip, showHelpers: st.showHelpers,
    leftOpen: st.leftOpen, rightOpen: st.rightOpen, timelineOpen: st.timelineOpen,
    set: st.set, undo: st.undo, redo: st.redo, serialize: st.serialize, toast: st.toast,
    setView: st.setView, setSettings: st.setSettings, loadScene: st.loadScene,
    activeCameraId: st.activeCameraId,
  })));
  const file = useRef<HTMLInputElement>(null);
  const canUndo = s.past.length > 0;
  const canRedo = s.future.length > 0;

  const exportScene = () => {
    download(`${s.settings.name.replace(/\s+/g, "_")}.previz.json`, JSON.stringify(s.serialize(), null, 2));
    s.toast("Scene exported");
  };
  const exportGlbFile = async () => {
    try {
      const blob = await exportGlb(s.settings.name);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${s.settings.name.replace(/\s+/g, "_")}.glb`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 500);
      s.toast("GLB exported");
    } catch (err) {
      console.error(err);
      s.toast("GLB export failed");
    }
  };
  const grabFrame = async () => {
    const url = await renderApi.capture(s.activeCameraId, 1920);
    if (!url) return s.toast("Add a camera to render a frame");
    const a = document.createElement("a");
    a.href = url;
    a.download = `frame_${Math.round(useStore.getState().time * 24)}.jpg`;
    a.click();
    s.toast("Frame saved");
  };

  const exportVideo = async () => {
    const state = useStore.getState();
    const shotsWithCameras = state.shots.filter((shot) => shot.cameraId);
    const firstShot = [...shotsWithCameras].sort((a, b) => a.start - b.start)[0];
    const cameraId = shotsWithCameras.find((shot) => shot.start <= 0 && shot.end > 0)?.cameraId
      ?? firstShot?.cameraId
      ?? state.activeCameraId;
    if (!cameraId) return state.toast("Add a camera and assign it to a timeline shot");

    const canvas = document.querySelector<HTMLCanvasElement>('.previz-studio canvas[data-previz-renderer="main"]');
    if (!canvas || typeof canvas.captureStream !== "function" || typeof MediaRecorder === "undefined") {
      return state.toast("Video recording is not supported by this browser");
    }

    const previous = {
      view: state.view,
      time: state.time,
      loop: state.loop,
      playing: state.playing,
      activeCameraId: state.activeCameraId,
      guides: state.guides,
      pip: state.pip,
      showHelpers: state.showHelpers,
      selectedId: state.selectedId,
    };

    const mimeType = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"]
      .find((type) => MediaRecorder.isTypeSupported(type));
    let stream: MediaStream;
    let recorder: MediaRecorder;
    try {
      stream = canvas.captureStream(30);
      recorder = new MediaRecorder(stream, mimeType ? { mimeType, videoBitsPerSecond: 12_000_000 } : undefined);
    } catch (error) {
      console.error("Could not initialize Previz video capture:", error);
      return state.toast("Video recording could not be initialized");
    }

    const chunks: BlobPart[] = [];
    let finished = false;
    let safetyTimer = 0;
    let unsubscribe = () => {};
    const restoreEditor = () => {
      window.clearTimeout(safetyTimer);
      unsubscribe();
      stream.getTracks().forEach((track) => track.stop());
      document.querySelector(".previz-studio")?.classList.remove("previz-exporting");
      useStore.setState({
        playing: previous.playing,
        recording: false,
        view: previous.view,
        loop: previous.loop,
        time: previous.time,
        activeCameraId: previous.activeCameraId,
        guides: previous.guides,
        pip: previous.pip,
        showHelpers: previous.showHelpers,
        selectedId: previous.selectedId,
      });
    };
    const finish = () => {
      if (finished) return;
      finished = true;
      if (recorder.state !== "inactive") recorder.stop();
      else restoreEditor();
    };

    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data);
    };
    recorder.onerror = (event) => {
      console.error("Previz video recording error:", event);
      useStore.getState().toast("Video export failed");
      finish();
    };
    recorder.onstop = () => {
      restoreEditor();
      if (chunks.length) {
        const blob = new Blob(chunks, { type: recorder.mimeType || "video/webm" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${useStore.getState().settings.name.trim().replace(/\\s+/g, "_") || "previz"}_camera_preview.webm`;
        a.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1500);
        useStore.getState().toast("Camera preview video exported");
      } else {
        useStore.getState().toast("No video frames were captured");
      }
    };

    try {
      document.querySelector(".previz-studio")?.classList.add("previz-exporting");
      // Switch to the timeline camera before recording. Waiting two frames lets
      // React/R3F apply the camera, hide its physical rig, and render cleanly.
      useStore.setState({
        view: "camera",
        activeCameraId: cameraId,
        time: 0,
        loop: false,
        playing: false,
        recording: true,
        guides: { thirds: false, center: false, safe: false, mask: false, info: false, overscan: false },
        pip: false,
        showHelpers: false,
        selectedId: null,
        toastMsg: null,
      });
      await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      if (!canvas.isConnected) throw new Error("The main viewport canvas is no longer available");

      recorder.start(250);
      unsubscribe = useStore.subscribe((next) => {
        if (!next.playing && recorder.state === "recording") finish();
      });
      const duration = Math.max(0.1, useStore.getState().duration);
      safetyTimer = window.setTimeout(finish, (duration + 3) * 1000);
      useStore.setState({ playing: true });
      useStore.getState().toast("Recording full camera timeline…");
    } catch (error) {
      console.error("Could not start Previz video export:", error);
      finish();
      if (!finished) restoreEditor();
      useStore.getState().toast("Could not start video export");
    }
  };

  return (
    <header className="flex h-12 shrink-0 items-center gap-2 border-b border-[#1d232d] bg-[#0e1116] px-3">
      <div className="flex items-center gap-2 pr-1">
        <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-300 to-orange-500 text-black shadow-[0_0_20px_-4px_rgba(251,191,36,.7)]">
          <Clapperboard size={16} strokeWidth={2.4} />
        </div>
        <div className="hidden leading-none sm:block">
          <div className="text-[13px] font-bold tracking-wide text-zinc-100">PREVIZ<span className="text-amber-400">·</span>STUDIO</div>
          <div className="mt-0.5 text-[9px] uppercase tracking-[0.2em] text-zinc-500">virtual production</div>
        </div>
      </div>

      <input
        value={s.settings.name}
        onChange={(e) => s.setSettings({ name: e.target.value })}
        className="hidden h-7 w-56 rounded-md border border-transparent bg-transparent px-2 text-xs font-medium text-zinc-300 hover:border-[#252c39] focus:border-amber-400/70 focus:bg-[#0b0e13] focus:outline-none lg:block"
      />

      <div className="mx-1 h-5 w-px bg-[#232a35]" />
      <IconBtn title="Undo (Ctrl+Z)" onClick={s.undo} disabled={!canUndo}>
        <Undo2 size={15} />
      </IconBtn>
      <IconBtn title="Redo (Ctrl+Shift+Z)" onClick={s.redo} disabled={!canRedo}>
        <Redo2 size={15} />
      </IconBtn>
      <div className="mx-1 h-5 w-px bg-[#232a35]" />

      <div className="flex items-center gap-0.5 rounded-lg bg-[#141922] p-0.5">
        <IconBtn title="Move (W)" active={s.gizmo === "translate"} onClick={() => s.set({ gizmo: "translate" })}>
          <Move3d size={15} />
        </IconBtn>
        <IconBtn title="Rotate (E)" active={s.gizmo === "rotate"} onClick={() => s.set({ gizmo: "rotate" })}>
          <Rotate3d size={15} />
        </IconBtn>
        <IconBtn title="Scale (R)" active={s.gizmo === "scale"} onClick={() => s.set({ gizmo: "scale" })}>
          <Scale3d size={15} />
        </IconBtn>
      </div>
      <IconBtn title="Snap to grid (G)" active={s.snap.on} onClick={() => s.set({ snap: { ...s.snap, on: !s.snap.on } })}>
        <Magnet size={15} />
      </IconBtn>

      <div className="flex-1" />

      <div className="flex items-center gap-0.5 rounded-lg bg-[#141922] p-0.5">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            title={`${v.label} view (${v.key})`}
            onClick={() => s.setView(v.id)}
            className={cn(
              "flex h-7 items-center gap-1 rounded-md px-2.5 text-[11px] font-semibold uppercase tracking-wider transition-colors",
              s.view === v.id ? (v.id === "camera" ? "bg-cyan-400 text-black" : "bg-amber-400 text-black") : "text-zinc-400 hover:bg-[#1d2430] hover:text-zinc-100"
            )}
          >
            {v.id === "camera" && <Video size={12} />}
            {v.label}
          </button>
        ))}
      </div>
      <IconBtn title="Show editor helpers (H)" active={s.showHelpers} onClick={() => s.set({ showHelpers: !s.showHelpers })}>
        {s.showHelpers ? <Eye size={15} /> : <EyeOff size={15} />}
      </IconBtn>
      <IconBtn title="Picture-in-picture shot monitor (P)" active={s.pip} onClick={() => s.set({ pip: !s.pip })}>
        <PictureInPicture2 size={15} />
      </IconBtn>

      <div className="mx-1 h-5 w-px bg-[#232a35]" />
      <IconBtn title="Render current frame from active camera" onClick={grabFrame}>
        <Camera size={15} />
        <span className="hidden xl:inline">Frame</span>
      </IconBtn>
      <IconBtn title="Export the full timeline from its camera views (WebM)" onClick={exportVideo}>
        <Video size={15} />
        <span className="hidden xl:inline">Export video</span>
      </IconBtn>
      <IconBtn title="Export scene (.json)" onClick={exportScene}>
        <Download size={15} />
      </IconBtn>
      <IconBtn title="Export set as GLB (3D model)" onClick={exportGlbFile}>
        <Box size={15} />
      </IconBtn>
      <IconBtn title="Import scene (.json)" onClick={() => file.current?.click()}>
        <Upload size={15} />
      </IconBtn>
      <input
        ref={file}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0];
          if (!f) return;
          try {
            s.loadScene(JSON.parse(await f.text()));
          } catch {
            s.toast("Could not read scene file");
          }
          e.target.value = "";
        }}
      />
      <div className="mx-1 h-5 w-px bg-[#232a35]" />
      <IconBtn title="Toggle left panel" active={s.leftOpen} onClick={() => s.set({ leftOpen: !s.leftOpen })}>
        <PanelLeft size={15} />
      </IconBtn>
      <IconBtn title="Toggle timeline" active={s.timelineOpen} onClick={() => s.set({ timelineOpen: !s.timelineOpen })}>
        <PanelBottom size={15} />
      </IconBtn>
      <IconBtn title="Toggle right panel" active={s.rightOpen} onClick={() => s.set({ rightOpen: !s.rightOpen })}>
        <PanelRight size={15} />
      </IconBtn>
      <IconBtn title="Fullscreen" onClick={() => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen())}>
        <Maximize size={14} />
      </IconBtn>
    </header>
  );
}
