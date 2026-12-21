import { describe, it, expect } from "vitest";
import {
  EMPTY_ANSWERS, STEPS, classifyUpload, parseMedications, toIntakeInput,
  validateStep, validateUpload,
} from "../features/intake-flow/flow";
import { buildBrief } from "../features/previsit-brief/engine";

const filled = {
  ...EMPTY_ANSWERS, chiefComplaint: "Chest pain since morning", duration: "2 hours",
  severity: 4 as const, redFlagChecks: ["Chest pain"], symptoms: "Sweating, Breathlessness",
  medications: "Warfarin 5mg daily, Aspirin 75mg", allergies: "Penicillin",
  conditions: "Diabetes", consent: true,
  uploads: [{ name: "old-prescription.pdf", type: "application/pdf", size: 2048, kind: "prescription" as const }],
};

describe("typeform intake flow", () => {
  it("step order ends consent → review", () => {
    expect(STEPS[0]).toBe("language");
    expect(STEPS.slice(-2)).toEqual(["consent", "review"]);
  });
  it("validation blocks empty complaint, severity, red flags, consent", () => {
    expect(validateStep("chiefComplaint", EMPTY_ANSWERS)).toBeTruthy();
    expect(validateStep("durationSeverity", EMPTY_ANSWERS)).toBeTruthy();
    expect(validateStep("redFlags", EMPTY_ANSWERS)).toBeTruthy();
    expect(validateStep("consent", EMPTY_ANSWERS)).toBeTruthy();
    expect(validateStep("consent", filled)).toBeNull();
    expect(validateStep("chiefComplaint", { ...EMPTY_ANSWERS, voiceTranscript: "జ్వరం" })).toBeNull();
  });
  it("upload validation: type, size, count", () => {
    expect(validateUpload({ name: "a.exe", type: "application/octet-stream", size: 10 }, [])).toBeTruthy();
    expect(validateUpload({ name: "a.pdf", type: "application/pdf", size: 11 * 1024 * 1024 }, [])).toBeTruthy();
    expect(validateUpload({ name: "a.pdf", type: "application/pdf", size: 100 }, [])).toBeNull();
    expect(classifyUpload("blood-report.pdf")).toBe("report");
    expect(classifyUpload("prescription.jpg")).toBe("prescription");
  });
  it("parses medications with dose", () => {
    expect(parseMedications("Metformin 500mg twice daily, Aspirin")).toEqual([
      { name: "Metformin", dose: "500mg", frequency: "twice daily" }, { name: "Aspirin" },
    ]);
  });
  it("answers → brief with red flag, interaction and document provenance", async () => {
    const input = toIntakeInput(filled);
    expect(input.freeText).toContain("old-prescription.pdf");
    const brief = await buildBrief(input);
    expect(brief.redFlags.map((f) => f.code)).toContain("RF-CHEST-PAIN");
    expect(brief.interaction.flags.length).toBeGreaterThan(0);
    expect(brief.requiresManualReview).toBe(true);
  });
});
