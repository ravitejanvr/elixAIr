/**
 * Pre-Visit Brief (ROADMAP item 11) — types shared by the patient-facing
 * intake page and the doctor-facing brief view.
 */
import type { ExtractedField } from "../../../supabase/functions/_shared/previsit_extraction.ts";
import type { CanonicalFeature } from "../canonical/types";
import type { MissingField } from "../context_engine/context_completion";
import type { PatientHistorySummary } from "../patient_history/types";

export interface PrevisitBrief {
  visit_id: string;
  patient_id: string;
  raw_text: string;
  /** Provenance-verified fields from the LLM extraction step — see previsit_extraction.ts. */
  extracted_fields: ExtractedField[];
  /** Fields the model claimed but whose source_quote didn't verify — kept for visibility, not shown as facts. */
  dropped_fields: string[];
  canonical_features: CanonicalFeature[];
  missing_fields: MissingField[];
  prior_history: PatientHistorySummary | null;
  created_at: string;
}
