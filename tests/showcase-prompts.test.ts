import { describe, expect, it } from "vitest";
import { MODELS, defaultParams, getDef, normalizeParams } from "@/lib/registry";
import { SHOWCASE_PROMPTS, presetsForModel } from "@/lib/showcasePrompts";

/**
 * The showcase briefs are generation presets, so each one must be runnable
 * as-is: the model exists, the prompt fits its published limit, every
 * preset param is a real field whose value survives normalization (a value
 * outside the model's options would silently snap to the default), and the
 * duration is a segment the model actually bills.
 */
describe("showcase prompt library (per-model briefs)", () => {
  it("holds the full 31-brief collection with unique numbers, ids and titles", () => {
    expect(SHOWCASE_PROMPTS).toHaveLength(31);
    expect(SHOWCASE_PROMPTS.map((p) => p.number)).toEqual(
      Array.from({ length: 31 }, (_, i) => i + 1),
    );
    expect(new Set(SHOWCASE_PROMPTS.map((p) => p.id)).size).toBe(31);
    expect(new Set(SHOWCASE_PROMPTS.map((p) => p.name)).size).toBe(31);
    for (const p of SHOWCASE_PROMPTS) {
      expect(p.name.trim().length).toBeGreaterThan(0);
      expect(p.categoryLabel.trim().length).toBeGreaterThan(0);
      expect(p.prompt.trim().length).toBeGreaterThan(100);
      expect(p.duration).toBe(10);
    }
  });

  it("assigns briefs across the eight models, each with at least three", () => {
    const counts = new Map<string, number>();
    for (const p of SHOWCASE_PROMPTS) counts.set(p.modelId, (counts.get(p.modelId) ?? 0) + 1);
    expect([...counts.keys()].sort()).toEqual([
      "a2e-video", "happy-wan", "kling-2.6", "kling-3.0", "minimax-h3", "pixverse-v7", "seedance-2.5", "wan-3.0",
    ]);
    for (const n of counts.values()) expect(n).toBeGreaterThanOrEqual(3);
  });

  it("every brief targets a real video model with a prompt port", () => {
    for (const p of SHOWCASE_PROMPTS) {
      const def = getDef(p.modelId);
      expect(def, p.id).toBeDefined();
      expect(def!.kind).toBe("video");
      expect(MODELS).toContain(def);
      const promptPort = def!.ports.find((port) => port.id === "prompt");
      expect(promptPort?.textKey, p.id).toBeTruthy();
    }
  });

  it("every prompt fits its model's published prompt limit", () => {
    for (const p of SHOWCASE_PROMPTS) {
      const def = getDef(p.modelId)!;
      const limits = typeof def.textLimits === "function"
        ? def.textLimits(defaultParams(def))
        : def.textLimits ?? [];
      const limit = limits.find((t) => t.key === "prompt")?.max ?? Number.POSITIVE_INFINITY;
      expect(p.prompt.length, `${p.id} (${p.prompt.length} > ${limit})`).toBeLessThanOrEqual(limit);
    }
  });

  it("every preset param is a real field and survives normalization unchanged", () => {
    for (const p of SHOWCASE_PROMPTS) {
      const def = getDef(p.modelId)!;
      const fieldKeys = new Set(def.fields.map((f) => f.key));
      // A2E's negative prompt rides a text port, not a field.
      const portTextKeys = new Set(def.ports.map((port) => port.textKey).filter(Boolean));
      for (const key of Object.keys(p.params)) {
        expect(fieldKeys.has(key) || portTextKeys.has(key), `${p.id}: unknown param ${key}`).toBe(true);
      }
      const normalized = normalizeParams(def, { ...defaultParams(def), ...p.params });
      for (const [key, value] of Object.entries(p.params)) {
        expect(String(normalized[key]), `${p.id}: ${key}=${String(value)} snapped to ${String(normalized[key])}`)
          .toBe(String(value));
      }
      // Negative prompts ride the A2E port (≤200 chars, it truncates past that).
      if (p.negative) {
        expect(p.negative.length, p.id).toBeLessThanOrEqual(200);
        expect(p.modelId).toBe("a2e-video");
      }
    }
  });

  it("presetsForModel returns only that model's briefs, in collection order", () => {
    for (const p of SHOWCASE_PROMPTS) {
      const list = presetsForModel(p.modelId);
      expect(list.length).toBeGreaterThanOrEqual(3);
      expect(list.every((x) => x.modelId === p.modelId)).toBe(true);
      const numbers = list.map((x) => x.number);
      expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    }
    expect(presetsForModel("no-such-model")).toEqual([]);
  });
});
