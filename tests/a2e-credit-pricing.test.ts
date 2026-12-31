import { describe, expect, it } from "vitest";
import { getDef } from "@/lib/registry";
import { estimateA2eCredits, estimateA2eCreditsFromParams, A2E_PRICING_SOURCE } from "@/lib/a2eCreditPricing";

const def = (id: string) => {
  const model = getDef(id);
  if (!model) throw new Error(`Missing model ${id}`);
  return model;
};

describe("A2E published credit pricing", () => {
  it("records the source and prices published A2E video rates, including V2 reference mode", () => {
    expect(A2E_PRICING_SOURCE).toBe("https://video.a2e.ai/pricing");
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "image-to-video", model_version: "a2e", video_time: 5, number_of_images: 1, image_url: "source.png",
    })?.credits).toBe(30);
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "image-to-video", model_version: "a2e-v2", video_time: 5, number_of_images: 2, image_url: "source.png",
    })?.credits).toBe(80);
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "image-to-video", model_version: "a2e-v2", video_time: 5,
    })?.credits).toBe(40);
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "reference-to-video", model_version: "a2e-v2", video_time: 5,
      generation_params: { reference_assets: [{ type: "image", url: "reference.png" }] },
    })).toMatchObject({ credits: 40, basis: expect.stringContaining("8 credits/s") });
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "reference-to-video", model_version: "a2e-v2", video_time: 5,
      number_of_images: 2, generation_params: { reference_assets: [{ type: "video", url: "reference.mp4" }] },
    })?.credits).toBe(80);
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "reference-to-video", model_version: "a2e-v2", video_time: 5,
    })?.credits).toBe(40);
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "text-to-video", model_version: "a2e", video_time: 5,
    })?.credits).toBe(30);
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "reference-to-video", model_version: "a2e-v2-flash", video_time: 5,
      generation_params: { reference_assets: [{ type: "image", url: "reference.png" }] },
    })?.credits).toBe(30);
    expect(estimateA2eCredits(def("a2e-video"), {
      generation_mode: "image-to-video", model_version: "a2e-v2-flash", video_time: 5,
    })?.credits).toBe(30);
  });

  it("prices exact image model, resolution, output-count and reference-fee combinations", () => {
    expect(estimateA2eCredits(def("a2e-image"), { model_type: "a2e-v2", resolution: "2K", max_images: 2 })?.credits).toBe(50);
    expect(estimateA2eCredits(def("a2e-image"), { model_type: "a2e-v3", resolution: "1080P", max_images: 1 })?.credits).toBe(10);
    expect(estimateA2eCredits(def("a2e-image"), { model_type: "a2e-v3", resolution: "2K", max_images: 2 })?.credits).toBe(50);
    expect(estimateA2eCredits(def("a2e-image"), { model_type: "a2e-v3", resolution: "4K" })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("a2e-image"), { model_type: "a2e-v3", resolution: "1080P", max_images: 3 })?.credits).toBe(30);
    expect(estimateA2eCredits(def("a2e-image"), { model_type: "zimage", resolution: "2K", max_images: 2 })?.credits).toBe(16);
    expect(estimateA2eCredits(def("seedream"), {
      model_type: "seedream", model_version: "5.5", resolution: "1.5K", max_images: 2,
      input_images: ["a", "b"],
    })?.credits).toBe(40);
    expect(estimateA2eCredits(def("seedream"), {
      model_type: "seedream", model_version: "5.0-pro", resolution: "2K", max_images: 1,
      input_images: ["a", "b", "c"],
    })?.credits).toBe(27);
  });

  it("maps the published video rate families and keeps unlisted modes unpriced", () => {
    expect(estimateA2eCredits(def("wan-3.0"), {
      model: "wan3.0-video-prime", parameters: { resolution: "720P", duration: 5 }, input: { media: [] },
    })?.credits).toBe(210);
    // Wan 3.0 reference video bills (whole-second input + output) at the
    // base rate — owner screenshots with a 5.2s input and 5s output:
    // 130 @480p (13/s), 250 @720p (25/s), 500 @1080p (50/s).
    const wanRef = (resolution: string, inputSeconds: number, model = "wan3.0-video") => estimateA2eCredits(def("wan-3.0"), {
      model, parameters: { resolution, duration: 5 },
      input: { media: [{ type: "reference_video", url: "v.mp4", duration: inputSeconds }] },
    })?.credits;
    expect(wanRef("480p", 5.2)).toBe(130);
    expect(wanRef("720p", 5.2)).toBe(250);
    expect(wanRef("1080p", 5.2)).toBe(500);
    expect(wanRef("1080p", 5.2, "wan3.0-video-prime")).toBe(840);
    expect(estimateA2eCredits(def("wan-3.0"), {
      model: "wan3.0-video", parameters: { resolution: "720P", duration: 5 },
      input: { media: [{ type: "reference_video", duration: 4 }] },
    })?.credits).toBe(225);
    // Unmeasured reference video stays unpriced; audio riding along
    // with video is unbilled. Audio-only references bill like
    // image/text references — base rate × output (owner Wan rule).
    expect(estimateA2eCredits(def("wan-3.0"), {
      model: "wan3.0-video", parameters: { resolution: "720P", duration: 5 },
      input: { media: [{ type: "reference_video", url: "v.mp4" }] },
    })).toBeNull();
    expect(estimateA2eCredits(def("wan-3.0"), {
      model: "wan3.0-video", parameters: { resolution: "720P", duration: 5 },
      input: { media: [{ type: "reference_audio", url: "a.mp3", duration: 9 }] },
    })?.credits).toBe(125);
    expect(estimateA2eCredits(def("wan-3.0"), {
      model: "wan3.0-video", parameters: { resolution: "720P", duration: 5 },
      input: { media: [{ type: "reference_image", url: "i.png" }, { type: "reference_audio", url: "a.mp3", duration: 9 }] },
    })?.credits).toBe(125);
    expect(estimateA2eCredits(def("wan-3.0"), {
      model: "wan3.0-video", parameters: { resolution: "720P", duration: 5 },
      input: { media: [{ type: "reference_video", url: "v.mp4", duration: 5.2 }, { type: "reference_audio", url: "a.mp3", duration: 12 }] },
    })?.credits).toBe(250);
    // Wan 2.7: reference bills (whole-second input + output) at base
    // rates (owner screenshots, 5s in + 5s out: 300 @720p, 450 @1080p);
    // video extend/edit bill output seconds (150/225 at 5s).
    const wan27Ref = (resolution: string, seconds: number | null) => estimateA2eCredits(def("wan-2.7"), {
      model: "wan2.7-i2v", task_type: "reference_image", resolution, duration: "5",
      reference_media: [{ type: "reference_video", url: "v.mp4", ...(seconds == null ? {} : { duration: seconds }) }],
    });
    expect(wan27Ref("720p", 5)?.credits).toBe(300);
    expect(wan27Ref("1080p", 5)?.credits).toBe(450);
    expect(wan27Ref("720p", null)).toBeNull();
    expect(estimateA2eCredits(def("wan-2.7"), {
      model: "wan2.7-i2v", task_type: "reference_image", resolution: "720p", duration: "5",
      reference_media: [{ type: "reference_image", url: "i.png" }],
    })?.credits).toBe(150);
    // Wan audio-only references bill like image/text ones (owner rule).
    expect(estimateA2eCredits(def("wan-2.7"), {
      model: "wan2.7-i2v", task_type: "reference_image", resolution: "720p", duration: "5",
      reference_media: [{ type: "reference_audio", url: "a.mp3" }],
    })?.credits).toBe(150);
    expect(estimateA2eCredits(def("wan-2.7"), {
      model: "wan2.7-i2v", task_type: "video_extend", resolution: "720p", duration: "5", first_clip_url: "v.mp4",
    })?.credits).toBe(150);
    expect(estimateA2eCredits(def("wan-2.7"), {
      model: "wan2.7-i2v", task_type: "video_extend", resolution: "1080p", duration: "5", first_clip_url: "v.mp4",
    })?.credits).toBe(225);
    expect(estimateA2eCredits(def("wan-2.7"), {
      model: "wan2.7-i2v", task_type: "video_edit", resolution: "720p", duration: "5", edit_video_url: "v.mp4",
    })?.credits).toBe(150);
    expect(estimateA2eCredits(def("wan-2.7"), {
      model: "wan2.7-i2v", task_type: "video_edit", resolution: "1080p", duration: "5", edit_video_url: "v.mp4",
    })?.credits).toBe(225);
    expect(estimateA2eCredits(def("happyhorse"), {
      mode: "video-edit", resolution: "720P", input_video_seconds: 4,
    })?.credits).toBe(360);
    expect(estimateA2eCredits(def("seedance-2.0"), {
      model_version: "fast", resolution: "720p", duration: 5,
    })?.credits).toBe(150);
    expect(estimateA2eCredits(def("seedance-2.5-flash"), {
      model_version: "2.5-flash", resolution: "480p", duration: 5,
    })?.credits).toBe(175);
    expect(estimateA2eCredits(def("seedance-2.5-flash"), {
      model_version: "2.5-flash", resolution: "720p", duration: 5,
    })?.credits).toBe(380);
    expect(estimateA2eCredits(def("seedance-2.5-flash"), {
      model_version: "2.5-flash", resolution: "480p", duration: 5, video_urls: ["ref.mp4"],
    })).toBeNull();
    expect(estimateA2eCredits(def("kling-3.0"), {
      version: "3.0", model_version: "standard", quality_mode: "pro", mode: "text-to-video", sound: true, duration: 4,
    })?.credits).toBe(220);
    expect(estimateA2eCredits(def("kling-3.0"), {
      version: "3.0", model_version: "standard", quality_mode: "std", mode: "text-to-video", sound: true, duration: 5,
    })?.credits).toBe(200);
    expect(estimateA2eCredits(def("kling-3.0"), {
      version: "3.0", model_version: "standard", quality_mode: "4k", mode: "text-to-video", duration: 5,
    })?.credits).toBe(700);
    expect(estimateA2eCredits(def("kling-3.0"), {
      version: "3.0", model_version: "fast", resolution: "720p", mode: "text-to-video", duration: 5,
    })?.credits).toBe(175);
    expect(estimateA2eCredits(def("kling-3.0"), {
      version: "3.0", model_version: "fast", resolution: "1080p", mode: "image-to-video", duration: 5,
    })?.credits).toBe(225);
    expect(estimateA2eCredits(def("kling-omni"), { mode: "std", duration: 5 })?.credits).toBe(225);
    expect(estimateA2eCredits(def("kling-omni"), { mode: "pro", duration: 5 })?.credits).toBe(285);
    expect(estimateA2eCredits(def("kling-omni"), { mode: "4k", duration: 5 })?.credits).toBe(700);
    // Kling 4.0: every mode (text, keyframes/frames, reference) bills
    // the same output-seconds rates — owner rule superseding the former
    // 80/120 base rates. Anchored on the reference screenshots below.
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0", mode: "text-to-video", resolution: "720p", duration: 5 })?.credits).toBe(500);
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0", mode: "image-to-video", resolution: "1080p", duration: 5 })?.credits).toBe(750);
    expect(estimateA2eCreditsFromParams(def("kling-4.0"), { version: "4.0", mode: "text-to-video", resolution: "1080p", duration: 5 })?.credits).toBe(750);
    // Kling 4.0 Reference-to-Video bills output seconds at the same
    // rates — owner screenshots (5s input): 500 @720p, 750 @1080p for
    // 5s out; 2250 @1080p for 15s out; edit-last-video same price.
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0", mode: "reference-to-video", resolution: "720p", duration: 5 })?.credits).toBe(500);
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0", mode: "reference-to-video", resolution: "1080p", duration: 5 })?.credits).toBe(750);
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0", mode: "reference-to-video", resolution: "1080p", duration: 15, edit_last_video: true })?.credits).toBe(2250);
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0", mode: "reference-to-video", resolution: "1080p", duration: "5", reference_video_urls: ["v.mp4"] })?.credits).toBe(750);
    expect(estimateA2eCreditsFromParams(def("kling-4.0"), { version: "4.0", mode: "reference-to-video", resolution: "720p", duration: 5 })?.credits).toBe(500);
    // Kling 4.0 Flash (720p only): 350 for 5s out with edit-last-video
    // either way = 70/s output-only. Per owner rules every Flash mode
    // costs the same — reference, starting/final-frame keyframes and
    // text-to-video alike.
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0-flash", mode: "reference-to-video", resolution: "720p", duration: 5 })?.credits).toBe(350);
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0-flash", mode: "reference-to-video", resolution: "720p", duration: "5", edit_last_video: true, reference_video_urls: ["v.mp4"] })?.credits).toBe(350);
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0-flash", mode: "image-to-video", resolution: "720p", duration: 5 })?.credits).toBe(350);
    expect(estimateA2eCredits(def("kling-4.0"), { version: "4.0-flash", mode: "text-to-video", resolution: "720p", duration: 5 })?.credits).toBe(350);
    expect(estimateA2eCreditsFromParams(def("kling-4.0"), { version: "4.0-flash", mode: "reference-to-video", resolution: "720p", duration: 5 })?.credits).toBe(350);
    expect(estimateA2eCreditsFromParams(def("kling-4.0"), { version: "4.0-flash", mode: "image-to-video", resolution: "720p", duration: 5 })?.credits).toBe(350);
    expect(estimateA2eCreditsFromParams(def("kling-4.0"), { version: "4.0-flash", mode: "text-to-video", resolution: "720p", duration: 5 })?.credits).toBe(350);
    // Kling motion-control sends no duration; the builder-measured
    // control-clip length bills at the motion-control rates instead
    // (deep-audit regression: canvas bodies were always unpriced).
    expect(estimateA2eCredits(def("kling-3.0"), { version: "3.0", mode: "motion-control", quality_mode: "std", input_video_seconds: 5.3 })?.credits).toBeCloseTo(217.3, 0);
    expect(estimateA2eCredits(def("kling-2.6"), { version: "2.6", mode: "motion-control", quality_mode: "pro", input_video_seconds: 5.3 })?.credits).toBeCloseTo(291.5, 0);
    expect(estimateA2eCredits(def("kling-3.0"), { version: "3.0", mode: "motion-control", quality_mode: "std" })).toBeNull();
    expect(estimateA2eCredits(def("kling-4.5"), { version: "4.5", mode: "text-to-video", resolution: "480p", duration: 5 })?.credits).toBe(175);
    expect(estimateA2eCredits(def("kling-4.5"), { version: "4.5", mode: "image-to-video", resolution: "1080p", duration: 5 })?.credits).toBe(625);
    // The canvas builder sends the published tier name as the version;
    // that shape must price identically (deep-audit regression).
    expect(estimateA2eCredits(def("kling-4.5"), { version: "4.5-preview", mode: "text-to-video", resolution: "480p", duration: 5 })?.credits).toBe(175);
    expect(estimateA2eCredits(def("kling-4.5"), { version: "4.5-preview", mode: "image-to-video", resolution: "1080p", duration: 5 })?.credits).toBe(625);
    expect(estimateA2eCredits(def("pixverse-v7"), { quality: "480p", duration: 5 })?.credits).toBe(100);
    expect(estimateA2eCredits(def("pixverse-v7"), { quality: "720p", duration: 5 })?.credits).toBe(200);
    expect(estimateA2eCredits(def("pixverse-v7"), { quality: "1080p", duration: 5 })?.credits).toBe(375);
    expect(estimateA2eCredits(def("pixverse-v7"), { quality: "2k", duration: 5 })?.credits).toBe(675);
    expect(estimateA2eCredits(def("wan-spicy"), {
      model: "wan2.7-i2v-spicy", resolution: "720p", duration: 5,
    })?.credits).toBe(250);
    expect(estimateA2eCredits(def("wan-spicy"), {
      model: "wan2.2-i2v-spicy", resolution: "480p", duration: 5,
    })?.credits).toBe(50);
  });

  it("matches current Happy Wan and Photobook rates", () => {
    expect(estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan", parameters: { resolution: "480P", duration: 4 }, input: { media: [] },
    })?.credits).toBe(100);
    expect(estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan", parameters: { resolution: "720P", duration: 4 }, input: { media: [] },
    })?.credits).toBe(200);
    expect(estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan", parameters: { resolution: "1080P", duration: 4 }, input: { media: [] },
    })?.credits).toBe(400);
    // Audio-only/image-only references bill at base rates like text
    // references (owner Wan rule).
    expect(estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan", parameters: { resolution: "720P", duration: 4 },
      input: { media: [{ type: "reference_audio", url: "a.mp3" }] },
    })?.credits).toBe(200);
    // Reference/extend bill (fractionally measured input + output) at
    // base rates — owner screenshots (~5.17s input, 5s output): 255
    // @480p, 509 @720p, 1017 @1080p, rounded up to whole credits.
    // Unmeasured reference video stays unpriced.
    const happyRef = (resolution: string) => estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan",
      parameters: { resolution, duration: 5, reference_task_type: "reference" },
      input: { media: [{ type: "reference_video", url: "v.mp4", duration: 5.17 }] },
    });
    expect(happyRef("480P")?.credits).toBe(255);
    expect(happyRef("720P")?.credits).toBe(509);
    expect(happyRef("1080P")?.credits).toBe(1017);
    expect(estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan", parameters: { resolution: "720P", duration: 4 },
      input: { media: [{ type: "reference_video", url: "v.mp4" }] },
    })).toBeNull();
    // Extend follows the same (input + output) rule; edit uses the
    // input duration for both (provider footer in the screenshots).
    expect(estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan",
      parameters: { resolution: "1080P", duration: 5, reference_task_type: "extend" },
      input: { media: [{ type: "reference_video", url: "v.mp4", duration: 5.17 }] },
    })?.credits).toBe(1017);
    expect(estimateA2eCredits(def("happy-wan"), {
      model: "happy-wan",
      parameters: { resolution: "720P", reference_task_type: "edit" },
      input: { media: [{ type: "reference_video", url: "v.mp4", duration: 5.17 }] },
    })?.credits).toBe(517);
    expect(estimateA2eCredits(def("photobook"), { total_count: 16 })?.credits).toBe(160);
    expect(estimateA2eCredits(def("photobook"), { total_count: 8 })?.credits).toBe(80);
    expect(estimateA2eCredits(def("photobook"), { total_count: 5 })).toBeNull();
  });

  it("bills MiniMax H3 reference inputs at the base rate (owner rule: no cost change)", () => {
    // 768p 40/s, 2K 65/s on output seconds in every mode — reference
    // audio/video inputs add nothing, so they need no measurement.
    expect(estimateA2eCredits(def("minimax-h3"), {
      mode: "text-to-video", resolution: "768P", duration: "10",
    })?.credits).toBe(400);
    expect(estimateA2eCredits(def("minimax-h3"), {
      mode: "reference-to-video", resolution: "768P", duration: "10",
      reference_image_urls: ["i.png"], reference_video_urls: ["v.mp4"], reference_audio_urls: ["a.mp3"],
    })?.credits).toBe(400);
    expect(estimateA2eCredits(def("minimax-h3"), {
      mode: "reference-to-video", resolution: "2K", duration: "5",
      reference_video_urls: ["v.mp4"], reference_audio_urls: ["a.mp3"],
    })?.credits).toBe(325);
    expect(estimateA2eCredits(def("minimax-h3"), {
      mode: "reference-to-video", resolution: "2K", duration: "5",
      reference_audio_urls: ["a.mp3"],
    })?.credits).toBe(325);
    // Preflight prices reference mode from params alone (no probing).
    expect(estimateA2eCreditsFromParams(def("minimax-h3"), {
      mode: "reference-to-video", resolution: "2K", duration: 5,
    })?.credits).toBe(325);
  });

  it("prices published fixed-fee tools and voice clone tiers", () => {
    expect(estimateA2eCredits(def("product-avatar"), {})?.credits).toBe(10);
    expect(estimateA2eCredits(def("voice-clone"), { model: "a2e" })?.credits).toBe(0);
    // A2E.AI-V2 (owner screenshots): training free, like standard A2E.
    expect(estimateA2eCredits(def("voice-clone"), { model: "a2e-v2" })?.credits).toBe(0);
    expect(estimateA2eCredits(def("voice-clone"), { model: "a2e-v2" })?.basis).toContain("free");
    expect(estimateA2eCreditsFromParams(def("voice-clone"), { model: "a2e-v2" })?.credits).toBe(0);
    expect(estimateA2eCredits(def("voice-clone"), { model: "cartesia" })?.credits).toBe(100);
    expect(estimateA2eCredits(def("voice-clone"), { model: "minimax" })?.credits).toBe(200);
    expect(estimateA2eCredits(def("voice-clone"), { model: "elevenlabs" })?.credits).toBe(200);
    expect(estimateA2eCredits(def("voice-clone"), { model: "unknown" })).toBeNull();
  });

  it("prices the documented GPT, Qwen, and Flux rows and refuses unsupported quality formats", () => {
    expect(estimateA2eCredits(def("gpt-image"), {
      model: "gpt-image-2.6-flare", resolution: "2K", quality: "medium", output_format: "png", aspect_ratio: "1:1",
      input_images: ["ref"],
    })?.credits).toBe(46);
    expect(estimateA2eCredits(def("gpt-image"), {
      model: "gpt-image-2.6-flare", resolution: "2K", quality: "high", output_format: "png", aspect_ratio: "1:1",
    })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("gpt-image"), {
      model: "gpt-image-2.6-flare", resolution: "2K", quality: "medium", output_format: "jpeg", aspect_ratio: "16:9",
    })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("a2e-video"), {
      model_version: "a2e-v2", gmode: "image-to-video", video_time: 5,
    })?.credits).toBe(40);
    expect(estimateA2eCreditsFromParams(def("a2e-video"), {
      model_version: "a2e-v2", gmode: "reference-to-video", video_time_sel: "5",
    }, 0, { refImages: ["reference.png"] })?.credits).toBe(40);
    expect(estimateA2eCreditsFromParams(def("a2e-video"), {
      model_version: "a2e-v2", gmode: "reference-to-video", video_time_sel: "10",
    }, 0, { refVideos: ["reference.mp4"], refAudios: ["reference.mp3"] })?.credits).toBe(80);
    expect(estimateA2eCreditsFromParams(def("a2e-video"), {
      model_version: "a2e-v2", gmode: "reference-to-video", video_time_sel: "5",
    })?.credits).toBe(40);
    expect(estimateA2eCredits(def("qwen-image"), { model: "qwen-image-3.0-pro", resolution: "2K" })?.credits).toBe(35);
    expect(estimateA2eCredits(def("flux"), { model: "flux-2-pro", resolution: "2K" })?.credits).toBe(18);
    expect(estimateA2eCredits(def("flux"), { model: "flux-3-klein", resolution: "1K" })?.credits).toBe(12);
    expect(estimateA2eCredits(def("flux"), { model: "flux-3-klein", resolution: "2K" })?.credits).toBe(25);
    expect(estimateA2eCredits(def("flux"), { model: "flux-3-klein", resolution: "4K" })?.credits).toBe(25);
    expect(estimateA2eCredits(def("grok-image"), {})?.credits).toBe(12);
    expect(estimateA2eCredits(def("bg-removal"), {})?.credits).toBe(0);
    // Both are flat-rate regardless of body, so the workspace preflight
    // prices them too (deep-audit regression: cases were missing there).
    expect(estimateA2eCreditsFromParams(def("grok-image"), {})?.credits).toBe(12);
    expect(estimateA2eCreditsFromParams(def("bg-removal"), {})?.credits).toBe(0);
  });

  it("prices TTS per 10-second block by voice engine, estimated from text length", () => {
    const tts = (body: Record<string, any>) => estimateA2eCredits(def("tts"), body);
    // 150 chars at 1× ≈ 10s → one block at the engine rate.
    expect(tts({ msg: "x".repeat(150), tts_engine: "elevenlabs", speechRate: 1 })?.credits).toBe(3);
    expect(tts({ msg: "x".repeat(150), tts_engine: "a2e", speechRate: 1 })?.credits).toBe(1);
    expect(tts({ msg: "x".repeat(150), tts_engine: "minimax", speechRate: 1 })?.credits).toBe(2);
    expect(tts({ msg: "x".repeat(150), tts_engine: "CARTESIA", speechRate: 1 })?.credits).toBe(2);
    // 151 chars ≈ 11s → two blocks; faster speech halves the estimate.
    expect(tts({ msg: "x".repeat(151), tts_engine: "elevenlabs", speechRate: 1 })?.credits).toBe(6);
    expect(tts({ msg: "x".repeat(300), tts_engine: "elevenlabs", speechRate: 2 })?.credits).toBe(3);
    // Unknown/absent engine, cloned voices, and empty text stay unpriced.
    expect(tts({ msg: "hello world", speechRate: 1 })).toBeNull();
    expect(tts({ msg: "hello world", tts_engine: "unknown", speechRate: 1 })).toBeNull();
    expect(tts({ msg: "hello world", user_voice_id: "clone-1", tts_engine: "elevenlabs", speechRate: 1 })).toBeNull();
    expect(tts({ msg: "   ", tts_engine: "a2e", speechRate: 1 })).toBeNull();
    // Workspace preflight maps voice/engine/text params through the same branch.
    expect(estimateA2eCreditsFromParams(def("tts"), {
      msg: "x".repeat(150), tts_id: "voice-1", tts_engine: "elevenlabs", speechRate: 1,
    })?.credits).toBe(3);
    expect(estimateA2eCreditsFromParams(def("tts"), {
      msg: "hello world", user_voice_id: "clone-1", speechRate: 1,
    })).toBeNull();
  });

  it("prices Seed Audio per second: text-estimated generate, measured dubbing/separate", () => {
    const seed = (body: Record<string, any>) => estimateA2eCredits(def("seed-audio"), body);
    // Generate: 150 chars ≈ 10s × 2 credits/s, capped at 120s.
    expect(seed({ model_version: "seed-audio-1.5", mode: "generate", text_prompt: "x".repeat(150) })?.credits).toBe(20);
    expect(seed({ model_version: "seed-audio-1.0", mode: "generate", text_prompt: "x".repeat(150) })?.credits).toBe(20);
    expect(seed({ model_version: "seed-audio-1.5", mode: "generate", text_prompt: "x".repeat(3000) })?.credits).toBe(240);
    // Dubbing/separate: measured input seconds from the builder price the request.
    expect(seed({ model_version: "seed-audio-1.5", mode: "dubbing", input_video_seconds: 30 })?.credits).toBe(60);
    expect(seed({ model_version: "seed-audio-1.5", mode: "separate", input_audio_seconds: 12.5 })?.credits).toBe(25);
    // Without a measured input (or text, or a known version) it stays unpriced.
    expect(seed({ model_version: "seed-audio-1.5", mode: "dubbing" })).toBeNull();
    expect(seed({ model_version: "seed-audio-1.5", mode: "separate" })).toBeNull();
    expect(seed({ model_version: "seed-audio-1.5", mode: "generate", text_prompt: " " })).toBeNull();
    expect(seed({ model_version: "seed-audio-9.9", mode: "generate", text_prompt: "hello" })).toBeNull();
    // Workspace preflight: generate is text-estimated; dubbing has no measurable
    // input until the canvas builder probes it, so it stays unpriced there.
    expect(estimateA2eCreditsFromParams(def("seed-audio"), {
      model_version: "seed-audio-1.5", mode: "generate", prompt: "x".repeat(150),
    })?.credits).toBe(20);
    expect(estimateA2eCreditsFromParams(def("seed-audio"), {
      model_version: "seed-audio-1.5", mode: "dubbing", prompt: "",
    })).toBeNull();
  });

  it("prices Suno flat per task with a per-reference-audio surcharge; cover/extend stay unpriced", () => {
    const suno = (body: Record<string, any>) => estimateA2eCredits(def("suno"), body);
    // Generate Music is a flat 30 across V6 / V6_MINI (per A2E's UI buttons).
    expect(suno({ operation: "generate", input: { model: "V6" } })?.credits).toBe(30);
    expect(suno({ operation: "generate", input: { model: "V6_MINI" } })?.credits).toBe(30);
    expect(suno({ operation: "generate", input: { model: "V6_WILD" } })?.credits).toBe(30);
    // Each reference audio attached in simple mode adds 3.
    expect(suno({ operation: "generate", input: { model: "V6", audio_urls: ["a.mp3"] } })?.credits).toBe(33);
    expect(suno({ operation: "generate", input: { model: "V6", audio_urls: ["a.mp3", "b.mp3"] } })?.credits).toBe(36);
    expect(suno({ operation: "generate", input: { model: "V6", audio_urls: ["a.mp3"] } })?.basis)
      .toContain("1 reference audio × 3");
    // Lyrics and style enhancement are flat 3-credit tasks.
    expect(suno({ operation: "lyrics", input: { prompt: "a song about rain" } })?.credits).toBe(3);
    expect(suno({ operation: "boost_style", input: { content: "lofi" } })?.credits).toBe(3);
    // Cover of an uploaded/source song is flat 30 (owner screenshot: Advanced
    // v6-mini, 6s source set to Cover, button shows 30 — no ref surcharge).
    // (Cover assertions sit right below; Extend follows.)
    expect(suno({ operation: "upload_cover", input: { model: "V6_MINI", upload_url: "a.mp3" } })?.credits).toBe(30);
    expect(suno({ operation: "upload_cover", input: { model: "V6_MINI", upload_url: "a.mp3" } })?.basis)
      .toContain("cover uploaded audio");
    // Extend costs the same as Cover (owner-confirmed), flat 30 across all
    // V6 variants — V6, V6_MINI and V6_WILD alike.
    expect(suno({ operation: "upload_extend", input: { model: "V6", upload_url: "a.mp3" } })?.credits).toBe(30);
    expect(suno({ operation: "upload_extend", input: { model: "V6_WILD", upload_url: "a.mp3" } })?.credits).toBe(30);
    expect(suno({ operation: "upload_extend", input: { model: "V6", upload_url: "a.mp3" } })?.basis)
      .toContain("extend uploaded audio");
    expect(suno({ operation: "something-else", input: {} })).toBeNull();
    // Workspace preflight mirrors the builder: refs only in simple generate.
    expect(estimateA2eCreditsFromParams(def("suno"), { operation: "generate", model: "V6" })?.credits).toBe(30);
    expect(estimateA2eCreditsFromParams(def("suno"), { operation: "generate", model: "V6" }, 0, { audio: ["a.mp3"] })?.credits).toBe(33);
    expect(estimateA2eCreditsFromParams(def("suno"), { operation: "generate", model: "V6", custom_mode: true }, 0, { audio: ["a.mp3"] })?.credits).toBe(30);
    expect(estimateA2eCreditsFromParams(def("suno"), { operation: "lyrics" })?.credits).toBe(3);
    expect(estimateA2eCreditsFromParams(def("suno"), { operation: "upload_cover", model: "V6_MINI" }, 0, { audio: ["a.mp3"] })?.credits).toBe(30);
    expect(estimateA2eCreditsFromParams(def("suno"), { operation: "upload_extend", model: "V6" }, 0, { audio: ["a.mp3"] })?.credits).toBe(30);
  });

  it("prices AI Upscale: V1 flat/per-second, V2 video per-second by target, image enhance by factor", () => {
    const up = (body: Record<string, any>) => estimateA2eCredits(def("upscale"), body);
    // V1 image is flat 5; V1/V2 video bill by the measured input seconds.
    expect(up({ model_version: "v1", source_kind: "image" })?.credits).toBe(5);
    expect(up({ model_version: "v1", source_kind: "video", input_video_seconds: 15 })?.credits).toBe(45);
    expect(up({ model_version: "v2", source_kind: "video", mediakit_resolution: "1080p", input_video_seconds: 15 })?.credits).toBe(60);
    expect(up({ model_version: "v2", source_kind: "video", mediakit_resolution: "2k", input_video_seconds: 15 })?.credits).toBe(120);
    expect(up({ model_version: "v2", source_kind: "video", mediakit_resolution: "4k", input_video_seconds: 15 })?.credits).toBe(225);
    // Image enhance bills by factor tier (x1→2K 10, x2→4K 20, x4/x8→8K 40).
    expect(up({ model_version: "kie_image", source_kind: "image", upscale_factor: 1 })?.credits).toBe(10);
    expect(up({ model_version: "kie_image", source_kind: "image", upscale_factor: 2 })?.credits).toBe(20);
    expect(up({ model_version: "kie_image", source_kind: "image", upscale_factor: 4 })?.credits).toBe(40);
    expect(up({ model_version: "kie_image", source_kind: "image", upscale_factor: 8 })?.credits).toBe(40);
    // Without the material kind or a measured video length, nothing is guessed.
    expect(up({ model_version: "v1" })).toBeNull();
    expect(up({ model_version: "v1", source_kind: "video" })).toBeNull();
    expect(up({ model_version: "v2", source_kind: "video", mediakit_resolution: "1080p" })).toBeNull();
    expect(up({ model_version: "v2", source_kind: "image", mediakit_resolution: "1080p", input_video_seconds: 15 })).toBeNull();
    expect(up({ model_version: "kie_image", source_kind: "video", upscale_factor: 2 })).toBeNull();
    expect(up({ model_version: "kie_image", source_kind: "image", upscale_factor: 3 })).toBeNull();
    // Workspace preflight: kind from the uploaded file's extension; video
    // durations are builder-measured, so workspace video stays unpriced.
    expect(estimateA2eCreditsFromParams(def("upscale"), { model_version: "v1" }, 0, { source: ["photo.png"] })?.credits).toBe(5);
    expect(estimateA2eCreditsFromParams(def("upscale"), { model_version: "kie_image", upscale_factor: "2" }, 0, { source: ["photo.png"] })?.credits).toBe(20);
    expect(estimateA2eCreditsFromParams(def("upscale"), { model_version: "v1" }, 0, { source: ["clip.mp4"] })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("upscale"), { model_version: "v2", mediakit_resolution: "2k" }, 0, { source: ["clip.mp4"] })).toBeNull();
  });

  it("prices Caption Removal and the talking models per measured second; unmeasured stays unpriced", () => {
    // Caption Removal is 1 credit/s of input video (the supplied 16s clip
    // shows 6 due + 10 waived = 16 list).
    const cap = (body: Record<string, any>) => estimateA2eCredits(def("caption-removal"), body);
    expect(cap({ input_video_seconds: 16 })?.credits).toBe(16);
    expect(cap({ input_video_seconds: 15 })?.credits).toBe(15);
    expect(cap({ input_video_seconds: 8.5 })?.credits).toBe(8.5);
    expect(cap({})).toBeNull();
    expect(cap({ input_audio_seconds: 16 })).toBeNull();
    // Talking Photo bills the probed speech-audio seconds: V1 6/s (the 8s
    // screenshot clip waives 48), V2 OmniHuman 2.0 30/s.
    const photo = (body: Record<string, any>) => estimateA2eCredits(def("talking-photo"), body);
    expect(photo({ product_version: "v1", input_audio_seconds: 8 })?.credits).toBe(48);
    expect(photo({ product_version: "v2", input_audio_seconds: 8 })?.credits).toBe(240);
    expect(photo({ product_version: "v1", input_audio_seconds: 4.5 })?.credits).toBe(27);
    expect(photo({ product_version: "v1", input_audio_seconds: 8 })?.basis)
      .toContain("measured speech audio");
    // The fallback-duration slider is not the billing duration: alone it
    // prices nothing, and an unknown/missing version prices nothing either.
    expect(photo({ product_version: "v1", duration: 30 })).toBeNull();
    expect(photo({ product_version: "v1", input_video_seconds: 8 })).toBeNull();
    expect(photo({ input_audio_seconds: 8 })).toBeNull();
    expect(photo({ product_version: "v3", input_audio_seconds: 8 })).toBeNull();
    // Talking Video is a flat 6/s of the speech audio.
    const vid = (body: Record<string, any>) => estimateA2eCredits(def("talking-video"), body);
    expect(vid({ input_audio_seconds: 8 })?.credits).toBe(48);
    expect(vid({ duration: 30 })).toBeNull();
    expect(vid({})).toBeNull();
    // Workspace preflight cannot probe media synchronously: all three stay
    // unpriced there (canvas prices them once the builder measures).
    expect(estimateA2eCreditsFromParams(def("caption-removal"), {}, 0, { video: ["clip.mp4"] })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("talking-photo"), { product_version: "v1", duration: 30 }, 0, { audio: ["speech.mp3"] })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("talking-photo"), { product_version: "v2" }, 0, { audio: ["speech.mp3"] })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("talking-video"), { duration: 30 }, 0, { audio: ["speech.mp3"] })).toBeNull();
  });

  it("prices Motion Transfer and the character tools per measured control/target second; Match image is flat", () => {
    // Motion Transfer is A2E "Actor Animation": 6 credits/s of control video.
    const motion = (body: Record<string, any>) => estimateA2eCredits(def("motion-transfer"), body);
    expect(motion({ input_video_seconds: 10 })?.credits).toBe(60);
    expect(motion({ input_video_seconds: 4.5 })?.credits).toBe(27);
    expect(motion({})).toBeNull();
    expect(motion({ input_audio_seconds: 10 })).toBeNull();
    // Character Consistency bills the control video per second: V1 6/s, V2 10/s.
    const actor = (body: Record<string, any>) => estimateA2eCredits(def("actorSwap"), body);
    expect(actor({ model_version: "v1", input_video_seconds: 10 })?.credits).toBe(60);
    expect(actor({ model_version: "v2", input_video_seconds: 10 })?.credits).toBe(100);
    expect(actor({ model_version: "v2", input_video_seconds: 4.5 })?.credits).toBe(45);
    expect(actor({ model_version: "v1", input_video_seconds: 10 })?.basis)
      .toContain("measured control video");
    expect(actor({ input_video_seconds: 10 })).toBeNull();
    expect(actor({ model_version: "v3", input_video_seconds: 10 })).toBeNull();
    expect(actor({ model_version: "v1" })).toBeNull();
    // Character Match: image target flat 10; video target 6/s of the measured
    // clip. The builder-tagged kind decides — no kind, no price.
    const head = (body: Record<string, any>) => estimateA2eCredits(def("headSwap"), body);
    expect(head({ source_kind: "image" })?.credits).toBe(10);
    expect(head({ source_kind: "video", input_video_seconds: 12 })?.credits).toBe(72);
    expect(head({ source_kind: "video" })).toBeNull();
    expect(head({ input_video_seconds: 12 })).toBeNull();
    expect(head({ source_kind: "audio", input_video_seconds: 12 })).toBeNull();
    expect(head({})).toBeNull();
    // Workspace preflight: control-video tools stay unpriced until built;
    // Character Match prices an image target flat, a video target not at all.
    expect(estimateA2eCreditsFromParams(def("motion-transfer"), {}, 0, { video: ["clip.mp4"] })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("actorSwap"), { model_version: "v2" }, 0, { video: ["clip.mp4"] })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("headSwap"), {}, 0, { target: ["photo.png"] })?.credits).toBe(10);
    expect(estimateA2eCreditsFromParams(def("headSwap"), {}, 0, { target: ["clip.mp4"] })).toBeNull();
    expect(estimateA2eCreditsFromParams(def("headSwap"), {})).toBeNull();
    // The removed tools are gone from the registry entirely.
    expect(getDef("think-sound")).toBeUndefined();
    expect(getDef("watermark")).toBeUndefined();
    expect(getDef("kling-voice")).toBeUndefined();
  });

  it("prices Seedance with reference video on (input + output) seconds at the with-video rates", () => {
    const sd = (body: Record<string, any>) => estimateA2eCredits(def("seedance-2.0"), body);
    const ref = ["https://x/ref.mp4"];
    // Owner screenshots: 15.1s reference video + 15s output (30.1 billed
    // seconds) reproduces every button — std 722/1505/3460/6920, fast
    // 903/1805, mini 452/903.
    const shot = (version: string, resolution: string) =>
      sd({ model_version: version, resolution, duration: 15, video_urls: ref, input_video_seconds: 15.1 })?.credits;
    expect(shot("standard", "480p")).toBeCloseTo(722.4, 0);
    expect(shot("standard", "720p")).toBeCloseTo(1505, 0);
    expect(shot("standard", "1080p")).toBeCloseTo(3461.5, 0);
    expect(shot("standard", "4k")).toBeCloseTo(6923, 0);
    expect(shot("fast", "480p")).toBeCloseTo(903, 0);
    expect(shot("fast", "720p")).toBeCloseTo(1806, 0);
    expect(shot("mini", "480p")).toBeCloseTo(451.5, 0);
    expect(shot("mini", "720p")).toBeCloseTo(903, 0);
    // Billed input counts at least ⌈2/3 × output⌉: 5s in + 15s out bills
    // 10s in + 15s out = 25s × 24 = 600.
    expect(sd({ model_version: "standard", resolution: "480p", duration: 15, video_urls: ref, input_video_seconds: 5 })?.credits).toBe(600);
    // Reference audio rides along unbilled in the screenshot shape.
    expect(sd({ model_version: "standard", resolution: "480p", duration: 15, video_urls: ref, audio_urls: ["a.mp3"], input_video_seconds: 15.1 })?.credits)
      .toBeCloseTo(722.4, 0);
    // Without the builder's video measurement, video references stay
    // unpriced. Per the owner, 2.5 video edit bills like video inputs
    // (a 15.1s source at 720p: (15.1s in + 15.1s out) × 115 = 3473; an
    // edit without a measured source video stays unpriced), while
    // audio-only references cost the same as image-only ones — base rate
    // × output seconds (standard 480p: 40 × 15 = 600, measured or not;
    // Flash 480p: 35 × 15 = 525), audio length unbilled.
    expect(sd({ model_version: "standard", resolution: "480p", duration: 15, video_urls: ref })).toBeNull();
    expect(sd({ model_version: "standard", resolution: "480p", duration: 15, audio_urls: ["a.mp3"] })?.credits).toBe(600);
    expect(sd({ model_version: "standard", resolution: "480p", duration: 15, audio_urls: ["a.mp3"], input_audio_seconds: 15.1 })?.credits).toBe(600);
    expect(sd({ model_version: "standard", resolution: "480p", duration: 15, reference_urls: ["i.png"], audio_urls: ["a.mp3"] })?.credits).toBe(600);
    expect(sd({ model_version: "2.5-flash", resolution: "480p", duration: 15, audio_urls: ["a.mp3"] })?.credits).toBe(525);
    expect(sd({ model_version: "2.5", resolution: "720p", duration: -1, omni_reference_task_type: "edit", video_urls: ref, input_video_seconds: 15.1 })?.credits).toBeCloseTo(3473, 0);
    // Owner edit screenshots (2.5 Flash, 15.08s source, image + video +
    // audio attached): 720p button 1509, 480p button 634 — the with-video
    // rates on (source + source) reproduce both (50 × 30.18s; 21 × 30.18s).
    expect(sd({ model_version: "2.5-flash", resolution: "720p", duration: -1, omni_reference_task_type: "edit", reference_urls: ["i.png"], video_urls: ref, audio_urls: ["a.mp3"], input_video_seconds: 15.09 })?.credits).toBeCloseTo(1509, 0);
    expect(sd({ model_version: "2.5-flash", resolution: "480p", duration: -1, omni_reference_task_type: "edit", reference_urls: ["i.png"], video_urls: ref, audio_urls: ["a.mp3"], input_video_seconds: 15.09 })?.credits).toBeCloseTo(634, 0);
    expect(sd({ model_version: "2.5", resolution: "720p", duration: -1, omni_reference_task_type: "edit", video_urls: ref })).toBeNull();
    expect(sd({ model_version: "2.5", resolution: "720p", duration: -1, omni_reference_task_type: "edit", audio_urls: ["a.mp3"], input_audio_seconds: 15.1 })).toBeNull();
    // Seedance 2.5 with-video rates come from the pricing page (4K differs
    // from its base rate: 280 not 460). 2.5 Flash from owner screenshots:
    // 720p = 50 (1505 = 50 × 30.1s), 480p = 21 (632 ≈ 21 × 30.1s).
    const sd25 = (body: Record<string, any>) => estimateA2eCredits(def("seedance-2.5"), body);
    expect(sd25({ model_version: "2.5", resolution: "480p", duration: 15, video_urls: ref, input_video_seconds: 15.1 })?.credits).toBeCloseTo(1505, 0);
    expect(sd25({ model_version: "2.5", resolution: "4k", duration: 15, video_urls: ref, input_video_seconds: 15.1 })?.credits).toBeCloseTo(8428, 0);
    expect(estimateA2eCredits(def("seedance-2.5-flash"), {
      model_version: "2.5-flash", resolution: "720p", duration: 15, video_urls: ref, audio_urls: ["a.mp3"], input_video_seconds: 15.1,
    })?.credits).toBeCloseTo(1505, 0);
    expect(estimateA2eCredits(def("seedance-2.5-flash"), {
      model_version: "2.5-flash", resolution: "480p", duration: 15, video_urls: ref, audio_urls: ["a.mp3"], input_video_seconds: 15.1,
    })?.credits).toBeCloseTo(632, 0);
    // Base generation is unchanged, and the workspace still cannot price
    // reference mode (no synchronous probing).
    expect(sd({ model_version: "standard", resolution: "480p", duration: 15 })?.credits).toBe(600);
    expect(estimateA2eCreditsFromParams(def("seedance-2.0"), { mode: "reference", model_version: "standard", resolution: "480p", duration: 15 })).toBeNull();
  });

  it("applies the published Nano Banana 3 layer-per-task rates and leaves unknown variants unpriced", () => {
    expect(estimateA2eCredits(def("nano-banana"), {
      model: "nano-banana-3-layer-decomposition", image_size: "2K", num_layers: 6,
    })?.credits).toBe(90);
    expect(estimateA2eCredits(def("nano-banana"), {
      model: "nano-banana-2", image_size: "2K",
    })).toBeNull();
  });
});
