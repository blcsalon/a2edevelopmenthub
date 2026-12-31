import { describe, expect, it } from "vitest";
import { normVoiceEngine, voiceEngineOf } from "@/lib/voiceEngine";

/**
 * TTS is billed per engine, so the voice picker must recover the engine from
 * A2E's voice-list tree — an explicit node field when present, otherwise an
 * ancestor group label — and must refuse to guess for anything else.
 */
describe("voice engine detection", () => {
  it("normalises the four published TTS engines", () => {
    expect(normVoiceEngine("ElevenLabs")).toBe("elevenlabs");
    expect(normVoiceEngine("elevenlabs-voice")).toBe("elevenlabs");
    expect(normVoiceEngine("MiniMax")).toBe("minimax");
    expect(normVoiceEngine("Cartesia")).toBe("cartesia");
    expect(normVoiceEngine("A2E")).toBe("a2e");
    expect(normVoiceEngine("a2e system")).toBe("a2e");
  });

  it("does not guess engines from unrelated names", () => {
    expect(normVoiceEngine("Female")).toBeUndefined();
    expect(normVoiceEngine("Sabrina")).toBeUndefined();
    expect(normVoiceEngine("Maeve")).toBeUndefined();
    expect(normVoiceEngine("")).toBeUndefined();
    expect(normVoiceEngine(undefined)).toBeUndefined();
    expect(normVoiceEngine(null)).toBeUndefined();
  });

  it("prefers an explicit node field, then falls back to ancestor labels", () => {
    expect(voiceEngineOf({ engine: "MiniMax" })).toBe("minimax");
    expect(voiceEngineOf({ provider: "Cartesia" }, ["Female"])).toBe("cartesia");
    expect(voiceEngineOf({ label: "Alicia" }, ["ElevenLabs", "Female"])).toBe("elevenlabs");
    expect(voiceEngineOf({ label: "Alicia" }, ["Female"])).toBeUndefined();
    expect(voiceEngineOf({}, [])).toBeUndefined();
    expect(voiceEngineOf(undefined, ["A2E"])).toBe("a2e");
  });
});
