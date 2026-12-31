/**
 * Video showcase prompt library — shot briefs organized per model.
 *
 * Each entry is a campaign-style brief (creative title first, descriptive
 * category underneath) assigned to the model that should generate it, with
 * that model's own native settings (mode, resolution, duration, audio off).
 * Applying a brief in the model workspace loads its prompt plus settings;
 * the live price estimate then reflects the exact request. These are
 * generation briefs, not finished clips — nothing here claims to be
 * already-rendered output.
 *
 * Settings were verified against each model's registry fields: every
 * select value exists in the model's options and every duration is one
 * the model actually bills (see tests/showcase-prompts.test.ts).
 */

export interface ShowcasePrompt {
  /** Stable slug, also the brief's collection number. */
  id: string;
  /** Collection number 1–31. */
  number: number;
  /** Creative project title — the primary label. */
  name: string;
  /** Short category chip. */
  category: string;
  /** Descriptive category line shown under the title. */
  categoryLabel: string;
  /** Model this brief is assigned to (a registry model id). */
  modelId: string;
  /** The generation prompt, tightened for the model's prompt limit. */
  prompt: string;
  /** Duration in seconds the brief is shot at. */
  duration: number;
  /** Human-readable quality line, e.g. "Pro 1080p · 16:9". */
  qualityLabel: string;
  /** Model-native params applied together with the prompt. */
  params: Record<string, unknown>;
  /** Negative prompt where the model takes one (A2E Video). */
  negative?: string;
}

/** Shared negative prompt for models with a dedicated field (≤200 chars). */
const NEGATIVE =
  "Blurry, low resolution, distorted anatomy, extra limbs, malformed hands, inconsistent face, duplicates, flicker, warped geometry, unnatural motion, random text, subtitles, watermarks, logos.";

const seedance = (extra: Record<string, unknown> = {}): Record<string, unknown> => ({
  mode: "text-to-video", model_version: "2.5", resolution: "4k",
  aspect_ratio: "16:9", duration: "10", generate_audio: false, ...extra,
});
const kling30 = { mode: "text-to-video", model_version: "standard", quality_mode: "pro", aspect_ratio: "16:9", duration: "10", sound: false };
const kling26 = { mode: "text-to-video", quality_mode: "pro", aspect_ratio: "16:9", duration: "10", sound: false };
const pixverse = (quality: string) => ({
  mode: "text-to-video", quality, aspect_ratio: "16:9", duration: 10, generate_audio_switch: false,
});
const wan30 = {
  mode: "text-to-video", model: "wan3.0-video-prime", resolution: "1080P",
  ratio: "16:9", duration: "10", audio: false, prompt_extend: true,
};
const happywan = { mode: "text-to-video", resolution: "1080P", ratio: "16:9", duration: 10, audio: false };
const minimax = { mode: "text-to-video", resolution: "2K", aspect_ratio: "16:9", duration: "10" };
const a2e = {
  model_version: "a2e-v2", gmode: "text-to-video", video_time_sel: "10",
  aspect_ratio: "16:9", auto_add_audio: false, extend_prompt: true,
};

