/**
 * ElevenLabs Custom LLM adapter (ElevenLabs voice migration).
 *
 * Pure, dual-runtime module (zero imports), following the pattern established by
 * `must_not_miss.ts` / `previsit_extraction.ts`: importable via plain relative `.ts`
 * paths from both the Deno edge function (`elevenlabs-custom-llm`) that ElevenLabs'
 * agent calls each turn, and from Vitest for unit testing — no build step, no
 * duplication of the HTTP-calling glue.
 *
 * This module only SHAPES requests/responses around the existing
 * `clinical-entity-extraction` edge function — it does not call it, and it does not
 * re-implement its prompt or tool schema. The edge function owns that contract; this
 * module translates ElevenLabs' OpenAI-compatible custom-LLM wire format to and from it.
 *
 * `mergeEntities` below duplicates the small fold in
 * `src/services/conversation_engine/llm_extraction.ts`'s `mergeEntitiesIntoCollected`.
 * That file can't be imported here — it pulls in `@/integrations/supabase/client`,
 * which depends on Vite env vars and isn't valid in the Deno edge runtime. The fold
 * itself is simple enough that duplicating it is cheaper than a shared-module split,
 * but if the two drift, `CollectedFields`/`ExtractedEntities` here MUST stay structurally
 * compatible with that file's types.
 */

// ══════════════════════════════════════════════
// Types mirrored from conversation_engine/llm_extraction.ts
// ══════════════════════════════════════════════

export interface ExtractedEntities {
  symptoms: Array<{ name: string; original_text?: string }>;
  duration?: string;
  severity?: "mild" | "moderate" | "severe" | "unknown";
  associated_symptoms?: string[];
  risk_factors?: string[];
  medications?: string[];
  allergies?: string[];
  age?: number;
  sex?: "male" | "female" | "other";
  negations?: string[];
}

export interface LLMNextQuestion {
  text: string;
  field: string;
  options?: string[];
  priority: "critical" | "high" | "medium" | "low";
}

export interface LLMExtractionResult {
  extracted_entities: ExtractedEntities;
  acknowledgment: string;
  next_question: LLMNextQuestion;
  all_fields_collected: boolean;
}

export interface CollectedFields {
  chief_complaint?: string[];
  severity?: string;
  duration?: string;
  associated_symptoms?: string[];
  red_flags?: string[];
  risk_factors?: string[];
  medications?: string[];
  allergies?: string[];
  age?: number;
  sex?: string;
  medical_history?: string[];
  family_history?: string[];
}

// ══════════════════════════════════════════════
// OpenAI-compatible wire types (the subset ElevenLabs' custom-LLM contract uses)
// ══════════════════════════════════════════════

export interface OpenAiToolCall {
  id?: string;
  type?: "function";
  function: { name: string; arguments: string };
}

export interface OpenAiMessage {
  role: "system" | "user" | "assistant" | "tool";
  content?: string | null;
  tool_calls?: OpenAiToolCall[];
}

export interface OpenAiChatCompletionResponse {
  id: string;
  object: "chat.completion";
  created: number;
  model: string;
  choices: Array<{
    index: 0;
    message: {
      role: "assistant";
      content: string;
      tool_calls?: OpenAiToolCall[];
    };
    finish_reason: "stop" | "tool_calls";
  }>;
}

/** Name of the client tool the ElevenLabs agent must have registered (plan step 3/4). */
export const SYNC_EXTRACTED_CONTEXT_TOOL = "sync_extracted_context";

// ══════════════════════════════════════════════
// messages[] → clinical-entity-extraction request
// ══════════════════════════════════════════════

export interface ExtractionCallPayload {
  user_input: string;
  session_state: { collected_fields: CollectedFields };
  language: string;
}

/**
 * Same fold as `mergeEntitiesIntoCollected` (see file header for why it's duplicated
 * here rather than imported) — folds one turn's extracted entities into the running
 * collected-fields summary `clinical-entity-extraction` expects as "already collected".
 */
function mergeEntities(current: CollectedFields, entities: ExtractedEntities): CollectedFields {
  const merged = { ...current };

  if (entities.symptoms?.length) {
    const newSymptoms = entities.symptoms.map(s => s.name);
    merged.chief_complaint = [...new Set([...(merged.chief_complaint ?? []), ...newSymptoms])];
  }
  if (entities.associated_symptoms?.length) {
    merged.associated_symptoms = [...new Set([...(merged.associated_symptoms ?? []), ...entities.associated_symptoms])];
  }
  if (entities.duration && !merged.duration) {
    merged.duration = entities.duration;
  }
  if (entities.severity && entities.severity !== "unknown" && !merged.severity) {
    merged.severity = entities.severity;
  }
  if (entities.risk_factors?.length) {
    merged.risk_factors = [...new Set([...(merged.risk_factors ?? []), ...entities.risk_factors])];
  }
  if (entities.medications?.length) {
    merged.medications = [...new Set([...(merged.medications ?? []), ...entities.medications])];
  }
  if (entities.allergies?.length) {
    merged.allergies = [...new Set([...(merged.allergies ?? []), ...entities.allergies])];
  }
  if (entities.age != null && merged.age == null) {
    merged.age = entities.age;
  }
  if (entities.sex && !merged.sex) {
    merged.sex = entities.sex;
  }

  return merged;
}

