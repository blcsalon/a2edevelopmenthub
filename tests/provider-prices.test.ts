import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getDef } from "@/lib/registry";
import { estimateA2eCredits, A2E_CREDIT_PRICE_DEFAULTS, type A2eCreditUnit } from "@/lib/a2eCreditPricing";
import {
  clearProviderCreditOverrides,
  creditPrice,
  getProviderCreditOverrides,
  hydrateProviderPricesFromCache,
  loadProviderPrices,
  parseProviderPriceCache,
  parseProviderPriceRows,
  providerCreditOverride,
  setProviderCreditOverrides,
} from "@/lib/providerPrices";

const def = (id: string) => {
  const model = getDef(id);
  if (!model) throw new Error(`Missing model ${id}`);
  return model;
};

const a2eVideo = (seconds = 5) => estimateA2eCredits(def("a2e-video"), {
  generation_mode: "image-to-video", model_version: "a2e", video_time: seconds, number_of_images: 1, image_url: "source.png",
});

afterEach(() => {
  clearProviderCreditOverrides();
  try { globalThis.localStorage?.removeItem("a2e-flow:provider-prices-v1"); } catch { /* no storage in some envs */ }
  vi.restoreAllMocks();
});

describe("provider_prices defaults and seed", () => {
  it("keeps every built-in default well-formed", () => {
    const units = new Set<string>(["per_second", "per_10_seconds", "per_image", "per_task", "flat", "per_4_photos", "surcharge_per_reference", "surcharge_per_extra_reference"] satisfies A2eCreditUnit[]);
    const entries = Object.entries(A2E_CREDIT_PRICE_DEFAULTS);
    expect(entries.length).toBeGreaterThan(100);
    for (const [key, row] of entries) {
      expect(key).toMatch(/^[a-z0-9][a-z0-9:._-]*$/);
      expect(Number.isFinite(row.credits) && row.credits >= 0, key).toBe(true);
      expect(units.has(row.unit), key).toBe(true);
      expect(row.label.trim(), key).not.toBe("");
      expect(row.endpoint.startsWith("/v1/"), key).toBe(true);
    }
  });

  it("seeds supabase/provider-prices.sql with exactly the built-in defaults", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/provider-prices.sql"), "utf8");
    const rowPattern = /^\s*\('((?:[^']|'')*)',\s*'a2e',\s*'((?:[^']|'')*)',\s*'((?:[^']|'')*)',\s*([0-9]+(?:\.[0-9]+)?),\s*'([a-z0-9_]+)'\)/gm;
    const seeded = new Map<string, { endpoint: string; label: string; credits: number; unit: string }>();
    for (const match of sql.matchAll(rowPattern)) {
      const unescape = (value: string) => value.replace(/''/g, "'");
      seeded.set(unescape(match[1]), {
        endpoint: unescape(match[2]),
        label: unescape(match[3]),
        credits: Number(match[4]),
        unit: match[5],
      });
    }
    expect([...seeded.keys()].sort()).toEqual(Object.keys(A2E_CREDIT_PRICE_DEFAULTS).sort());
    for (const [key, row] of seeded) {
      const fallback = A2E_CREDIT_PRICE_DEFAULTS[key];
      expect(row.credits, key).toBe(fallback.credits);
      expect(row.unit, key).toBe(fallback.unit);
      expect(row.endpoint, key).toBe(fallback.endpoint);
      expect(row.label, key).toBe(fallback.label);
    }
  });

  it("documents public read / service-role write access in the migration", () => {
    const sql = readFileSync(join(process.cwd(), "supabase/provider-prices.sql"), "utf8");
    expect(sql).toContain("grant select on table public.provider_prices to anon, authenticated");
    expect(sql).toContain("grant all on table public.provider_prices to service_role");
    expect(sql).toContain("enable row level security");
    expect(sql).toContain("on conflict (price_key) do nothing");
    expect(sql).not.toContain("grant insert");
    expect(sql).not.toContain("grant update");
    expect(sql).not.toContain("grant delete");
  });
});

describe("provider_prices overrides in the estimator", () => {
  it("uses built-in defaults when no override is loaded", () => {
    expect(a2eVideo()?.credits).toBe(30);
    expect(creditPrice("a2e-video:a2e", 6)).toBe(6);
    expect(providerCreditOverride("a2e-video:a2e")).toBeUndefined();
  });

  it("lets a table rate replace the default without touching other rates", () => {
    setProviderCreditOverrides({ "a2e-video:a2e": 10 });
    expect(providerCreditOverride("a2e-video:a2e")).toBe(10);
    expect(a2eVideo()?.credits).toBe(50);
    expect(a2eVideo()?.basis).toContain("10 credits/s");
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "image-to-video", model_version: "a2e-v2", video_time: 5, number_of_images: 1,
    })?.credits).toBe(40);
    clearProviderCreditOverrides();
    expect(a2eVideo()?.credits).toBe(30);
  });

  it("treats a 0 override as a real free price, not as missing", () => {
    setProviderCreditOverrides({ "grok-image:grok-imagine-image-2.0": 0, "voice-clone:cartesia": 0 });
    expect(estimateA2eCredits(def("grok-image"), {})?.credits).toBe(0);
    expect(estimateA2eCredits(def("voice-clone"), { model: "cartesia" })?.credits).toBe(0);
  });

  it("applies surcharge overrides only where the branch charges them", () => {
    setProviderCreditOverrides({ "seedream:5.5:reference-surcharge": 10 });
    expect(estimateA2eCredits(def("seedream"), {
      model_type: "seedream", model_version: "5.5", resolution: "1.5K", max_images: 2,
      input_images: ["a", "b"],
    })?.credits).toBe(64); // (12 + 2×10) × 2, instead of the default (12 + 2×4) × 2 = 40
  });

  it("prices a previously unpriced combination when the table adds a row for it", () => {
    expect(estimateA2eCredits(def("a2e-image"), { model_type: "a2e-v3", resolution: "4K" })).toBeNull();
    setProviderCreditOverrides({ "a2e-image:a2e-v3:4k": 40 });
    expect(estimateA2eCredits(def("a2e-image"), { model_type: "a2e-v3", resolution: "4K" })?.credits).toBe(40);
  });

  it("rejects invalid override values instead of poisoning estimates", () => {
    setProviderCreditOverrides({ "a2e-video:a2e": -5, "a2e-video:a2e-v2": Number.NaN, "": 3 });
    expect(getProviderCreditOverrides().size).toBe(0);
    expect(a2eVideo()?.credits).toBe(30);
  });
});

