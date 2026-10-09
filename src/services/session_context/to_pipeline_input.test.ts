/**
 * Regression test (ROADMAP item 23, follow-up to item 30): toPipelineInput()
 * must carry a tracked feature's duration through to PipelineInput.symptom_duration
 * — this is the serialization step that was silently dropping it, which made
 * V4's safety-duration wiring (item 30) inert end-to-end despite real
 * duration data already existing in SessionContextManager.
 */
import { describe, expect, it } from "vitest";
import { SessionContextManager } from "./index";
import type { CanonicalFeature } from "../canonical/types";

function feature(overrides: Partial<CanonicalFeature> = {}): CanonicalFeature {
  return {
    feature_id: "WEAKNESS",
    presence: true,
    intensity: "moderate",
    duration: "",
    snomed_id: null,
    source: "patient",
    ...overrides,
  };
}

describe("SessionContextManager.toPipelineInput", () => {
  it("carries a tracked feature's duration through as symptom_duration", () => {
    const session = new SessionContextManager();
    session.updateFromCanonicalFeatures([feature({ duration: "6 months progressive" })], "patient_text");
    expect(session.toPipelineInput().symptom_duration).toBe("6 months progressive");
  });

  it("is null when no tracked feature has a duration", () => {
    const session = new SessionContextManager();
    session.updateFromCanonicalFeatures([feature({ duration: "" })], "patient_text");
    expect(session.toPipelineInput().symptom_duration).toBeNull();
  });

  it("picks the first non-empty duration among several tracked features", () => {
    const session = new SessionContextManager();
    session.updateFromCanonicalFeatures(
      [feature({ feature_id: "HEADACHE", duration: "" }), feature({ feature_id: "WEAKNESS", duration: "2 days" })],
      "patient_text",
    );
    expect(session.toPipelineInput().symptom_duration).toBe("2 days");
  });
});
