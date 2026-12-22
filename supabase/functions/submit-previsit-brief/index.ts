import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { evaluateVisitToken } from "../_shared/visit_token_core.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

/**
 * submit-previsit-brief Edge Function (ROADMAP item 11)
 *
 * Validates visit_token (same posture as validate-intake/submit-intake),
 * then persists the already-assembled brief (canonicalize() +
 * identifyMissingInformation() + prior-history already applied client-side
 * by buildPrevisitBrief()) into previsit_briefs. Does not touch triage —
 * this demo path is kept fully separate from the live production intake
 * table (see src/tests/contract/previsit_brief_separation.test.ts).
 */
serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const { visit_token, brief, consent } = await req.json();

    // DPDP phase 2: no brief is stored without a current-version consent.
    // Keep in sync with src/features/privacy/consent.ts.
    const CONSENT_NOTICE_VERSION = "dpdp-intake-2026.12.22-1";
    if (!consent || consent.granted !== true ||
        consent.noticeVersion !== CONSENT_NOTICE_VERSION ||
        !["en", "te", "hi"].includes(consent.language)) {
      return new Response(JSON.stringify({ error: "Consent is required before we prepare your brief" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    if (!visit_token || typeof visit_token !== "string") {
      return new Response(JSON.stringify({ error: "visit_token is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!brief || typeof brief !== "object") {
      return new Response(JSON.stringify({ error: "brief is required" }), {
        status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const { data: visit, error: vErr } = await supabase
      .from("patient_visits")
      .select("id, patient_id, clinic_id, status, visit_token_expires_at, visit_token_consumed_at")
      .eq("visit_token", visit_token)
      .maybeSingle();

    if (vErr || !visit) {
      return new Response(JSON.stringify({ error: "Invalid or expired intake link" }), {
        status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!evaluateVisitToken(visit).ok) {
      return new Response(JSON.stringify({ error: "This intake link has expired or has already been used. Please ask the clinic desk for a new link." }), {
        status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Emergency containment 2026-12-21: payload cap + idempotency.
    // Pilot phase 1: expiry/consumption enforced above + atomic claim below.
    // TODO: per-token/IP rate limit (needs attempt tracking).
    if (JSON.stringify(brief).length > 32768) {
      return new Response(JSON.stringify({ error: "Brief too large" }), {
        status: 413, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { data: existing } = await supabase.from("previsit_briefs")
      .select("id").eq("visit_id", visit.id).limit(1).maybeSingle();
    if (existing) {
      return new Response(JSON.stringify({ error: "A pre-visit brief has already been submitted for this visit" }), {
        status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const rawText = typeof brief.raw_text === "string" ? brief.raw_text.slice(0, 4000) : "";

    // Atomic single-use claim: only one submission can win the token.
    const claimedAt = new Date().toISOString();
    const { data: claimed } = await supabase.from("patient_visits")
      .update({ visit_token_consumed_at: claimedAt })
      .eq("id", visit.id).is("visit_token_consumed_at", null)
      .gt("visit_token_expires_at", claimedAt)
      .select("id").maybeSingle();
    if (!claimed) {
      return new Response(JSON.stringify({ error: "This intake link has expired or has already been used. Please ask the clinic desk for a new link." }), {
        status: 410, headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const releaseClaim = async () => {
      await supabase.from("patient_visits")
        .update({ visit_token_consumed_at: null })
        .eq("id", visit.id).eq("visit_token_consumed_at", claimedAt);
    };

    // DPDP phase 2: consent record is written before the brief is stored.
    const { error: cErr } = await supabase.from("consent_records").insert({
      clinic_id: visit.clinic_id,
      patient_id: visit.patient_id,
      visit_id: visit.id,
      notice_version: consent.noticeVersion,
      language: consent.language,
      purposes: ["prepare_previsit_brief", "medication_safety_check", "clinic_visit_management"],
      guardian_consent: consent.guardianConsent === true,
    });
    if (cErr) {
      await releaseClaim();
      throw new Error(`consent_records insert failed: ${cErr.message}`);
    }

    const retentionDeleteAfter = new Date(Date.now() + 90 * 86_400_000).toISOString();
    const { error: iErr } = await supabase.from("previsit_briefs").insert({
      visit_id: visit.id,
      patient_id: visit.patient_id,
      clinic_id: visit.clinic_id,
      raw_text: rawText,
      brief,
      retention_delete_after: retentionDeleteAfter,
    });

    if (iErr) {
      // Release the claim so the patient can retry after a server failure.
      await releaseClaim();
      throw new Error(`previsit_briefs insert failed: ${iErr.message}`);
    }

    supabase.from("audit_logs").insert({
      actor_id: visit.patient_id,
      clinic_id: visit.clinic_id,
      event_type: "previsit_brief_submitted",
      target_type: "patient_visit",
      target_id: visit.id,
      metadata: { source: "visit_token" },
    }).then(() => {});

    return new Response(JSON.stringify({ success: true, visit_id: visit.id }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    console.error("submit-previsit-brief error:", e);
    return new Response(JSON.stringify({ error: "Submission failed. Please retry or tell the clinic desk." }), { // containment: do not leak internal error text
      status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
