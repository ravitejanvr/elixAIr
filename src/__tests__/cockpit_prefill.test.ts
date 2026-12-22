import { describe, expect, it } from "vitest";
import { buildBrief } from "@/features/previsit-brief/engine";
import { briefToCockpitPrefill } from "@/features/previsit-brief/cockpit_prefill";
import type { IntakeInput } from "@/features/previsit-brief/types";

const intake: IntakeInput = {
  patientRef: "SYNTHETIC-COCKPIT-001", language: "en", chiefComplaint: "Headache",
  symptoms: ["Headache", "Nausea", "Photophobia"], duration: "2 days", severity: 3,
  medications: [{ name: "Warfarin" }, { name: "Bactrim" }], allergies: ["Penicillin"],
  conditions: ["Hypertension"],
  freeText: "Family/social history: father has hypertension, no smoking. Consent given for brief preparation (intake flow).",
  history: [{ symptom: "Headache", category: "neurological", question: "Onset?", answer: "Gradual, left side." }],
};

describe("brief -> cockpit prefill", () => {
  it("prefills context, HPI and safety without recomputing rules", async () => {
    const brief = await buildBrief(intake);
    const p = briefToCockpitPrefill(intake, brief);
    expect(p.chiefComplaint).toBe("Headache");
    expect(p.symptoms).toContain("Nausea");
    expect(p.duration).toBe("2 days");
    expect(p.severityLabel).toBe("Moderate");
    expect(p.priorMeds.map(m => m.name)).toEqual(["Warfarin", "Bactrim"]);
    expect(p.allergies).toEqual(["Penicillin"]);
    expect(p.familySocial).toContain("father has hypertension");
    expect(p.hpiDraft).toContain("Gradual, left side");
    expect(p.safetyWarnings.toLowerCase()).toContain("warfarin");
    expect(p.provenance).toContain("previsit-brief:");
  });
  it("routine brief stays routine priority", async () => {
    const i2 = { ...intake, medications: [{ name: "Paracetamol" }], symptoms: ["Headache"] };
    const p = briefToCockpitPrefill(i2, await buildBrief(i2));
    expect(p.intakeData.priority).toBeNull();
  });
});
