/**
 * ElevenLabs Custom LLM endpoint (ElevenLabs voice migration).
 *
 * The OpenAI-compatible `/v1/chat/completions` server ElevenLabs' per-language
 * conversational agents (en/hi/te/ur) are configured to call each turn. This function
 * does NOT talk to the Lovable AI Gateway itself — it reuses the existing
 * `clinical-entity-extraction` function internally (same extraction prompt/schema the
 * app already uses from the browser cascade; see `conversation_engine/llm_extraction.ts`)
 * and shapes the request/response via `_shared/elevenlabs_llm_adapter.ts`.
 *
 * AUTH: ElevenLabs' servers call this directly — they have no Supabase user session,
 * so this function is NOT Supabase-JWT-gated (`verify_jwt = false` in config.toml) and
 * instead checks a dedicated shared secret (`ELEVENLABS_CUSTOM_LLM_SECRET`), configured
 * as a static Authorization header in the ElevenLabs agent's Custom LLM settings. This
 * secret is scoped to just this endpoint — it is never the Supabase service-role key,
 * which this function holds server-side only to call `clinical-entity-extraction`.
 *
 * KNOWN LIMITATION (flagged, not resolved here): this endpoint is stateless and has no
 * access to the client-held pipeline/safety state (vitals, history, prior canonical
 * features), so it cannot run the deterministic must-not-miss evaluator before
 * speaking. The spoken reply reflects only this turn's extraction call — see
 * `toOpenAiResponse`'s doc comment in the adapter for the full explanation. Any
 * escalation the pipeline would raise still happens, but one turn later (after the
 * client's `sync_extracted_context` tool call runs it), not inline with this response.
 *
 * NON-STREAMING ONLY for now: always returns a complete JSON body rather than
 * server-sent events, even if the request sets `stream: true`. ElevenLabs' exact
 * streaming expectation for custom LLMs could not be confirmed against their docs from
 * this sandbox (direct fetch to elevenlabs.io is network-blocked here). Non-streaming
 * is a strict subset of the same contract and should work, at the cost of the first
 * audio taking longer to start — reassess after a real deployment confirms latency feel.
 */
// Deployment trigger only: this comment leaves runtime behavior unchanged.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { buildExtractionCall, toOpenAiResponse, type OpenAiMessage, type LLMExtractionResult } from "../_shared/elevenlabs_llm_adapter.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, content-type",
};

function jsonError(status: number, message: string) {
  return new Response(JSON.stringify({ error: { message, type: "elevenlabs_custom_llm_error" } }), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const sharedSecret = Deno.env.get("ELEVENLABS_CUSTOM_LLM_SECRET");
  if (!sharedSecret) {
    console.error("[elevenlabs-custom-llm] ELEVENLABS_CUSTOM_LLM_SECRET not configured");
    return jsonError(500, "Server misconfigured");
  }
  if (req.method !== "POST") return jsonError(405, "Method not allowed");
  const authHeader = req.headers.get("Authorization") ?? "";
  // Emergency containment 2026-12-21: constant-time secret comparison.
  const expected = `Bearer ${sharedSecret}`;
  let diff = authHeader.length ^ expected.length;
  for (let i = 0; i < Math.max(authHeader.length, expected.length); i++)
    diff |= (authHeader.charCodeAt(i) || 0) ^ (expected.charCodeAt(i) || 0);
  if (diff !== 0) {
    return jsonError(401, "Unauthorized");
  }

  try {
    const body = await req.json();
    const messages = (body?.messages ?? []) as OpenAiMessage[];
    if (!Array.isArray(messages) || messages.length === 0) {
      return jsonError(400, "messages[] is required");
    }

    const extractionCall = buildExtractionCall(messages);

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

    // apikey and Authorization must carry the SAME key — Supabase's gateway rejects the
    // request as "Conflicting API keys" otherwise (found live: sending the anon key in
    // apikey alongside the service-role key in Authorization, the pattern several other
    // inter-function calls in this repo use, is no longer accepted under the newer sb_
    // key format).
    const resp = await fetch(`${supabaseUrl}/functions/v1/clinical-entity-extraction`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(extractionCall),
    });

    if (!resp.ok) {
      const text = await resp.text();
      console.error("[elevenlabs-custom-llm] clinical-entity-extraction error:", resp.status, text);
      return jsonError(502, "Extraction failed");
    }

    const data = await resp.json();
    if (data?.error) {
      console.error("[elevenlabs-custom-llm] clinical-entity-extraction returned error:", data.error);
      return jsonError(502, String(data.error));
    }

    const llmResult = data as LLMExtractionResult;
    const openAiResponse = toOpenAiResponse(llmResult, { created: Math.floor(Date.now() / 1000) });

    return new Response(JSON.stringify(openAiResponse), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("[elevenlabs-custom-llm] error:", e);
    return jsonError(500, e instanceof Error ? e.message : "Unknown error");
  }
});
