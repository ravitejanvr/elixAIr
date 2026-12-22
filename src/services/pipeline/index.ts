/**
 * Clinical Pipeline — the single entrypoint (Phase 1 guideline integration).
 *
 * `runClinicalPipeline(context)` is the ONLY entry point for clinical
 * reasoning: cockpit pages, the Pre-Visit Brief (brief mode), conversation
 * and benchmarks all route through here. The wave orchestrator
 * (`clinical_pipeline/orchestrator`) is an internal reasoning stage, not a
 * public entrypoint; the legacy benchmark adapter is renamed
 * `runLegacyBenchmarkPipeline` and also delegates here.
 *
 * Flow:
 * Input → Canonical → Context (duration/severity/missing fields) →
 * Questions → Orchestrator reasoning (full mode only) → Cognitive →
 * Confidence → Completeness → Safety (shared must-not-miss evaluator) →
 * Authority → SSAL (freeze) → Explainability → Output
 * (status COMPLETE | INCOMPLETE + missing_fields)
 *
 * NO parallel pipelines. NO post-SSAL mutation.
 */

import type {
  PipelineInput,
  PipelineOutput,
  ClinicalContext,
  DDXCandidate,
  ExplainabilityOutput,
  MissingField,
  RunClinicalPipelineOptions,
} from "./types";

import {
  canonicalize,
  detectLanguage,
  resolveUnmappedSymptoms,
  mergeResolvedBindings,
  isSynthesizedSymptomId,
  passthroughSynthesizedFeature,
} from "../canonical";
import { isSymptomTerminologyBindingEnabled } from "../feature_flags";
import { generateQuestions } from "../question_engine";
import { analyzeCognitive } from "../cognitive/v4_cognitive";
import { analyzeCompleteness } from "../completeness";
import { computeConfidence } from "../confidence";
import { analyzeSafety } from "../safety";
import { resolveAuthority, freezeToSSAL } from "../authority";
import { runUnifiedClinicalPipeline } from "../clinical_pipeline/orchestrator";
import { v4InputToO1Input, o1ResultToV4Reasoning } from "./orchestrator_bridge";

/**
 * Run the complete clinical pipeline.
 *
 * This is the ONLY entry point. No alternatives.
 * Brief mode (`options.mode === "brief"`) runs the deterministic stages
 * only — no orchestrator reasoning, no LLM SOAP — for the Pre-Visit Brief.
 */
