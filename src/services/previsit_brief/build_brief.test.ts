/**
 * Regression tests (ROADMAP item 11): buildPrevisitBrief() must correctly
 * wire extraction output into the three existing subsystems it reuses
 * (canonicalize, identifyMissingInformation, getPatientHistorySummary)
 * rather than recomputing any of their logic itself.
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import type { PatientHistorySummary } from "../patient_history/types";

let mockHistory: PatientHistorySummary | null;

vi.mock("../patient_history/client", () => ({
  getPatientHistorySummary: vi.fn(async () => mockHistory),
}));

import { buildPrevisitBrief } from "./build_brief";

describe("buildPrevisitBrief", () => {
  beforeEach(() => {
    mockHistory = null;
  });

  it("canonicalizes the chief complaint and symptom fields, not the duration/severity fields", async () => {
    const brief = await buildPrevisitBrief({
      visit_id: "v1",
      patient_id: "p1",
      raw_text: "I have chest pain and a headache",
      extracted_fields: [
        { field_name: "chief_complaint", value: "chest pain", source_quote: "chest pain" },
        { field_name: "symptoms[0]", value: "headache", source_quote: "headache" },
        { field_name: "duration", value: "2 days", source_quote: "2 days" },
      ],
      dropped_fields: [],
    });
    const ids = brief.canonical_features.map(f => f.feature_id);
    expect(ids).toContain("CHEST_PAIN");
    expect(ids).toContain("HEADACHE");
  });

  it("produces a known FOLLOW_UP_MAP suggested question for a symptom-keyed missing field", async () => {
    const brief = await buildPrevisitBrief({
      visit_id: "v1",
      patient_id: "p1",
      raw_text: "I have chest pain",
      extracted_fields: [
        { field_name: "chief_complaint", value: "chest pain", source_quote: "chest pain" },
      ],
      dropped_fields: [],
    });
    const chestPainFollowUp = brief.missing_fields.find(m => m.field === "follow_up_chest_pain");
    expect(chestPainFollowUp?.suggested_questions).toContain("Are you experiencing sweating or shortness of breath?");
  });

  it("carries extracted_fields and dropped_fields through unchanged", async () => {
    const extracted_fields = [{ field_name: "chief_complaint", value: "fever", source_quote: "fever" }];
    const brief = await buildPrevisitBrief({
      visit_id: "v1",
      patient_id: "p1",
      raw_text: "fever and chills",
      extracted_fields,
      dropped_fields: ["symptoms[0]"],
    });
    expect(brief.extracted_fields).toEqual(extracted_fields);
    expect(brief.dropped_fields).toEqual(["symptoms[0]"]);
  });

  it("returns a null prior_history block without erroring for a patient with no history", async () => {
    mockHistory = null;
    const brief = await buildPrevisitBrief({
      visit_id: "v1",
      patient_id: "p1",
      raw_text: "fever",
      extracted_fields: [{ field_name: "chief_complaint", value: "fever", source_quote: "fever" }],
      dropped_fields: [],
    });
    expect(brief.prior_history).toBeNull();
  });

  it("passes prior_history through when the patient has history", async () => {
    mockHistory = {
      allergies: ["penicillin"],
      current_medications: [],
      medical_history: ["type 2 diabetes"],
      recent_consultations: [],
    };
    const brief = await buildPrevisitBrief({
      visit_id: "v1",
      patient_id: "p1",
      raw_text: "fever",
      extracted_fields: [{ field_name: "chief_complaint", value: "fever", source_quote: "fever" }],
      dropped_fields: [],
    });
    expect(brief.prior_history).toEqual(mockHistory);
  });

  it("handles an extraction with no usable fields without erroring", async () => {
    const brief = await buildPrevisitBrief({
      visit_id: "v1",
      patient_id: "p1",
      raw_text: "...",
      extracted_fields: [],
      dropped_fields: ["chief_complaint"],
    });
    expect(brief.canonical_features).toEqual([]);
    expect(brief.missing_fields.some(m => m.field === "chief_complaint")).toBe(true);
  });
});
