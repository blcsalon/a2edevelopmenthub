/**
 * Which TTS engine a system voice belongs to — A2E bills TTS per 10 seconds
 * by engine (A2E 1, MiniMax 2, Cartesia 2, ElevenLabs 3 credits), so the
 * estimator (`a2eCreditPricing.ts`) needs the engine of the selected voice.
 *
 * The voice catalog (`POST /v1/anchor/voice_list`) returns a labelled tree;
 * nodes may carry an explicit engine/provider field, or the engine may be
 * the tree's outer grouping label (its first trail entry). Detection is
 * deliberately narrow: only the four engines A2E publishes TTS rates for
 * are recognised, everything else returns undefined and the request simply
 * stays unpriced rather than guessed.
 */

export const VOICE_ENGINES = ["a2e", "minimax", "cartesia", "elevenlabs"] as const;
export type VoiceEngine = (typeof VOICE_ENGINES)[number];

/** Normalise an arbitrary label/id fragment to a known engine, if it names one. */
export function normVoiceEngine(value: unknown): VoiceEngine | undefined {
  const text = String(value ?? "").toLowerCase();
  if (!text.trim()) return undefined;
  if (text.includes("eleven")) return "elevenlabs";
  if (text.includes("minimax")) return "minimax";
  if (text.includes("cartesia")) return "cartesia";
  // "a2e" must appear as its own token — as a bare substring it hides inside
  // unrelated words and would misprice voices.
  if (text.split(/[^a-z0-9]+/).includes("a2e")) return "a2e";
  return undefined;
}

const ENGINE_KEYS = ["engine", "provider", "vendor", "tts_engine", "voice_engine", "engine_name"];

/**
 * Engine for one voice-list node: an explicit engine-ish field on the node
 * wins, then the node's ancestor labels from the outermost group inward.
 */
export function voiceEngineOf(node: any, trail: string[] = []): VoiceEngine | undefined {
  if (node && typeof node === "object") {
    for (const key of ENGINE_KEYS) {
      const hit = normVoiceEngine(node[key]);
      if (hit) return hit;
    }
  }
  for (const label of trail) {
    const hit = normVoiceEngine(label);
    if (hit) return hit;
  }
  return undefined;
}
