/**
 * Completeness Layer — V4
 *
 * Ensures no critical omissions in the diagnostic process.
 * Uses cognitive signals + clinical rules.
 *
 * SAFETY CRITICAL — operates post-DDX, pre-Authority.
 */

import type {
  CompletenessOutput,
  RedFlag,
  CognitiveSignals,
  ConfidenceOutput,
  DDXCandidate,
} from "../pipeline/types";
import type { CanonicalFeature } from "../canonical/types";

// Red-flag detection deliberately does NOT live here any more (Phase 1
// guideline integration): the shared must-not-miss evaluator
// (supabase/functions/_shared/must_not_miss.ts, via services/safety) is the
// one safety system. Completeness only reports gaps; the pipeline fills
// `red_flags` from the safety stage for shape compatibility.

/**
 * Run completeness analysis.
 */
export function analyzeCompleteness(params: {
  features: CanonicalFeature[];
  ddxCandidates: DDXCandidate[];
  cognitiveSignals: CognitiveSignals;
  confidence: ConfidenceOutput;
}): CompletenessOutput {
  const featureIds = new Set(params.features.map(f => f.feature_id));

  // 1. Red flags: owned by the safety stage (see header note).
  const redFlags: RedFlag[] = [];

  // 2. Identify missing tests from evidence gaps
  const missingTests: string[] = params.cognitiveSignals.evidence_gaps
    .filter(g => g.importance === "critical" || g.importance === "high")
    .map(g => g.suggested_action);

  // 3. Identify required questions from cognitive gaps
  const requiredQuestions: string[] = params.cognitiveSignals.evidence_gaps
    .filter(g => g.importance === "critical")
    .map(g => `Missing ${g.missing_feature} for ${g.diagnosis}`);

  // 4. Compute completeness score
  const totalExpected = params.ddxCandidates.length * 3; // avg features per dx
  const totalPresent = featureIds.size;
  const completenessScore = Math.min(totalPresent / Math.max(totalExpected, 1), 1.0);

  return {
    missing_tests: [...new Set(missingTests)],
    required_questions: requiredQuestions,
    red_flags: redFlags,
    completeness_score: Math.round(completenessScore * 100) / 100,
  };
}