describe("provider_prices row and cache parsing", () => {
  it("parses PostgREST rows, including numeric-string credits, and drops malformed rows", () => {
    expect(parseProviderPriceRows([
      { price_key: "a", credits: 12 },
      { price_key: "b", credits: "12.5" },
      { price_key: "c", credits: -1 },
      { price_key: "d", credits: "abc" },
      { price_key: "", credits: 5 },
      { credits: 5 },
      null,
      "junk",
      { price_key: "a", credits: 99 },
    ])).toEqual({ a: 99, b: 12.5 });
    expect(parseProviderPriceRows(null)).toEqual({});
    expect(parseProviderPriceRows({ price_key: "a", credits: 1 })).toEqual({});
  });

  it("validates the localStorage cache payload strictly", () => {
    const good = JSON.stringify({ v: 1, prices: { "a2e-video:a2e": 9 }, fetchedAt: 100, expiresAt: 200 });
    expect(parseProviderPriceCache(good)).toEqual({ prices: { "a2e-video:a2e": 9 }, fetchedAt: 100, expiresAt: 200 });
    expect(parseProviderPriceCache(JSON.stringify({ v: 2, prices: {}, fetchedAt: 1, expiresAt: 2 }))).toBeNull();
    expect(parseProviderPriceCache(JSON.stringify({ v: 1, prices: { a: -1 }, fetchedAt: 1, expiresAt: 2 }))).toBeNull();
    expect(parseProviderPriceCache(JSON.stringify({ v: 1, prices: { a: 1 }, fetchedAt: "x", expiresAt: 2 }))).toBeNull();
    expect(parseProviderPriceCache("not json")).toBeNull();
    expect(parseProviderPriceCache(null)).toBeNull();
  });
});

describe("loadProviderPrices", () => {
  const config = { url: "https://example.supabase.co", key: "test-publishable-key" };
  const okResponse = (rows: unknown) => ({ ok: true, status: 200, json: async () => rows }) as Response;

  it("fetches, installs, caches and respects the TTL", async () => {
    const fetcher = vi.fn(async () => okResponse([{ price_key: "a2e-video:a2e", credits: "9" }]));
    expect(await loadProviderPrices({ config, fetcher: fetcher as unknown as typeof fetch })).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(1);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toContain("/rest/v1/provider_prices?");
    expect(url).toContain("provider=eq.a2e");
    expect((init.headers as Record<string, string>).apikey).toBe("test-publishable-key");
    expect(a2eVideo()?.credits).toBe(45);

    expect(await loadProviderPrices({ config, fetcher: fetcher as unknown as typeof fetch })).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(1); // within TTL: no refetch

    expect(await loadProviderPrices({ config, force: true, fetcher: fetcher as unknown as typeof fetch })).toBe(true);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it("hydrates from the browser cache after overrides are cleared", async () => {
    const fetcher = vi.fn(async () => okResponse([{ price_key: "a2e-video:a2e", credits: 9 }]));
    expect(await loadProviderPrices({ config, fetcher: fetcher as unknown as typeof fetch })).toBe(true);
    clearProviderCreditOverrides();
    expect(providerCreditOverride("a2e-video:a2e")).toBeUndefined();
    expect(hydrateProviderPricesFromCache()).toBe(true);
    expect(providerCreditOverride("a2e-video:a2e")).toBe(9);
  });

  it("never throws: failures keep the defaults and report false", async () => {
    const throwing = vi.fn(async () => { throw new Error("network down"); });
    expect(await loadProviderPrices({ config, fetcher: throwing as unknown as typeof fetch })).toBe(false);
    expect(a2eVideo()?.credits).toBe(30);

    clearProviderCreditOverrides();
    const notOk = vi.fn(async () => ({ ok: false, status: 500, json: async () => [] }) as Response);
    expect(await loadProviderPrices({ config, fetcher: notOk as unknown as typeof fetch })).toBe(false);
    expect(a2eVideo()?.credits).toBe(30);
  });

  it("returns false without network when Supabase is not configured", async () => {
    const fetcher = vi.fn(async () => okResponse([]));
    // No config and no env in the test environment: resolution must fail closed to defaults.
    expect(await loadProviderPrices({ fetcher: fetcher as unknown as typeof fetch })).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });
});
