import { boundedFetch } from "./supabase/boundedFetch";
import { supabasePublishableKey, supabaseSecretKey, supabaseUrl } from "./supabase/env";
import { browserSupabaseConfig } from "./supabase/client";

/**
 * Live-editable provider credit prices, stored in Supabase `public.provider_prices`
 * (see supabase/provider-prices.sql).
 *
 * The A2E estimator (`a2eCreditPricing.ts`) carries built-in defaults transcribed
 * from the published pricing page. When Supabase is configured, active rows from
 * `provider_prices` override those defaults at runtime, so a rate change is a
 * table edit — no redeploy. When the table is unreachable (or Supabase is not
 * configured at all, e.g. local-only use), the built-in defaults apply unchanged,
 * so pricing never hard-fails because the table is missing.
 *
 * Reads go through PostgREST with the publishable key under a public-read RLS
 * policy (active rows only). The browser never writes to the table; updates are
 * made in the Supabase Table Editor / SQL editor or with the service-role key.
 * On the server the secret key is used as a read fallback when no publishable
 * key is configured (the pooled billing route), which is safe because the
 * query is a fixed, read-only select.
 */

export interface ProviderPriceConfig {
  url: string;
  key: string;
}

const CACHE_VERSION = 1;
const CACHE_KEY = "a2e-flow:provider-prices-v1";
const BROWSER_TTL_MS = 5 * 60 * 1000;
const SERVER_TTL_MS = 60 * 1000;
const RETRY_BACKOFF_MS = 15 * 1000;

let overrides = new Map<string, number>();
let lastFetchedAt = 0;
let lastExpiresAt = 0;
let lastAttemptAt = 0;
let inflight: Promise<boolean> | null = null;
const listeners = new Set<() => void>();

const defaultTtlMs = () => (typeof window === "undefined" ? SERVER_TTL_MS : BROWSER_TTL_MS);

function notify() {
  for (const listener of [...listeners]) {
    try { listener(); } catch { /* a broken listener must not break pricing */ }
  }
}

const validCredits = (value: unknown): number | null => {
  const amount = typeof value === "number" ? value : Number(value);
  return Number.isFinite(amount) && amount >= 0 ? amount : null;
};

/** Parse PostgREST rows into a price_key → credits map, dropping anything malformed. */
export function parseProviderPriceRows(rows: unknown): Record<string, number> {
  const prices: Record<string, number> = {};
  if (!Array.isArray(rows)) return prices;
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    const key = String((row as { price_key?: unknown }).price_key ?? "").trim();
    if (!key) continue;
    const credits = validCredits((row as { credits?: unknown }).credits);
    if (credits == null) continue;
    prices[key] = credits;
  }
  return prices;
}

interface ProviderPriceCache {
  prices: Record<string, number>;
  fetchedAt: number;
  expiresAt: number;
}

/** Parse and validate a localStorage cache payload. Returns null for anything unusable. */
export function parseProviderPriceCache(raw: string | null): ProviderPriceCache | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as ProviderPriceCache & { v?: unknown };
    if (parsed?.v !== CACHE_VERSION || !parsed.prices || typeof parsed.prices !== "object") return null;
    if (!Number.isFinite(parsed.fetchedAt) || !Number.isFinite(parsed.expiresAt)) return null;
    const prices: Record<string, number> = {};
    for (const [key, value] of Object.entries(parsed.prices)) {
      const credits = validCredits(value);
      if (!key.trim() || credits == null) return null;
      prices[key] = credits;
    }
    return { prices, fetchedAt: parsed.fetchedAt, expiresAt: parsed.expiresAt };
  } catch {
    return null;
  }
}

function browserStorage(): Storage | null {
  try {
    return typeof localStorage !== "undefined" ? localStorage : null;
  } catch {
    return null;
  }
}

function readCache(): ProviderPriceCache | null {
  const storage = browserStorage();
  if (!storage) return null;
  try {
    return parseProviderPriceCache(storage.getItem(CACHE_KEY));
  } catch {
    return null;
  }
}

function writeCache(fetchedAt: number, expiresAt: number) {
  const storage = browserStorage();
  if (!storage) return;
  try {
    storage.setItem(
      CACHE_KEY,
      JSON.stringify({ v: CACHE_VERSION, prices: Object.fromEntries(overrides), fetchedAt, expiresAt }),
    );
  } catch { /* quota / private mode — the in-memory map still applies */ }
}

function applyPrices(prices: Record<string, number>) {
  overrides = new Map(Object.entries(prices));
  notify();
}

