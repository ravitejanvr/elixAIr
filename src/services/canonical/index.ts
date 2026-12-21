/**
 * Canonical Service — V4 Public API
 *
 * Single entry point for all canonicalization.
 * No other module should define synonym maps.
 */

export type {
  CanonicalFeature,
  CanonicalizationResult,
  CanonicalizationTrace,
  CanonicalEntry,
  SupportedLanguage,
  FeatureCategory,
} from "./types";

export {
  canonicalize,
  resolveCanonicalId,
  getCanonicalEntry,
  getAllCanonicalIds,
  getSynonymCount,
  detectLanguage,
} from "./normalizer";

export {
  resolveUnmappedSymptoms,
  mergeResolvedBindings,
  isSynthesizedSymptomId,
  passthroughSynthesizedFeature,
} from "./symptom_terminology_enrichment";
export type { ResolvedSymptomBinding } from "./symptom_terminology_enrichment";
export {
  scanCanonical, fuzzyResolveCanonical, fuzzyPhraseConfidence,
  unmappedSegments, normalizeText, foldTransliteration, similarity,
  isNegatedSpan, type FuzzyMatch,
} from "./fuzzy";
