/**
 * A7.5 Contract Test — Live SNOMED Enrichment
 *
 * Guarantees:
 *   1. Flag off (default) => zero bridge calls, snomed_id: null passthrough.
 *   2. Flag on + live resolution succeeds => snomed_id populated from the
 *      resolved binding — the test that actually fails if the wiring is
 *      silently dropped, not a label/naming check.
 *   3. Flag on + bridge resolves null => graceful passthrough, no throw.
 *   4. Flag on + bridge exceeds timeoutMs => resolves null without hanging.
 *   5. Repeated diagnosis names are deduped into a single bridge call.
 *   6. Input is never mutated.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { setFeatureFlag } from "@/services/feature_flags";

vi.mock("@/services/terminology/bridge", () => ({
  resolveConceptId: vi.fn(),
}));

import { resolveConceptId } from "@/services/terminology/bridge";
import { resolveSnomedIds } from "./terminology_enrichment";

const mockResolve = resolveConceptId as unknown as ReturnType<typeof vi.fn>;

function diag(name: string, extra: Record<string, unknown> = {}) {
  return { diagnosis_name: name, diagnosis_id: `id-${name}`, ...extra };
}

beforeEach(() => {
  mockResolve.mockReset();
});

afterEach(() => {
  setFeatureFlag("enable_ddx_terminology_binding", false);
});

describe("A7.5 — resolveSnomedIds", () => {
  it("flag off => zero bridge calls, snomed_id null passthrough", async () => {
    setFeatureFlag("enable_ddx_terminology_binding", false);
    const diagnoses = [diag("Pneumonia"), diag("Diabetes mellitus")];

    const result = await resolveSnomedIds(diagnoses);

    expect(mockResolve).not.toHaveBeenCalled();
    expect(result).toEqual([
      { ...diagnoses[0], snomed_id: null },
      { ...diagnoses[1], snomed_id: null },
    ]);
  });

  it("flag on + live resolution succeeds => snomed_id populated from the resolved binding", async () => {
    setFeatureFlag("enable_ddx_terminology_binding", true);
    mockResolve.mockResolvedValue({
      diagnosis_name: "pneumonia",
      canonical_id: "233604007",
      snomed_id: "233604007",
      score: 0.9,
      source: "terminology_canonicalize",
    });
    const diagnoses = [diag("Pneumonia")];

    const result = await resolveSnomedIds(diagnoses);

    expect(result[0].snomed_id).toBe("233604007");
    expect(result[0].diagnosis_name).toBe("Pneumonia");
  });

  it("flag on + bridge resolves null => graceful passthrough, no throw", async () => {
    setFeatureFlag("enable_ddx_terminology_binding", true);
    mockResolve.mockResolvedValue(null);
    const diagnoses = [diag("Some Rare Thing")];

    const result = await resolveSnomedIds(diagnoses);

    expect(result[0].snomed_id).toBeNull();
    expect(result[0].diagnosis_name).toBe("Some Rare Thing");
  });

  it("flag on + bridge call exceeds timeoutMs => resolves null without hanging", async () => {
    setFeatureFlag("enable_ddx_terminology_binding", true);
    mockResolve.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve({ snomed_id: "999" }), 200)),
    );
    const diagnoses = [diag("Slow Diagnosis")];

    const start = Date.now();
    const result = await resolveSnomedIds(diagnoses, 10);
    const elapsed = Date.now() - start;

    expect(result[0].snomed_id).toBeNull();
    expect(elapsed).toBeLessThan(150);
  });

  it("dedupes repeated diagnosis names into a single bridge call", async () => {
    setFeatureFlag("enable_ddx_terminology_binding", true);
    mockResolve.mockResolvedValue({ snomed_id: "233604007" });
    const diagnoses = [
      diag("Pneumonia", { diagnosis_id: "a" }),
      diag("Pneumonia", { diagnosis_id: "b" }),
    ];

    const result = await resolveSnomedIds(diagnoses);

    expect(mockResolve).toHaveBeenCalledTimes(1);
    expect(result[0].snomed_id).toBe("233604007");
    expect(result[1].snomed_id).toBe("233604007");
  });

  it("never mutates the input array", async () => {
    setFeatureFlag("enable_ddx_terminology_binding", true);
    mockResolve.mockResolvedValue({ snomed_id: "233604007" });
    const diagnoses = Object.freeze([Object.freeze(diag("Pneumonia"))]);

    await expect(resolveSnomedIds(diagnoses as any)).resolves.toBeDefined();
    expect((diagnoses[0] as any).snomed_id).toBeUndefined();
  });
});