/** Replace the runtime overrides (used by the loader and by tests). */
export function setProviderCreditOverrides(prices: Readonly<Record<string, number>>) {
  const clean: Record<string, number> = {};
  for (const [key, value] of Object.entries(prices)) {
    const credits = validCredits(value);
    if (key.trim() && credits != null) clean[key] = credits;
  }
  applyPrices(clean);
}

/** Drop all overrides and fetch bookkeeping (test isolation / explicit reset). */
export function clearProviderCreditOverrides() {
  overrides = new Map();
  lastFetchedAt = 0;
  lastExpiresAt = 0;
  lastAttemptAt = 0;
  inflight = null;
  notify();
}

/** The current DB override for a price key, or undefined when the table has no active row. */
export function providerCreditOverride(key: string): number | undefined {
  return overrides.get(key);
}

/** Read-only snapshot of the active overrides, for debugging and tests. */
export function getProviderCreditOverrides(): ReadonlyMap<string, number> {
  return overrides;
}

/** DB override when present, otherwise the estimator's built-in fallback. */
export function creditPrice(key: string, fallback: number): number {
  const override = overrides.get(key);
  return override != null ? override : fallback;
}

/** Subscribe to override changes (e.g. to re-render price displays after a refresh). */
export function subscribeProviderCreditOverrides(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

/**
 * Apply the browser's cached prices synchronously, so first paint already uses
 * last-known live rates. Returns true when a cache was applied. The loader is
 * expected to refresh them right after.
 */
export function hydrateProviderPricesFromCache(): boolean {
  const cached = readCache();
  if (!cached) return false;
  applyPrices(cached.prices);
  lastFetchedAt = cached.fetchedAt;
  lastExpiresAt = Math.max(cached.expiresAt, cached.fetchedAt);
  return true;
}

function resolveConfig(override?: ProviderPriceConfig | null): ProviderPriceConfig | null {
  if (override?.url && override?.key) return { url: override.url.trim(), key: override.key.trim() };
  if (typeof window !== "undefined") {
    const browser = browserSupabaseConfig();
    if (browser) return browser;
  } else {
    const publishable = supabasePublishableKey();
    if (publishable) return { url: supabaseUrl()!, key: publishable };
    const secret = supabaseSecretKey();
    if (secret) return { url: supabaseUrl()!, key: secret };
    return null;
  }
  const url = supabaseUrl();
  const key = supabasePublishableKey();
  return url && key ? { url, key } : null;
}

export interface LoadProviderPricesOptions {
  force?: boolean;
  ttlMs?: number;
  config?: ProviderPriceConfig | null;
  fetcher?: typeof fetch;
}

/**
 * Fetch active `provider_prices` rows and install them as overrides.
 * Never throws: on any failure the previous overrides (or the built-in
 * defaults, when there are none) stay in effect and false is returned.
 * Concurrent calls share one request; successful fetches are reused for the
 * TTL (5 min in the browser, 60 s on the server); failures back off briefly.
 */
export function loadProviderPrices(options: LoadProviderPricesOptions = {}): Promise<boolean> {
  if (inflight) return inflight;
  const now = Date.now();
  const ttlMs = options.ttlMs ?? defaultTtlMs();
  if (!options.force && lastFetchedAt > 0 && now < lastExpiresAt) return Promise.resolve(true);
  if (!options.force && lastAttemptAt > 0 && now - lastAttemptAt < RETRY_BACKOFF_MS) return Promise.resolve(false);

  inflight = (async () => {
    lastAttemptAt = Date.now();
    try {
      hydrateProviderPricesFromCache();
      const config = resolveConfig(options.config);
      if (!config) return false;
      const fetcher = options.fetcher ?? boundedFetch;
      const url = `${config.url.replace(/\/$/, "")}/rest/v1/provider_prices?select=price_key,credits&provider=eq.a2e&active=eq.true&limit=1000`;
      const response = await fetcher(url, {
        headers: { apikey: config.key, Authorization: `Bearer ${config.key}`, Accept: "application/json" },
        cache: "no-store",
      });
      if (!response.ok) return false;
      const rows: unknown = await response.json();
      if (!Array.isArray(rows)) return false;
      const fetchedAt = Date.now();
      const expiresAt = fetchedAt + ttlMs;
      applyPrices(parseProviderPriceRows(rows));
      lastFetchedAt = fetchedAt;
      lastExpiresAt = expiresAt;
      writeCache(fetchedAt, expiresAt);
      return true;
    } catch {
      return false;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}
