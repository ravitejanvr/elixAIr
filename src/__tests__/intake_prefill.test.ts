import { describe, it, expect } from "vitest";
import { EMPTY_ANSWERS, STEPS } from "../features/intake-flow/flow";
import { extractPrefill, findNextStepIndex, findPrevStepIndex } from "../features/intake-flow/prefill";
import { INTAKE_STRINGS } from "../features/intake-flow/i18n";

describe("smart voice/text pre-fill and skip", () => {
  it("English: one spoken answer fills duration/severity, symptoms, meds, allergies, conditions", () => {
    const r = extractPrefill(
      "Fever and cough for 3 days, severity 4 out of 5. I take Metformin 500mg twice daily and Aspirin 75mg. Allergic to penicillin. I have diabetes and high blood pressure. No chest pain.",
      EMPTY_ANSWERS,
    );
    expect(r.patch.duration).toBe("3 days");
    expect(r.patch.severity).toBe(4);
    expect(r.patch.symptoms).toContain("Fever");
    expect(r.patch.symptoms).toContain("Cough");
    expect(r.patch.medications).toContain("Metformin 500mg twice daily");
    expect(r.patch.medications).toContain("Aspirin 75mg");
    expect(r.patch.allergies).toBe("Penicillin");
    expect(r.patch.conditions).toContain("Diabetes");
    expect(r.patch.conditions).toContain("High blood pressure");
    expect(r.filledSteps).toEqual(
      expect.arrayContaining(["durationSeverity", "symptoms", "medications", "allergies", "conditions"]),
    );
    // negated red flag is not pre-filled; summary shows what was heard
    expect(r.redFlags).toEqual([]);
    expect(r.summary.map((s) => s.step)).toContain("medications");
  });

  it("red flags are pre-filled but never skipped — tap confirmation step remains", () => {
    const r = extractPrefill("Chest pain and breathing difficulty since 2 hours, very severe", EMPTY_ANSWERS);
    expect(r.redFlags).toEqual(expect.arrayContaining(["chestPain", "breathingDifficulty"]));
    expect(r.patch.redFlagChecks).toEqual(expect.arrayContaining(["chestPain", "breathingDifficulty"]));
    expect(r.filledSteps).not.toContain("redFlags");
    expect(r.filledSteps).toContain("durationSeverity");
    // follow-ups come after the complaint; with them answered/skipped the
    // next visible step is redFlags (durationSeverity skipped)
    expect(STEPS[findNextStepIndex(STEPS.indexOf("chiefComplaint"), [...r.filledSteps, "followups"])]).toBe("redFlags");
  });

  it("negation: explicit none fills and skips; negated findings are not added", () => {
    const r = extractPrefill(
      "Headache for 1 day, mild. No other symptoms. No allergies, not taking any medicines. No fever, no bleeding.",
      EMPTY_ANSWERS,
    );
    expect(r.explicitNone).toEqual(expect.arrayContaining(["symptoms", "allergies", "medications"]));
    expect(r.filledSteps).toEqual(expect.arrayContaining(["symptoms", "allergies", "medications"]));
    expect(r.patch.allergies).toBeUndefined();
    expect(r.patch.medications).toBeUndefined();
    expect(r.patch.symptoms).toContain("Headache");
    expect(r.patch.symptoms).not.toContain("Fever");
    expect(r.redFlags).toEqual([]);
  });

  it("allergy clause does not become a medication", () => {
    const r = extractPrefill("Allergic to aspirin. I take metformin 500mg daily.", EMPTY_ANSWERS);
    expect(r.patch.allergies).toBe("Aspirin");
    expect(r.patch.medications).toContain("Metformin");
    expect(r.patch.medications).not.toContain("Aspirin");
  });

  it("Telugu: full spoken answer pre-fills and skips, negated chest pain ignored", () => {
    const r = extractPrefill(
      "మూడు రోజుల నుండి జ్వరం, దగ్గు ఉంది, చాలా తీవ్రంగా ఉంది. Metformin 500mg తీసుకుంటున్నాను. పెనిసిలిన్ అలెర్జీ ఉంది. మధుమేహం, బీపీ ఉన్నాయి. ఛాతీ నొప్పి లేదు.",
      { ...EMPTY_ANSWERS, language: "te" },
    );
    expect(r.patch.duration).toBe("3 days");
    expect(r.patch.severity).toBe(5);
    expect(r.patch.symptoms).toContain("Fever");
    expect(r.patch.symptoms).toContain("Cough");
    expect(r.patch.medications).toContain("Metformin 500mg");
    expect(r.patch.allergies).toBe("Penicillin");
    expect(r.patch.conditions).toContain("Diabetes");
    expect(r.patch.conditions).toContain("High blood pressure");
    expect(r.redFlags).toEqual([]);
    expect(r.filledSteps).toEqual(
      expect.arrayContaining(["durationSeverity", "symptoms", "medications", "allergies", "conditions"]),
    );
  });

  it("Hindi: full spoken answer pre-fills and skips, negated chest pain ignored", () => {
    const r = extractPrefill(
      "तीन दिन से बुखार और खांसी है, बहुत गंभीर है। मैं Metformin 500mg ले रहा हूँ। पेनिसिलिन से एलर्जी है। मुझे मधुमेह और बीपी है। सीने में दर्द नहीं है।",
      { ...EMPTY_ANSWERS, language: "hi" },
    );
    expect(r.patch.duration).toBe("3 days");
    expect(r.patch.severity).toBe(5);
    expect(r.patch.symptoms).toContain("Fever");
    expect(r.patch.symptoms).toContain("Cough");
    expect(r.patch.medications).toContain("Metformin 500mg");
    expect(r.patch.allergies).toBe("Penicillin");
    expect(r.patch.conditions).toContain("Diabetes");
    expect(r.redFlags).toEqual([]);
    expect(r.filledSteps).toContain("durationSeverity");
  });

  it("partial info does not skip: duration without severity keeps the step", () => {
    const r = extractPrefill("Fever for 2 days", EMPTY_ANSWERS);
    expect(r.patch.duration).toBe("2 days");
    expect(r.filledSteps).not.toContain("durationSeverity");
  });

  it("never overwrites answers already given/edited", () => {
    const r = extractPrefill("Fever for 3 days, severe, on metformin", {
      ...EMPTY_ANSWERS, duration: "1 week", severity: 2, medications: "Aspirin 75mg",
    });
    expect(r.patch.duration).toBeUndefined();
    expect(r.patch.severity).toBeUndefined();
    expect(r.patch.medications).toContain("Aspirin 75mg");
    expect(r.patch.medications).toContain("Metformin");
  });

  it("navigation skips filled steps but never uploads/consent/review/redFlags", () => {
    const all = ["durationSeverity", "symptoms", "medications", "allergies", "conditions",
      "uploads", "consent", "review", "redFlags"] as const;
    // after redFlags, everything skippable is filled → lands on
    // family/social (never pre-filled), then speciality, then uploads
    expect(STEPS[findNextStepIndex(STEPS.indexOf("redFlags"), [...all])]).toBe("familySocial");
    expect(STEPS[findNextStepIndex(STEPS.indexOf("familySocial"), [...all])]).toBe("speciality");
    expect(STEPS[findNextStepIndex(STEPS.indexOf("speciality"), [...all])]).toBe("uploads");
    expect(STEPS[findNextStepIndex(STEPS.indexOf("uploads"), [...all])]).toBe("consent");
    expect(STEPS[findNextStepIndex(STEPS.indexOf("consent"), [...all])]).toBe("review");
    // back from uploads lands on speciality, then skips filled steps to redFlags
    expect(STEPS[findPrevStepIndex(STEPS.indexOf("uploads"), [...all])]).toBe("speciality");
    expect(STEPS[findPrevStepIndex(STEPS.indexOf("speciality"), [...all])]).toBe("familySocial");
    expect(STEPS[findPrevStepIndex(STEPS.indexOf("review"), [...all])]).toBe("consent");
  });

  it("confirm / edit strings localised te/hi", () => {
    for (const lang of ["te", "hi"] as const) {
      for (const key of ["confirmRedFlagsNote", "confirmRedFlagsError", "edit"] as const) {
        expect(INTAKE_STRINGS[lang][key], `${lang} ${key}`).toBeTruthy();
        expect(INTAKE_STRINGS[lang][key]).not.toBe(INTAKE_STRINGS.en[key]);
      }
    }
  });
});
