import { describe, it, expect } from "vitest";
import {
  EMPTY_ANSWERS, STEPS, classifyUpload, parseMedications, toIntakeInput,
  validateStep, validateUpload,
} from "../features/intake-flow/flow";
import { buildBrief } from "../features/previsit-brief/engine";
import { INTAKE_STRINGS } from "../features/intake-flow/i18n";
import { BRIEF_STRINGS } from "../features/previsit-brief/i18n";

const filled = {
  ...EMPTY_ANSWERS, chiefComplaint: "Chest pain since morning", duration: "2 hours",
  severity: 4 as const, redFlagChecks: ["chestPain" as const], symptoms: "Sweating, Breathlessness",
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

describe("intake i18n: Telugu/Hindi translate everything", () => {
  const langs = ["te", "hi"] as const;
  it("every step question, button and label differs from English", () => {
    for (const lang of langs) {
      const t = INTAKE_STRINGS[lang], en = INTAKE_STRINGS.en;
      for (const step of STEPS) {
        expect(t.questions[step], `${lang} question ${step}`).toBeTruthy();
        expect(t.questions[step]).not.toBe(en.questions[step]);
      }
      for (const key of ["pageTitle", "pageIntro", "next", "back", "prepareBrief", "briefPrepared",
        "speak", "stop", "emergencyNote", "addFiles", "uploadDemoNote", "consent",
        "noneStatedDoctorConfirm", "voiceUnavailable", "voiceFailed", "severityHint"] as const) {
        expect(t[key], `${lang} ${key}`).not.toBe(en[key]);
      }
      for (const id of Object.keys(en.redFlags) as (keyof typeof en.redFlags)[]) {
        expect(t.redFlags[id]).not.toBe(en.redFlags[id]);
      }
      for (const k of Object.keys(en.reviewLabels) as (keyof typeof en.reviewLabels)[]) {
        expect(t.reviewLabels[k]).not.toBe(en.reviewLabels[k]);
      }
      for (const k of Object.keys(en.placeholders) as (keyof typeof en.placeholders)[]) {
        expect(t.placeholders[k]).not.toBe(en.placeholders[k]);
      }
      expect(t.questionOf(2, 11)).not.toBe(en.questionOf(2, 11));
      expect(t.heard("x")).not.toBe(en.heard("x"));
      expect(t.removeFile("a.pdf")).not.toBe(en.removeFile("a.pdf"));
    }
  });
  it("validation and upload errors are localised", () => {
    for (const lang of langs) {
      const a = { ...EMPTY_ANSWERS, language: lang };
      expect(validateStep("chiefComplaint", a)).toBe(INTAKE_STRINGS[lang].errors.chiefComplaint);
      expect(validateStep("durationSeverity", a)).toBe(INTAKE_STRINGS[lang].errors.duration);
      expect(validateStep("durationSeverity", { ...a, duration: "2" })).toBe(INTAKE_STRINGS[lang].errors.severity);
      expect(validateStep("redFlags", a)).toBe(INTAKE_STRINGS[lang].errors.redFlags);
      expect(validateStep("consent", a)).toBe(INTAKE_STRINGS[lang].errors.consent);
      expect(validateUpload({ name: "a.exe", type: "x", size: 1 }, [], lang))
        .toBe(INTAKE_STRINGS[lang].errors.uploadType("a.exe"));
      expect(validateUpload({ name: "a.pdf", type: "application/pdf", size: 11 * 1024 * 1024 }, [], lang))
        .toBe(INTAKE_STRINGS[lang].errors.uploadSize("a.pdf"));
    }
  });
  it("red-flag IDs are language-neutral and still fire the engine in te/hi", async () => {
    for (const lang of langs) {
      const input = toIntakeInput({ ...filled, language: lang, chiefComplaint: "test", symptoms: "" });
      expect(input.freeText).toContain("Chest pain"); // canonical English for engine/doctor
      const brief = await buildBrief(input);
      expect(brief.redFlags.map((f) => f.code)).toContain("RF-CHEST-PAIN");
      expect(brief.language).toBe(lang);
      // summary labels localised, patient text untouched
      expect(brief.summary).toContain(BRIEF_STRINGS[lang].summary.meds);
      expect(brief.summary).not.toContain("Meds:");
      // brief card strings all translated
      const b = BRIEF_STRINGS[lang], ben = BRIEF_STRINGS.en;
      for (const key of ["eyebrow", "intakeBadge", "doctorReviewRequired", "symptoms", "medications",
        "allergiesConditions", "interactionCheck", "interactionClear", "overrideReason",
        "doctorSignOff", "assistiveNote", "auditLedger", "overrideRequiredError"] as const) {
        expect(b[key], `${lang} brief ${key}`).not.toBe(ben[key]);
      }
      expect(b.redFlags["RF-CHEST-PAIN"].label).not.toBe(ben.redFlags["RF-CHEST-PAIN"].label);
      expect(b.interactionDescriptions["warfarin+aspirin"]).not.toBe(ben.interactionDescriptions["warfarin+aspirin"]);
      expect(b.notChecked()).not.toContain("NOT CHECKED");
    }
  });
});

describe("typeform exact feel", () => {
  it("OK / press-Enter / choose hints localised", () => {
    for (const lang of ["te", "hi"] as const) {
      expect(INTAKE_STRINGS[lang].pressEnter).not.toBe(INTAKE_STRINGS.en.pressEnter);
      expect(INTAKE_STRINGS[lang].chooseOne).not.toBe(INTAKE_STRINGS.en.chooseOne);
      expect(INTAKE_STRINGS[lang].chooseMany).not.toBe(INTAKE_STRINGS.en.chooseMany);
      expect(INTAKE_STRINGS[lang].ok).toBe("OK");
    }
  });
  it("full-screen numbered question, letter choices, chevrons, transitions", async () => {
    const fs = await import("fs");
    const src = fs.readFileSync("src/features/intake-flow/TypeformIntake.tsx", "utf8");
    for (const marker of ["min-h-[100dvh]", "animate-typeform-in", "ChevronUp", "ChevronDown",
      "pressEnter", "LETTERS", "border-b-2", "autoFocus", "role=\"progressbar\""]) {
      expect(src, marker).toContain(marker);
    }
  });
});
