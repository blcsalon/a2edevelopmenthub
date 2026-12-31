import { describe, expect, it } from "vitest";
import { getDef } from "../src/lib/registry";
import { estimateLowestModelUsd, estimateModelUsd, synthCatalogBody } from "../src/lib/modelSwitch";
import type { PriceTable } from "../src/lib/api";

function table(rows: Record<string, number>, unit = "per_second"): PriceTable {
  return {
    usdPrices: rows,
    units: Object.fromEntries(Object.keys(rows).map((key) => [key, unit])),
    multipliers: {},
    fetchedAt: 1,
  };
}

describe("lowest model catalogue estimates", () => {
  it("builds the required image input for Wan 2.6 instead of reporting no price", () => {
    const def = getDef("wan-2.6")!;
    const body = synthCatalogBody(def, {});
    expect(body.image_url).toContain("catalog-estimate.invalid");
    expect(estimateLowestModelUsd(def, table({
      wan26_image2video_720p_per_sec: 0.02,
      wan26_image2video_1080p_per_sec: 0.03,
    }))?.key).toBe("wan26_image2video_720p_per_sec");
  });

  it("includes the registry-injected Seedream discriminator in synthetic catalog requests", () => {
    const def = getDef("seedream")!;
    const body = synthCatalogBody(def, {});
    expect(body.model_type).toBe("seedream");
    expect(body.model_version).toBe("5.5");
    expect(body.resolution).toBe("2K");
    expect(estimateModelUsd(def, {}, table({
      text2image_seedream_5_5_standard: 0.10,
      text2image_seedream_5_5_2k: 0.18,
    }, "per_use"))?.key).toBe("text2image_seedream_5_5_2k");
    expect(estimateLowestModelUsd(def, table({
      text2image_seedream_5_5_standard: 0.10,
      text2image_seedream_5_5_2k: 0.18,
    }, "per_use"))?.totalUsd).toBe(0.10);
  });

  it("matches Seedream 5.5 tiers and adds the published input-image charge", () => {
    const def = getDef("seedream")!;
    const prices = {
      text2image_seedream: 0.05,
      text2image_seedream_5_5_standard: 0.10,
      text2image_seedream_5_5_2k: 0.18,
      text2image_seedream_5_5_input_image: 0.04,
      text2image_seedream_5_pro_1k: 0.06,
      text2image_seedream_5_pro_2k: 0.11,
      text2image_seedream_5_pro_extra_ref: 0.01,
    };
    const units = {
      ...Object.fromEntries(Object.keys(prices).map((key) => [key, "per_use"])),
      text2image_seedream_5_pro_extra_ref: "per_reference",
    };
    const catalog: PriceTable = { usdPrices: prices, units, multipliers: {}, fetchedAt: 1 };

    // The card shows the cheapest *valid* configuration. Versions 4.5 and 5.0 bill the base
    // `text2image_seedream` row, so a catalog that carries it wins over the 5.5 tiers; the 5.5
    // mapping is asserted right below through an explicit model_version.
    expect(estimateLowestModelUsd(def, catalog)?.key).toBe("text2image_seedream");

    // References are counted from the node's input ports (referenceInputCounts), not from a
    // body-shaped `input_images` array: the estimator builds the request from UI params.
    const inputImage = estimateModelUsd(def, {
      model_version: "5.5", resolution: "1K", max_images: 1,
    }, catalog, { referenceInputCounts: { images: 1 } });
    expect(inputImage?.totalUsd).toBeCloseTo(0.14);
    expect(inputImage?.key).toContain("text2image_seedream_5_5_input_image");

    const extraProRef = estimateModelUsd(def, {
      model_version: "5.0-pro", resolution: "1K", max_images: 1,
    }, catalog, { referenceInputCounts: { images: 2 } });
    expect(extraProRef?.totalUsd).toBeCloseTo(0.07);
    expect(extraProRef?.key).toContain("text2image_seedream_5_pro_extra_ref");
  });

  it("matches Seedance 2.6 and 2.6 Flash published rates", () => {
    expect(estimateLowestModelUsd(getDef("seedance-2.6")!, table({
      seedance26_video_720p_per_sec: 1.3,
      seedance26_video_1080p_per_sec: 3.15,
      seedance26_video_4k_per_sec: 5.1,
    }))?.key).toBe("seedance26_video_720p_per_sec");

    expect(estimateLowestModelUsd(getDef("seedance-2.6-flash")!, table({
      seedance26_flash_video_720p_per_sec: 0.55,
      seedance26_flash_video_1080p_per_sec: 1.05,
    }))?.key).toBe("seedance26_flash_video_720p_per_sec");
  });

  it("prices Seedance 2.6 reference video with audio references and the minimum input floor", () => {
    const def = getDef("seedance-2.6")!;
    // UI params, keyed by port id: the estimator synthesizes the request body itself, so
    // references arrive through refVideos / refAudios and their measured length through options.
    const quote = estimateModelUsd(def, {
      mode: "reference",
      model_version: "2.6",
      resolution: "720p",
      duration: 6,
      refVideos: ["https://example.com/ref.mp4"],
      refAudios: ["https://example.com/ref.wav"],
    }, table({ seedance26_video_720p_per_sec_video: 0.8 }), {
      inputVideoSecondsMeasured: true,
      inputVideoSeconds: 4,
      inputVideoDurations: [4],
      referenceInputCounts: { refVideos: 1, refAudios: 1 },
    });
    expect(quote?.unitCount).toBe(10);
    expect(quote?.totalUsd).toBeCloseTo(8);
  });

  it("uses GPT Image 2.5 Flare tiers for background removal", () => {
    const def = getDef("bg-removal")!;
    const quote = estimateLowestModelUsd(def, table({
      gpt_image_2_5_flare_1k: 0.2,
      gpt_image_2_5_flare_2k: 0.25,
      gpt_image_2_5_flare_4k: 0.45,
    }, "per_use"));
    expect(quote?.key).toBe("gpt_image_2_5_flare_1k");
  });

  it("matches Wan 2.7 and Wan 3.0 request shapes", () => {
    expect(estimateLowestModelUsd(getDef("wan-2.7")!, table({
      wan27_image2video_720p_per_sec: 0.08,
      wan27_image2video_1080p_per_sec: 0.1,
    }))?.key).toBe("wan27_image2video_720p_per_sec");

    expect(estimateLowestModelUsd(getDef("wan-3.0")!, table({
      wan30_video_480p_per_sec: 0.04,
      wan30_video_720p_per_sec: 0.06,
    }))?.key).toBe("wan30_video_480p_per_sec");
  });

  it("registers Wan 2.6 R2V and matches its cheapest published reference mode", () => {
    const def = getDef("wan-2.6-r2v")!;
    const body = synthCatalogBody(def, {});
    expect(body.reference_urls).toHaveLength(1);
    expect(body.reference_durations).toEqual([0]);
    expect(estimateLowestModelUsd(def, table({
      wan26_r2v_flash_720p_no_audio_per_sec: 0.02,
      wan26_r2v_flash_720p_audio_per_sec: 0.04,
      wan26_r2v_flash_1080p_no_audio_per_sec: 0.03,
      wan26_r2v_flash_1080p_audio_per_sec: 0.05,
      wan26_r2v_std_720p_per_sec: 0.08,
      wan26_r2v_std_1080p_per_sec: 0.1,
    }))?.key).toBe("wan26_r2v_flash_720p_no_audio_per_sec");
  });

  it("applies Wan 2.6 R2V's per-reference input-duration cap", () => {
    const def = getDef("wan-2.6-r2v")!;
    const quote = estimateModelUsd(def, {
      model: "wan2.6-r2v-flash",
      duration: "5",
      resolution: "720p",
      audio: false,
      references: ["https://example.com/a.mp4", "https://example.com/b.mp4"],
    }, table({ wan26_r2v_flash_720p_no_audio_per_sec: 0.02 }), {
      inputVideoSecondsMeasured: true,
      inputVideoDurations: [10, 10],
      referenceInputCounts: { references: 2 },
      referenceInputKinds: { references: ["video", "video"] },
    });
    // Two references each cap at 2.5s: 5s billable input + 5s output.
    expect(quote?.unitCount).toBe(10);
    expect(quote?.totalUsd).toBeCloseTo(0.2);
  });

  it("matches Kling 4.5 and legacy Kling version identifiers", () => {
    expect(estimateLowestModelUsd(getDef("kling-4.5")!, table({
      kling45_video_480p_per_second: 0.35,
      kling45_video_1080p_per_second: 1.25,
    }))?.key).toBe("kling45_video_480p_per_second");

    expect(estimateLowestModelUsd(getDef("kling-3.0")!, table({
      kling30_video_std_per_second: 0.07,
      kling30_video_pro_per_second: 0.09,
    }))?.key).toBe("kling30_video_std_per_second");
  });

  it("prices talking-photo and talking-video from the measured audio duration, not fallback sliders", () => {
    const photo = getDef("talking-photo")!;
    const photoBody = synthCatalogBody(photo, {});
    const photoRate = estimateLowestModelUsd(photo, table({
      talking_photo_per_second_factor: 0.06,
      talking_photo_v2_per_second_factor: 0.3,
    }));
    expect(photoRate?.key).toBe("talking_photo_per_second_factor");
    expect(photoRate?.rateOnly).toBe(true);

    const measuredPhoto = estimateModelUsd(photo, { ...photoBody, input_audio_seconds: 5 }, table({
      talking_photo_per_second_factor: 0.06,
      talking_photo_v2_per_second_factor: 0.3,
    }));
    expect(measuredPhoto?.totalUsd).toBeCloseTo(0.3);

    const video = getDef("talking-video")!;
    const measuredVideo = estimateModelUsd(video, { ...synthCatalogBody(video, {}), input_audio_seconds: 8 }, table({
      talking_video_per_second_factor: 0.06,
    }));
    expect(measuredVideo?.totalUsd).toBeCloseTo(0.48);
    const documentedDuration = estimateModelUsd(video, { ...synthCatalogBody(video, {}), input_audio_duration: 8 }, table({
      talking_video_per_second_factor: 0.06,
    }));
    expect(documentedDuration?.totalUsd).toBeCloseTo(0.48);
  });

  it("shows Seed Audio's published per-second rate when output duration is not yet known", () => {
    const def = getDef("seed-audio")!;
    const quote = estimateLowestModelUsd(def, table({ seed_audio_per_second: 0.02 }));
    expect(quote?.key).toBe("seed_audio_per_second");
    expect(quote?.unitUsd).toBe(0.02);
    expect(quote?.rateOnly).toBe(true);
  });

  it("matches the selected TTS engine to its published per-10-second price", () => {
    const def = getDef("tts")!;
    const quote = estimateLowestModelUsd(def, table({
      tts_a2e_per_10s: 0.01,
      tts_cartesia_per_10s: 0.02,
      tts_minimax_per_10s: 0.02,
      tts_elevenlabs_per_10s: 0.03,
    }, "per_10_seconds"));
    expect(quote?.key).toBe("tts_a2e_per_10s");
    expect(quote?.unit).toBe("per_10_seconds");
    expect(quote?.rateOnly).toBe(true);
  });

  it("keeps genuinely unsupported configurations unpriced", () => {
    expect(estimateLowestModelUsd(getDef("wan-2.6")!, table({
      unrelated_feature: 0.01,
    }))).toBeNull();
  });
});
