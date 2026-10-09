/**
 * Regression test (ElevenLabs voice migration): applyVoiceAgentEntities merges
 * entities the voice agent already extracted and runs the real pipeline, without
 * re-running extraction — this is the seam between the stateless
 * elevenlabs-custom-llm endpoint and the client-held SessionContextManager/pipeline.
 *
 * Also covers recordVoiceMessage/clearPendingQuestion, the two other new entry
 * points the voice agent path uses instead of the text/Scribe cascade's
 * processTextInput()/answerQuestion().
 *
 * Mocks runUnifiedClinicalPipeline the same way symptom_duration_safety.test.ts
 * and symptom_terminology_enrichment.test.ts do, to isolate Stage 1/Stage 9 wiring
 * from O1 reasoning (not under test here) — without this, runPipeline() attempts a
 * real network call that fails fast (DNS error) in a sandboxed environment but can
 * hang until a real connection timeout elsewhere (e.g. a CI runner with real
 * internet but no valid Supabase credentials), which is what made this file flake
 * past vitest's 5000ms default test timeout in CI despite passing locally.
 */
import { describe, expect, it, vi } from "vitest";

vi.mock("../clinical_pipeline/orchestrator", () => ({
  runUnifiedClinicalPipeline: vi.fn().mockRejectedValue(new Error("not under test")),
}));

import { ConversationEngine } from "./index";
import type { ExtractedEntities } from "./llm_extraction";

describe("ConversationEngine.applyVoiceAgentEntities", () => {
  it("merges extracted entities into the SSOT and runs the pipeline", async () => {
    const engine = new ConversationEngine();
    const entities: ExtractedEntities = {
      symptoms: [{ name: "fever", original_text: "fever" }],
      duration: "2 days",
      severity: "moderate",
    };

    const state = await engine.applyVoiceAgentEntities(entities);

    expect(state.features.map(f => f.feature.feature_id)).toContain("FEVER");
    expect(state.pipeline_result).not.toBeNull();
  });

  it("adds a transcript message for a newly-triggered safety alert", async () => {
    const engine = new ConversationEngine();
    // Meningitis must-not-miss: fever + stiff neck.
    const state = await engine.applyVoiceAgentEntities({
      symptoms: [{ name: "fever" }],
      associated_symptoms: ["stiff neck"],
    });

    expect(state.pipeline_result?.safety.escalation_required).toBe(true);
    const systemMessages = state.messages.filter(m => m.role === "system");
    expect(systemMessages.length).toBeGreaterThan(0);
  });

  it("does not throw and leaves state usable when entities are empty", async () => {
    const engine = new ConversationEngine();
    const state = await engine.applyVoiceAgentEntities({ symptoms: [] });
    expect(state.pipeline_result).not.toBeNull();
  });
});

describe("ConversationEngine.recordVoiceMessage", () => {
  it("records a user message and locks the session language from it", () => {
    const engine = new ConversationEngine();
    const state = engine.recordVoiceMessage("user", "I have a fever");
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0]).toMatchObject({ role: "user", content: "I have a fever" });
    expect(state.session.language).toBe("en");
  });

  it("records an agent message as a system-role transcript entry", () => {
    const engine = new ConversationEngine();
    const state = engine.recordVoiceMessage("agent", "How long has this been going on?");
    expect(state.messages).toHaveLength(1);
    expect(state.messages[0]).toMatchObject({ role: "system", content: "How long has this been going on?" });
  });
});

describe("ConversationEngine.clearPendingQuestion", () => {
  it("is a no-op (not a throw) when the question id isn't pending", () => {
    const engine = new ConversationEngine();
    const before = engine.getCurrentState();
    const after = engine.clearPendingQuestion("nonexistent");
    expect(after.pending_questions).toEqual(before.pending_questions);
    expect(after.messages).toEqual(before.messages);
  });
});
