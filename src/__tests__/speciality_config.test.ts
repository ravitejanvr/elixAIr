import { describe, it, expect } from "vitest";
import {
  LOCKED_BRIEF_SECTIONS, LOCKED_STEPS, SPECIALITY_IDS, SPECIALITY_PRESETS,
  decodeConfigParam, encodeConfigParam, resolveConfig, stepsForConfig,
} from "../features/speciality-config/config";
import { EMPTY_ANSWERS, toIntakeInput } from "../features/intake-flow/flow";
import { buildBrief } from "../features/previsit-brief/engine";
import { INTAKE_STRINGS } from "../features/intake-flow/i18n";

describe("speciality presets", () => {
  it("has GP, diabetes, cardiology, paediatrics and gynae presets", () => {
    expect(SPECIALITY_IDS).toEqual(["gp", "diabetes", "cardiology", "paediatrics", "gynae"]);
    for (const id of SPECIALITY_IDS) {
      const p = SPECIALITY_PRESETS[id];
      expect(p.specialityQuestion.en).toBeTruthy();
      expect(p.specialityQuestion.te).not.toBe(p.specialityQuestion.en);
      expect(p.specialityQuestion.hi).not.toBe(p.specialityQuestion.en);
      expect(p.redFlagOptions).toContain("none");
      expect(p.focusAreas.length).toBeGreaterThan(0);
    }
  });

  it("each preset asks its own question and red flags", () => {
    const diabetes = resolveConfig({ doctor: { speciality: "diabetes" } });
    expect(diabetes.specialityQuestion.en).toMatch(/sugar \/ BP/);
    expect(diabetes.redFlagOptions).toContain("lowBloodSugar");
    expect(diabetes.redFlagOptions).toContain("footWoundUlcer");

    const cardio = resolveConfig({ doctor: { speciality: "cardiology" } });
    expect(cardio.redFlagOptions).toContain("faintingPalpitations");
    expect(cardio.redFlagOptions).toContain("chestPain");

    const paeds = resolveConfig({ doctor: { speciality: "paediatrics" } });
    expect(paeds.specialityQuestion.en).toMatch(/age and weight/);
    expect(paeds.redFlagOptions).toContain("infantFeverPoorFeeding");

    const gynae = resolveConfig({ doctor: { speciality: "gynae" } });
    expect(gynae.redFlagOptions).toContain("reducedFetalMovement");
    expect(gynae.redFlagOptions).toContain("pregnancyPainBleeding");
  });

  it("new red-flag labels are translated in te/hi", () => {
    for (const lang of ["te", "hi"] as const) {
      for (const id of ["lowBloodSugar", "footWoundUlcer", "faintingPalpitations",
        "infantFeverPoorFeeding", "reducedFetalMovement", "severeHeadacheVision"] as const) {
        expect(INTAKE_STRINGS[lang].redFlags[id]).not.toBe(INTAKE_STRINGS.en.redFlags[id]);
      }
      expect(INTAKE_STRINGS[lang].questions.speciality).not.toBe(INTAKE_STRINGS.en.questions.speciality);
    }
  });
});

describe("config inheritance clinic -> speciality -> doctor", () => {
  it("doctor override wins over preset and clinic", () => {
    const c = resolveConfig({
      clinic: { clinicName: "Sunrise Clinic", languages: ["te", "en"], defaultLanguage: "te" },
      doctor: {
        speciality: "diabetes", doctorName: "Dr Rao",
        enabledSteps: ["language", "chiefComplaint", "redFlags", "medications", "speciality", "consent", "review"],
        briefSections: ["summary", "medications"],
      },
    });
    expect(c.clinicName).toBe("Sunrise Clinic"); // clinic base kept
    expect(c.languages).toEqual(["te", "en"]); // clinic languages not overridden by preset
    expect(c.doctorName).toBe("Dr Rao");
    expect(c.specialityQuestion.en).toMatch(/sugar \/ BP/); // preset question
    expect(stepsForConfig(c)).not.toContain("uploads"); // doctor toggled it off
    expect(stepsForConfig(c)).toContain("speciality");
    expect(c.briefSections).toContain("medications");
    expect(c.briefSections).not.toContain("symptoms");
  });

  it("defaults to GP preset with all steps", () => {
    const c = resolveConfig();
    expect(c.speciality).toBe("gp");
    expect(stepsForConfig(c)).toContain("speciality");
    expect(c.languages).toEqual(["en", "te", "hi"]);
  });
});

describe("safety guardrails cannot be configured away", () => {
  it("locked steps/sections/languages/red flags are re-added", () => {
    const c = resolveConfig({
      doctor: {
        speciality: "gp", languages: [], defaultLanguage: "hi",
        enabledSteps: ["chiefComplaint"],
        redFlagOptions: [],
        briefSections: ["summary"],
      },
    });
    for (const s of LOCKED_STEPS) expect(c.enabledSteps).toContain(s);
    for (const s of LOCKED_BRIEF_SECTIONS) expect(c.briefSections).toContain(s);
    expect(c.languages.length).toBeGreaterThan(0);
    expect(c.redFlagOptions).toContain("none");
    expect(c.redFlagOptions.length).toBeGreaterThan(1);
  });

  it("hand-edited preview link cannot disable safety", () => {
    const evil = { ...resolveConfig(), enabledSteps: ["chiefComplaint"], briefSections: [], languages: [] };
    const decoded = decodeConfigParam(encodeConfigParam(evil as never));
    expect(decoded).not.toBeNull();
    for (const s of LOCKED_STEPS) expect(decoded!.enabledSteps).toContain(s);
    for (const s of LOCKED_BRIEF_SECTIONS) expect(decoded!.briefSections).toContain(s);
    expect(decoded!.languages.length).toBeGreaterThan(0);
    expect(decodeConfigParam("not-a-config")).toBeNull();
    expect(decodeConfigParam(null)).toBeNull();
  });

  it("config round-trips through URL param", () => {
    const c = resolveConfig({ doctor: { speciality: "gynae", doctorName: "Dr Meena" } });
    expect(decodeConfigParam(encodeConfigParam(c))).toEqual(c);
  });
});

describe("speciality answers reach the brief", () => {
  it("speciality details and preset red flags fire the engine", async () => {
    const input = toIntakeInput({
      ...EMPTY_ANSWERS, chiefComplaint: "Diabetes review",
      redFlagChecks: ["lowBloodSugar", "footWoundUlcer"],
      specialityDetails: "fasting 160, HbA1c 8.2",
      medications: "Metformin 500mg twice daily", consent: true,
    }, "SYNTHETIC-CFG", "Diabetes / endocrinology");
    expect(input.freeText).toContain("Diabetes / endocrinology details: fasting 160");
    const brief = await buildBrief(input);
    expect(brief.redFlags.map((f) => f.code)).toContain("RF-HYPOGLYCAEMIA");
    expect(brief.redFlags.map((f) => f.code)).toContain("RF-FOOT-ULCER");
    expect(brief.requiresManualReview).toBe(true);
  });
});
