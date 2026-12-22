import { describe, it, expect } from "vitest";
import { buildBrief, detectRedFlags, DEMO_INTAKE } from "@/features/previsit-brief/engine";
import { runClinicalPipeline } from "@/services/pipeline";
import { MNM_RULESET_VERSION } from "@/services/safety/facade";

// Phase 1 guideline integration: one entrypoint, intake→pipeline→brief,
// one safety system (shared must-not-miss evaluator).
describe("guideline pipeline integration (Phase 1)", () => {
  it("ruleset version bumped for intake/speciality rules", () => {
    expect(MNM_RULESET_VERSION).toBe("mnm-2026.12.22-1");
  });

  it("brief is a pipeline projection: status, missing fields, doctor questions", async () => {
    const brief = await buildBrief({
      ...DEMO_INTAKE,
      chiefComplaint: "Chest pain since morning",
      symptoms: ["Chest pain"],
      freeText: "Red-flag checklist: Chest pain. Consent given for brief preparation (intake flow).",
      medications: [{ name: "Aspirin" }],
    });
    expect(brief.redFlags.map((f) => f.code)).toContain("RF-CHEST-PAIN");
    expect(brief.requiresManualReview).toBe(true);
    // Intake collects no age/sex → structured INCOMPLETE, still delivered.
    expect(brief.pipelineStatus).toBe("INCOMPLETE");
    expect(brief.missingFields).toContain("patient_age");
    expect(brief.missingFields).toContain("patient_sex");
    expect(Array.isArray(brief.doctorQuestions)).toBe(true);
    expect(brief.symptoms[0].code).toBe("29857009");
  });

  it("advisory triggers become doctor questions, not manual-review flags", async () => {
    const brief = await buildBrief({
      patientRef: "SYNTHETIC-ADV", language: "en",
      chiefComplaint: "Palpitations on and off",
      symptoms: ["Palpitations"], duration: "2 days", severity: 2,
      medications: [], allergies: [], conditions: [],
    });
    expect(brief.redFlags.map((f) => f.code)).not.toContain("RF-SYNCOPE");
    expect(brief.requiresManualReview).toBe(false);
    expect((brief.doctorQuestions ?? []).join(" ")).toMatch(/palpitation|syncope/i);
  });

  it("negated red flag does not flag through the pipeline", async () => {
    const brief = await buildBrief({
      patientRef: "SYNTHETIC-NEG", language: "en",
      chiefComplaint: "Fever, no chest pain",
      symptoms: ["Fever"], duration: "1 day", severity: 2,
      medications: [], allergies: ["Penicillin"], conditions: [],
    });
    expect(brief.redFlags.map((f) => f.code)).not.toContain("RF-CHEST-PAIN");
    expect(brief.negatedSymptoms).toContain("Chest Pain");
  });

  it("speciality/intake presentations flag via the shared evaluator", () => {
    const base = { patientRef: "X", language: "en" as const, symptoms: [], medications: [], allergies: [], conditions: [] };
    expect(detectRedFlags({ ...base, chiefComplaint: "Thoughts of self-harm" }).map((f) => f.code)).toContain("RF-SELF-HARM");
    expect(detectRedFlags({ ...base, chiefComplaint: "Reduced baby movements in pregnancy" }).map((f) => f.code)).toContain("RF-FETAL-MOVEMENT");
    expect(detectRedFlags({ ...base, chiefComplaint: "Baby/child fever with poor feeding" }).map((f) => f.code)).toContain("RF-CHILD-FEVER");
    expect(detectRedFlags({ ...base, chiefComplaint: "Pregnancy with pain or bleeding" }).map((f) => f.code)).toContain("RF-PREG");
  });

  it("entrypoint brief mode: context carries duration/severity, no orchestrator/SOAP", async () => {
    const output = await runClinicalPipeline(
      {
        input_type: "form", symptoms: ["Fever", "Cough"],
        patient_age: 40, patient_sex: "female",
        symptom_duration: "3 days", severity: 3,
        allergies: ["Penicillin"], current_medications: ["Paracetamol"],
      },
      { mode: "brief" },
    );
    expect(output.status).toBe("COMPLETE");
    expect(output.orchestrator).toBeNull();
    expect(output.context.duration).toBe("3 days");
    expect(output.context.severity).toBe("3");
    expect(output.missing_fields.map((f) => f.field)).not.toContain("duration");
  });

  it("entrypoint reports INCOMPLETE with missing fields instead of crashing", async () => {
    const output = await runClinicalPipeline(
      { input_type: "form", symptoms: ["Fever"] },
      { mode: "brief" },
    );
    expect(output.status).toBe("INCOMPLETE");
    expect(output.missing_fields.map((f) => f.field)).toEqual(
      expect.arrayContaining(["patient_age", "patient_sex", "duration", "severity"]),
    );
  });
});
