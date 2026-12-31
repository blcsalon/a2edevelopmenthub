import { beforeAll, describe, expect, it, vi } from "vitest";
import { makeSampled, sampleObject } from "../src/anim";
import { CATALOG, CATEGORIES, MODEL_META, getAsset } from "../src/assets/meta";
import { MODEL_COMPONENTS } from "../src/assets/registry";
import { createObject } from "../src/scene/factory";
import { ALL_TEMPLATES, PACK1, TEMPLATE_VIEWS } from "../src/scene/packs";
import { useStore } from "../src/store";

// Grip labels import Drei's browser-only HTML overlay.
vi.mock("@react-three/drei", () => ({ Html: vi.fn() }));

describe("Expansion Pack 1", () => {
  beforeAll(() => {
    Object.assign(window, { setTimeout: vi.fn(), clearTimeout: vi.fn() });
  });

  it("registers both packs alongside the original studio", () => {
    expect(PACK1.map(t => t.id)).toEqual([
      "p1-ceremony", "p1-reception", "p1-volcano", "p1-seaside",
      "p1-villa", "p1-salon", "p1-office", "p1-boardroom",
    ]);
    expect(ALL_TEMPLATES.some(t => t.id === "street")).toBe(true);
    expect(new Set(ALL_TEMPLATES.map(t => t.id)).size).toBe(ALL_TEMPLATES.length);
    const categories = new Set(CATEGORIES.map(c => c.id));
    for (const asset of CATALOG) {
      expect(getAsset(asset.id)).toBe(asset);
      expect(categories.has(asset.category)).toBe(true);
      expect(MODEL_META[asset.model]).toBeDefined();
      expect(MODEL_COMPONENTS[asset.model]).toBeDefined();
      expect(createObject(asset.id)?.model).toBe(asset.model);
    }
  });

  it("keeps legacy rooms and view framing when undoing a template load", () => {
    const store = useStore.getState;
    const room = createObject("s-room")!;
    store().loadScene({ version: 2, objects: [room] });
    store().loadTemplate("p1-office");
    expect(store().objects.find(o => o.model === "room")?.params.cutaway).toBe(true);
    store().undo();
    expect(store().templateId).toBeUndefined();
    expect(store().objects).toEqual([room]);
    expect(room.params.cutaway).toBeFalsy();
    store().redo();
    expect(store().templateId).toBe("p1-office");
  });

  it.each(PACK1)("loads, samples and restores $id", template => {
    const store = useStore.getState;
    store().loadTemplate(template.id);
    expect(TEMPLATE_VIEWS.has(template.id)).toBe(true);
    const { objects, shots, activeCameraId, duration } = store();
    expect(new Set(objects.map(o => o.id)).size).toBe(objects.length);
    const cameras = objects.filter(o => o.model === "cinecam").map(o => o.id);
    expect(cameras).toContain(activeCameraId);
    expect(shots.length).toBeGreaterThan(0);
    for (const shot of shots) expect(cameras).toContain(shot.cameraId);
    expect(objects.some(o => o.keys.length > 1)).toBe(true);
    for (const obj of objects) {
      expect(getAsset(obj.assetId).model).toBe(obj.model);
      for (const time of [0, duration / 2, duration, ...obj.keys.map(k => k.t)]) {
        const s = sampleObject(obj, time, makeSampled());
        expect([...s.position, ...s.quaternion, ...s.scale, ...Object.values(s.params)].every(Number.isFinite)).toBe(true);
      }
    }
    const json = JSON.stringify(store().serialize());
    store().newScene();
    store().loadScene(JSON.parse(json));
    expect(store().templateId).toBe(template.id);
    expect(JSON.stringify(store().serialize())).toBe(json);
  });
});
