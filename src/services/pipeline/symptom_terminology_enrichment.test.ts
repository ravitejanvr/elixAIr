/**
 * A7.6 Contract Test — runClinicalPipelineV4 Stage 1 symptom enrichment wiring.
 *
 * Mocks runUnifiedClinicalPipeline (not under test here — orchestrator_bridge.test.ts
 * already proves o1ResultToV4Reasoning(null) degrades cleanly) and resolveUnmappedSymptoms
 * from the canonical barrel, to isolate Stage 1's own wiring.
 *
 * Guarantees:
 *   1. Flag on: an unmapped symptom produces an extra feature (with the
 *      mocked snomed_id) in context.symptoms — behavioral, not a text check.
 *   2. Flag off: resolveUnmappedSymptoms is never called from pipeline/index.ts.
 *   3. A SYMPTOM_EXT_* id passed in via input.symptoms is carried through via
 *      passthroughSynthesizedFeature without a second resolution attempt.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { setFeatureFlag } from "@/services/feature_flags";

vi.mock("../clinical_pipeline/orchestrator", () => ({
  runUnifiedClinicalPipeline: vi.fn().mockRejectedValue(new Error("not under test")),
}));

vi.mock("../canonical", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../canonical")>();
  return { ...actual, resolveUnmappedSymptoms: vi.fn() };
});

import { resolveUnmappedSymptoms } from "../canonical";
import { runClinicalPipelineV4 } from "./index";
import type { PipelineInput } from "./types";

const mockResolve = resolveUnmappedSymptoms as unknown as ReturnType<typeof vi.fn>;

function baseInput(overrides: Partial<PipelineInput> = {}): PipelineInput {
  return { input_type: "chat", symptoms: [], ...overrides };
}

beforeEach(() => {
  mockResolve.mockReset();
  mockResolve.mockResolvedValue([]);
});

afterEach(() => {
  setFeatureFlag("enable_symptom_terminology_binding", false);
});

describe("runClinicalPipelineV4 — Stage 1 symptom enrichment", () => {
  it("flag on: an unmapped symptom produces an extra feature with the resolved snomed_id", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);
    mockResolve.mockResolvedValue([
      {
        feature: { feature_id: "SYMPTOM_EXT_WEIRD_PHRASE", presence: true, intensity: "unknown", duration: "", snomed_id: "91251008", source: "patient" },
        raw_input: "weird unmapped phrase",
        trace: { raw_input: "weird unmapped phrase", normalized: "weird unmapped phrase", canonical_id: "SYMPTOM_EXT_WEIRD_PHRASE", mapping_source: "snomed_lookup", confidence: 0.6 },
      },
    ]);

    const result = await runClinicalPipelineV4(baseInput({ symptoms: ["weird unmapped phrase"] }));

    const resolved = result.context.symptoms.find(f => f.feature_id === "SYMPTOM_EXT_WEIRD_PHRASE");
    expect(resolved).toBeDefined();
    expect(resolved?.snomed_id).toBe("91251008");
  });

  it("flag off: resolveUnmappedSymptoms is never called", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", false);

    await runClinicalPipelineV4(baseInput({ symptoms: ["weird unmapped phrase"] }));

    expect(mockResolve).not.toHaveBeenCalled();
  });

  it("no unmapped text: resolveUnmappedSymptoms is never called even with the flag on", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);

    await runClinicalPipelineV4(baseInput({ symptoms: ["fever"] }));

    expect(mockResolve).not.toHaveBeenCalled();
  });

  it("a SYMPTOM_EXT_* id is carried through without a second resolution attempt", async () => {
    setFeatureFlag("enable_symptom_terminology_binding", true);

    const result = await runClinicalPipelineV4(
      baseInput({ symptoms: ["SYMPTOM_EXT_FOOT_TINGLING", "fever"] }),
    );

    expect(mockResolve).not.toHaveBeenCalled();
    const carried = result.context.symptoms.find(f => f.feature_id === "SYMPTOM_EXT_FOOT_TINGLING");
    expect(carried).toBeDefined();
    expect(carried?.snomed_id).toBeNull();
  });
});
