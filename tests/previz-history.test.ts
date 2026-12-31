import { beforeEach, describe, expect, it, vi } from "vitest";
import { useStore } from "../src/store";
import { renderApi } from "../src/scene/live";
import { refreshThumb } from "../src/ui/RightPanel";

vi.mock("@react-three/drei", () => ({ Html: vi.fn() }));
const state = useStore.getState;
beforeEach(() => {
  Object.assign(window, { setTimeout: vi.fn(), clearTimeout: vi.fn() });
  state().loadTemplate("p1-ceremony");
  useStore.setState({ past: [], future: [] });
});

describe("Distant Hills edit history", () => {
  it("retains redo across an asynchronous storyboard refresh, camera cuts and seeks", async () => {
    const hill = state().objects.find(o => o.name === "Distant Hills")!;
    state().setTransform(hill.id, { position: [2, 0, -200] });
    state().undo();
    expect(state().objects.find(o => o.id === hill.id)?.position).toEqual(hill.position);
    const shot = state().shots[1];
    const capture = refreshThumb(shot.id);
    expect(state().time).toBe(0);
    state().setTime(3);
    useStore.setState({ activeCameraId: shot.cameraId });
    renderApi.queue.shift()!.resolve("data:image/jpeg;base64,preview");
    await capture;
    expect(state().time).toBe(3);
    expect(state().shots[1].thumb).toBeTruthy();
    expect(state().future).toHaveLength(1);
    state().redo();
    expect(state().serialize().objects.find((o: typeof hill) => o.id === hill.id).position[0]).toBe(2);
  });

  it("separates transform channels and invalidates redo only on a new edit", () => {
    const o = state().objects[0];
    state().setTransform(o.id, { rotation: [1, 2, 3] });
    state().setTransform(o.id, { scale: [2, 2, 2] });
    state().undo();
    expect(state().objects[0].rotation).toEqual([1, 2, 3]);
    expect(state().objects[0].scale).toEqual(o.scale);
    state().redo();
    expect(state().objects[0].scale).toEqual([2, 2, 2]);
    state().undo();
    state().setTransform(o.id, { position: [4, 0, 0] });
    expect(state().future).toHaveLength(0);
  });

  it("opens the establishing shot without overriding an explicit imported camera", () => {
    state().loadTemplate("street");
    expect(state().activeCameraId).toBe(state().shots[0].cameraId);
    state().setActiveCamera(state().shots[1].cameraId);
    const saved = state().serialize();
    state().loadScene(saved);
    expect(state().activeCameraId).toBe(saved.activeCameraId);
  });

  it("rejects stale thumbnails after a scene change", () => {
    const shot = state().shots[0];
    state().loadTemplate("p1-office");
    const next = state();
    next.cacheThumbnail(shot, "stale");
    expect(state()).toBe(next);
    state().undo();
    expect(state().templateId).toBe("p1-ceremony");
    expect(state().shots[0]).toEqual(shot);
  });
});
