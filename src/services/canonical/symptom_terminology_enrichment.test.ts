/**
 * A7.6 Contract Test — Async Live SNOMED Resolution for Unmapped Symptoms
 *
 * Guarantees:
 *   1. Flag off (default) => zero bridge calls, [] returned.
 *   2. Flag on + live resolution succeeds => a CanonicalFeature with the
 *      resolved snomed_id and a "snomed_lookup" trace entry — the test
 *      that actually fails if the wiring is silently dropped, not a
 *      label/naming check.
 *   3. Flag on + bridge resolves null (no match) => filtered out.
 *   4. Flag on + bridge call exceeds timeoutMs => resolves [] without hanging.
 *   5. Repeated/case-varied terms are deduped into a single bridge call.
 *   6. mergeResolvedBindings is append-only and never overwrites an existing feature_id.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { setFeatureFlag } from "@/services/feature_flags";

vi.mock("@/services/terminology/bridge", () => ({
  resolveConceptId: vi.fn(),
}));

import { resolveConceptId } from "@/services/terminology/bridge";
import {
  resolveUnmappedSymptoms,
  mergeResolvedBindings,
  isSynthesizedSymptomId,
  passthroughSynthesizedFeature,
} from "./symptom_terminology_enrichment";
import type { CanonicalFeature } from "./types";

const mockResolve = resolveConceptId as unknown as ReturnType<typeof vi.fn>;

beforeEach(() => {
  mockResolve.mockReset();
});

afterEach(() => {
  setFeatureFlag("enable_symptom_terminology_binding", false);
});

describe("A7.6 — resolveUnmappedSymptoms", () => {
  it("flag off => zero bridge calls, returns []", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", false);

    const result = await resolveUnmappedSymptoms(["tingling in left foot"]);

    expect(mockResolve).not.toHaveBeenCalled();
    expect(result).toEqual([]);
  });

  it("empty input => zero bridge calls regardless of flag", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);

    const result = await resolveUnmappedSymptoms([]);

    expect(mockResolve).not.toHaveBeenCalled();
    expect(result).toEqual([]);
  });

  it("flag on + live resolution succeeds => feature.snomed_id populated, trace is snomed_lookup", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);
    mockResolve.mockResolvedValue({
      diagnosis_name: "tingling in left foot",
      canonical_id: "91251008",
      snomed_id: "91251008",
      score: 0.62,
      source: "terminology_canonicalize",
    });

    const result = await resolveUnmappedSymptoms(["tingling in left foot"]);

    expect(result).toHaveLength(1);
    expect(result[0].feature.snomed_id).toBe("91251008");
    expect(result[0].feature.presence).toBe(true);
    expect(result[0].trace.mapping_source).toBe("snomed_lookup");
    expect(result[0].trace.confidence).toBe(0.62);
    expect(result[0].raw_input).toBe("tingling in left foot");
  });

  it("flag on + bridge resolves null (no match) => filtered out", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);
    mockResolve.mockResolvedValue(null);

    const result = await resolveUnmappedSymptoms(["gibberish patient phrase"]);

    expect(result).toEqual([]);
  });

  it("flag on + bridge call exceeds timeoutMs => resolves [] without hanging", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);
    mockResolve.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ snomed_id: "999" }), 200)),
    );

    const start = Date.now();
    const result = await resolveUnmappedSymptoms(["slow symptom"], { timeoutMs: 10 });
    const elapsed = Date.now() - start;

    expect(result).toEqual([]);
    expect(elapsed).toBeLessThan(150);
  });

  it("dedupes repeated/case-varied terms into a single bridge call", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);
    mockResolve.mockResolvedValue({ snomed_id: "91251008" });

    const result = await resolveUnmappedSymptoms(["Foot Tingling", " foot tingling "]);

    expect(mockResolve).toHaveBeenCalledTimes(1);
    expect(result).toHaveLength(1);
  });

  it("synthesized feature_id is deterministic for the same raw term", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);
    mockResolve.mockResolvedValue({ snomed_id: "91251008" });

    const [first] = await resolveUnmappedSymptoms(["Foot Tingling"]);
    mockResolve.mockReset();
    mockResolve.mockResolvedValue({ snomed_id: "91251008" });
    const [second] = await resolveUnmappedSymptoms(["Foot Tingling"]);

    expect(first.feature.feature_id).toBe(second.feature.feature_id);
    expect(isSynthesizedSymptomId(first.feature.feature_id)).toBe(true);
  });
});

describe("A7.6 — mergeResolvedBindings", () => {
  it("appends resolved features not already present", () => {
    const base: CanonicalFeature[] = [
      { feature_id: "FEVER", presence: true, intensity: "unknown", duration: "", snomed_id: "386661006", source: "patient" },
    ];
    const extra = {
      feature: { feature_id: "SYMPTOM_EXT_FOOT_TINGLING", presence: true, intensity: "unknown" as const, duration: "", snomed_id: "91251008", source: "patient" as const },
      raw_input: "foot tingling",
      trace: { raw_input: "foot tingling", normalized: "foot tingling", canonical_id: "SYMPTOM_EXT_FOOT_TINGLING", mapping_source: "snomed_lookup" as const, confidence: 0.6 },
    };

    const merged = mergeResolvedBindings(base, [extra]);

    expect(merged).toHaveLength(2);
    expect(merged[1].feature_id).toBe("SYMPTOM_EXT_FOOT_TINGLING");
  });

  it("never overwrites an existing feature_id", () => {
    const base: CanonicalFeature[] = [
      { feature_id: "SYMPTOM_EXT_FOOT_TINGLING", presence: true, intensity: "moderate", duration: "2 days", snomed_id: null, source: "patient" },
    ];
    const extra = {
      feature: { feature_id: "SYMPTOM_EXT_FOOT_TINGLING", presence: true, intensity: "unknown" as const, duration: "", snomed_id: "91251008", source: "patient" as const },
      raw_input: "foot tingling",
      trace: { raw_input: "foot tingling", normalized: "foot tingling", canonical_id: "SYMPTOM_EXT_FOOT_TINGLING", mapping_source: "snomed_lookup" as const, confidence: 0.6 },
    };

    const merged = mergeResolvedBindings(base, [extra]);

    expect(merged).toHaveLength(1);
    expect(merged[0].intensity).toBe("moderate");
    expect(merged[0].snomed_id).toBeNull();
  });

  it("no-op on empty resolved list", () => {
    const base: CanonicalFeature[] = [
      { feature_id: "FEVER", presence: true, intensity: "unknown", duration: "", snomed_id: "386661006", source: "patient" },
    ];

    expect(mergeResolvedBindings(base, [])).toBe(base);
  });
});

describe("A7.6 — isSynthesizedSymptomId / passthroughSynthesizedFeature", () => {
  it("recognizes synthesized ids and rejects static CANONICAL_MAP ids", () => {
    expect(isSynthesizedSymptomId("SYMPTOM_EXT_FOOT_TINGLING")).toBe(true);
    expect(isSynthesizedSymptomId("FEVER")).toBe(false);
  });

  it("passthroughSynthesizedFeature builds a null-snomed placeholder feature", () => {
    const feature = passthroughSynthesizedFeature("SYMPTOM_EXT_FOOT_TINGLING");
    expect(feature).toEqual({
      feature_id: "SYMPTOM_EXT_FOOT_TINGLING",
      presence: true,
      intensity: "unknown",
      duration: "",
      snomed_id: null,
      source: "patient",
    });
  });
});