export const SHOWCASE_PROMPTS: ShowcasePrompt[] = [
  /* ── 01 · Luxury Commercials & Advertising ───────────────────────── */
  {
    id: "the-golden-elixir", number: 1, name: "The Golden Elixir",
    category: "Luxury Advertising", categoryLabel: "Luxury Commercials & Advertising",
    modelId: "seedance-2.5", duration: 10, qualityLabel: "4K · 16:9", params: seedance(),
    prompt: "A luxury fragrance advertisement. A single elegant perfume bottle stands on polished black marble inside a dark cinematic studio. A ribbon of golden liquid spirals gracefully around the bottle in slow motion, catching warm highlights against deep shadows. The camera performs a slow 180-degree orbit while pushing in, ending on a dramatic close-up of the bottle. Ultra premium product cinematography, realistic liquid physics, refined gold and black color palette, shallow depth of field. No text, no labels, no watermarks, no digital artifacts.",
  },
  {
    id: "precision", number: 2, name: "Precision",
    category: "Luxury Advertising", categoryLabel: "Luxury Commercials & Advertising",
    modelId: "kling-3.0", duration: 10, qualityLabel: "Pro 1080p · 16:9", params: kling30,
    prompt: "An extreme macro shot of a luxury mechanical watch. Intricate gears, balance wheels and polished metal components move with perfect precision beneath sapphire glass. Light reflects across brushed steel and gold details as the mechanisms rotate smoothly. The camera slowly pushes into the movement, revealing microscopic mechanical detail. Ultra-realistic macro cinematography, luxurious lighting, sharp metallic reflections, elegant dark background. No text, no branding, no watermarks.",
  },
  {
    id: "velocity", number: 3, name: "Velocity",
    category: "Luxury Advertising", categoryLabel: "Luxury Commercials & Advertising",
    modelId: "seedance-2.5", duration: 10, qualityLabel: "4K · 16:9", params: seedance(),
    prompt: "A luxury supercar drives along a winding mountain highway at dawn. Golden sunlight reflects across the sculpted bodywork as the car accelerates through an elegant curve, mist drifting through the valley below. The camera tracks smoothly beside the vehicle before rising into a cinematic aerial reveal. Photorealistic automotive cinematography, natural motion blur, premium reflections, majestic mountain atmosphere. No text overlays, no logos, no watermarks.",
  },
  {
    id: "pure-form", number: 4, name: "Pure Form",
    category: "Luxury Advertising", categoryLabel: "Luxury Commercials & Advertising",
    modelId: "pixverse-v7", duration: 10, qualityLabel: "1080p · 16:9", params: pixverse("1080p"),
    prompt: "A luxury skincare advertisement. A pristine glass serum bottle is surrounded by flowing water, delicate flowers and soft light refractions. Water droplets glide across the glass surface while gentle ripples and light patterns move through the scene. The camera makes a slow macro push-in, keeping the bottle perfectly centered. Ultra-clean beauty cinematography, soft diffused lighting, crystal-clear textures, serene premium palette. No text, no labels, no watermarks.",
  },

  /* ── 02 · Fashion & Editorial ────────────────────────────────────── */
  {
    id: "after-midnight", number: 5, name: "After Midnight",
    category: "Fashion & Editorial", categoryLabel: "Fashion & Editorial",
    modelId: "wan-3.0", duration: 10, qualityLabel: "Prime 1080P · 16:9", params: wan30,
    prompt: "A high-fashion editorial film. A model wearing an elegant black couture outfit walks confidently through a minimalist dark corridor. Dramatic side lighting sculpts the silhouette while the fabric moves naturally with each step. The camera dollies backwards in front of her, maintaining a powerful full-body composition throughout. High-fashion cinematography, cinematic contrast, refined movement, luxurious atmosphere. No text, no watermarks, no digital artifacts.",
  },
  {
    id: "chrome-elegance", number: 6, name: "Chrome Elegance",
    category: "Fashion & Editorial", categoryLabel: "Fashion & Editorial",
    modelId: "minimax-h3", duration: 10, qualityLabel: "2K · 16:9", params: minimax,
    prompt: "A futuristic fashion editorial. A model wears a striking metallic silver outfit that reflects the surrounding studio lights with every movement. Chrome surfaces, polished jewelry and sculpted fabric create an ultra-premium visual rhythm. The camera performs a slow orbital movement around the model, revealing the outfit from multiple elegant angles. High-end fashion cinematography, sharp reflections, dramatic studio lighting, sophisticated futuristic mood. No text, no logos, no watermarks.",
  },
  {
    id: "desert-couture", number: 7, name: "Desert Couture",
    category: "Fashion & Editorial", categoryLabel: "Fashion & Editorial",
    modelId: "happy-wan", duration: 10, qualityLabel: "1080P · 16:9", params: happywan,
    prompt: "A cinematic fashion film set in a vast golden desert. A model in a flowing ivory couture gown walks across smooth sand dunes as the fabric billows gracefully in the wind. Warm sunlight creates a sculptural silhouette against the expansive landscape. The camera begins with a wide aerial view, then smoothly descends into an elegant side-tracking shot. Luxury fashion cinematography, natural fabric motion, golden-hour palette, epic scale. No text, no watermarks.",
  },
  {
    id: "the-last-light", number: 8, name: "The Last Light",
    category: "Fashion & Editorial", categoryLabel: "Fashion & Editorial",
    modelId: "a2e-video", duration: 10, qualityLabel: "A2E v2 · 16:9", params: a2e, negative: NEGATIVE,
    prompt: "A minimalist fashion editorial. A model wearing a sculptural neutral-toned outfit stands before a monumental concrete building. Strong geometric shadows sweep across the architecture as soft daylight defines the clean silhouette. The camera tracks laterally, emphasizing the contrast between soft fabric and hard architectural lines. Refined editorial cinematography, muted premium palette, disciplined composition. No text, no logos, no watermarks.",
  },

  /* ── 03 · Automotive & Transportation ────────────────────────────── */
  {
    id: "electric-horizon", number: 9, name: "Electric Horizon",
    category: "Automotive", categoryLabel: "Automotive & Transportation",
    modelId: "pixverse-v7", duration: 10, qualityLabel: "2K · 16:9", params: pixverse("2k"),
    prompt: "A futuristic electric vehicle concept drives along a coastal highway at golden hour. Smooth aerodynamic lines reflect the warm sky as the car glides silently toward the horizon, ocean waves rolling beside the road. The camera starts low and close, tracking alongside, then rises into a sweeping aerial view. Photorealistic automotive cinematography, realistic vehicle motion, premium reflections, serene coastal atmosphere. No text, no branding, no watermarks.",
  },
  {
    id: "midnight-run", number: 10, name: "Midnight Run",
    category: "Automotive", categoryLabel: "Automotive & Transportation",
    modelId: "kling-3.0", duration: 10, qualityLabel: "Pro 1080p · 16:9", params: kling30,
    prompt: "A silver sports car speeds through a rain-soaked futuristic city at night. Neon reflections stretch across the wet asphalt as street lights streak past the polished bodywork. Fine rain particles catch the light while the wheels cut through shallow reflections. The camera tracks tightly beside the car in a fast, fluid chase movement. Cinematic automotive cinematography, realistic rain physics, dramatic neon palette, intense sense of speed. No text, no logos, no watermarks.",
  },
  {
    id: "the-machine", number: 11, name: "The Machine",
    category: "Automotive", categoryLabel: "Automotive & Transportation",
    modelId: "a2e-video", duration: 10, qualityLabel: "A2E v2 · 16:9", params: a2e, negative: NEGATIVE,
    prompt: "Inside a high-tech engine factory, robotic arms assemble a powerful V8 engine with millimeter precision. Mechanical components rotate, align and lock into place while sparks of light reflect across polished metal. The camera glides slowly through the production line, ending on the completed engine. Ultra-realistic industrial cinematography, intricate mechanical detail, dramatic factory lighting. No text, no labels, no watermarks.",
  },

  /* ── 04 · Architecture & Interior Design ─────────────────────────── */
  {
    id: "vertical-infinity", number: 12, name: "Vertical Infinity",
    category: "Architecture", categoryLabel: "Architecture & Interior Design",
    modelId: "happy-wan", duration: 10, qualityLabel: "1080P · 16:9", params: happywan,
    prompt: "A breathtaking architectural film. A towering futuristic skyscraper rises into dramatic clouds as sunlight breaks across its glass facade. The camera begins near street level and ascends in a continuous vertical crane movement along the building, revealing its monumental scale. Photorealistic architectural cinematography, crisp reflections, atmospheric depth. No text, no signage, no watermarks.",
  },
  {
    id: "the-floating-residence", number: 13, name: "The Floating Residence",
    category: "Architecture", categoryLabel: "Architecture & Interior Design",
    modelId: "wan-3.0", duration: 10, qualityLabel: "Prime 1080P · 16:9", params: wan30,
    prompt: "A luxurious modern residence built into a dramatic cliffside above the ocean. An infinity pool mirrors the sky while warm interior light glows through floor-to-ceiling glass. Gentle waves move far below as clouds drift past the structure. The camera performs a slow aerial orbit around the residence. Ultra-realistic architectural cinematography, premium materials, serene golden-hour atmosphere. No text, no watermarks.",
  },
  {
    id: "concrete-silence", number: 14, name: "Concrete Silence",
    category: "Architecture", categoryLabel: "Architecture & Interior Design",
    modelId: "minimax-h3", duration: 10, qualityLabel: "2K · 16:9", params: minimax,
    prompt: "A minimalist brutalist interior. Massive concrete walls, sculptural staircases and beams of natural light create a quiet monumental space. A lone figure walks slowly through the architecture, emphasizing immense scale and silence. The camera glides forward through the space in one continuous movement. Refined architectural cinematography, realistic shadows, restrained monochromatic palette. No text, no people close-ups, no watermarks.",
  },

  /* ── 05 · Science Fiction & Futuristic Worlds ────────────────────── */
  {
    id: "the-last-colony", number: 15, name: "The Last Colony",
    category: "Sci-Fi", categoryLabel: "Science Fiction & Futuristic Worlds",
    modelId: "seedance-2.5", duration: 10, qualityLabel: "4K · 16:9", params: seedance(),
    prompt: "A cinematic science-fiction scene. An astronaut walks through a futuristic alien colony as dome structures glow softly against an extraterrestrial landscape. Atmospheric mist drifts between habitats while distant mountains rise under an alien sky. The camera slowly pushes in toward the astronaut, maintaining awe and solitude. Photorealistic sci-fi cinematography, detailed environments, cinematic lighting, epic scale. No text, no HUD overlays, no watermarks.",
  },
  {
    id: "neon-district", number: 16, name: "Neon District",
    category: "Sci-Fi", categoryLabel: "Science Fiction & Futuristic Worlds",
    modelId: "kling-2.6", duration: 10, qualityLabel: "Pro · 16:9", params: kling26,
    prompt: "A cyberpunk city alley during rainfall. Neon signs reflect across wet pavement while steam rises beneath flickering holographic lights. A lone figure with a transparent umbrella walks through the glowing district, reflections rippling in every puddle. The camera follows smoothly from behind in a continuous tracking shot. Cinematic cyberpunk cinematography, realistic rain and reflections, vibrant neon palette. No readable text, no logos, no watermarks.",
  },
  {
    id: "the-orbital-garden", number: 17, name: "The Orbital Garden",
    category: "Sci-Fi", categoryLabel: "Science Fiction & Futuristic Worlds",
    modelId: "minimax-h3", duration: 10, qualityLabel: "2K · 16:9", params: minimax,
    prompt: "Inside a futuristic orbital space station, a breathtaking botanical garden floats beneath a transparent dome. Lush vegetation, waterfalls and soft sunlight blend with advanced architecture as Earth drifts slowly outside the glass. The camera glides gently through the garden in one continuous movement. Photorealistic sci-fi cinematography, serene futuristic atmosphere, rich natural detail. No text, no HUD, no watermarks.",
  },

  /* ── 06 · Fantasy & Surreal Worlds ───────────────────────────────── */
  {
    id: "kingdom-above-the-clouds", number: 18, name: "Kingdom Above the Clouds",
    category: "Fantasy", categoryLabel: "Fantasy & Surreal Worlds",
    modelId: "seedance-2.5", duration: 10, qualityLabel: "4K · 16:9", params: seedance(),
    prompt: "A majestic floating castle drifts above a sea of clouds at sunrise. Golden towers and cascading waterfalls catch the first light as clouds swirl slowly around the structure. The camera begins wide and approaches the castle in a smooth aerial movement, revealing bridges, gardens and glowing windows. Epic fantasy cinematography, photorealistic atmosphere, breathtaking scale. No text, no watermarks.",
  },
  {
    id: "the-glass-forest", number: 19, name: "The Glass Forest",
    category: "Fantasy", categoryLabel: "Fantasy & Surreal Worlds",
    modelId: "kling-2.6", duration: 10, qualityLabel: "Pro · 16:9", params: kling26,
    prompt: "A magical forest where crystalline trees refract rainbow light through morning mist. Luminescent flowers pulse softly while tiny particles of light drift through the air. The camera moves slowly forward between the glass-like trees in one continuous shot. Ethereal fantasy cinematography, delicate light play, dreamlike color palette, ultra-detailed environment. No characters, no text, no watermarks.",
  },
  {
    id: "the-ancient-guardian", number: 20, name: "The Ancient Guardian",
    category: "Fantasy", categoryLabel: "Fantasy & Surreal Worlds",
    modelId: "kling-3.0", duration: 10, qualityLabel: "Pro 1080p · 16:9", params: kling30,
    prompt: "A colossal ancient dragon rests upon a stone fortress carved into a mountain. Its scales shimmer in warm sunlight as it breathes slowly, eyes opening with quiet power. Mist curls around the cliffs below. The camera pushes in from a wide view of the fortress to a dramatic close-up of the dragon's face. Epic fantasy cinematography, ultra-detailed scales, realistic breathing motion. No text, no watermarks.",
  },

  /* ── 07 · Nature & Environmental ─────────────────────────────────── */
  {
    id: "into-the-blue", number: 21, name: "Into the Blue",
    category: "Nature", categoryLabel: "Nature & Environmental",
    modelId: "wan-3.0", duration: 10, qualityLabel: "Prime 1080P · 16:9", params: wan30,
    prompt: "Underwater cinematography following a majestic whale gliding through deep blue water. Sun rays pierce the surface as small fish scatter gracefully around the massive animal, light particles drifting through the current. The camera tracks smoothly alongside the whale in one continuous movement. Photorealistic underwater cinematography, natural animal motion, serene oceanic atmosphere. No text, no divers, no watermarks.",
  },
  {
    id: "earths-breath", number: 22, name: "Earth's Breath",
    category: "Nature", categoryLabel: "Nature & Environmental",
    modelId: "happy-wan", duration: 10, qualityLabel: "1080P · 16:9", params: happywan,
    prompt: "An aerial journey over a lush rainforest at sunrise. Golden mist rolls between emerald treetops while a winding river reflects the first light. Birds glide through the valley as clouds drift over the canopy. The camera glides forward continuously, revealing the endless scale of the ecosystem. Photorealistic nature cinematography, rich atmospheric depth, vibrant natural palette. No text, no civilization, no watermarks.",
  },
  {
    id: "frozen-silence", number: 23, name: "Frozen Silence",
    category: "Nature", categoryLabel: "Nature & Environmental",
    modelId: "pixverse-v7", duration: 10, qualityLabel: "1080p · 16:9", params: pixverse("1080p"),
    prompt: "A lone polar bear walks across a pristine arctic glacier. Towering ice formations surround the animal while fine snow drifts through cold blue light. The camera tracks laterally beside the bear, keeping it centered against the immense frozen landscape. Photorealistic wildlife cinematography, natural animal movement, crisp arctic atmosphere, epic solitude. No text, no humans, no watermarks.",
  },

  /* ── 08 · Food & Beverage ────────────────────────────────────────── */
  {
    id: "liquid-gold", number: 24, name: "Liquid Gold",
    category: "Food & Beverage", categoryLabel: "Food & Beverage",
    modelId: "a2e-video", duration: 10, qualityLabel: "A2E v2 · 16:9", params: a2e, negative: NEGATIVE,
    prompt: "A luxury beverage commercial. A crystal glass filled with an amber sparkling drink, condensation beading on the glass as golden light refracts through the liquid and rising bubbles catch the glow. The camera orbits slowly in extreme close-up. Ultra-realistic macro cinematography, realistic liquid physics, premium warm palette, shallow depth of field. No people, no text, no labels, no watermarks.",
  },
  {
    id: "the-perfect-pour", number: 25, name: "The Perfect Pour",
    category: "Food & Beverage", categoryLabel: "Food & Beverage",
    modelId: "minimax-h3", duration: 10, qualityLabel: "2K · 16:9", params: minimax,
    prompt: "An extreme macro coffee commercial. Roasted coffee beans tumble in rich detail before a stream of golden espresso pours into a glass cup, steam curling upward as the crema swirls. The camera begins tight on the beans, then pulls back smoothly to reveal the finished cup. Ultra-realistic food cinematography, realistic liquid flow, warm cinematic lighting. No hands, no text, no logos, no watermarks.",
  },

  /* ── 09 · Music & Experimental ───────────────────────────────────── */
  {
    id: "electric-dreams", number: 26, name: "Electric Dreams",
    category: "Music & Experimental", categoryLabel: "Music & Experimental",
    modelId: "pixverse-v7", duration: 10, qualityLabel: "1080p · 16:9", params: pixverse("1080p"),
    prompt: "A stylized music-video sequence. A performer stands at the center of a dark stage surrounded by rotating geometric light structures. Neon beams sweep through atmospheric haze as reflections ripple across the floor. The camera performs a slow circular orbit around the performer. Bold experimental cinematography, synchronized light motion, striking contrast, futuristic stage design. No text, no logos, no watermarks.",
  },
  {
    id: "weightless", number: 27, name: "Weightless",
    category: "Music & Experimental", categoryLabel: "Music & Experimental",
    modelId: "a2e-video", duration: 10, qualityLabel: "A2E v2 · 16:9", params: a2e, negative: NEGATIVE,
    prompt: "A dreamlike experimental film. A woman in a flowing white dress floats gracefully underwater, fabric drifting in slow motion as bubbles rise toward soft rays of light. The camera rotates slowly around her weightless movement. Ethereal cinematography, realistic underwater physics, serene blue palette, hypnotic slow motion. No text, no watermarks, no digital artifacts.",
  },
  {
    id: "digital-renaissance", number: 28, name: "Digital Renaissance",
    category: "Music & Experimental", categoryLabel: "Music & Experimental",
    modelId: "wan-3.0", duration: 10, qualityLabel: "Prime 1080P · 16:9", params: wan30,
    prompt: "A marble Renaissance sculpture gradually transforms into flowing liquid chrome. Classical stone detail dissolves into mirror-polished metal that ripples like water while preserving the figure's silhouette. The camera pushes in slowly throughout the transformation. Surreal experimental cinematography, flawless material transition, dramatic studio lighting. No text, no watermarks, no visual artifacts.",
  },

  /* ── 10 · Travel & Lifestyle ─────────────────────────────────────── */
  {
    id: "above-the-islands", number: 29, name: "Above the Islands",
    category: "Travel & Lifestyle", categoryLabel: "Travel & Lifestyle",
    modelId: "happy-wan", duration: 10, qualityLabel: "1080P · 16:9", params: happywan,
    prompt: "A breathtaking aerial journey over a tropical archipelago. A luxury boat cuts through turquoise water leaving an elegant wake between pristine islands. White sand beaches, palm-covered shores and coral lagoons unfold as the camera sweeps forward, then tracks beside the boat. Photorealistic travel cinematography, vibrant natural colors, realistic water motion. No text, no people close-ups, no watermarks.",
  },
  {
    id: "alpine-escape", number: 30, name: "Alpine Escape",
    category: "Travel & Lifestyle", categoryLabel: "Travel & Lifestyle",
    modelId: "kling-2.6", duration: 10, qualityLabel: "Pro · 16:9", params: kling26,
    prompt: "A cinematic travel film. A secluded mountain retreat sits beside a pristine alpine lake as morning mist drifts across the water and snow-covered peaks glow in soft sunrise light. Smoke rises gently from the cabin chimney. The camera slowly approaches through the valley. Photorealistic travel cinematography, serene atmosphere, majestic alpine scale. No text, no crowds, no watermarks.",
  },
  {
    id: "the-morning-ritual", number: 31, name: "The Morning Ritual",
    category: "Travel & Lifestyle", categoryLabel: "Travel & Lifestyle",
    modelId: "kling-3.0", duration: 10, qualityLabel: "Pro 1080p · 16:9", params: kling30,
    prompt: "A warm lifestyle film inside a modern apartment at sunrise. A person prepares coffee beside floor-to-ceiling windows as golden light spills across wooden surfaces and steam rises from the cup. City views stretch beyond the glass in soft focus. The camera tracks smoothly through the kitchen in one continuous movement. Photorealistic lifestyle cinematography, natural morning light, cozy premium atmosphere. No logos, no readable text, no watermarks.",
  },
];

/** Briefs assigned to one model, in collection order. */
export function presetsForModel(modelId: string): ShowcasePrompt[] {
  return SHOWCASE_PROMPTS.filter((p) => p.modelId === modelId);
}
