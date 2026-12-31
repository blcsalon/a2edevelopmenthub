import { Component, lazy, Suspense, useEffect, type ReactNode } from "react";
import { useStore } from "./store";
import TopBar from "./ui/TopBar";
import LeftPanel from "./ui/LeftPanel";
import RightPanel from "./ui/RightPanel";
import Timeline from "./ui/Timeline";
import Overlay from "./ui/Overlay";
import { useResize } from "./ui/kit";
import { viewApi } from "./scene/live";
import { refreshThumb } from "./ui/RightPanel";

const Viewport = lazy(() => import("./scene/Viewport"));

class ViewportErrorBoundary extends Component<{ children: ReactNode }, { error: boolean }> {
  state = { error: false };
  static getDerivedStateFromError() { return { error: true }; }
  componentDidCatch(error: unknown) { console.error("Previz 3D viewport failed to load:", error); }
  render() {
    if (this.state.error) return (
      <div className="flex h-full items-center justify-center bg-[#0f1217] p-6 text-center text-sm text-zinc-300">
        <div className="max-w-md space-y-2"><div className="font-semibold text-amber-300">3D viewport failed to load</div><p className="text-zinc-400">The editor panels are still available. Check the browser console for the viewport loading error, then reload the studio.</p></div>
      </div>
    );
    return this.props.children;
  }
}


function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      const s = useStore.getState();
      const k = e.key.toLowerCase();
      const mod = e.ctrlKey || e.metaKey;
      if (mod && k === "z") {
        e.preventDefault();
        e.shiftKey ? s.redo() : s.undo();
        return;
      }
      if (mod && k === "y") {
        e.preventDefault();
        s.redo();
        return;
      }
      if (mod && k === "d") {
        e.preventDefault();
        if (s.selectedId) s.duplicateObject(s.selectedId);
        return;
      }
      if (mod) return;
      switch (k) {
        case " ":
          e.preventDefault();
          if (document.activeElement instanceof HTMLButtonElement) document.activeElement.blur();
          if (!s.playing && s.time >= s.duration - 0.01) s.setTime(0);
          s.set({ playing: !s.playing });
          break;
        case "w":
          s.set({ gizmo: "translate" });
          break;
        case "e":
          s.set({ gizmo: "rotate" });
          break;
        case "r":
          s.set({ gizmo: "scale" });
          break;
        case "1":
          s.setView("persp");
          break;
        case "2":
          s.setView("top");
          break;
        case "3":
          s.setView("front");
          break;
        case "4":
          s.setView("side");
          break;
        case "5":
          s.setView("camera");
          break;
        case "f":
          viewApi.focusSelected();
          break;
        case "k":
          if (s.selectedId) {
            s.addKey(s.selectedId);
            s.toast("Keyframe set");
          }
          break;
        case "g":
          s.set({ snap: { ...s.snap, on: !s.snap.on } });
          break;
        case "h":
          s.set({ showHelpers: !s.showHelpers });
          break;
        case "p":
          s.set({ pip: !s.pip });
          break;
        case "delete":
        case "backspace":
          if (s.selectedId) s.removeObject(s.selectedId);
          break;
        case "escape":
          s.select(null);
          break;
        case "arrowright":
          s.setTime(s.time + 1 / s.fps);
          break;
        case "arrowleft":
          s.setTime(s.time - 1 / s.fps);
          break;
        case "home":
          s.setTime(0);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}

/** generate storyboard thumbnails for any shot that lacks one */
function useAutoThumbs() {
  useEffect(() => {
    let cancelled = false;
    let timer = 0;
    const failed = new Set<string>();
    const run = async () => {
      if (cancelled) return;
      const state = useStore.getState();
      if (state.playing) {
        timer = window.setTimeout(run, 5000);
        return;
      }
      const shot = state.shots.find((item) => !item.thumb && item.cameraId && !failed.has(item.id));
      if (!shot) return;
      try {
        await refreshThumb(shot.id);
        if (!useStore.getState().shots.find((item) => item.id === shot.id)?.thumb) failed.add(shot.id);
      } catch {
        failed.add(shot.id);
      }
      // Generate only one thumbnail per idle window so scene setup and interaction
      // remain responsive while the 3D renderer is warming up.
      if (!cancelled) timer = window.setTimeout(run, 5000);
    };
    timer = window.setTimeout(run, 7000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);
}

function ViewportArea() {
  const [ref, size] = useResize<HTMLDivElement>();
  return (
    <div ref={ref} className="relative min-h-0 flex-1 overflow-hidden bg-[#0f1217]">
      <ViewportErrorBoundary>
        <Suspense fallback={<div className="flex h-full items-center justify-center bg-[#0f1217] text-xs text-zinc-400">Loading 3D engine…</div>}>
          <Viewport />
        </Suspense>
      </ViewportErrorBoundary>
      <Overlay w={size.w} h={size.h} />
    </div>
  );
}

export default function App() {
  useShortcuts();
  useAutoThumbs();

  // Keep the active camera synchronized with the shot under the timeline playhead.
  // This runs for both playback and manual timeline scrubbing.
  useEffect(() => {
    const syncCameraToPlayhead = () => {
      const state = useStore.getState();
      if (!state.shots.length) return;
      const activeShot = [...state.shots]
        .filter((shot) => state.time >= shot.start && state.time < shot.end && shot.cameraId)
        .sort((a, b) => b.start - a.start)[0];
      if (activeShot?.cameraId && activeShot.cameraId !== state.activeCameraId) {
        useStore.setState({ activeCameraId: activeShot.cameraId });
      }
    };
    syncCameraToPlayhead();
    return useStore.subscribe((state, previous) => {
      if (state.time !== previous.time && state.frameToken === previous.frameToken && state.past === previous.past) syncCameraToPlayhead();
    });
  }, []);
  const leftOpen = useStore((s) => s.leftOpen);
  const rightOpen = useStore((s) => s.rightOpen);
  const tlOpen = useStore((s) => s.timelineOpen);
  return (
    <div className="flex h-screen w-screen select-none flex-col overflow-hidden bg-[#0a0c10] text-zinc-200">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        {leftOpen && <LeftPanel />}
        <main className="flex min-w-0 flex-1 flex-col">
          <ViewportArea />
          {tlOpen && (
            <div className="h-[236px] shrink-0 border-t border-[#1d232d]">
              <Timeline />
            </div>
          )}
        </main>
        {rightOpen && <RightPanel />}
      </div>
    </div>
  );
}