export async function runClinicalPipeline(
  input: PipelineInput,
  options: RunClinicalPipelineOptions = {},
): Promise<PipelineOutput> {
  const startTime = performance.now();

  // ══════════════════════════════════════════════
  // STAGE 1: CANONICALIZATION
  // ══════════════════════════════════════════════
  const rawSymptoms = [...(input.symptoms || [])];
  if (input.raw_text) {
    // Extract symptoms from raw text and add to list
    const words = input.raw_text.split(/[,;.]+/).map(s => s.trim()).filter(Boolean);
    rawSymptoms.push(...words);
  }

  // A7.6: carry forward any already-synthesized symptom ids from a prior
  // turn's async SNOMED resolution (toPipelineInput() round-trips them back
  // in as plain feature_id strings) instead of re-querying SNOMED on a
  // mangled slug every turn.
  const synthesizedCarryOver = rawSymptoms.filter(isSynthesizedSymptomId);
  const freshRaw = rawSymptoms.filter(s => !isSynthesizedSymptomId(s));
  rawSymptoms.length = 0;
  rawSymptoms.push(...freshRaw); // keep in sync — also read by the safety layer below

  const canonResult = canonicalize(freshRaw, "patient");
  canonResult.features.push(...synthesizedCarryOver.map(id => passthroughSynthesizedFeature(id)));

  if (isSymptomTerminologyBindingEnabled() && canonResult.unmapped.length > 0) {
    const resolved = await resolveUnmappedSymptoms(canonResult.unmapped, { timeoutMs: 1800 });
    canonResult.features = mergeResolvedBindings(canonResult.features, resolved);
  }

  // ══════════════════════════════════════════════
  // STAGE 2: CONTEXT BUILDER (SSOT)
  // ══════════════════════════════════════════════
  const chiefComplaint = canonResult.features[0] || null;

  const associated = input.associated_symptoms?.length
    ? canonicalize(input.associated_symptoms, "patient").features
    : [];
  const context: ClinicalContext = {
    chief_complaint: chiefComplaint,
    symptoms: canonResult.features,
    associated_symptoms: associated,
    duration: input.symptom_duration || "",
    severity: input.severity != null && input.severity !== ""
      ? String(input.severity)
      : "unknown",
    vitals: input.vitals || null,
    medications: input.current_medications || [],
    allergies: input.allergies || [],
    medical_history: input.medical_history || [],
    family_history: input.family_history || [],
    lab_results: input.lab_results || [],
    patient_age: input.patient_age ?? null,
    patient_sex: input.patient_sex ?? null,
    risk_flags: [],
    missing_fields: [],
    context_confidence: 0,
    language_detected: canonResult.language_detected,
    canonicalization: canonResult,
  };

  // ══════════════════════════════════════════════
  // STAGE 3: QUESTION ENGINE
  // ══════════════════════════════════════════════
  const questions = generateQuestions({
    features: canonResult.features,
    patient_age: input.patient_age ?? null,
    patient_sex: input.patient_sex ?? null,
    vitals: input.vitals || null,
    allergies: input.allergies || [],
    medications: input.current_medications || [],
    chief_complaint: chiefComplaint,
  });

  // Missing fields: question-engine critical gaps + visit-level slots the
  // context carries (duration/severity). Drives COMPLETE/INCOMPLETE.
  const missingFields: MissingField[] = questions.missing_critical_fields.map(field => ({
    field,
    reason: "Required for minimum clinical context",
    priority: "high" as const,
    suggested_questions: questions.questions
      .filter(q => q.priority === "critical")
      .map(q => q.text),
  }));
  if (!context.duration) {
    missingFields.push({ field: "duration", reason: "Symptom duration not recorded", priority: "medium" });
  }
  if (context.severity === "unknown") {
    missingFields.push({ field: "severity", reason: "Symptom severity not recorded", priority: "medium" });
  }
  context.missing_fields = missingFields;

  // ══════════════════════════════════════════════
  // STAGE 4 + 5: DDX + V3 REASONING
  // ══════════════════════════════════════════════
  // Architecture Freeze v1.0 — Rule 2: reasoning executes ONLY through
  // runUnifiedClinicalPipeline (O1). This path maps in/out; it never reasons.
  let o1Result: Awaited<ReturnType<typeof runUnifiedClinicalPipeline>> | null = null;
  if (options.mode !== "brief") {
    try {
      o1Result = await runUnifiedClinicalPipeline(v4InputToO1Input(input), options.onProgress);
    } catch (e) {
      console.error("[ClinicalPipeline] Unified orchestrator failed:", e);
    }
  }
  const bridged = o1ResultToV4Reasoning(o1Result);
  const ddxCandidates: DDXCandidate[] = bridged.ddxCandidates;
  const v3Diagnoses = bridged.v3Diagnoses;

  // ══════════════════════════════════════════════
  // STAGE 6: COGNITIVE LAYER
  // ══════════════════════════════════════════════
  const cognitive = analyzeCognitive({
    features: canonResult.features,
    ddxCandidates,
  });

  // ══════════════════════════════════════════════
  // STAGE 7: CONFIDENCE ENGINE
  // ══════════════════════════════════════════════
  const confidence = computeConfidence({
    features: canonResult.features,
    vitals: input.vitals || null,
    labResults: input.lab_results || [],
    patientAge: input.patient_age ?? null,
    patientSex: input.patient_sex ?? null,
    medications: input.current_medications || [],
    allergies: input.allergies || [],
    ddxSpread: v3Diagnoses.map(d => d.probability),
  });

  // ══════════════════════════════════════════════
  // STAGE 8: COMPLETENESS LAYER
  // ══════════════════════════════════════════════
  const completeness = analyzeCompleteness({
    features: canonResult.features,
    ddxCandidates,
    cognitiveSignals: cognitive,
    confidence,
  });

  context.context_confidence = confidence.overall_confidence;

  // ══════════════════════════════════════════════
  // STAGE 9: SAFETY LAYER — the one safety system (shared must-not-miss
  // evaluator). Completeness no longer detects red flags itself; its
  // `red_flags` field is projected from here for shape compatibility.
  // ══════════════════════════════════════════════
  const safety = analyzeSafety({
    features: [...canonResult.features, ...associated],
    vitals: input.vitals || null,
    patientAge: input.patient_age ?? null,
    rawSymptoms: [...rawSymptoms, ...(input.associated_symptoms || [])],
    medicalHistory: [...(input.medical_history || []), ...(input.risk_factors || [])],
    symptom_duration: input.symptom_duration ?? null,
  });
  completeness.red_flags = safety.safety_alerts
    .filter(a => a.severity === "critical")
    .map(a => ({
      flag_id: a.alert_id,
      condition: a.condition,
      severity: "critical" as const,
      action: a.action,
      trigger_features: a.trigger_features,
    }));
  context.risk_flags = completeness.red_flags;

  // ══════════════════════════════════════════════
  // STAGE 10: AUTHORITY LAYER
  // ══════════════════════════════════════════════
  const authority = resolveAuthority({
    v3Diagnoses,
    safety,
    confidence,
    cognitive,
    completeness,
  });

  // ══════════════════════════════════════════════
  // STAGE 11: SSAL (FREEZE — NO MUTATION AFTER)
  // ══════════════════════════════════════════════
  const ssal = freezeToSSAL(authority);

  // ══════════════════════════════════════════════
  // STAGE 12: EXPLAINABILITY (read-only from SSAL)
  // ══════════════════════════════════════════════
  const explainability: ExplainabilityOutput = {
    explanations: ssal.diagnoses.map(dx => ({
      diagnosis: dx.diagnosis_name,
      why: `Ranked #${dx.rank} with probability ${(dx.final_probability * 100).toFixed(1)}%`,
      why_not_others: [],
      contributing_features: canonResult.features.map(f => ({
        feature_id: f.feature_id,
        label: f.feature_id,
        direction: "supporting" as const,
        weight: 0.5,
      })),
      missing_expected_features: cognitive.evidence_gaps
        .filter(g => g.diagnosis === dx.diagnosis_name)
        .map(g => g.missing_feature),
      confidence_rationale: dx.confidence_adjusted
        ? "Low confidence — insufficient evidence"
        : "Adequate evidence for ranking",
    })),
  };

  const executionMs = Math.round(performance.now() - startTime);

  return {
    status: questions.minimum_context_met ? "COMPLETE" : "INCOMPLETE",
    missing_fields: missingFields,
    orchestrator: o1Result,
    ssal,
    context,
    questions,
    completeness,
    confidence,
    safety,
    explainability,
    cognitive,
    execution_ms: executionMs,
    pipeline_version: "v4",
  };
}

/** @deprecated Use `runClinicalPipeline` — the single entrypoint. */
export const runClinicalPipelineV4 = runClinicalPipeline;
