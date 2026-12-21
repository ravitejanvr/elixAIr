import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { parseExtractionToolCall } from "../_shared/previsit_extraction.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * previsit-brief-extract Edge Function (ROADMAP item 11)
 *
 * Validates visit_token (same posture as validate-intake/submit-intake — no
 * JWT, the token is the access credential), then calls the Lovable AI
 * Gateway with forced tool-calling to extract structured fields WITH
 * provenance (a literal source_quote per field), and provenance-checks the
 * result via `parseExtractionToolCall` before returning it.
 *
 * Does not persist anything — the client assembles the full brief
 * (canonicalize + missing-info + prior history) and calls
 * submit-previsit-brief to store it.
 *
 * Abuse-vector guard: unlike chip-tap self-intake, this calls a paid LLM per
 * request. `previsit_extracted_at` on patient_visits is set on first success
 * and checked on every call, so a replayed token can't trigger repeated
 * LLM calls.
 */
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { visit_token, raw_text } = await req.json();

    if (!visit_token || typeof visit_token !== "string") {
      return new Response(JSON.stringify({ error: "visit_token is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!raw_text || typeof raw_text !== "string" || !raw_text.trim()) {
      return new Response(JSON.stringify({ error: "raw_text is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const trimmedText = raw_text.slice(0, 4000);

    const { data: visit, error: vErr } = await supabase
      .from("patient_visits")
      .select("id, patient_id, clinic_id, status, previsit_extracted_at")
      .eq("visit_token", visit_token)
      .maybeSingle();

    if (vErr || !visit) {
      return new Response(JSON.stringify({ error: "Invalid or expired intake link" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!["registered", "triage"].includes(visit.status)) {
      return new Response(JSON.stringify({ error: "This visit has already been processed" }), {
        status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (visit.previsit_extracted_at) {
      return new Response(JSON.stringify({ error: "A pre-visit brief has already been extracted for this visit" }), {
        status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) throw new Error("LOVABLE_API_KEY is not configured");

    const systemPrompt = `You are a conservative clinical intake assistant preparing a pre-visit brief for a doctor, in English only.

Given a patient's own free-text description of why they're visiting, extract ONLY clearly stated clinical facts.

RULES:
- Extract ONLY what the patient explicitly said — never infer, assume, or add anything not stated.
- For every field you extract, you MUST also return "source_quote": the EXACT, VERBATIM substring of the patient's text that the field came from. Do not paraphrase, summarize, or correct grammar in the quote — copy it exactly as written, including any typos.
- If a field is not clearly mentioned, omit it or leave both value and source_quote as empty strings.
- "symptoms" must be an array, one entry per distinct symptom, each with its own source_quote.
- Be conservative — when in doubt, leave it out rather than guess.

You MUST call the extract_previsit_brief function with the extracted fields.`;

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: `Patient's own description:\n\n"${trimmedText}"` },
        ],
        tools: [
          {
            type: "function",
            function: {
              name: "extract_previsit_brief",
              description: "Extract structured pre-visit intake fields, each tagged with its verbatim source quote",
              parameters: {
                type: "object",
                properties: {
                  chief_complaint: {
                    type: "object",
                    properties: { value: { type: "string" }, source_quote: { type: "string" } },
                    required: ["value", "source_quote"],
                  },
                  symptoms: {
                    type: "array",
                    items: {
                      type: "object",
                      properties: { value: { type: "string" }, source_quote: { type: "string" } },
                      required: ["value", "source_quote"],
                    },
                  },
                  duration: {
                    type: "object",
                    properties: { value: { type: "string" }, source_quote: { type: "string" } },
                    required: ["value", "source_quote"],
                  },
                  severity: {
                    type: "object",
                    properties: { value: { type: "string" }, source_quote: { type: "string" } },
                    required: ["value", "source_quote"],
                  },
                },
                required: [],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: "function", function: { name: "extract_previsit_brief" } },
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(JSON.stringify({ error: "Rate limit exceeded. Please try again shortly." }), {
          status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      if (response.status === 402) {
        return new Response(JSON.stringify({ error: "AI credits exhausted. Please add credits." }), {
          status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
      const text = await response.text();
      console.error("AI gateway error:", response.status, text);
      throw new Error(`AI gateway error: ${response.status}`);
    }

    const result = await response.json();
    const toolCall = result.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall?.function?.arguments) {
      throw new Error("AI did not return structured data");
    }

    const { fields, dropped_fields } = parseExtractionToolCall(toolCall.function.arguments, trimmedText);
    if (dropped_fields.length > 0) {
      console.log("previsit-brief-extract: dropped unverified fields", { visit_id: visit.id, dropped_fields });
    }

    // Marker set after successful parse (live behaviour retained).
    // TODO(containment): claim atomically BEFORE the LLM call
    // (.update(...).eq("id",visit.id).is("previsit_extracted_at",null).select())
    // and clear on failure — current check-then-set allows concurrent
    // replays to each trigger a paid LLM call. Also add visit_token expiry
    // check + per-token/IP rate limit; neither exists in live schema yet.
    await supabase
      .from("patient_visits")
      .update({ previsit_extracted_at: new Date().toISOString() })
      .eq("id", visit.id);

    return new Response(JSON.stringify({
      visit_id: visit.id,
      patient_id: visit.patient_id,
      raw_text: trimmedText,
      fields,
      dropped_fields,
    }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("previsit-brief-extract error:", e);
    return new Response(JSON.stringify({ error: "Extraction failed. Please retry or tell the clinic desk." }), { // containment: do not leak internal error text
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
