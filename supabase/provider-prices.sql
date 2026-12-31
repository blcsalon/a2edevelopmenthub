-- A2E provider credit prices — live-editable rate table.
-- Run in the Supabase SQL editor (after supabase/schema.sql). Idempotent:
-- safe to re-run; the seed uses ON CONFLICT DO NOTHING, so re-running never
-- overwrites prices you have edited in the table.
--
-- HOW TO UPDATE A PRICE (no redeploy):
--   Supabase Dashboard → Table Editor → provider_prices → edit the `credits`
--   value (or set `active = false` to fall back to the built-in default).
--   The app reads active rows at boot (browser cache 5 min) and the pooled
--   billing route re-reads them server-side (60 s cache), so edits go live
--   within minutes. Inserts are limited to the service role / SQL editor:
--   the app itself only ever reads this table.
--
-- Each row is one A2E credit rate keyed by `price_key`
-- (e.g. 'seedance:standard:720p' = 80 credits per second). The estimator in
-- src/lib/a2eCreditPricing.ts looks rates up by these keys and falls back to
-- its built-in defaults (A2E_CREDIT_PRICE_DEFAULTS) when a row is missing or
-- inactive, so the table can also be emptied safely. A test
-- (tests/provider-prices.test.ts) fails if the seed below drifts from the
-- built-in defaults.
--
-- Adding a row for a combination that has no built-in default (for example a
-- new resolution the estimator branch already reaches) prices that
-- combination immediately. Brand-new endpoints/models still need code.

create table if not exists public.provider_prices (
  price_key text primary key check (price_key ~ '^[a-z0-9][a-z0-9:._-]*$'),
  provider text not null default 'a2e' check (provider in ('a2e', 'cheapdev')),
  endpoint text not null default '',
  label text not null default '',
  credits numeric(14,4) not null check (credits >= 0),
  unit text not null check (unit in (
    'per_second', 'per_10_seconds', 'per_image', 'per_task', 'flat', 'per_4_photos',
    'surcharge_per_reference', 'surcharge_per_extra_reference'
  )),
  active boolean not null default true,
  note text not null default '',
  updated_at timestamptz not null default now(),
  updated_by text
);

-- Databases created before the TTS/Seed Audio rates existed carry the narrower
-- unit check above from their original CREATE TABLE (which IF NOT EXISTS skips),
-- so widen it in place; safe to re-run.
alter table public.provider_prices drop constraint if exists provider_prices_unit_check;
alter table public.provider_prices add constraint provider_prices_unit_check check (unit in (
  'per_second', 'per_10_seconds', 'per_image', 'per_task', 'flat', 'per_4_photos',
  'surcharge_per_reference', 'surcharge_per_extra_reference'
));

create index if not exists provider_prices_provider_active_idx
  on public.provider_prices (provider, active);

comment on table public.provider_prices is
  'Live-editable A2E credit rates. The app reads active rows (price_key -> credits) and falls back to built-in defaults in src/lib/a2eCreditPricing.ts.';
comment on column public.provider_prices.price_key is
  'Estimator lookup key, e.g. seedance:standard:720p, kling-video:3.0:pro-sound, seedream:5.5:reference-surcharge.';
comment on column public.provider_prices.credits is
  'Rate in provider credits for the row unit. 0 means free.';
comment on column public.provider_prices.unit is
  'per_second | per_10_seconds | per_image | per_task | flat | per_4_photos | surcharge_per_reference | surcharge_per_extra_reference';
comment on column public.provider_prices.active is
  'Inactive rows are ignored by the app, which then uses the built-in default for that key.';

-- Least-privilege grants: the app (anon / authenticated, via the publishable
-- key) may only read; writes are reserved for service_role and the SQL editor.
revoke all on table public.provider_prices from anon, authenticated, public;
grant select on table public.provider_prices to anon, authenticated;
grant all on table public.provider_prices to service_role;

alter table public.provider_prices enable row level security;

drop policy if exists "public read active provider prices" on public.provider_prices;
create policy "public read active provider prices"
  on public.provider_prices for select
  to anon, authenticated
  using (active = true);

