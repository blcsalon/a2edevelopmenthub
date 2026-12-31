import type { ModelDef } from "./types";
import { providerCreditOverride } from "./providerPrices";

/**
 * A2E credit rates transcribed from A2E's public pricing page, supplied by the product owner:
 * https://video.a2e.ai/pricing. Rates are provider credits, not USD, and are deliberately limited
 * to model variants and request dimensions that map explicitly to the published table.
 *
 * The numbers live in `A2E_CREDIT_PRICE_DEFAULTS` below. At runtime an active
 * row in the Supabase `provider_prices` table (see `providerPrices.ts` and
 * `supabase/provider-prices.sql`) overrides the matching default, so rates can
 * be updated without a redeploy; with no table reachable the defaults apply
 * unchanged. Adding a new row for a key this file already looks up (including
 * combinations with no published default) prices that combination too — the
 * branch guards below still decide which request shapes are estimable at all.
 */
export const A2E_PRICING_SOURCE = "https://video.a2e.ai/pricing";

export interface A2eCreditEstimate {
  credits: number;
  basis: string;
}

export type A2eCreditUnit =
  | "per_second"
  | "per_10_seconds"
  | "per_image"
  | "per_task"
  | "flat"
  | "per_4_photos"
  | "surcharge_per_reference"
  | "surcharge_per_extra_reference";

export interface A2eCreditPriceDef {
  credits: number;
  unit: A2eCreditUnit;
  label: string;
  endpoint: string;
}

