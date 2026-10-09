/**
 * End-to-end regression test (ROADMAP item 23, follow-up to item 30):
 * runClinicalPipelineV4() must actually suppress neurological_deficit for a
 * chronic presentation when PipelineInput.symptom_duration is set — proving
 * the whole chain (toPipelineInput() -> PipelineInput.symptom_duration ->
 * pipeline/index.ts's analyzeSafety() call -> the shared evaluator's
 * existing chronic-acuity gate) actually works together, not just each
 * link in isolation. A unit test on any single link wouldn't catch a break
 * in how they're wired together — which is exactly the bug this item fixed
 * (each link already worked; toPipelineInput() just dropped the value
 * passing between them).
 *
 * Mocks runUnifiedClinicalPipeline the same way
 * symptom_terminology_enrichment.test.ts does, to isolate Stage 1/Stage 9
 * wiring from O1 reasoning (not under test here).
 */
import { describe, it, expect, vi } from "vitest";

vi.mock("../clinical_pipeline/orchestrator", () => ({
  runUnifiedClinicalPipeline: vi.fn().mockRejectedValue(new Error("not under test")),
}));

import { runClinicalPipelineV4 } from "./index";
import type { PipelineInput } from "./types";

function baseInput(overrides: Partial<PipelineInput> = {}): PipelineInput {
  return { input_type: "chat", symptoms: [], ...overrides };
}

describe("runClinicalPipelineV4 — symptom_duration reaches the safety layer", () => {
  it("suppresses neurological_deficit for a chronic presentation when symptom_duration is set", async () => {
    const result = await runClinicalPipelineV4(baseInput({
      symptoms: ["leg pain on walking", "weakness on prolonged walking"],
      symptom_duration: "6 months progressive",
    }));
    expect(result.safety.safety_alerts.map(a => a.alert_id)).not.toContain("neurological_deficit");
  });

  it("still escalates neurological_deficit when symptom_duration is absent (safe default)", async () => {
    const result = await runClinicalPipelineV4(baseInput({
      symptoms: ["sudden arm weakness"],
    }));
    expect(result.safety.safety_alerts.map(a => a.alert_id)).toContain("neurological_deficit");
  });
});
