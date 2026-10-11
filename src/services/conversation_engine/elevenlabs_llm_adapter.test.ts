/**
 * ElevenLabs Custom LLM adapter — pure shaping logic (ElevenLabs voice migration).
 *
 * Per CLAUDE.md's rule on comparison/transport tools: this asserts the actual
 * request/response SHAPE round-trips, not just that functions return without
 * throwing — in particular that `extracted_entities` arguments survive the
 * OpenAI tool-call encoding unchanged, and that prior-turn entities actually
 * accumulate into `collected_fields` rather than being silently dropped each turn.
 */
import { describe, expect, it } from "vitest";
import {
  buildExtractionCall,
  toOpenAiResponse,
  SYNC_EXTRACTED_CONTEXT_TOOL,
  type ExtractedEntities,
  type LLMExtractionResult,
  type OpenAiMessage,
} from "../../../supabase/functions/_shared/elevenlabs_llm_adapter.ts";

function syncToolCall(entities: ExtractedEntities) {
  return {
    id: "call_1",
    type: "function" as const,
    function: { name: SYNC_EXTRACTED_CONTEXT_TOOL, arguments: JSON.stringify(entities) },
  };
}

describe("buildExtractionCall", () => {
  it("sends just the message when there's only one patient turn", () => {
    const messages: OpenAiMessage[] = [
      { role: "system", content: "Language: en\nYou are a clinical intake assistant." },
      { role: "user", content: "I have a fever" },
    ];
    expect(buildExtractionCall(messages).user_input).toBe("I have a fever");
  });

  it("joins every prior patient turn as one continuous statement — regression for the repeated-question bug", () => {
    // Found live 2026-10-10: sending only the latest turn, with collected_fields
    // relying entirely on tool-call replay, made the agent re-ask its opening
    // question every turn instead of progressing. Fixed by always sending every
    // patient turn, plainly concatenated — tested live against
    // clinical-entity-extraction that this exact join format (". " between
    // turns, no "said earlier" framing) is what makes it correctly carry
    // earlier-turn symptoms forward instead of dropping them.
    const messages: OpenAiMessage[] = [
      { role: "system", content: "Language: en\nYou are a clinical intake assistant." },
      { role: "user", content: "I have a fever" },
      { role: "assistant", content: "How long?" }, // no tool_calls — simulates ElevenLabs not replaying them
      { role: "user", content: "Two days" },
    ];
    expect(buildExtractionCall(messages).user_input).toBe("I have a fever. Two days");
  });

  it("reads the language from the system prompt's leading 'Language:' line", () => {
    const messages: OpenAiMessage[] = [
      { role: "system", content: "Language: te\nSystem prompt text." },
      { role: "user", content: "జ్వరం ఉంది" },
    ];
    expect(buildExtractionCall(messages).language).toBe("te");
  });

  it("falls back to auto-detect when no system message carries a Language line", () => {
    const messages: OpenAiMessage[] = [{ role: "user", content: "hello" }];
    expect(buildExtractionCall(messages).language).toBe("auto-detect");
  });

  it("folds a prior sync_extracted_context tool call into collected_fields", () => {
    const messages: OpenAiMessage[] = [
      { role: "system", content: "Language: en" },
      { role: "user", content: "I have a fever and a headache" },
      {
        role: "assistant",
        content: "How long?",
        tool_calls: [syncToolCall({ symptoms: [{ name: "fever" }], associated_symptoms: ["headache"], duration: "2 days" })],
      },
      { role: "user", content: "It's severe" },
    ];
    const payload = buildExtractionCall(messages);
    expect(payload.session_state.collected_fields.chief_complaint).toEqual(["fever"]);
    expect(payload.session_state.collected_fields.associated_symptoms).toEqual(["headache"]);
    expect(payload.session_state.collected_fields.duration).toBe("2 days");
  });

  it("accumulates entities across multiple prior turns without overwriting earlier non-empty fields", () => {
    const messages: OpenAiMessage[] = [
      { role: "system", content: "Language: en" },
      { role: "user", content: "fever for 2 days" },
      { role: "assistant", content: "ack1", tool_calls: [syncToolCall({ symptoms: [{ name: "fever" }], duration: "2 days" })] },
      { role: "user", content: "also a headache, duration unclear" },
      { role: "assistant", content: "ack2", tool_calls: [syncToolCall({ symptoms: [{ name: "headache" }], duration: "5 days" })] },
      { role: "user", content: "anything else?" },
    ];
    const { session_state } = buildExtractionCall(messages);
    // Both symptoms present...
    expect(session_state.collected_fields.chief_complaint).toEqual(["fever", "headache"]);
    // ...and the first-known duration wins, matching mergeEntitiesIntoCollected's
    // "only set if not already known" rule — a second call that tried to overwrite
    // duration would silently corrupt the timeline this app's safety rules key off.
    expect(session_state.collected_fields.duration).toBe("2 days");
  });

  it("ignores a malformed prior tool-call payload instead of throwing", () => {
    const messages: OpenAiMessage[] = [
      { role: "system", content: "Language: en" },
      { role: "user", content: "fever" },
      {
        role: "assistant",
        content: "ack",
        tool_calls: [{ id: "call_1", type: "function", function: { name: SYNC_EXTRACTED_CONTEXT_TOOL, arguments: "{not json" } }],
      },
      { role: "user", content: "still fever" },
    ];
    expect(() => buildExtractionCall(messages)).not.toThrow();
    expect(buildExtractionCall(messages).session_state.collected_fields).toEqual({});
  });
});

describe("toOpenAiResponse", () => {
  const fixture: LLMExtractionResult = {
    extracted_entities: {
      symptoms: [{ name: "fever", original_text: "fever" }],
      duration: "2 days",
      severity: "moderate",
      associated_symptoms: ["chills"],
      risk_factors: [],
      medications: [],
      allergies: [],
      negations: [],
    },
    acknowledgment: "Got it, fever for 2 days.",
    next_question: { text: "Any chills or sweating?", field: "associated_symptoms", priority: "high" },
    all_fields_collected: false,
  };

  it("joins acknowledgment and next_question.text into the spoken content", () => {
    const res = toOpenAiResponse(fixture);
    expect(res.choices[0].message.content).toBe("Got it, fever for 2 days. Any chills or sweating?");
  });

  it("round-trips extracted_entities unchanged through the sync_extracted_context tool call", () => {
    const res = toOpenAiResponse(fixture);
    const toolCall = res.choices[0].message.tool_calls?.[0];
    expect(toolCall?.function.name).toBe(SYNC_EXTRACTED_CONTEXT_TOOL);
    expect(JSON.parse(toolCall!.function.arguments)).toEqual(fixture.extracted_entities);
  });

  it("produces a valid OpenAI chat-completion shape", () => {
    const res = toOpenAiResponse(fixture);
    expect(res.object).toBe("chat.completion");
    expect(res.choices[0].message.role).toBe("assistant");
    expect(res.choices[0].finish_reason).toBe("tool_calls");
  });

  it("omits the empty half of content when acknowledgment or question text is blank", () => {
    const ackOnly: LLMExtractionResult = { ...fixture, next_question: { ...fixture.next_question, text: "" } };
    expect(toOpenAiResponse(ackOnly).choices[0].message.content).toBe("Got it, fever for 2 days.");

    const questionOnly: LLMExtractionResult = { ...fixture, acknowledgment: "" };
    expect(toOpenAiResponse(questionOnly).choices[0].message.content).toBe("Any chills or sweating?");
  });
});
