/**
 * Pre-Visit Brief — client-side assembly (ROADMAP item 11).
 *
 * Deliberately client-side, not ported into the extraction edge function:
 * `canonicalize()` is Deno-portable, but `identifyMissingInformation()`
 * lives in a file (`context_completion.ts`) whose only Supabase import
 * belongs to an unrelated function in that same file
 * (`getAICompletionSuggestions`) — splitting that file is out of scope for a
 * narrow demo. `getPatientHistorySummary()` is unambiguously browser-only
 * (a live Supabase query). Doing all three assembly steps here, in one
 * place, avoids that refactor without losing any of the three.
 */
import type { ExtractedField } from "../../../supabase/functions/_shared/previsit_extraction.ts";
import { canonicalize } from "../canonical";
import { identifyMissingInformation } from "../context_engine/context_completion";
import { getPatientHistorySummary } from "../patient_history/client";
import type { PrevisitBrief } from "./types";

function fieldValue(fields: ExtractedField[], fieldName: string): string {
  return fields.find(f => f.field_name === fieldName)?.value ?? "";
}

function symptomValues(fields: ExtractedField[]): string[] {
  return fields.filter(f => f.field_name.startsWith("symptoms[")).map(f => f.value);
}

export interface BuildPrevisitBriefInput {
  visit_id: string;
  patient_id: string;
  raw_text: string;
  extracted_fields: ExtractedField[];
  dropped_fields: string[];
}

export async function buildPrevisitBrief(input: BuildPrevisitBriefInput): Promise<PrevisitBrief> {
  const chiefComplaint = fieldValue(input.extracted_fields, "chief_complaint");
  const symptoms = symptomValues(input.extracted_fields);

  const rawInputs = [chiefComplaint, ...symptoms].filter(s => s.trim().length > 0);
  const canonicalResult = rawInputs.length > 0
    ? canonicalize(rawInputs, "patient")
    : { features: [], unmapped: [], language_detected: "en" as const, trace: [] };

  // Age/sex aren't collected by this patient-facing flow (validate-intake
  // returns no demographics), so these two always surface as missing here
  // — a known, accepted narrow-demo limitation, not a bug: the clinic has
  // them on file from registration, this just doesn't re-ask for them.
  const missingFields = identifyMissingInformation({
    chief_complaint: chiefComplaint,
    symptoms,
    vitals: null,
    allergies: [],
    medications: [],
    patient_age: null,
    patient_sex: null,
  });

  const priorHistory = await getPatientHistorySummary(input.patient_id);

  return {
    visit_id: input.visit_id,
    patient_id: input.patient_id,
    raw_text: input.raw_text,
    extracted_fields: input.extracted_fields,
    dropped_fields: input.dropped_fields,
    canonical_features: canonicalResult.features,
    missing_fields: missingFields,
    prior_history: priorHistory,
    created_at: new Date().toISOString(),
  };
}