-- Keep updated_at honest when prices are edited in the Table Editor.
create or replace function public.provider_prices_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists provider_prices_touch_updated_at on public.provider_prices;
create trigger provider_prices_touch_updated_at
  before update on public.provider_prices
  for each row execute function public.provider_prices_touch_updated_at();

-- Seed: the published A2E rates, matching A2E_CREDIT_PRICE_DEFAULTS in
-- src/lib/a2eCreditPricing.ts (guarded by tests/provider-prices.test.ts).
insert into public.provider_prices (price_key, provider, endpoint, label, credits, unit)
values
  ('a2e-video:a2e', 'a2e', '/v1/userImage2Video/start', 'A2E V1 video', 6, 'per_second'),
  ('a2e-video:a2e-v2-flash', 'a2e', '/v1/userImage2Video/start', 'A2E V2 Flash video', 6, 'per_second'),
  ('a2e-video:a2e-v2', 'a2e', '/v1/userImage2Video/start', 'A2E V2 video', 8, 'per_second'),
  ('seedance:standard:480p', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 480p', 40, 'per_second'),
  ('seedance:standard:720p', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 720p', 80, 'per_second'),
  ('seedance:standard:1080p', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 1080p', 185, 'per_second'),
  ('seedance:standard:4k', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 4K', 380, 'per_second'),
  ('seedance:fast:480p', 'a2e', '/v1/seedance2Video/start', 'Seedance fast 480p', 15, 'per_second'),
  ('seedance:fast:720p', 'a2e', '/v1/seedance2Video/start', 'Seedance fast 720p', 30, 'per_second'),
  ('seedance:mini:480p', 'a2e', '/v1/seedance2Video/start', 'Seedance mini 480p', 8, 'per_second'),
  ('seedance:mini:720p', 'a2e', '/v1/seedance2Video/start', 'Seedance mini 720p', 15, 'per_second'),
  ('seedance:2.5:480p', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 480p', 50, 'per_second'),
  ('seedance:2.5:720p', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 720p', 115, 'per_second'),
  ('seedance:2.5:1080p', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 1080p', 280, 'per_second'),
  ('seedance:2.5:4k', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 4K', 460, 'per_second'),
  ('seedance:2.5-flash:480p', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 Flash 480p', 35, 'per_second'),
  ('seedance:2.5-flash:720p', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 Flash 720p', 76, 'per_second'),
  ('seedance:standard:480p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 480p (with reference video)', 24, 'per_second'),
  ('seedance:standard:720p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 720p (with reference video)', 50, 'per_second'),
  ('seedance:standard:1080p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 1080p (with reference video)', 115, 'per_second'),
  ('seedance:standard:4k:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance standard 4K (with reference video)', 230, 'per_second'),
  ('seedance:fast:480p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance fast 480p (with reference video)', 30, 'per_second'),
  ('seedance:fast:720p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance fast 720p (with reference video)', 60, 'per_second'),
  ('seedance:mini:480p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance mini 480p (with reference video)', 15, 'per_second'),
  ('seedance:mini:720p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance mini 720p (with reference video)', 30, 'per_second'),
  ('seedance:2.5:480p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 480p (with reference video)', 50, 'per_second'),
  ('seedance:2.5:720p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 720p (with reference video)', 115, 'per_second'),
  ('seedance:2.5:1080p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 1080p (with reference video)', 280, 'per_second'),
  ('seedance:2.5:4k:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 4K (with reference video)', 280, 'per_second'),
  ('seedance:2.5-flash:720p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 Flash 720p (with reference video)', 50, 'per_second'),
  ('seedance:2.5-flash:480p:with-video', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.5 Flash 480p (with reference video)', 21, 'per_second'),
  ('seedance:2.6:720p', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.6 720p', 130, 'per_second'),
  ('seedance:2.6:1080p', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.6 1080p', 315, 'per_second'),
  ('seedance:2.6:4k', 'a2e', '/v1/seedance2Video/start', 'Seedance 2.6 4K', 510, 'per_second'),
  ('kling-video:3.0-fast:720p', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 Fast 720p', 35, 'per_second'),
  ('kling-video:3.0-fast:1080p', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 Fast 1080p', 45, 'per_second'),
  ('kling-video:4.0-ref:720p', 'a2e', '/v1/klingVideo/start', 'Kling 4.0 Reference to Video 720p', 100, 'per_second'),
  ('kling-video:4.0-ref:1080p', 'a2e', '/v1/klingVideo/start', 'Kling 4.0 Reference to Video 1080p', 150, 'per_second'),
  ('kling-video:4.0-flash-ref:720p', 'a2e', '/v1/klingVideo/start', 'Kling 4.0 Flash Reference to Video 720p', 70, 'per_second'),
  ('kling-video:4.5-preview:480p', 'a2e', '/v1/klingVideo/start', 'Kling 4.5 Preview 480p', 35, 'per_second'),
  ('kling-video:4.5-preview:1080p', 'a2e', '/v1/klingVideo/start', 'Kling 4.5 Preview 1080p', 125, 'per_second'),
  ('kling-video:3.0:4k', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 4K (non motion-control)', 140, 'per_second'),
  ('kling-video:2.6-motion-control:std', 'a2e', '/v1/klingVideo/start', 'Kling 2.6 motion control std', 40, 'per_second'),
  ('kling-video:2.6-motion-control:pro', 'a2e', '/v1/klingVideo/start', 'Kling 2.6 motion control pro', 55, 'per_second'),
  ('kling-video:3.0-motion-control:std', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 motion control std', 41, 'per_second'),
  ('kling-video:3.0-motion-control:pro', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 motion control pro', 55, 'per_second'),
  ('kling-video:2.6:std', 'a2e', '/v1/klingVideo/start', 'Kling 2.6 std', 20, 'per_second'),
  ('kling-video:2.6:pro', 'a2e', '/v1/klingVideo/start', 'Kling 2.6 pro', 35, 'per_second'),
  ('kling-video:2.6:pro-sound', 'a2e', '/v1/klingVideo/start', 'Kling 2.6 pro with sound', 75, 'per_second'),
  ('kling-video:3.0:std', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 std', 27, 'per_second'),
  ('kling-video:3.0:std-sound', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 std with sound', 40, 'per_second'),
  ('kling-video:3.0:pro', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 pro', 35, 'per_second'),
  ('kling-video:3.0:pro-sound', 'a2e', '/v1/klingVideo/start', 'Kling 3.0 pro with sound', 55, 'per_second'),
  ('pixverse-v7:480p', 'a2e', '/v1/pixverseV7Video/start', 'PixVerse V7 480p', 20, 'per_second'),
  ('pixverse-v7:720p', 'a2e', '/v1/pixverseV7Video/start', 'PixVerse V7 720p', 40, 'per_second'),
  ('pixverse-v7:1080p', 'a2e', '/v1/pixverseV7Video/start', 'PixVerse V7 1080p', 75, 'per_second'),
  ('pixverse-v7:2k', 'a2e', '/v1/pixverseV7Video/start', 'PixVerse V7 2K', 135, 'per_second'),
  ('kling-omni:std', 'a2e', '/v1/klingOmni/start', 'Kling 3.0 Omni std', 45, 'per_second'),
  ('kling-omni:pro', 'a2e', '/v1/klingOmni/start', 'Kling 3.0 Omni pro', 57, 'per_second'),
  ('kling-omni:4k', 'a2e', '/v1/klingOmni/start', 'Kling 3.0 Omni 4K', 140, 'per_second'),
  ('wan-video:wan2.5-i2v-preview:480p', 'a2e', '/v1/userWan25/start', 'Wan 2.5 i2v preview 480p', 15, 'per_second'),
  ('wan-video:wan2.5-i2v-preview:720p', 'a2e', '/v1/userWan25/start', 'Wan 2.5 i2v preview 720p', 30, 'per_second'),
  ('wan-video:wan2.5-i2v-preview:1080p', 'a2e', '/v1/userWan25/start', 'Wan 2.5 i2v preview 1080p', 38, 'per_second'),
  ('wan-video:wan2.6-i2v:480p', 'a2e', '/v1/userWan25/start', 'Wan 2.6 i2v 480p', 15, 'per_second'),
  ('wan-video:wan2.6-i2v:720p', 'a2e', '/v1/userWan25/start', 'Wan 2.6 i2v 720p', 30, 'per_second'),
  ('wan-video:wan2.6-i2v:1080p', 'a2e', '/v1/userWan25/start', 'Wan 2.6 i2v 1080p', 38, 'per_second'),
  ('wan-video:wan2.6-i2v-flash:480p', 'a2e', '/v1/userWan25/start', 'Wan 2.6 i2v flash 480p', 15, 'per_second'),
  ('wan-video:wan2.6-i2v-flash:720p', 'a2e', '/v1/userWan25/start', 'Wan 2.6 i2v flash 720p', 30, 'per_second'),
  ('wan-video:wan2.6-i2v-flash:1080p', 'a2e', '/v1/userWan25/start', 'Wan 2.6 i2v flash 1080p', 38, 'per_second'),
  ('wan-video:wan2.7-i2v:720p', 'a2e', '/v1/userWan25/start', 'Wan 2.7 i2v 720p', 30, 'per_second'),
  ('wan-video:wan2.7-i2v:1080p', 'a2e', '/v1/userWan25/start', 'Wan 2.7 i2v 1080p', 45, 'per_second'),
  ('wan-video:wan2.7-i2v-spicy:720p', 'a2e', '/v1/userWanSpicy/start', 'Wan 2.7 i2v spicy 720p', 50, 'per_second'),
  ('wan-video:wan2.7-i2v-spicy:1080p', 'a2e', '/v1/userWanSpicy/start', 'Wan 2.7 i2v spicy 1080p', 75, 'per_second'),
  ('wan-video:wan2.2-i2v-spicy:480p', 'a2e', '/v1/userWanSpicy/start', 'Wan 2.2 i2v spicy 480p', 10, 'per_second'),
  ('wan-video:wan2.2-i2v-spicy:720p', 'a2e', '/v1/userWanSpicy/start', 'Wan 2.2 i2v spicy 720p', 20, 'per_second'),
  ('wan-3.0:wan3.0-video:480p', 'a2e', '/v1/userWan30/start', 'Wan 3.0 standard 480p', 13, 'per_second'),
  ('wan-3.0:wan3.0-video:720p', 'a2e', '/v1/userWan30/start', 'Wan 3.0 standard 720p', 25, 'per_second'),
  ('wan-3.0:wan3.0-video:1080p', 'a2e', '/v1/userWan30/start', 'Wan 3.0 standard 1080p', 50, 'per_second'),
  ('wan-3.0:wan3.0-video-prime:480p', 'a2e', '/v1/userWan30/start', 'Wan 3.0 Prime 480p', 21, 'per_second'),
  ('wan-3.0:wan3.0-video-prime:720p', 'a2e', '/v1/userWan30/start', 'Wan 3.0 Prime 720p', 42, 'per_second'),
  ('wan-3.0:wan3.0-video-prime:1080p', 'a2e', '/v1/userWan30/start', 'Wan 3.0 Prime 1080p', 84, 'per_second'),
  ('happy-wan:480p', 'a2e', '/v1/happyWanVideo/start', 'Happy Wan 480p', 25, 'per_second'),
  ('happy-wan:720p', 'a2e', '/v1/happyWanVideo/start', 'Happy Wan 720p', 50, 'per_second'),
  ('happy-wan:1080p', 'a2e', '/v1/happyWanVideo/start', 'Happy Wan 1080p', 100, 'per_second'),
  ('happyhorse:480p', 'a2e', '/v1/userHappyhorseVideo/start', 'HappyHorse 480p', 25, 'per_second'),
  ('happyhorse:720p', 'a2e', '/v1/userHappyhorseVideo/start', 'HappyHorse 720p', 45, 'per_second'),
  ('happyhorse:1080p', 'a2e', '/v1/userHappyhorseVideo/start', 'HappyHorse 1080p', 55, 'per_second'),
  ('minimax-h3:768p', 'a2e', '/v1/minimaxH3Video/start', 'MiniMax H3 768p', 40, 'per_second'),
  ('minimax-h3:2k', 'a2e', '/v1/minimaxH3Video/start', 'MiniMax H3 2K', 65, 'per_second'),
  ('grok-video:1.5', 'a2e', '/v1/grokVideo/start', 'Grok Imagine Video 1.5', 40, 'per_second'),
  ('grok-video:legacy', 'a2e', '/v1/grokVideo/start', 'Grok Imagine Video legacy', 40, 'per_second'),
  ('gpt-image:gpt-image-1.5:medium', 'a2e', '/v1/userGptImage/start', 'GPT Image 1.5 medium', 20, 'per_image'),
  ('gpt-image:gpt-image-1.5:high', 'a2e', '/v1/userGptImage/start', 'GPT Image 1.5 high', 55, 'per_image'),
  ('gpt-image:gpt-image-2:1k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2 1K', 20, 'per_image'),
  ('gpt-image:gpt-image-2:2k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2 2K', 25, 'per_image'),
  ('gpt-image:gpt-image-2:4k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2 4K', 45, 'per_image'),
  ('gpt-image:gpt-image-2.5-flare:1k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.5 Flare 1K', 20, 'per_image'),
  ('gpt-image:gpt-image-2.5-flare:2k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.5 Flare 2K', 25, 'per_image'),
  ('gpt-image:gpt-image-2.5-flare:4k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.5 Flare 4K', 45, 'per_image'),
  ('gpt-image:gpt-image-2.5-sunburst:1k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.5 Sunburst 1K', 20, 'per_image'),
  ('gpt-image:gpt-image-2.5-sunburst:2k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.5 Sunburst 2K', 25, 'per_image'),
  ('gpt-image:gpt-image-2.5-sunburst:4k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.5 Sunburst 4K', 45, 'per_image'),
  ('gpt-image:gpt-image-2.6-flare:1k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Flare 1K', 20, 'per_image'),
  ('gpt-image:gpt-image-2.6-flare:2k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Flare 2K', 40, 'per_image'),
  ('gpt-image:gpt-image-2.6-flare:4k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Flare 4K', 67, 'per_image'),
  ('gpt-image:gpt-image-2.6-sunburst:1k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Sunburst 1K', 20, 'per_image'),
  ('gpt-image:gpt-image-2.6-sunburst:2k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Sunburst 2K', 40, 'per_image'),
  ('gpt-image:gpt-image-2.6-sunburst:4k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Sunburst 4K', 67, 'per_image'),
  ('gpt-image:gpt-image-2.6-economy:1k', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Economy 1K', 13, 'per_image'),
  ('gpt-image:gpt-image-2.6-flare:reference-surcharge', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Flare reference surcharge', 6, 'surcharge_per_reference'),
  ('gpt-image:gpt-image-2.6-sunburst:reference-surcharge', 'a2e', '/v1/userGptImage/start', 'GPT Image 2.6 Sunburst reference surcharge', 6, 'surcharge_per_reference'),
  ('qwen-image:qwen-image-2.0', 'a2e', '/v1/userQwen2Image/start', 'Qwen Image 2.0', 12, 'per_image'),
  ('qwen-image:qwen-image-2.0-pro', 'a2e', '/v1/userQwen2Image/start', 'Qwen Image 2.0 Pro', 28, 'per_image'),
  ('qwen-image:qwen-image-3.0', 'a2e', '/v1/userQwen2Image/start', 'Qwen Image 3.0', 15, 'per_image'),
  ('qwen-image:qwen-image-3.0-pro:1k', 'a2e', '/v1/userQwen2Image/start', 'Qwen Image 3.0 Pro 1K', 20, 'per_image'),
  ('qwen-image:qwen-image-3.0-pro:2k', 'a2e', '/v1/userQwen2Image/start', 'Qwen Image 3.0 Pro 2K', 35, 'per_image'),
  ('grok-image:grok-imagine-image-2.0', 'a2e', '/v1/userGrokImage/start', 'Grok Imagine Image 2.0', 12, 'per_image'),
  ('flux:flux-2-pro:1k', 'a2e', '/v1/userFlux2/start', 'Flux 2 Pro 1K', 13, 'per_image'),
  ('flux:flux-2-pro:2k', 'a2e', '/v1/userFlux2/start', 'Flux 2 Pro 2K', 18, 'per_image'),
  ('flux:flux-3-klein:1k', 'a2e', '/v1/userFlux2/start', 'Flux 3 Klein 1K', 12, 'per_image'),
  ('flux:flux-3-klein:2k', 'a2e', '/v1/userFlux2/start', 'Flux 3 Klein 2K', 25, 'per_image'),
  ('flux:flux-3-klein:4k', 'a2e', '/v1/userFlux2/start', 'Flux 3 Klein 4K', 25, 'per_image'),
  ('background-removal:flat', 'a2e', '/v1/imageBackgroundRemoval/start', 'Background Removal', 0, 'flat'),
  ('product-avatar:flat', 'a2e', '/v1/productAvatar/start', 'Product Avatar', 10, 'flat'),
  ('voice-clone:a2e', 'a2e', '/v1/userVoice/training', 'A2E standard voice clone', 0, 'per_task'),
  ('voice-clone:a2e-v2', 'a2e', '/v1/userVoice/training', 'A2E.AI-V2 voice clone', 0, 'per_task'),
  ('voice-clone:cartesia', 'a2e', '/v1/userVoice/training', 'Cartesia voice clone', 100, 'per_task'),
  ('voice-clone:minimax', 'a2e', '/v1/userVoice/training', 'MiniMax voice clone', 200, 'per_task'),
  ('voice-clone:elevenlabs', 'a2e', '/v1/userVoice/training', 'ElevenLabs voice clone', 200, 'per_task'),
  ('photobook:per-4-photos', 'a2e', '/v1/userPhotobook/start', 'Photobook (per 4 photos)', 40, 'per_4_photos'),
  ('wan-image:wan2.7-image', 'a2e', '/v1/userWan27Image/start', 'Wan 2.7 Image', 10, 'per_image'),
  ('wan-image:wan2.7-image-pro', 'a2e', '/v1/userWan27Image/start', 'Wan 2.7 Image Pro', 40, 'per_image'),
  ('kling-image:kling-image-3.0', 'a2e', '/v1/userKlingImage/start', 'Kling Image 3.0', 10, 'per_image'),
  ('kling-image:kling-image-4.0-webpage:1k', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 webpage 1K', 275, 'per_task'),
  ('kling-image:kling-image-4.0-webpage:2k', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 webpage 2K', 300, 'per_task'),
  ('kling-image:kling-image-4.0-ecommerce:1k:short', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 ecommerce 1K short', 120, 'per_task'),
  ('kling-image:kling-image-4.0-ecommerce:1k:medium', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 ecommerce 1K medium', 235, 'per_task'),
  ('kling-image:kling-image-4.0-ecommerce:1k:long', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 ecommerce 1K long', 390, 'per_task'),
  ('kling-image:kling-image-4.0-ecommerce:2k:short', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 ecommerce 2K short', 140, 'per_task'),
  ('kling-image:kling-image-4.0-ecommerce:2k:medium', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 ecommerce 2K medium', 275, 'per_task'),
  ('kling-image:kling-image-4.0-ecommerce:2k:long', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 ecommerce 2K long', 430, 'per_task'),
  ('kling-image:kling-image-4.0:2k', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 2K', 30, 'per_image'),
  ('kling-image:kling-image-4.0:4k', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 4K', 45, 'per_image'),
  ('kling-image:kling-image-4.0:8k', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 8K', 80, 'per_image'),
  ('kling-image:kling-image-4.0:reference-surcharge', 'a2e', '/v1/userKlingImage/start', 'Kling Image 4.0 reference surcharge', 2, 'surcharge_per_reference'),
  ('a2e-image:a2e:1k', 'a2e', '/v1/userText2Image/start', 'A2E Image 1K', 10, 'per_image'),
  ('a2e-image:a2e:1080', 'a2e', '/v1/userText2Image/start', 'A2E Image 1080', 10, 'per_image'),
  ('a2e-image:a2e:2k', 'a2e', '/v1/userText2Image/start', 'A2E Image 2K', 25, 'per_image'),
  ('a2e-image:a2e-v2:1k', 'a2e', '/v1/userText2Image/start', 'A2E Image V2 1K', 10, 'per_image'),
  ('a2e-image:a2e-v2:1080', 'a2e', '/v1/userText2Image/start', 'A2E Image V2 1080', 10, 'per_image'),
  ('a2e-image:a2e-v2:2k', 'a2e', '/v1/userText2Image/start', 'A2E Image V2 2K', 25, 'per_image'),
  ('a2e-image:a2e-v3:1k', 'a2e', '/v1/userText2Image/start', 'A2E Image V3 1K', 10, 'per_image'),
  ('a2e-image:a2e-v3:1080', 'a2e', '/v1/userText2Image/start', 'A2E Image V3 1080', 10, 'per_image'),
  ('a2e-image:a2e-v3:2k', 'a2e', '/v1/userText2Image/start', 'A2E Image V3 2K', 25, 'per_image'),
  ('a2e-image:zimage', 'a2e', '/v1/userText2Image/start', 'Z-Image', 8, 'per_image'),
  ('seedream:4.5', 'a2e', '/v1/userText2Image/start', 'Seedream 4.5', 25, 'per_image'),
  ('seedream:5.0', 'a2e', '/v1/userText2Image/start', 'Seedream 5.0', 25, 'per_image'),
  ('seedream:5.5:1k', 'a2e', '/v1/userText2Image/start', 'Seedream 5.5 1K', 12, 'per_image'),
  ('seedream:5.5:1.5k', 'a2e', '/v1/userText2Image/start', 'Seedream 5.5 1.5K', 12, 'per_image'),
  ('seedream:5.5:2k', 'a2e', '/v1/userText2Image/start', 'Seedream 5.5 2K', 20, 'per_image'),
  ('seedream:5.5:reference-surcharge', 'a2e', '/v1/userText2Image/start', 'Seedream 5.5 reference surcharge', 4, 'surcharge_per_reference'),
  ('seedream:5.0-pro:standard', 'a2e', '/v1/userText2Image/start', 'Seedream 5.0 Pro (non-2K resolutions)', 12, 'per_image'),
  ('seedream:5.0-pro:2k', 'a2e', '/v1/userText2Image/start', 'Seedream 5.0 Pro 2K', 25, 'per_image'),
  ('seedream:5.0-pro:extra-reference-surcharge', 'a2e', '/v1/userText2Image/start', 'Seedream 5.0 Pro surcharge per extra reference', 1, 'surcharge_per_extra_reference'),
  ('nano-banana:nano-banana', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana', 8, 'per_image'),
  ('nano-banana:nano-banana-pro:1k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana Pro 1K', 45, 'per_image'),
  ('nano-banana:nano-banana-pro:2k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana Pro 2K', 45, 'per_image'),
  ('nano-banana:nano-banana-pro:4k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana Pro 4K', 60, 'per_image'),
  ('nano-banana:nano-banana-3:1k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 1K', 10, 'per_image'),
  ('nano-banana:nano-banana-3:2k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 2K', 15, 'per_image'),
  ('nano-banana:nano-banana-3:4k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 4K', 25, 'per_image'),
  ('nano-banana:nano-banana-3:8k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 8K', 45, 'per_image'),
  ('nano-banana:nano-banana-3-layer-decomposition:1k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 layer decomposition 1K', 10, 'per_image'),
  ('nano-banana:nano-banana-3-layer-decomposition:2k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 layer decomposition 2K', 15, 'per_image'),
  ('nano-banana:nano-banana-3-layer-decomposition:4k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 layer decomposition 4K', 25, 'per_image'),
  ('nano-banana:nano-banana-3-layer-decomposition:8k', 'a2e', '/v1/userNanoBanana/start', 'Nano Banana 3 layer decomposition 8K', 45, 'per_image'),
  ('tts:a2e', 'a2e', '/v1/video/send_tts', 'TTS (A2E voices)', 1, 'per_10_seconds'),
  ('tts:minimax', 'a2e', '/v1/video/send_tts', 'TTS (MiniMax voices)', 2, 'per_10_seconds'),
  ('tts:cartesia', 'a2e', '/v1/video/send_tts', 'TTS (Cartesia voices)', 2, 'per_10_seconds'),
  ('tts:elevenlabs', 'a2e', '/v1/video/send_tts', 'TTS (ElevenLabs voices)', 3, 'per_10_seconds'),
  ('seed-audio:seed-audio-1.0', 'a2e', '/v1/seedAudio/start', 'Seed Audio 1.0', 2, 'per_second'),
  ('seed-audio:seed-audio-1.5', 'a2e', '/v1/seedAudio/start', 'Seed Audio 1.5', 2, 'per_second'),
  ('suno:generate', 'a2e', '/v1/suno/start', 'Suno Generate Music', 30, 'per_task'),
  ('suno:lyrics', 'a2e', '/v1/suno/start', 'Suno Generate Lyrics', 3, 'per_task'),
  ('suno:boost-style', 'a2e', '/v1/suno/start', 'Suno Enhance Style', 3, 'per_task'),
  ('suno:reference-audio', 'a2e', '/v1/suno/start', 'Suno reference audio', 3, 'surcharge_per_reference'),
  ('suno:upload-cover', 'a2e', '/v1/suno/start', 'Suno Cover uploaded audio', 30, 'per_task'),
  ('suno:upload-extend', 'a2e', '/v1/suno/start', 'Suno Extend uploaded audio', 30, 'per_task'),
  ('upscale:v1-image', 'a2e', '/v1/userUpscale/start', 'AI Upscale V1 image', 5, 'flat'),
  ('upscale:v1-video', 'a2e', '/v1/userUpscale/start', 'AI Upscale V1 video', 3, 'per_second'),
  ('upscale:v2-video:1080p', 'a2e', '/v1/userUpscale/start', 'AI Upscale V2 video 1080p', 4, 'per_second'),
  ('upscale:v2-video:2k', 'a2e', '/v1/userUpscale/start', 'AI Upscale V2 video 2K', 8, 'per_second'),
  ('upscale:v2-video:4k', 'a2e', '/v1/userUpscale/start', 'AI Upscale V2 video 4K', 15, 'per_second'),
  ('upscale:kie-image:1x', 'a2e', '/v1/userUpscale/start', 'AI Upscale V2 image x1 (2K)', 10, 'per_image'),
  ('upscale:kie-image:2x', 'a2e', '/v1/userUpscale/start', 'AI Upscale V2 image x2 (4K)', 20, 'per_image'),
  ('upscale:kie-image:4x', 'a2e', '/v1/userUpscale/start', 'AI Upscale V2 image x4 (8K)', 40, 'per_image'),
  ('upscale:kie-image:8x', 'a2e', '/v1/userUpscale/start', 'AI Upscale V2 image x8 (8K)', 40, 'per_image'),
  ('caption-removal:per-second', 'a2e', '/v1/userCaptionRemoval/start', 'Caption Removal', 1, 'per_second'),
  ('talking-photo:v1', 'a2e', '/v1/talkingPhoto/start', 'Talking Photo V1', 6, 'per_second'),
  ('talking-photo:v2', 'a2e', '/v1/talkingPhoto/start', 'Talking Photo V2 (OmniHuman 2.0)', 30, 'per_second'),
  ('talking-video:per-second', 'a2e', '/v1/talkingVideo/start', 'Talking Video', 6, 'per_second'),
  ('motion-transfer:per-second', 'a2e', '/v1/motionTransfer/start', 'Motion Transfer (Actor Animation)', 6, 'per_second'),
  ('actor-swap:v1', 'a2e', '/v1/actorSwap/start', 'Character Consistency V1', 6, 'per_second'),
  ('actor-swap:v2', 'a2e', '/v1/actorSwap/start', 'Character Consistency V2', 10, 'per_second'),
  ('head-swap:image', 'a2e', '/v1/headSwap/start', 'Character Match image', 10, 'flat'),
  ('head-swap:video', 'a2e', '/v1/headSwap/start', 'Character Match video', 6, 'per_second')
on conflict (price_key) do nothing;