/** Built-in fallback rates, keyed exactly as the `provider_prices.price_key` rows are. */
export const A2E_CREDIT_PRICE_DEFAULTS: Readonly<Record<string, A2eCreditPriceDef>> = {
  // A2E video (per second of generated video, per output)
  "a2e-video:a2e": { credits: 6, unit: "per_second", label: "A2E V1 video", endpoint: "/v1/userImage2Video/start" },
  "a2e-video:a2e-v2-flash": { credits: 6, unit: "per_second", label: "A2E V2 Flash video", endpoint: "/v1/userImage2Video/start" },
  "a2e-video:a2e-v2": { credits: 8, unit: "per_second", label: "A2E V2 video", endpoint: "/v1/userImage2Video/start" },
  // Seedance video (per second)
  "seedance:standard:480p": { credits: 40, unit: "per_second", label: "Seedance standard 480p", endpoint: "/v1/seedance2Video/start" },
  "seedance:standard:720p": { credits: 80, unit: "per_second", label: "Seedance standard 720p", endpoint: "/v1/seedance2Video/start" },
  "seedance:standard:1080p": { credits: 185, unit: "per_second", label: "Seedance standard 1080p", endpoint: "/v1/seedance2Video/start" },
  "seedance:standard:4k": { credits: 380, unit: "per_second", label: "Seedance standard 4K", endpoint: "/v1/seedance2Video/start" },
  "seedance:fast:480p": { credits: 15, unit: "per_second", label: "Seedance fast 480p", endpoint: "/v1/seedance2Video/start" },
  "seedance:fast:720p": { credits: 30, unit: "per_second", label: "Seedance fast 720p", endpoint: "/v1/seedance2Video/start" },
  "seedance:mini:480p": { credits: 8, unit: "per_second", label: "Seedance mini 480p", endpoint: "/v1/seedance2Video/start" },
  "seedance:mini:720p": { credits: 15, unit: "per_second", label: "Seedance mini 720p", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:480p": { credits: 50, unit: "per_second", label: "Seedance 2.5 480p", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:720p": { credits: 115, unit: "per_second", label: "Seedance 2.5 720p", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:1080p": { credits: 280, unit: "per_second", label: "Seedance 2.5 1080p", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:4k": { credits: 460, unit: "per_second", label: "Seedance 2.5 4K", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5-flash:480p": { credits: 35, unit: "per_second", label: "Seedance 2.5 Flash 480p", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5-flash:720p": { credits: 76, unit: "per_second", label: "Seedance 2.5 Flash 720p", endpoint: "/v1/seedance2Video/start" },
  // Seedance with reference video: distinct per-second rates on (input +
  // output) seconds. 2.0 rates from owner screenshots (15.1s ref + 15s out:
  // 722/1505/3460/6920 std, 903/1805 fast, 452/903 mini); 2.5 from A2E's
  // pricing page (same as base except 4K). 2.5 Flash with-video from owner
  // screenshots (720p = 50: 1505 = 50 × 30.1s; 480p = 21: 632 ≈ 21 × 30.1s).
  "seedance:standard:480p:with-video": { credits: 24, unit: "per_second", label: "Seedance standard 480p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:standard:720p:with-video": { credits: 50, unit: "per_second", label: "Seedance standard 720p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:standard:1080p:with-video": { credits: 115, unit: "per_second", label: "Seedance standard 1080p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:standard:4k:with-video": { credits: 230, unit: "per_second", label: "Seedance standard 4K (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:fast:480p:with-video": { credits: 30, unit: "per_second", label: "Seedance fast 480p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:fast:720p:with-video": { credits: 60, unit: "per_second", label: "Seedance fast 720p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:mini:480p:with-video": { credits: 15, unit: "per_second", label: "Seedance mini 480p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:mini:720p:with-video": { credits: 30, unit: "per_second", label: "Seedance mini 720p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:480p:with-video": { credits: 50, unit: "per_second", label: "Seedance 2.5 480p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:720p:with-video": { credits: 115, unit: "per_second", label: "Seedance 2.5 720p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:1080p:with-video": { credits: 280, unit: "per_second", label: "Seedance 2.5 1080p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5:4k:with-video": { credits: 280, unit: "per_second", label: "Seedance 2.5 4K (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5-flash:720p:with-video": { credits: 50, unit: "per_second", label: "Seedance 2.5 Flash 720p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.5-flash:480p:with-video": { credits: 21, unit: "per_second", label: "Seedance 2.5 Flash 480p (with reference video)", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.6:720p": { credits: 130, unit: "per_second", label: "Seedance 2.6 720p", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.6:1080p": { credits: 315, unit: "per_second", label: "Seedance 2.6 1080p", endpoint: "/v1/seedance2Video/start" },
  "seedance:2.6:4k": { credits: 510, unit: "per_second", label: "Seedance 2.6 4K", endpoint: "/v1/seedance2Video/start" },
  // Kling video (per second)
  "kling-video:3.0-fast:720p": { credits: 35, unit: "per_second", label: "Kling 3.0 Fast 720p", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0-fast:1080p": { credits: 45, unit: "per_second", label: "Kling 3.0 Fast 1080p", endpoint: "/v1/klingVideo/start" },
  // Kling 4.0 bills output seconds at one rate per resolution in every
  // mode — text, keyframes/frames and reference alike (owner rule;
  // screenshots: 500 @720p / 750 @1080p for 5s out, 2250 @1080p for 15s
  // out; input length and edit-last-video do not affect price). The
  // former separate base keys (80/120) are retired — these are canonical.
  "kling-video:4.0-ref:720p": { credits: 100, unit: "per_second", label: "Kling 4.0 Reference to Video 720p", endpoint: "/v1/klingVideo/start" },
  "kling-video:4.0-ref:1080p": { credits: 150, unit: "per_second", label: "Kling 4.0 Reference to Video 1080p", endpoint: "/v1/klingVideo/start" },
  // Kling 4.0 Flash Reference-to-Video (720p only): owner screenshots
  // 350 for 5s out with edit-last-video either way = 70/s output-only,
  // same formula as the non-Flash reference rates above.
  "kling-video:4.0-flash-ref:720p": { credits: 70, unit: "per_second", label: "Kling 4.0 Flash Reference to Video 720p", endpoint: "/v1/klingVideo/start" },
  "kling-video:4.5-preview:480p": { credits: 35, unit: "per_second", label: "Kling 4.5 Preview 480p", endpoint: "/v1/klingVideo/start" },
  "kling-video:4.5-preview:1080p": { credits: 125, unit: "per_second", label: "Kling 4.5 Preview 1080p", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0:4k": { credits: 140, unit: "per_second", label: "Kling 3.0 4K (non motion-control)", endpoint: "/v1/klingVideo/start" },
  "kling-video:2.6-motion-control:std": { credits: 40, unit: "per_second", label: "Kling 2.6 motion control std", endpoint: "/v1/klingVideo/start" },
  "kling-video:2.6-motion-control:pro": { credits: 55, unit: "per_second", label: "Kling 2.6 motion control pro", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0-motion-control:std": { credits: 41, unit: "per_second", label: "Kling 3.0 motion control std", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0-motion-control:pro": { credits: 55, unit: "per_second", label: "Kling 3.0 motion control pro", endpoint: "/v1/klingVideo/start" },
  "kling-video:2.6:std": { credits: 20, unit: "per_second", label: "Kling 2.6 std", endpoint: "/v1/klingVideo/start" },
  "kling-video:2.6:pro": { credits: 35, unit: "per_second", label: "Kling 2.6 pro", endpoint: "/v1/klingVideo/start" },
  "kling-video:2.6:pro-sound": { credits: 75, unit: "per_second", label: "Kling 2.6 pro with sound", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0:std": { credits: 27, unit: "per_second", label: "Kling 3.0 std", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0:std-sound": { credits: 40, unit: "per_second", label: "Kling 3.0 std with sound", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0:pro": { credits: 35, unit: "per_second", label: "Kling 3.0 pro", endpoint: "/v1/klingVideo/start" },
  "kling-video:3.0:pro-sound": { credits: 55, unit: "per_second", label: "Kling 3.0 pro with sound", endpoint: "/v1/klingVideo/start" },
  // PixVerse / Kling Omni video (per second)
  "pixverse-v7:480p": { credits: 20, unit: "per_second", label: "PixVerse V7 480p", endpoint: "/v1/pixverseV7Video/start" },
  "pixverse-v7:720p": { credits: 40, unit: "per_second", label: "PixVerse V7 720p", endpoint: "/v1/pixverseV7Video/start" },
  "pixverse-v7:1080p": { credits: 75, unit: "per_second", label: "PixVerse V7 1080p", endpoint: "/v1/pixverseV7Video/start" },
  "pixverse-v7:2k": { credits: 135, unit: "per_second", label: "PixVerse V7 2K", endpoint: "/v1/pixverseV7Video/start" },
  "kling-omni:std": { credits: 45, unit: "per_second", label: "Kling 3.0 Omni std", endpoint: "/v1/klingOmni/start" },
  "kling-omni:pro": { credits: 57, unit: "per_second", label: "Kling 3.0 Omni pro", endpoint: "/v1/klingOmni/start" },
  "kling-omni:4k": { credits: 140, unit: "per_second", label: "Kling 3.0 Omni 4K", endpoint: "/v1/klingOmni/start" },
  // Wan video (per second)
  "wan-video:wan2.5-i2v-preview:480p": { credits: 15, unit: "per_second", label: "Wan 2.5 i2v preview 480p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.5-i2v-preview:720p": { credits: 30, unit: "per_second", label: "Wan 2.5 i2v preview 720p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.5-i2v-preview:1080p": { credits: 38, unit: "per_second", label: "Wan 2.5 i2v preview 1080p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.6-i2v:480p": { credits: 15, unit: "per_second", label: "Wan 2.6 i2v 480p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.6-i2v:720p": { credits: 30, unit: "per_second", label: "Wan 2.6 i2v 720p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.6-i2v:1080p": { credits: 38, unit: "per_second", label: "Wan 2.6 i2v 1080p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.6-i2v-flash:480p": { credits: 15, unit: "per_second", label: "Wan 2.6 i2v flash 480p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.6-i2v-flash:720p": { credits: 30, unit: "per_second", label: "Wan 2.6 i2v flash 720p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.6-i2v-flash:1080p": { credits: 38, unit: "per_second", label: "Wan 2.6 i2v flash 1080p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.7-i2v:720p": { credits: 30, unit: "per_second", label: "Wan 2.7 i2v 720p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.7-i2v:1080p": { credits: 45, unit: "per_second", label: "Wan 2.7 i2v 1080p", endpoint: "/v1/userWan25/start" },
  "wan-video:wan2.7-i2v-spicy:720p": { credits: 50, unit: "per_second", label: "Wan 2.7 i2v spicy 720p", endpoint: "/v1/userWanSpicy/start" },
  "wan-video:wan2.7-i2v-spicy:1080p": { credits: 75, unit: "per_second", label: "Wan 2.7 i2v spicy 1080p", endpoint: "/v1/userWanSpicy/start" },
  "wan-video:wan2.2-i2v-spicy:480p": { credits: 10, unit: "per_second", label: "Wan 2.2 i2v spicy 480p", endpoint: "/v1/userWanSpicy/start" },
  "wan-video:wan2.2-i2v-spicy:720p": { credits: 20, unit: "per_second", label: "Wan 2.2 i2v spicy 720p", endpoint: "/v1/userWanSpicy/start" },
  "wan-3.0:wan3.0-video:480p": { credits: 13, unit: "per_second", label: "Wan 3.0 standard 480p", endpoint: "/v1/userWan30/start" },
  "wan-3.0:wan3.0-video:720p": { credits: 25, unit: "per_second", label: "Wan 3.0 standard 720p", endpoint: "/v1/userWan30/start" },
  "wan-3.0:wan3.0-video:1080p": { credits: 50, unit: "per_second", label: "Wan 3.0 standard 1080p", endpoint: "/v1/userWan30/start" },
  "wan-3.0:wan3.0-video-prime:480p": { credits: 21, unit: "per_second", label: "Wan 3.0 Prime 480p", endpoint: "/v1/userWan30/start" },
  "wan-3.0:wan3.0-video-prime:720p": { credits: 42, unit: "per_second", label: "Wan 3.0 Prime 720p", endpoint: "/v1/userWan30/start" },
  "wan-3.0:wan3.0-video-prime:1080p": { credits: 84, unit: "per_second", label: "Wan 3.0 Prime 1080p", endpoint: "/v1/userWan30/start" },
  // Happy Wan / HappyHorse / MiniMax H3 / Grok video (per second)
  "happy-wan:480p": { credits: 25, unit: "per_second", label: "Happy Wan 480p", endpoint: "/v1/happyWanVideo/start" },
  "happy-wan:720p": { credits: 50, unit: "per_second", label: "Happy Wan 720p", endpoint: "/v1/happyWanVideo/start" },
  "happy-wan:1080p": { credits: 100, unit: "per_second", label: "Happy Wan 1080p", endpoint: "/v1/happyWanVideo/start" },
  "happyhorse:480p": { credits: 25, unit: "per_second", label: "HappyHorse 480p", endpoint: "/v1/userHappyhorseVideo/start" },
  "happyhorse:720p": { credits: 45, unit: "per_second", label: "HappyHorse 720p", endpoint: "/v1/userHappyhorseVideo/start" },
  "happyhorse:1080p": { credits: 55, unit: "per_second", label: "HappyHorse 1080p", endpoint: "/v1/userHappyhorseVideo/start" },
  "minimax-h3:768p": { credits: 40, unit: "per_second", label: "MiniMax H3 768p", endpoint: "/v1/minimaxH3Video/start" },
  "minimax-h3:2k": { credits: 65, unit: "per_second", label: "MiniMax H3 2K", endpoint: "/v1/minimaxH3Video/start" },
  "grok-video:1.5": { credits: 40, unit: "per_second", label: "Grok Imagine Video 1.5", endpoint: "/v1/grokVideo/start" },
  "grok-video:legacy": { credits: 40, unit: "per_second", label: "Grok Imagine Video legacy", endpoint: "/v1/grokVideo/start" },
  // GPT Image (per image, plus reference surcharges)
  "gpt-image:gpt-image-1.5:medium": { credits: 20, unit: "per_image", label: "GPT Image 1.5 medium", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-1.5:high": { credits: 55, unit: "per_image", label: "GPT Image 1.5 high", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2:1k": { credits: 20, unit: "per_image", label: "GPT Image 2 1K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2:2k": { credits: 25, unit: "per_image", label: "GPT Image 2 2K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2:4k": { credits: 45, unit: "per_image", label: "GPT Image 2 4K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.5-flare:1k": { credits: 20, unit: "per_image", label: "GPT Image 2.5 Flare 1K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.5-flare:2k": { credits: 25, unit: "per_image", label: "GPT Image 2.5 Flare 2K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.5-flare:4k": { credits: 45, unit: "per_image", label: "GPT Image 2.5 Flare 4K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.5-sunburst:1k": { credits: 20, unit: "per_image", label: "GPT Image 2.5 Sunburst 1K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.5-sunburst:2k": { credits: 25, unit: "per_image", label: "GPT Image 2.5 Sunburst 2K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.5-sunburst:4k": { credits: 45, unit: "per_image", label: "GPT Image 2.5 Sunburst 4K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-flare:1k": { credits: 20, unit: "per_image", label: "GPT Image 2.6 Flare 1K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-flare:2k": { credits: 40, unit: "per_image", label: "GPT Image 2.6 Flare 2K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-flare:4k": { credits: 67, unit: "per_image", label: "GPT Image 2.6 Flare 4K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-sunburst:1k": { credits: 20, unit: "per_image", label: "GPT Image 2.6 Sunburst 1K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-sunburst:2k": { credits: 40, unit: "per_image", label: "GPT Image 2.6 Sunburst 2K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-sunburst:4k": { credits: 67, unit: "per_image", label: "GPT Image 2.6 Sunburst 4K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-economy:1k": { credits: 13, unit: "per_image", label: "GPT Image 2.6 Economy 1K", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-flare:reference-surcharge": { credits: 6, unit: "surcharge_per_reference", label: "GPT Image 2.6 Flare reference surcharge", endpoint: "/v1/userGptImage/start" },
  "gpt-image:gpt-image-2.6-sunburst:reference-surcharge": { credits: 6, unit: "surcharge_per_reference", label: "GPT Image 2.6 Sunburst reference surcharge", endpoint: "/v1/userGptImage/start" },
  // Qwen / Grok / Flux image (per image)
  "qwen-image:qwen-image-2.0": { credits: 12, unit: "per_image", label: "Qwen Image 2.0", endpoint: "/v1/userQwen2Image/start" },
  "qwen-image:qwen-image-2.0-pro": { credits: 28, unit: "per_image", label: "Qwen Image 2.0 Pro", endpoint: "/v1/userQwen2Image/start" },
  "qwen-image:qwen-image-3.0": { credits: 15, unit: "per_image", label: "Qwen Image 3.0", endpoint: "/v1/userQwen2Image/start" },
  "qwen-image:qwen-image-3.0-pro:1k": { credits: 20, unit: "per_image", label: "Qwen Image 3.0 Pro 1K", endpoint: "/v1/userQwen2Image/start" },
  "qwen-image:qwen-image-3.0-pro:2k": { credits: 35, unit: "per_image", label: "Qwen Image 3.0 Pro 2K", endpoint: "/v1/userQwen2Image/start" },
  "grok-image:grok-imagine-image-2.0": { credits: 12, unit: "per_image", label: "Grok Imagine Image 2.0", endpoint: "/v1/userGrokImage/start" },
  "flux:flux-2-pro:1k": { credits: 13, unit: "per_image", label: "Flux 2 Pro 1K", endpoint: "/v1/userFlux2/start" },
  "flux:flux-2-pro:2k": { credits: 18, unit: "per_image", label: "Flux 2 Pro 2K", endpoint: "/v1/userFlux2/start" },
  "flux:flux-3-klein:1k": { credits: 12, unit: "per_image", label: "Flux 3 Klein 1K", endpoint: "/v1/userFlux2/start" },
  "flux:flux-3-klein:2k": { credits: 25, unit: "per_image", label: "Flux 3 Klein 2K", endpoint: "/v1/userFlux2/start" },
  "flux:flux-3-klein:4k": { credits: 25, unit: "per_image", label: "Flux 3 Klein 4K", endpoint: "/v1/userFlux2/start" },
  // Fixed-fee tools and voice cloning (per task; 0 = free)
  "background-removal:flat": { credits: 0, unit: "flat", label: "Background Removal", endpoint: "/v1/imageBackgroundRemoval/start" },
  "product-avatar:flat": { credits: 10, unit: "flat", label: "Product Avatar", endpoint: "/v1/productAvatar/start" },
  "voice-clone:a2e": { credits: 0, unit: "per_task", label: "A2E standard voice clone", endpoint: "/v1/userVoice/training" },
  "voice-clone:a2e-v2": { credits: 0, unit: "per_task", label: "A2E.AI-V2 voice clone", endpoint: "/v1/userVoice/training" },
  "voice-clone:cartesia": { credits: 100, unit: "per_task", label: "Cartesia voice clone", endpoint: "/v1/userVoice/training" },
  "voice-clone:minimax": { credits: 200, unit: "per_task", label: "MiniMax voice clone", endpoint: "/v1/userVoice/training" },
  "voice-clone:elevenlabs": { credits: 200, unit: "per_task", label: "ElevenLabs voice clone", endpoint: "/v1/userVoice/training" },
  // TTS + Seed Audio (per 10 seconds / per second of generated audio; rates from
  // A2E's pricing page and its generation UI, supplied by the product owner)
  "tts:a2e": { credits: 1, unit: "per_10_seconds", label: "TTS (A2E voices)", endpoint: "/v1/video/send_tts" },
  "tts:minimax": { credits: 2, unit: "per_10_seconds", label: "TTS (MiniMax voices)", endpoint: "/v1/video/send_tts" },
  "tts:cartesia": { credits: 2, unit: "per_10_seconds", label: "TTS (Cartesia voices)", endpoint: "/v1/video/send_tts" },
  "tts:elevenlabs": { credits: 3, unit: "per_10_seconds", label: "TTS (ElevenLabs voices)", endpoint: "/v1/video/send_tts" },
  "seed-audio:seed-audio-1.0": { credits: 2, unit: "per_second", label: "Seed Audio 1.0", endpoint: "/v1/seedAudio/start" },
  "seed-audio:seed-audio-1.5": { credits: 2, unit: "per_second", label: "Seed Audio 1.5", endpoint: "/v1/seedAudio/start" },
  // Suno (flat per task; Generate Music showed 30 for both V6 and V6_MINI in
  // A2E's UI, lyrics/style-enhance 3, each reference audio 3 more)
  "suno:generate": { credits: 30, unit: "per_task", label: "Suno Generate Music", endpoint: "/v1/suno/start" },
  "suno:lyrics": { credits: 3, unit: "per_task", label: "Suno Generate Lyrics", endpoint: "/v1/suno/start" },
  "suno:boost-style": { credits: 3, unit: "per_task", label: "Suno Enhance Style", endpoint: "/v1/suno/start" },
  "suno:reference-audio": { credits: 3, unit: "surcharge_per_reference", label: "Suno reference audio", endpoint: "/v1/suno/start" },
  "suno:upload-cover": { credits: 30, unit: "per_task", label: "Suno Cover uploaded audio", endpoint: "/v1/suno/start" },
  "suno:upload-extend": { credits: 30, unit: "per_task", label: "Suno Extend uploaded audio", endpoint: "/v1/suno/start" },
  // AI Upscale (V1 image flat / V1 video per second / V2 video per second by
  // target / V2 image by factor tier — rates from A2E's pricing page and UI)
  "upscale:v1-image": { credits: 5, unit: "flat", label: "AI Upscale V1 image", endpoint: "/v1/userUpscale/start" },
  "upscale:v1-video": { credits: 3, unit: "per_second", label: "AI Upscale V1 video", endpoint: "/v1/userUpscale/start" },
  "upscale:v2-video:1080p": { credits: 4, unit: "per_second", label: "AI Upscale V2 video 1080p", endpoint: "/v1/userUpscale/start" },
  "upscale:v2-video:2k": { credits: 8, unit: "per_second", label: "AI Upscale V2 video 2K", endpoint: "/v1/userUpscale/start" },
  "upscale:v2-video:4k": { credits: 15, unit: "per_second", label: "AI Upscale V2 video 4K", endpoint: "/v1/userUpscale/start" },
  "upscale:kie-image:1x": { credits: 10, unit: "per_image", label: "AI Upscale V2 image x1 (2K)", endpoint: "/v1/userUpscale/start" },
  "upscale:kie-image:2x": { credits: 20, unit: "per_image", label: "AI Upscale V2 image x2 (4K)", endpoint: "/v1/userUpscale/start" },
  "upscale:kie-image:4x": { credits: 40, unit: "per_image", label: "AI Upscale V2 image x4 (8K)", endpoint: "/v1/userUpscale/start" },
  "upscale:kie-image:8x": { credits: 40, unit: "per_image", label: "AI Upscale V2 image x8 (8K)", endpoint: "/v1/userUpscale/start" },
  // Caption Removal + Talking Photo/Video (per second of measured input;
  // rates from A2E's pricing page and its generation UI screenshots)
  "caption-removal:per-second": { credits: 1, unit: "per_second", label: "Caption Removal", endpoint: "/v1/userCaptionRemoval/start" },
  "talking-photo:v1": { credits: 6, unit: "per_second", label: "Talking Photo V1", endpoint: "/v1/talkingPhoto/start" },
  "talking-photo:v2": { credits: 30, unit: "per_second", label: "Talking Photo V2 (OmniHuman 2.0)", endpoint: "/v1/talkingPhoto/start" },
  "talking-video:per-second": { credits: 6, unit: "per_second", label: "Talking Video", endpoint: "/v1/talkingVideo/start" },
  // Motion Transfer + character tools (per second of measured control/target
  // video; Character Match image target is flat — rates from A2E's pricing page)
  "motion-transfer:per-second": { credits: 6, unit: "per_second", label: "Motion Transfer (Actor Animation)", endpoint: "/v1/motionTransfer/start" },
  "actor-swap:v1": { credits: 6, unit: "per_second", label: "Character Consistency V1", endpoint: "/v1/actorSwap/start" },
  "actor-swap:v2": { credits: 10, unit: "per_second", label: "Character Consistency V2", endpoint: "/v1/actorSwap/start" },
  "head-swap:image": { credits: 10, unit: "flat", label: "Character Match image", endpoint: "/v1/headSwap/start" },
  "head-swap:video": { credits: 6, unit: "per_second", label: "Character Match video", endpoint: "/v1/headSwap/start" },
  "photobook:per-4-photos": { credits: 40, unit: "per_4_photos", label: "Photobook (per 4 photos)", endpoint: "/v1/userPhotobook/start" },
  // Wan image (per image)
  "wan-image:wan2.7-image": { credits: 10, unit: "per_image", label: "Wan 2.7 Image", endpoint: "/v1/userWan27Image/start" },
  "wan-image:wan2.7-image-pro": { credits: 40, unit: "per_image", label: "Wan 2.7 Image Pro", endpoint: "/v1/userWan27Image/start" },
  // Kling image (per image / per task, plus reference surcharge)
  "kling-image:kling-image-3.0": { credits: 10, unit: "per_image", label: "Kling Image 3.0", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-webpage:1k": { credits: 275, unit: "per_task", label: "Kling Image 4.0 webpage 1K", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-webpage:2k": { credits: 300, unit: "per_task", label: "Kling Image 4.0 webpage 2K", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-ecommerce:1k:short": { credits: 120, unit: "per_task", label: "Kling Image 4.0 ecommerce 1K short", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-ecommerce:1k:medium": { credits: 235, unit: "per_task", label: "Kling Image 4.0 ecommerce 1K medium", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-ecommerce:1k:long": { credits: 390, unit: "per_task", label: "Kling Image 4.0 ecommerce 1K long", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-ecommerce:2k:short": { credits: 140, unit: "per_task", label: "Kling Image 4.0 ecommerce 2K short", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-ecommerce:2k:medium": { credits: 275, unit: "per_task", label: "Kling Image 4.0 ecommerce 2K medium", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0-ecommerce:2k:long": { credits: 430, unit: "per_task", label: "Kling Image 4.0 ecommerce 2K long", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0:2k": { credits: 30, unit: "per_image", label: "Kling Image 4.0 2K", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0:4k": { credits: 45, unit: "per_image", label: "Kling Image 4.0 4K", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0:8k": { credits: 80, unit: "per_image", label: "Kling Image 4.0 8K", endpoint: "/v1/userKlingImage/start" },
  "kling-image:kling-image-4.0:reference-surcharge": { credits: 2, unit: "surcharge_per_reference", label: "Kling Image 4.0 reference surcharge", endpoint: "/v1/userKlingImage/start" },
  // A2E / Z-Image / Seedream text-to-image (per image, plus reference surcharges)
  "a2e-image:a2e:1k": { credits: 10, unit: "per_image", label: "A2E Image 1K", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e:1080": { credits: 10, unit: "per_image", label: "A2E Image 1080", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e:2k": { credits: 25, unit: "per_image", label: "A2E Image 2K", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e-v2:1k": { credits: 10, unit: "per_image", label: "A2E Image V2 1K", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e-v2:1080": { credits: 10, unit: "per_image", label: "A2E Image V2 1080", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e-v2:2k": { credits: 25, unit: "per_image", label: "A2E Image V2 2K", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e-v3:1k": { credits: 10, unit: "per_image", label: "A2E Image V3 1K", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e-v3:1080": { credits: 10, unit: "per_image", label: "A2E Image V3 1080", endpoint: "/v1/userText2Image/start" },
  "a2e-image:a2e-v3:2k": { credits: 25, unit: "per_image", label: "A2E Image V3 2K", endpoint: "/v1/userText2Image/start" },
  "a2e-image:zimage": { credits: 8, unit: "per_image", label: "Z-Image", endpoint: "/v1/userText2Image/start" },
  "seedream:4.5": { credits: 25, unit: "per_image", label: "Seedream 4.5", endpoint: "/v1/userText2Image/start" },
  "seedream:5.0": { credits: 25, unit: "per_image", label: "Seedream 5.0", endpoint: "/v1/userText2Image/start" },
  "seedream:5.5:1k": { credits: 12, unit: "per_image", label: "Seedream 5.5 1K", endpoint: "/v1/userText2Image/start" },
  "seedream:5.5:1.5k": { credits: 12, unit: "per_image", label: "Seedream 5.5 1.5K", endpoint: "/v1/userText2Image/start" },
  "seedream:5.5:2k": { credits: 20, unit: "per_image", label: "Seedream 5.5 2K", endpoint: "/v1/userText2Image/start" },
  "seedream:5.5:reference-surcharge": { credits: 4, unit: "surcharge_per_reference", label: "Seedream 5.5 reference surcharge", endpoint: "/v1/userText2Image/start" },
  "seedream:5.0-pro:standard": { credits: 12, unit: "per_image", label: "Seedream 5.0 Pro (non-2K resolutions)", endpoint: "/v1/userText2Image/start" },
  "seedream:5.0-pro:2k": { credits: 25, unit: "per_image", label: "Seedream 5.0 Pro 2K", endpoint: "/v1/userText2Image/start" },
  "seedream:5.0-pro:extra-reference-surcharge": { credits: 1, unit: "surcharge_per_extra_reference", label: "Seedream 5.0 Pro surcharge per extra reference", endpoint: "/v1/userText2Image/start" },
  // Nano Banana image (per image; layer decomposition multiplies by selected layers)
  "nano-banana:nano-banana": { credits: 8, unit: "per_image", label: "Nano Banana", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-pro:1k": { credits: 45, unit: "per_image", label: "Nano Banana Pro 1K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-pro:2k": { credits: 45, unit: "per_image", label: "Nano Banana Pro 2K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-pro:4k": { credits: 60, unit: "per_image", label: "Nano Banana Pro 4K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3:1k": { credits: 10, unit: "per_image", label: "Nano Banana 3 1K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3:2k": { credits: 15, unit: "per_image", label: "Nano Banana 3 2K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3:4k": { credits: 25, unit: "per_image", label: "Nano Banana 3 4K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3:8k": { credits: 45, unit: "per_image", label: "Nano Banana 3 8K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3-layer-decomposition:1k": { credits: 10, unit: "per_image", label: "Nano Banana 3 layer decomposition 1K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3-layer-decomposition:2k": { credits: 15, unit: "per_image", label: "Nano Banana 3 layer decomposition 2K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3-layer-decomposition:4k": { credits: 25, unit: "per_image", label: "Nano Banana 3 layer decomposition 4K", endpoint: "/v1/userNanoBanana/start" },
  "nano-banana:nano-banana-3-layer-decomposition:8k": { credits: 45, unit: "per_image", label: "Nano Banana 3 layer decomposition 8K", endpoint: "/v1/userNanoBanana/start" },
};

/**
 * Live DB override when present, else the built-in default, else null
 * (unpriced). An override of 0 is a real price (free), not a missing row.
 */
function priced(key: string): number | null {
  const override = providerCreditOverride(key);
  if (override != null) return override;
  return A2E_CREDIT_PRICE_DEFAULTS[key]?.credits ?? null;
}

const positive = (n: unknown): number | null => {
  const x = typeof n === "number" ? n : Number(n);
  return Number.isFinite(x) && x > 0 ? x : null;
};
/**
 * Rough spoken-text rate used only to turn TTS / Seed Audio text into an
 * estimated audio length (neither request carries its output duration):
 * ~15 characters per second at 1× is the usual spoken-English average. The
 * basis string always labels the resulting seconds as estimated from text,
 * and the duration-driven modes (dubbing/separate) use measured inputs.
 */
const SPEECH_CHARS_PER_SECOND = 15;

const outputs = (body: Record<string, any>) => Math.max(1, Math.round(positive(body.max_images ?? body.number_of_images) ?? 1));
const norm = (value: unknown) => String(value ?? "").trim().toLowerCase().replace(/\s+/g, "");

/** Return null for every model/mode/rate row not explicitly stated by A2E's published page. */
export function estimateA2eCredits(def: Pick<ModelDef, "endpoint">, body: Record<string, any>): A2eCreditEstimate | null {
  if (def.endpoint === "/v1/userImage2Video/start") {
    // A2E V1 and V2 Flash are 6 credits/s and A2E V2 is 8 credits/s across all generation modes.
    const versionKey = body.model_version === "a2e" || body.model_version === "a2e-v2-flash" || body.model_version === "a2e-v2"
      ? body.model_version
      : null;
    const rate = versionKey ? priced(`a2e-video:${versionKey}`) : null;
    const seconds = positive(body.video_time);
    if (rate == null || seconds == null) return null;
    const total = rate * seconds * outputs(body);
    const version = body.model_version === "a2e" ? "V1" : body.model_version === "a2e-v2-flash" ? "V2 Flash" : "V2";
    const mode = body.generation_mode || "video";
    return { credits: total, basis: `A2E ${version} ${mode}: ${rate} credits/s × ${seconds}s × ${outputs(body)} output${outputs(body) === 1 ? "" : "s"}` };
  }

  if (def.endpoint === "/v1/seedance2Video/start") {
    // Base generation bills output seconds. With reference media it bills
    // (input + output) seconds at distinct with-video rates, the billed
    // input counting at least ⌈2/3 × output⌉ (owner screenshots for 2.0 —
    // 15.1s in + 15s out reproduces every button exactly — and A2E's pricing
    // page for 2.5). Per the owner, 2.5 video edit has the same pricing
    // with video inputs (its output length equals its source clip; the
    // builder sends duration -1), while audio-only references cost the
    // same as image-only references — the base rate × output seconds
    // below, audio unbilled (as is audio riding along with video or
    // images). Without the builder's video measurement a video-reference
    // request stays unpriced, never guessed.
    const version = norm(body.model_version || "standard");
    const resolution = norm(body.resolution);
    const hasVideo = Array.isArray(body.video_urls) && body.video_urls.length > 0;
    const isEdit = body.omni_reference_task_type === "edit";
    if (hasVideo) {
      const inputSec = positive(body.input_video_duration ?? body.input_video_seconds);
      const rate = priced(`seedance:${version}:${resolution}:with-video`);
      if (rate == null || !inputSec) return null;
      const duration = isEdit ? inputSec : positive(body.duration);
      if (!duration) return null;
      const billedInput = Math.max(inputSec, Math.ceil((2 * duration) / 3 - 1e-9));
      const totalSec = billedInput + duration;
      const media = isEdit ? "video edit" : "reference video";
      return {
        credits: rate * totalSec,
        basis: `Seedance ${version} ${resolution} with ${media}: ${rate} credits/s × (${billedInput}s in + ${duration}s out)`,
      };
    }
    if (isEdit) return null;
    const duration = positive(body.duration);
    if (!duration) return null;
    const rate = priced(`seedance:${version}:${resolution}`);
    if (rate == null) return null;
    return { credits: rate * duration, basis: `Seedance ${version} ${resolution}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/klingVideo/start") {
    const version = norm(body.version);
    const quality = norm(body.quality_mode || "std");
    // Motion-control sends no duration (output length = control clip);
    // the builder measures it into input_video_seconds for the quote.
    const duration = positive(body.duration) ?? (body.mode === "motion-control" ? positive(body.input_video_seconds) : null);
    if (!duration) return null;
    if (version === "3.0" && body.model_version === "fast") {
      const resolution = norm(body.resolution || (quality === "pro" ? "1080p" : "720p"));
      const rate = priced(`kling-video:3.0-fast:${resolution}`);
      if (rate == null) return null;
      return { credits: rate * duration, basis: `Kling 3.0 Fast ${resolution}: ${rate} credits/s × ${duration}s` };
    }
    if (body.model_version === "fast") return null;
    if (version === "4.0-flash") {
      // Flash bills output seconds at one rate in every mode — text,
      // starting/final-frame keyframes and reference alike (owner
      // rules + screenshots: 350 for 5s out = 70/s @720p).
      const resolution = norm(body.resolution || "720p");
      const rate = priced(`kling-video:4.0-flash-ref:${resolution}`);
      if (rate == null) return null;
      const label = body.mode === "reference-to-video" ? "Reference to Video" : body.mode === "image-to-video" ? "Keyframes to Video" : "Text to Video";
      return { credits: rate * duration, basis: `Kling 4.0 Flash ${label} ${resolution}: ${rate} credits/s × ${duration}s` };
    }
    if (version === "4.0") {
      const resolution = norm(body.resolution || "720p");
      if (body.mode === "reference" || body.video_urls?.length) return null;
      // Owner rule: text, keyframes/frames and reference all bill the
      // same output-seconds rate (the screenshot-verified rates in the
      // defaults above); the edit-last-video toggle bills identically.
      const rate = priced(`kling-video:4.0-ref:${resolution}`);
      if (rate == null) return null;
      const label = body.mode === "reference-to-video" ? "Reference to Video " : "";
      return { credits: rate * duration, basis: `Kling 4.0 ${label}${resolution}: ${rate} credits/s × ${duration}s` };
    }
    // The builder sends the published tier name "4.5-preview" as the version.
    if (version === "4.5" || version === "4.5-preview") {
      const resolution = norm(body.resolution || "480p");
      const rate = priced(`kling-video:4.5-preview:${resolution}`);
      if (rate == null) return null;
      return { credits: rate * duration, basis: `Kling 4.5 Preview ${resolution}: ${rate} credits/s × ${duration}s` };
    }
    if (version === "3.0" && body.mode !== "motion-control" && quality === "4k") {
      const rate = priced("kling-video:3.0:4k") ?? 140;
      return { credits: rate * duration, basis: `Kling 3.0 4K: ${rate} credits/s × ${duration}s` };
    }
    if (!["std", "pro"].includes(quality)) return null;
    let rateKey: string | null = null;
    if (body.mode === "motion-control") {
      rateKey = `kling-video:${version}-motion-control:${quality}`;
    } else if (version === "2.6") {
      rateKey = quality === "std" ? "kling-video:2.6:std" : body.sound ? "kling-video:2.6:pro-sound" : "kling-video:2.6:pro";
    } else if (version === "3.0") {
      rateKey = quality === "std"
        ? (body.sound ? "kling-video:3.0:std-sound" : "kling-video:3.0:std")
        : body.sound ? "kling-video:3.0:pro-sound" : "kling-video:3.0:pro";
    }
    const rate = rateKey ? priced(rateKey) : null;
    if (rate == null) return null;
    return { credits: rate * duration, basis: `Kling ${version} ${body.mode === "motion-control" ? "motion control " : ""}${quality}${body.sound ? " with sound" : ""}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/pixverseV7Video/start") {
    if (body.reference_video_urls?.length || body.video_urls?.length) return null;
    const quality = norm(body.quality || "1080p");
    const duration = positive(body.duration);
    const rate = priced(`pixverse-v7:${quality}`);
    if (rate == null || !duration) return null;
    return { credits: rate * duration, basis: `PixVerse V7 ${quality.toUpperCase()}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/klingOmni/start") {
    const mode = norm(body.mode || "std");
    const duration = positive(body.duration);
    const rate = priced(`kling-omni:${mode}`);
    if (rate == null || !duration) return null;
    return { credits: rate * duration, basis: `Kling 3.0 Omni ${mode.toUpperCase()}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/userWan25/start" || def.endpoint === "/v1/userWanSpicy/start") {
    const model = norm(body.model);
    const resolution = norm(body.resolution);
    const duration = positive(body.duration);
    let rate: number | null = null;
    if (["wan2.5-i2v-preview", "wan2.6-i2v", "wan2.6-i2v-flash"].includes(model)) {
      if (!body.image_url) return null;
      rate = priced(`wan-video:${model}:${resolution}`);
    } else if (model === "wan2.7-i2v") {
      if (["first_frame", "first_last_frame"].includes(body.task_type) && !body.image_url && !body.first_frame_url) return null;
      rate = priced(`wan-video:wan2.7-i2v:${resolution}`);
      if (rate != null && body.task_type === "reference_image" && duration) {
        // Reference bills (whole-second input + output) at the base
        // rate when reference videos are attached (owner screenshots:
        // 5s in + 5s out → 300 @720p, 450 @1080p); images-only
        // references bill output seconds via the shared return below.
        // Video extend/edit also bill output seconds (150/225 @5s).
        const media = Array.isArray(body.reference_media) ? body.reference_media : [];
        const refVideos = media.filter((item: any) => item?.type === "reference_video");
        if (refVideos.length > 0) {
          const measured: (number | null)[] = refVideos.map((item: any) => positive(item?.duration));
          if (measured.some((s) => s == null)) return null;
          const billedInput = Math.floor(measured.reduce<number>((a, s) => a + (s ?? 0), 0));
          if (billedInput < 1) return null;
          return { credits: rate * (billedInput + duration), basis: `A2E wan2.7-i2v ${resolution} with reference video: ${rate} credits/s × (${billedInput}s in + ${duration}s out)` };
        }
      } else if (!["text_to_video", "first_frame", "first_last_frame", "video_extend", "video_edit"].includes(body.task_type)) return null;
    } else if (model.includes("spicy")) {
      rate = priced(`wan-video:${model}:${resolution}`);
    }
    if (rate == null || !duration) return null;
    return { credits: rate * duration, basis: `A2E ${model} ${resolution}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/userWan30/start") {
    const resolution = norm(body.parameters?.resolution);
    const duration = positive(body.parameters?.duration);
    const model = norm(body.model);
    const media = Array.isArray(body.input?.media) ? body.input.media : [];
    const rate = priced(`wan-3.0:${model}:${resolution}`);
    if (rate == null || !duration) return null;
    const tier = model.endsWith("prime") ? "Prime" : "Standard";
    const refVideos = media.filter((item: any) => item?.type === "reference_video");
    if (refVideos.length > 0) {
      // Reference video bills (input + output) seconds at the base rate,
      // the input counted in whole seconds (owner screenshots: a 5.2s
      // input bills as 5s + 5s output → 130 @480p/13, 250 @720p/25,
      // 500 @1080p/50). The builder measures each clip into its media
      // item; without a measurement on every clip it stays unpriced.
      // Audio/image references ride along unbilled.
      const measured: (number | null)[] = refVideos.map((item: any) => positive(item?.duration));
      if (measured.some((s) => s == null)) return null;
      const billedInput = Math.floor(measured.reduce<number>((a, s) => a + (s ?? 0), 0));
      if (billedInput < 1) return null;
      return {
        credits: rate * (billedInput + duration),
        basis: `Wan 3.0 ${tier} ${resolution} with reference video: ${rate} credits/s × (${billedInput}s in + ${duration}s out)`,
      };
    }
    // Audio-only (and image-only) references bill at the base rate —
    // per the owner, audio-only references cost the same as image/text
    // references on Wan models; the audio itself is unbilled.
    return { credits: rate * duration, basis: `Wan 3.0 ${tier} ${resolution}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/happyWanVideo/start") {
    const resolution = norm(body.parameters?.resolution);
    const duration = positive(body.parameters?.duration);
    const media = Array.isArray(body.input?.media) ? body.input.media : [];
    const rate = priced(`happy-wan:${resolution}`);
    if (rate == null) return null;
    const refVideos = media.filter((item: any) => item?.type === "reference_video");
    if (refVideos.length > 0) {
      // Measured-input billing (owner screenshots + the provider's own
      // footer: "Credits are charged once for measured input video plus
      // the selected output duration. Editing uses the input duration
      // for both."): reference/extend bill (measured input + output)
      // seconds at the base rate; edit bills the input twice. Unlike
      // Wan 3.0 the input is billed fractionally — a ~5.17s input at 5s
      // output quotes 255 @480p / 509 @720p / 1017 @1080p — and the
      // total rounds up to whole credits. Every clip must be measured;
      // image/audio references ride along unbilled.
      const measured: (number | null)[] = refVideos.map((item: any) => positive(item?.duration));
      if (measured.some((s) => s == null)) return null;
      const inputSec = measured.reduce<number>((a, s) => a + (s ?? 0), 0);
      if (norm(body.parameters?.reference_task_type) === "edit") {
        return {
          credits: Math.ceil(rate * inputSec * 2 - 1e-9),
          basis: `Happy Wan ${resolution} video edit: ${rate} credits/s × (${inputSec}s in + ${inputSec}s out — editing uses the input duration for both)`,
        };
      }
      if (!duration) return null;
      return {
        credits: Math.ceil(rate * (inputSec + duration) - 1e-9),
        basis: `Happy Wan ${resolution} with reference video: ${rate} credits/s × (${inputSec}s in + ${duration}s out)`,
      };
    }
    // Audio-only/image-only references bill at the base rate (owner:
    // Wan audio-only references cost the same as image/text ones).
    if (!duration) return null;
    return { credits: rate * duration, basis: `Happy Wan ${resolution}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/userHappyhorseVideo/start") {
    const resolution = norm(body.resolution);
    const rate = priced(`happyhorse:${resolution}`);
    if (rate == null) return null;
    if (body.mode === "video-edit") {
      const inputSeconds = positive(body.input_video_seconds);
      if (!inputSeconds) return null;
      return { credits: rate * inputSeconds * 2, basis: `HappyHorse edit: ${inputSeconds}s input × 2 × ${rate} credits/s` };
    }
    if (!["t2v", "i2v", "r2v"].includes(body.mode)) return null;
    const duration = positive(body.duration);
    if (!duration || (resolution === "480p" && body.model_version !== "1.1")) return null;
    return { credits: rate * duration, basis: `HappyHorse ${resolution}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/minimaxH3Video/start") {
    // Reference audio/video inputs do not change the cost (owner rule):
    // every mode bills output seconds at the base rate, so no input
    // measurement is needed — reference shapes price like text ones.
    const resolution = norm(body.resolution);
    const rate = priced(`minimax-h3:${resolution}`);
    const duration = positive(body.duration);
    if (rate == null || !duration) return null;
    return { credits: rate * duration, basis: `MiniMax H3 ${resolution}: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/grokVideo/start") {
    const duration = positive(body.duration);
    if (!duration || body.model_version !== "1.5" && body.model_version !== "legacy") return null;
    const rate = priced(`grok-video:${body.model_version}`) ?? 40;
    return { credits: rate * duration, basis: `Grok Imagine Video: ${rate} credits/s × ${duration}s` };
  }

  if (def.endpoint === "/v1/userGptImage/start") {
    const model = norm(body.model);
    const resolution = norm(body.resolution || "1k");
    const quality = norm(body.quality || "medium");
    const referenceCount = Array.isArray(body.input_images) ? body.input_images.length : 0;
    if (body.output_format && norm(body.output_format) !== "png") return null;
    if (body.aspect_ratio && norm(body.aspect_ratio) !== "1:1") return null;
    let price: number | null;
    if (model === "gpt-image-1.5") {
      price = priced(`gpt-image:gpt-image-1.5:${quality}`);
    } else {
      // The published 2.x figures are explicitly a 1:1, medium, PNG estimate; leave other
      // qualities/formats unpriced because A2E says its generation page estimates those separately.
      if (quality !== "medium") return null;
      price = priced(`gpt-image:${model}:${resolution}`);
      const referenceSurcharge = priced(`gpt-image:${model}:reference-surcharge`);
      if (price != null && referenceSurcharge != null) price += referenceSurcharge * referenceCount;
    }
    return price == null ? null : { credits: price, basis: `A2E ${model} ${resolution}: ${price} credits${referenceCount ? ` including ${referenceCount} reference surcharge${referenceCount === 1 ? "" : "s"}` : ""}` };
  }

  if (def.endpoint === "/v1/userQwen2Image/start") {
    const model = norm(body.model);
    const resolution = norm(body.resolution || "1k");
    const price = priced(`qwen-image:${model}`) ?? priced(`qwen-image:${model}:${resolution}`);
    return price == null ? null : { credits: price, basis: `A2E ${model} ${resolution}: ${price} credits/image` };
  }

  if (def.endpoint === "/v1/userGrokImage/start") {
    const credits = priced("grok-image:grok-imagine-image-2.0") ?? 12;
    return { credits, basis: `Grok Imagine Image 2.0: ${credits} credits/image` };
  }

  if (def.endpoint === "/v1/imageBackgroundRemoval/start") {
    const credits = priced("background-removal:flat") ?? 0;
    return { credits, basis: credits === 0 ? "Background Removal: Free (0 credits)" : `Background Removal: ${credits} credits` };
  }

  if (def.endpoint === "/v1/userFlux2/start") {
    const resolution = norm(body.resolution);
    const price = priced(`flux:${norm(body.model)}:${resolution}`);
    if (price == null) return null;
    const label = body.model === "flux-2-pro" ? "Flux 2 Pro" : "Flux 3 Klein";
    return { credits: price, basis: `${label} ${resolution}: ${price} credits/image` };
  }

  if (def.endpoint === "/v1/productAvatar/start") {
    const credits = priced("product-avatar:flat") ?? 10;
    return { credits, basis: `Product Avatar: ${credits} credits/task` };
  }

  if (def.endpoint === "/v1/userVoice/training") {
    const model = norm(body.model || "a2e");
    const credits = priced(`voice-clone:${model}`);
    const label = model === "a2e" ? "A2E standard" : model === "a2e-v2" ? "A2E.AI-V2" : "Advanced " + model;
    return credits == null ? null : { credits, basis: credits === 0 ? `${label} voice clone: free` : `${label} voice clone: ${credits} credits/task` };
  }

  if (def.endpoint === "/v1/userPhotobook/start") {
    const count = positive(body.total_count);
    if (!count || ![4, 8, 12, 16].includes(count)) return null;
    const perFour = priced("photobook:per-4-photos") ?? 40;
    const credits = (count / 4) * perFour;
    return { credits, basis: "Photobook: " + perFour + " credits / 4 photos × " + (count / 4) + " batch" + (count === 4 ? "" : "es") };
  }

  if (def.endpoint === "/v1/userWan27Image/start") {
    const model = norm(body.model);
    const price = priced(`wan-image:${model}`);
    return price == null ? null : { credits: price, basis: `Wan 2.7 Image${model.endsWith("-pro") ? " Pro" : ""}: ${price} credits/image` };
  }

  if (def.endpoint === "/v1/userKlingImage/start") {
    const model = norm(body.model);
    const resolution = norm(body.resolution);
    const referenceCount = Array.isArray(body.input_images) ? body.input_images.length : 0;
    const count = Math.max(1, Math.round(positive(body.output_type === "series" ? body.series_amount : body.n) ?? 1));
    if (model === "kling-image-3.0") {
      const perImage = priced("kling-image:kling-image-3.0") ?? 10;
      return { credits: perImage * count, basis: `Kling Image 3.0: ${perImage} credits/image × ${count}` };
    }
    if (model !== "kling-image-4.0") return null;
    if (body.output_type === "webpage") {
      const price = priced(`kling-image:kling-image-4.0-webpage:${resolution}`);
      return price == null ? null : { credits: price, basis: `Kling Image webpage ${resolution}: ${price} credits/task` };
    }
    if (body.output_type === "ecommerce") {
      const price = priced(`kling-image:kling-image-4.0-ecommerce:${resolution}:${norm(body.length)}`);
      return price == null ? null : { credits: price, basis: `Kling Image ecommerce ${resolution}/${norm(body.length)}: ${price} credits/task` };
    }
    if (!["single", "series"].includes(body.output_type)) return null;
    const rate = priced(`kling-image:kling-image-4.0:${resolution}`);
    if (rate == null) return null;
    const referenceSurcharge = priced("kling-image:kling-image-4.0:reference-surcharge") ?? 2;
    const total = (rate + referenceCount * referenceSurcharge) * count;
    return { credits: total, basis: `Kling Image 4.0 ${resolution}: ${rate} credits/image + ${referenceCount} × ${referenceSurcharge} reference credits` };
  }

  if (def.endpoint === "/v1/userText2Image/start") {
    const model = norm(body.model_type);
    const version = norm(body.model_version);
    const resolution = norm(body.resolution).replace(/p$/, "");
    const count = outputs(body);
    let perImage: number | null = null;
    let referenceSurcharge = 0;
    let label = "";

    if (model === "a2e" || model === "a2e-v2" || model === "a2e-v3") {
      // A2E publishes 10 credits for 1K/1080P and 25 for 2K. V3 also exposes 4K,
      // but the public price table does not state a 4K rate, so leave that estimate unknown.
      perImage = priced(`a2e-image:${model}:${resolution}`);
      label = `A2E Image ${model === "a2e-v3" ? "V3 " : ""}${resolution.toUpperCase()}`;
    } else if (model === "zimage") {
      perImage = priced("a2e-image:zimage");
      label = "Z-Image";
    } else if (model === "seedream") {
      const refs = Array.isArray(body.input_images) ? body.input_images.length : 0;
      if (version === "4.5" || version === "5.0") {
        perImage = priced(`seedream:${version}`);
        label = `Seedream ${version}`;
      } else if (version === "5.5") {
        if (!["1k", "1.5k", "2k"].includes(resolution)) return null;
        perImage = priced(`seedream:5.5:${resolution}`);
        referenceSurcharge = refs * (priced("seedream:5.5:reference-surcharge") ?? 4);
        label = `Seedream 5.5 ${resolution.toUpperCase()}`;
      } else if (version === "5.0-pro") {
        perImage = priced(resolution === "2k" ? "seedream:5.0-pro:2k" : "seedream:5.0-pro:standard");
        referenceSurcharge = Math.max(0, refs - 1) * (priced("seedream:5.0-pro:extra-reference-surcharge") ?? 1);
        label = `Seedream 5.0 Pro ${resolution.toUpperCase()}`;
      } else return null;
    } else return null;

    if (perImage == null) return null;
    const credits = (perImage + referenceSurcharge) * count;
    return { credits, basis: `${label}: ${perImage} credits/image${referenceSurcharge ? ` + ${referenceSurcharge} reference credits/output` : ""} × ${count} output${count === 1 ? "" : "s"}` };
  }

  if (def.endpoint === "/v1/userNanoBanana/start") {
    const model = norm(body.model);
    const resolution = norm(body.image_size).replace(/p$/, "");
    const count = outputs(body);
    let perImage: number | null = null;
    let label = "";
    if (model === "nano-banana") {
      perImage = priced("nano-banana:nano-banana"); label = "Nano Banana";
    } else if (model === "nano-banana-pro") {
      perImage = priced(`nano-banana:nano-banana-pro:${resolution}`);
      label = `Nano Banana Pro ${resolution.toUpperCase()}`;
    } else if (model === "nano-banana-3" || model === "nano-banana-3-layer-decomposition") {
      perImage = priced(`nano-banana:${model}:${resolution}`);
      label = `Nano Banana 3 ${resolution.toUpperCase()}`;
      if (model === "nano-banana-3-layer-decomposition") {
        if (perImage == null) return null;
        const layers = positive(body.num_layers) ?? 6;
        // Published six-layer task rates are 6× the matching Nano Banana 3 per-image rate.
        return { credits: perImage * layers, basis: `${label} layer decomposition: ${perImage} credits/layer × ${layers} selected layers` };
      }
    } else return null;
    if (perImage == null) return null;
    return { credits: perImage * count, basis: `${label}: ${perImage} credits/image × ${count} output${count === 1 ? "" : "s"}` };
  }

  if (def.endpoint === "/v1/video/send_tts") {
    // Billed per 10-second block by the voice's engine: A2E 1, MiniMax 2,
    // Cartesia 2, ElevenLabs 3 credits. The engine rides the body as
    // `tts_engine` (set by the voice picker); a cloned voice's engine is not
    // published anywhere we can read, so those requests stay unpriced.
    if (body.user_voice_id) return null;
    const engine = norm(body.tts_engine);
    const perBlock = engine ? priced(`tts:${engine}`) : null;
    const text = String(body.msg ?? "");
    if (perBlock == null || !text.trim()) return null;
    const speed = positive(body.speechRate) ?? 1;
    const seconds = Math.max(1, Math.ceil(text.length / (SPEECH_CHARS_PER_SECOND * speed)));
    const blocks = Math.max(1, Math.ceil(seconds / 10));
    return {
      credits: perBlock * blocks,
      basis: `TTS ${engine}: ${perBlock} credits/10s × ${blocks} block${blocks === 1 ? "" : "s"} · ~${seconds}s estimated from text at ${speed}×`,
    };
  }

  if (def.endpoint === "/v1/seedAudio/start") {
    // 2 credits per second of generated audio (max 120s). Dubbing and
    // separate-stems output tracks the measured input length the builder
    // attaches; generate-mode length is estimated from the spoken text.
    const version = norm(body.model_version);
    const rate = version ? priced(`seed-audio:${version}`) : null;
    if (rate == null) return null;
    if (body.mode === "dubbing") {
      const seconds = positive(body.input_video_seconds);
      if (!seconds) return null;
      return { credits: rate * seconds, basis: `Seed Audio dubbing: ${rate} credits/s × ${seconds}s source video` };
    }
    if (body.mode === "separate") {
      const seconds = positive(body.input_audio_seconds);
      if (!seconds) return null;
      return { credits: rate * seconds, basis: `Seed Audio separate stems: ${rate} credits/s × ${seconds}s source audio` };
    }
    if (body.mode !== undefined && body.mode !== "generate") return null;
    const text = String(body.text_prompt ?? "").trim();
    if (!text) return null;
    const seconds = Math.min(120, Math.max(1, Math.ceil(text.length / SPEECH_CHARS_PER_SECOND)));
    return {
      credits: rate * seconds,
      basis: `Seed Audio ${version}: ${rate} credits/s × ~${seconds}s estimated from text (max 120s)`,
    };
  }

  if (def.endpoint === "/v1/suno/start") {
    // Flat per task: Generate Music 30 credits, lyrics and style-enhance
    // 3 each, plus 3 per reference audio attached in simple generate mode.
    // Cover of an uploaded/source song is also flat 30 (owner screenshot:
    // Advanced v6-mini with a 6s source set to Cover — button shows 30, no
    // reference surcharge on top), and Extend costs the same as Cover.
    // All V6 variants (V6 / V6_MINI / V6_WILD) share these flat rates.
    const op = norm(body.operation);
    if (op === "lyrics" || op === "boost_style") {
      const credits = priced(op === "lyrics" ? "suno:lyrics" : "suno:boost-style");
      if (credits == null) return null;
      return { credits, basis: `Suno ${op === "lyrics" ? "generate lyrics" : "enhance style"}: ${credits} credits` };
    }
    if (op === "upload_cover" || op === "upload_extend") {
      const credits = priced(op === "upload_cover" ? "suno:upload-cover" : "suno:upload-extend");
      if (credits == null) return null;
      const model = String(body.input?.model ?? "").trim();
      return { credits, basis: `Suno ${op === "upload_cover" ? "cover" : "extend"} uploaded audio${model ? ` (${model})` : ""}: ${credits} credits` };
    }
    if (op !== "generate") return null;
    const base = priced("suno:generate");
    if (base == null) return null;
    const refs = Array.isArray(body.input?.audio_urls) ? body.input.audio_urls.length : 0;
    const surcharge = refs ? priced("suno:reference-audio") ?? 0 : 0;
    const model = String(body.input?.model ?? "").trim();
    return {
      credits: base + refs * surcharge,
      basis: `Suno generate${model ? ` (${model})` : ""}: ${base} credits${refs ? ` + ${refs} reference audio × ${surcharge}` : ""}`,
    };
  }

  if (def.endpoint === "/v1/userUpscale/start") {
    // V1: images flat, video per second. V2 (mediakit): video per second by
    // target resolution. Image enhance (kie): flat by factor tier (x1→2K 10,
    // x2→4K 20, x4/x8→8K 40). Video rates need the builder-measured input
    // length; without it (or without the material kind) the request is unpriced.
    const version = norm(body.model_version);
    const kind = norm(body.source_kind);
    const seconds = positive(body.input_video_seconds);
    if (version === "v1" && kind === "image") {
      const credits = priced("upscale:v1-image");
      return credits == null ? null : { credits, basis: `AI Upscale V1 image: ${credits} credits` };
    }
    if (version === "v1" && kind === "video") {
      const rate = priced("upscale:v1-video");
      if (rate == null || !seconds) return null;
      return { credits: rate * seconds, basis: `AI Upscale V1 video: ${rate} credits/s × ${seconds}s` };
    }
    if (version === "v2" && kind === "video") {
      const res = norm(body.mediakit_resolution);
      const rate = priced(`upscale:v2-video:${res}`);
      if (rate == null || !seconds) return null;
      return { credits: rate * seconds, basis: `AI Upscale V2 video ${res}: ${rate} credits/s × ${seconds}s` };
    }
    if (version === "kie_image" && kind !== "video") {
      const factor = positive(body.upscale_factor);
      if (!factor) return null;
      const credits = priced(`upscale:kie-image:${Math.round(factor)}x`);
      if (credits == null) return null;
      return { credits, basis: `AI Upscale V2 image ×${Math.round(factor)}: ${credits} credits` };
    }
    return null;
  }

  if (def.endpoint === "/v1/userCaptionRemoval/start") {
    // 1 credit/s of input video (A2E "Subtitle Remover"); the builder measures
    // the input length — without it the request stays unpriced, never guessed.
    const rate = priced("caption-removal:per-second");
    const seconds = positive(body.input_video_seconds);
    if (rate == null || !seconds) return null;
    return { credits: rate * seconds, basis: `Caption Removal: ${rate} credit/s × ${seconds}s (measured input video)` };
  }

  if (def.endpoint === "/v1/talkingPhoto/start" || def.endpoint === "/v1/talkingVideo/start") {
    // Both bill per second of the speech audio (Talking Photo V1 6/s, V2
    // OmniHuman 2.0 30/s, Talking Video 6/s), measured by the builder. The
    // node's fallback-duration slider is not the billing duration — the same
    // rule the USD estimator applies — so it never stands in for a probe.
    // A2E's text mode charges TTS separately; here speech comes from a wired
    // TTS node priced on its own, so only the talking itself is counted.
    const isPhoto = def.endpoint === "/v1/talkingPhoto/start";
    const version = norm(body.product_version);
    const rate = priced(isPhoto ? `talking-photo:${version}` : "talking-video:per-second");
    const seconds = positive(body.input_audio_duration ?? body.input_audio_seconds);
    if (rate == null || !seconds) return null;
    return {
      credits: rate * seconds,
      basis: `${isPhoto ? `Talking Photo ${version}` : "Talking Video"}: ${rate} credits/s × ${seconds}s (measured speech audio)`,
    };
  }

  if (def.endpoint === "/v1/motionTransfer/start") {
    // Actor Animation: 6 credits/s of the control video, measured by the builder.
    const rate = priced("motion-transfer:per-second");
    const seconds = positive(body.input_video_seconds);
    if (rate == null || !seconds) return null;
    return { credits: rate * seconds, basis: `Motion Transfer: ${rate} credits/s × ${seconds}s (measured control video)` };
  }

  if (def.endpoint === "/v1/actorSwap/start") {
    // Character Consistency bills per second of the control video (V1 6/s,
    // V2 10/s), measured by the builder; unknown versions stay unpriced.
    const version = norm(body.model_version);
    const rate = priced(`actor-swap:${version}`);
    const seconds = positive(body.input_video_seconds);
    if (rate == null || !seconds) return null;
    return { credits: rate * seconds, basis: `Character Consistency ${version}: ${rate} credits/s × ${seconds}s (measured control video)` };
  }

  if (def.endpoint === "/v1/headSwap/start") {
    // Character Match: image target flat 10, video target 6/s of the measured
    // target clip. Without the builder-tagged kind (or a video length) the
    // request stays unpriced — the two shapes bill differently.
    const kind = norm(body.source_kind);
    if (kind === "image") {
      const credits = priced("head-swap:image");
      return credits == null ? null : { credits, basis: `Character Match image: ${credits} credits` };
    }
    if (kind === "video") {
      const rate = priced("head-swap:video");
      const seconds = positive(body.input_video_seconds);
      if (rate == null || !seconds) return null;
      return { credits: rate * seconds, basis: `Character Match video: ${rate} credits/s × ${seconds}s (measured target video)` };
    }
    return null;
  }
  return null;
}

/** Conservative preflight equivalent for the standalone Models page, before input URLs are built. */
export function estimateA2eCreditsFromParams(
  def: Pick<ModelDef, "id" | "endpoint">,
  params: Record<string, any>,
  referenceImages = 0,
  manual: Record<string, string[]> = {},
): A2eCreditEstimate | null {
  if (def.id === "a2e-image") return estimateA2eCredits(def, {
    model_type: params.model_type, resolution: params.resolution, max_images: params.max_images,
  });
  if (def.id === "seedream") return estimateA2eCredits(def, {
    model_type: "seedream", model_version: params.model_version, resolution: params.resolution,
    max_images: params.max_images, input_images: Array.from({ length: referenceImages }, (_, i) => `ref-${i}`),
  });
  if (def.id === "gpt-image") return estimateA2eCredits(def, {
    model: params.model, resolution: params.resolution ?? "1K", quality: params.quality,
    aspect_ratio: params.aspect_ratio, output_format: params.output_format,
    input_images: Array.from({ length: referenceImages }, (_, i) => `ref-${i}`),
  });
  if (def.id === "qwen-image") return estimateA2eCredits(def, { model: params.model, resolution: params.resolution ?? "1K" });
  if (def.id === "flux") return estimateA2eCredits(def, { model: params.model, resolution: params.resolution });
  if (def.id === "grok-image") return estimateA2eCredits(def, {});
  if (def.id === "bg-removal") return estimateA2eCredits(def, {});
  if (def.id === "wan-2.6-image") return estimateA2eCredits(def, {});
  if (def.id === "wan-2.7-image") return estimateA2eCredits(def, { model: params.model });
  if (def.id === "photobook") return estimateA2eCredits(def, { total_count: params.total_count });
  if (def.id === "product-avatar") return estimateA2eCredits(def, {});
  if (def.id === "voice-clone") return estimateA2eCredits(def, { model: params.model });
  if (def.id === "tts") return estimateA2eCredits(def, {
    msg: params.msg, tts_engine: params.tts_engine, speechRate: params.speechRate,
    user_voice_id: params.tts_id ? undefined : params.user_voice_id,
  });
  if (def.id === "seed-audio") return estimateA2eCredits(def, {
    model_version: params.model_version, mode: params.mode,
    text_prompt: params.mode === "dubbing" ? "" : params.prompt,
  });
  if (def.id === "upscale") {
    // The workspace cannot probe media synchronously: kind comes from the
    // uploaded file's extension, and video durations (measured by the canvas
    // builder) are absent here, so video upscaling stays unpriced until built.
    const url = manual.source?.[0] ?? "";
    const kind = /\.(mp4|mov|webm|mkv|m4v)(\?|#|$)/i.test(url) ? "video" : url ? "image" : undefined;
    return estimateA2eCredits(def, {
      model_version: params.model_version, source_kind: kind,
      upscale_factor: params.upscale_factor, mediakit_resolution: params.mediakit_resolution,
    });
  }
  if (def.id === "caption-removal" || def.id === "talking-photo" || def.id === "talking-video") {
    // All three bill per second of media the builder measures (input video
    // for Caption Removal, speech audio for the talking models); the
    // workspace cannot probe synchronously, so they price on canvas once
    // built — including the fallback-duration slider, which is not billed.
    return estimateA2eCredits(def, {
      product_version: params.product_version,
      input_video_seconds: undefined, input_audio_seconds: undefined,
    });
  }
  if (def.id === "motion-transfer" || def.id === "actorSwap") {
    // Both bill per second of the control video, which only the builder can
    // measure — the workspace cannot probe synchronously, so they price on
    // canvas once built (same as Upscale video).
    return estimateA2eCredits(def, {
      model_version: params.model_version, input_video_seconds: undefined,
    });
  }
  if (def.id === "headSwap") {
    // Kind from the uploaded target's extension (like Upscale): an image
    // target prices flat here; a video target needs the builder's measured
    // length, so it stays unpriced until built.
    const url = manual.target?.[0] ?? "";
    const kind = /\.(mp4|mov|webm|mkv|m4v)(\?|#|$)/i.test(url) ? "video" : url ? "image" : undefined;
    return estimateA2eCredits(def, { source_kind: kind, input_video_seconds: undefined });
  }
  if (def.id === "suno") return estimateA2eCredits(def, {
    operation: params.operation,
    input: {
      model: params.model,
      // Reference audios only ride Simple-mode generate (see the builder).
      audio_urls: params.operation === "generate" && !params.custom_mode
        ? (manual.audio ?? []).map((_, i) => `ref-${i}`)
        : [],
    },
  });
  if (def.id === "kling-image") return estimateA2eCredits(def, {
    model: params.model, resolution: params.resolution, output_type: params.output_type,
    n: params.n, series_amount: params.series_amount, length: params.length,
    input_images: Array.from({ length: referenceImages }, (_, i) => `ref-${i}`),
  });
  if (def.id === "nano-banana") return estimateA2eCredits(def, {
    model: params.model, image_size: params.image_size, max_images: params.number_of_images,
    num_layers: params.num_layers,
  });
  if (def.id === "a2e-video") {
    const referenceAssets = [
      ...(manual.refImages ?? []).map((url) => ({ type: "image", url })),
      ...(manual.refVideos ?? []).map((url) => ({ type: "video", url })),
      ...(manual.refAudios ?? []).map((url) => ({ type: "audio", url })),
    ];
    return estimateA2eCredits(def, {
      model_version: params.model_version,
      generation_mode: params.gmode === "image-to-video" ? "image-to-video" : params.gmode,
      video_time: params.gmode === "reference-to-video" ? params.video_time_sel : params.video_time,
      number_of_images: params.number_of_images,
      image_url: manual.image?.[0],
      generation_params: params.gmode === "reference-to-video" ? { reference_assets: referenceAssets } : undefined,
      model_type: params.gmode === "first-last-frame" ? "FLF2V" : undefined,
    });
  }
  if (["wan-2.5", "wan-2.6", "wan-2.7"].includes(def.id)) return estimateA2eCredits(def, {
    model: params.model ?? (def.id === "wan-2.5" ? "wan2.5-i2v-preview" : def.id === "wan-2.6" ? "wan2.6-i2v" : "wan2.7-i2v"),
    task_type: params.task_type, duration: params.duration, resolution: params.resolution,
    image_url: referenceImages > 0 ? "provided-image" : undefined,
    first_frame_url: referenceImages > 0 ? "provided-image" : undefined,
  });
  if (def.id === "wan-spicy") return estimateA2eCredits(def, {
    model: params.model, duration: params.duration_s, resolution: params.resolution,
  });
  if (["seedance-2.0", "seedance-2.5", "seedance-2.5-flash", "seedance-2.6"].includes(def.id)) {
    if (params.mode === "reference") return null;
    return estimateA2eCredits(def, {
      model_version: params.model_version, resolution: params.resolution, duration: params.duration,
    });
  }
  if (def.id === "pixverse-v7") return estimateA2eCredits(def, {
    quality: params.quality, duration: params.duration,
  });
  if (def.id === "kling-4.0") return estimateA2eCredits(def, {
    // Pass the selected tier through: Flash reference bills at its own
    // rate and Flash base has no evidenced rate (must not borrow 4.0's).
    version: params.version || "4.0", mode: params.mode, resolution: params.resolution, duration: params.duration,
  });
  if (def.id === "kling-4.5") return estimateA2eCredits(def, {
    version: "4.5", mode: params.mode, resolution: params.resolution, duration: params.duration,
  });
  if (def.id === "kling-omni") return estimateA2eCredits(def, {
    mode: params.mode, duration: params.duration,
  });
  if (["kling-2.6", "kling-3.0"].includes(def.id)) return estimateA2eCredits(def, {
    version: def.id === "kling-2.6" ? "2.6" : "3.0", model_version: params.model_version,
    quality_mode: params.quality_mode, mode: params.mode, sound: params.sound, duration: params.duration,
  });
  if (def.id === "wan-3.0") {
    if (params.mode === "reference") return null;
    return estimateA2eCredits(def, {
      model: params.model, parameters: { resolution: params.resolution, duration: params.duration }, input: { media: [] },
    });
  }
  if (def.id === "happy-wan") {
    if (["video-edit", "video-extend", "reference-to-video"].includes(String(params.mode))) return null;
    return estimateA2eCredits(def, {
      model: "happy-wan", parameters: { resolution: params.resolution, duration: params.duration, reference_task_type: "auto" }, input: { media: [] },
    });
  }
  if (def.id === "happyhorse") return estimateA2eCredits(def, {
    mode: params.mode, model_version: params.model_version, resolution: params.resolution, duration: params.duration,
  });
  if (def.id === "minimax-h3") {
    // Reference inputs don't change the cost, so preflight can price
    // reference mode from params alone (no probing required).
    return estimateA2eCredits(def, { mode: params.mode, resolution: params.resolution, duration: params.duration });
  }
  if (def.id === "grok-video") return estimateA2eCredits(def, { model_version: params.model_version, duration: params.duration });
  return null;
}
