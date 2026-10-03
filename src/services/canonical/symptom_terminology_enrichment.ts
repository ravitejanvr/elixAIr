/**
 * A7.6 — Async Live SNOMED Resolution for Unmapped Symptom Text
 *
 * `canonicalize()` (normalizer.ts) is a synchronous, per-turn hot path that
 * matches free text against the static CANONICAL_MAP/SYNONYM_INDEX. Text
 * that doesn't match is pushed into `unmapped[]` and silently never becomes
 * a CanonicalFeature — this module gives it a second, async chance via the
 * live terminology platform, without ever blocking canonicalize() itself.
 *
 * Reuses `terminology/bridge.ts`'s resolveConceptId() exactly as-is (it is
 * generic, not diagnosis-specific). Flag-gated by
 * `enable_symptom_terminology_binding` (default off). Off/empty input =>
 * [], zero calls into bridge.ts.
 */

import { resolveConceptId } from "@/services/terminology/bridge";
import { isSymptomTerminologyBindingEnabled } from "@/services/feature_flags";
import type { CanonicalFeature, CanonicalizationTrace } from "./types";

export const SYNTHETIC_SYMPTOM_PREFIX = "SYMPTOM_EXT_";
const DEFAULT_TIMEOUT_MS = 1800;

export interface ResolvedSymptomBinding {
  feature: CanonicalFeature;
  raw_input: string;
  trace: CanonicalizationTrace;
}

export function isSynthesizedSymptomId(id: string): boolean {
  return id.startsWith(SYNTHETIC_SYMPTOM_PREFIX);
}

function synthesizeFeatureId(rawTerm: string): string {
  const slug = rawTerm
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${SYNTHETIC_SYMPTOM_PREFIX}${slug || "UNKNOWN"}`;
}

/** Additive passthrough: carries an already-synthesized id through a fresh
 *  canonicalize() pass (e.g. in pipeline/index.ts Stage 1) without
 *  re-querying the terminology service on a mangled slug. */
export function passthroughSynthesizedFeature(
  feature_id: string,
  source: CanonicalFeature["source"] = "patient",
): CanonicalFeature {
  return { feature_id, presence: true, intensity: "unknown", duration: "", snomed_id: null, source };
}

/**
 * Small local timeout helper — deliberately NOT imported from
 * orchestrator.ts's withTimeout, to keep `canonical/` a dependency-light
 * leaf (orchestrator.ts sits at the top of the pipeline's import graph).
 */
function withLocalTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer)) as Promise<T | null>;
}

/**
 * Resolve previously-unmapped free text against the live terminology
 * platform, in parallel, each call timeout-bounded. Never throws. Flag off
 * or empty input => [] immediately, zero bridge.ts calls.
 */
export async function resolveUnmappedSymptoms(
  unmapped: string[],
  opts: { source?: CanonicalFeature["source"]; timeoutMs?: number } = {},
): Promise<ResolvedSymptomBinding[]> {
  if (!isSymptomTerminologyBindingEnabled() || unmapped.length === 0) return [];

  // Dedupe case/whitespace-insensitively (matches canonicalize()'s own
  // normalization and bridge.ts's memo key) while keeping one representative
  // original-cased string per key — concurrent Promise.all calls would
  // otherwise race past bridge.ts's memo and double-call the live RPC for
  // simple casing variants of the same term within one resolution batch.
  const byKey = new Map<string, string>();
  for (const t of unmapped) {
    const trimmed = t.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (!byKey.has(key)) byKey.set(key, trimmed);
  }
  const terms = [...byKey.values()];
  if (terms.length === 0) return [];

  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const source = opts.source ?? "patient";

  const results = await Promise.all(
    terms.map(async (raw): Promise<ResolvedSymptomBinding | null> => {
      const binding = await withLocalTimeout(resolveConceptId(raw), timeoutMs).catch(() => null);
      if (!binding?.snomed_id) return null;
      const feature_id = synthesizeFeatureId(raw);
      const feature: CanonicalFeature = {
        feature_id,
        presence: true,
        intensity: "unknown",
        duration: "",
        snomed_id: binding.snomed_id,
        source,
      };
      const trace: CanonicalizationTrace = {
        raw_input: raw,
        normalized: raw.toLowerCase().trim(),
        canonical_id: feature_id,
        mapping_source: "snomed_lookup",
        confidence: binding.score ?? 0.5,
      };
      return { feature, raw_input: raw, trace };
    }),
  );

  return results.filter((r): r is ResolvedSymptomBinding => r !== null);
}

/** Pure, append-only merge: never replaces an existing feature_id. */
export function mergeResolvedBindings(
  base: CanonicalFeature[],
  resolved: ResolvedSymptomBinding[],
): CanonicalFeature[] {
  const seen = new Set(base.map((f) => f.feature_id));
  const extra = resolved.map((r) => r.feature).filter((f) => !seen.has(f.feature_id));
  return extra.length ? [...base, ...extra] : base;
}
