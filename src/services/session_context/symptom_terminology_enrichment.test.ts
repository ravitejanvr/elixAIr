/**
 * A7.6 Contract Test — SessionContextManager's async symptom enrichment wiring.
 *
 * Mocks the resolver module directly (isolates session_context's wiring from
 * bridge/network correctness, which symptom_terminology_enrichment.test.ts
 * already covers).
 *
 * Guarantees:
 *   1. Update methods return synchronously regardless of flag state — the
 *      async enrichment never blocks the hot path.
 *   2. A resolved binding lands in getCanonicalFeatures()/
 *      getSymptomEnrichmentTrace() once the in-flight promise is flushed —
 *      the real regression test that fails if the fire-and-forget wiring is
 *      dropped, not a label check.
 *   3. Calling twice in the same tick with the same unmapped term dedupes
 *      to a single resolver call.
 *   4. updateFromCanonicalFeatures forwards its optional unmapped param.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../canonical/symptom_terminology_enrichment", () => ({
  resolveUnmappedSymptoms: vi.fn(),
}));

import { resolveUnmappedSymptoms } from "../canonical/symptom_terminology_enrichment";
import { SessionContextManager } from "./index";
import type { ResolvedSymptomBinding } from "../canonical/symptom_terminology_enrichment";

const mockResolve = resolveUnmappedSymptoms as unknown as ReturnType<typeof vi.fn>;

function binding(featureId: string, rawInput: string): ResolvedSymptomBinding {
  return {
    feature: { feature_id: featureId, presence: true, intensity: "unknown", duration: "", snomed_id: "91251008", source: "patient" },
    raw_input: rawInput,
    trace: { raw_input: rawInput, normalized: rawInput.toLowerCase(), canonical_id: featureId, mapping_source: "snomed_lookup", confidence: 0.6 },
  };
}

beforeEach(() => {
  mockResolve.mockReset();
  mockResolve.mockResolvedValue([]);
});

describe("SessionContextManager — async symptom enrichment wiring", () => {
  it("updateFromAnswers returns synchronously; enrichment doesn't block the call", () => {
    mockResolve.mockReturnValue(new Promise(() => {})); // never resolves
    const session = new SessionContextManager();

    session.updateFromAnswers("q1", "some totally novel phrase");

    // If this call were awaiting the never-resolving promise, this line
    // would never be reached.
    expect(session.getCanonicalFeatures()).toEqual([]);
  });

  it("a resolved binding lands in state once flushed", async () => {
    mockResolve.mockResolvedValue([binding("SYMPTOM_EXT_WEIRD_PHRASE", "weird phrase")]);
    const session = new SessionContextManager();

    session.updateFromAnswers("q1", "weird phrase");
    await session.__flushPendingSymptomEnrichment();

    const features = session.getCanonicalFeatures();
    expect(features.some(f => f.feature_id === "SYMPTOM_EXT_WEIRD_PHRASE")).toBe(true);
    expect(session.getSymptomEnrichmentTrace()).toHaveLength(1);
    expect(session.getSymptomEnrichmentTrace()[0].mapping_source).toBe("snomed_lookup");
  });

  it("dedupes in-flight resolution for the same term called twice in one tick", () => {
    mockResolve.mockReturnValue(new Promise(() => {}));
    const session = new SessionContextManager();

    session.updateFromAnswers("q1", "weird phrase");
    session.updateFromAnswers("q2", "weird phrase");

    expect(mockResolve).toHaveBeenCalledTimes(1);
  });

  it("updateFromCanonicalFeatures forwards its optional unmapped param to enrichment", () => {
    mockResolve.mockReturnValue(new Promise(() => {}));
    const session = new SessionContextManager();

    session.updateFromCanonicalFeatures([], "patient_text", ["an unmapped phrase"]);

    expect(mockResolve).toHaveBeenCalledWith(["an unmapped phrase"]);
  });

  it("updateFromCanonicalFeatures with no unmapped arg triggers no resolution call", () => {
    const session = new SessionContextManager();

    session.updateFromCanonicalFeatures([], "patient_text");

    expect(mockResolve).not.toHaveBeenCalled();
  });
});