/**
 * Pulls prior `sync_extracted_context` tool-call arguments out of assistant turns in
 * the ElevenLabs-supplied message history and folds them into a cumulative
 * CollectedFields — the custom-LLM equivalent of the `session_state.collected_fields`
 * SessionContextManager already tracks client-side, reconstructed here because the
 * custom-LLM endpoint is otherwise stateless between turns.
 */
function foldCollectedFields(messages: OpenAiMessage[]): CollectedFields {
  let collected: CollectedFields = {};
  for (const m of messages) {
    if (m.role !== "assistant" || !m.tool_calls) continue;
    for (const call of m.tool_calls) {
      if (call.function?.name !== SYNC_EXTRACTED_CONTEXT_TOOL) continue;
      try {
        const entities = JSON.parse(call.function.arguments) as ExtractedEntities;
        collected = mergeEntities(collected, entities);
      } catch {
        // Malformed prior tool-call arguments — skip rather than fail the whole turn.
      }
    }
  }
  return collected;
}

/**
 * Each per-language ElevenLabs agent's system prompt (plan step 3) must start with a
 * `Language: <code>` line — the same convention `clinical-entity-extraction`'s own
 * userPrompt template already uses. This is a convention this module and the agent
 * config both control, not something inferred from free text.
 */
function detectLanguage(messages: OpenAiMessage[]): string {
  const system = messages.find(m => m.role === "system");
  const match = /^Language:\s*(\S+)/im.exec(system?.content ?? "");
  return match ? match[1] : "auto-detect";
}

function latestUserInput(messages: OpenAiMessage[]): string {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") return messages[i].content ?? "";
  }
  return "";
}

/**
 * Shapes an ElevenLabs custom-LLM request's `messages[]` into the exact payload
 * `clinical-entity-extraction` already expects.
 */
export function buildExtractionCall(messages: OpenAiMessage[]): ExtractionCallPayload {
  return {
    user_input: latestUserInput(messages),
    session_state: { collected_fields: foldCollectedFields(messages) },
    language: detectLanguage(messages),
  };
}

// ══════════════════════════════════════════════
// clinical-entity-extraction result → OpenAI chat-completion response
// ══════════════════════════════════════════════

/**
 * Maps a `clinical-entity-extraction` result to a valid OpenAI chat-completion
 * response: spoken text in `message.content` (acknowledgment + next question, the
 * same two fields `executeAction` already assembles into the spoken reply in the
 * existing cascade — see `conversation_engine/index.ts`'s `executeAction`), plus a
 * `sync_extracted_context` tool call carrying the raw extracted entities so the
 * client can merge them into `SessionContextManager` and run the full clinical
 * pipeline exactly as it does today.
 *
 * KNOWN SIMPLIFICATION: this does not run the deterministic pipeline/safety layer —
 * that still requires client-held session state (vitals, history, prior canonical
 * features) this stateless endpoint doesn't have. The spoken text here reflects only
 * this turn's LLM extraction call, same as the common (non-escalation) path in the
 * existing cascade; any pipeline-driven escalation message is produced on the client
 * after `sync_extracted_context` runs, one turn behind where it is today. Flagged in
 * the PR — not resolved in this adapter.
 */
export function toOpenAiResponse(
  llmResult: LLMExtractionResult,
  opts: { id?: string; created?: number; model?: string } = {},
): OpenAiChatCompletionResponse {
  const ack = llmResult.acknowledgment?.trim() ?? "";
  const question = llmResult.next_question?.text?.trim() ?? "";
  const content = [ack, question].filter(Boolean).join(" ");

  return {
    id: opts.id ?? "chatcmpl-elevenlabs-custom-llm",
    object: "chat.completion",
    created: opts.created ?? 0,
    model: opts.model ?? "clinical-entity-extraction",
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content,
          tool_calls: [
            {
              id: "call_sync_extracted_context",
              type: "function",
              function: {
                name: SYNC_EXTRACTED_CONTEXT_TOOL,
                arguments: JSON.stringify(llmResult.extracted_entities),
              },
            },
          ],
        },
        finish_reason: "tool_calls",
      },
    ],
  };
}
