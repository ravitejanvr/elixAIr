/**
 * A7.5 — Live SNOMED Enrichment for DDX-Catalog Diagnosis Names
 *
 * Additively resolves `snomed_id` onto already-named diagnoses (set by
 * `enrichBayesianWithNames`) via the dormant terminology bridge
 * (`resolveConceptId`). Strictly additive: never alters `diagnosis_name`,
 * never throws into the caller, never blocks beyond `timeoutMs`. Resolves
 * all distinct names in PARALLEL (not `resolveMany`'s serial offline
 * pattern) so the live reasoning pipeline is never serially blocked.
 *
 * Flag-gated by `enable_ddx_terminology_binding` (default off). Off =>
 * identity passthrough, `snomed_id: null`, zero bridge/RPC calls —
 * byte-identical to pre-A7.5 behaviour.
 */

import { resolveConceptId } from "@/services/terminology/bridge";
import { isDdxTerminologyBindingEnabled } from "@/services/feature_flags";

const DEFAULT_TIMEOUT_MS = 1200;

/**
 * Small local timeout helper. Deliberately NOT imported from
 * orchestrator.ts's `withTimeout` — this module is imported BY
 * orchestrator.ts, and importing back from it would create a cycle.
 * `withTimeout` is not reused anywhere else in the codebase today either,
 * so there's no existing shared extraction point to pull from instead.
 */
function withLocalTimeout<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer)) as Promise<T | null>;
}

export async function resolveSnomedIds<T extends { diagnosis_name?: string }>(
  diagnoses: readonly T[],
  timeoutMs: number = DEFAULT_TIMEOUT_MS,
): Promise<Array<T & { snomed_id: string | null }>> {
  if (!isDdxTerminologyBindingEnabled() || diagnoses.length === 0) {
    return diagnoses.map((d) => ({ ...d, snomed_id: null }));
  }

  const uniqueNames = [...new Set(
    diagnoses.map((d) => d.diagnosis_name).filter((n): n is string => !!n),
  )];

  const resolutions = await Promise.all(
    uniqueNames.map(async (name) => {
      const binding = await withLocalTimeout(resolveConceptId(name), timeoutMs).catch(() => null);
      return [name, binding] as const;
    }),
  );
  const byName = new Map(resolutions);

  return diagnoses.map((d) => ({
    ...d,
    snomed_id: (d.diagnosis_name && byName.get(d.diagnosis_name)?.snomed_id) ?? null,
  }));
}
