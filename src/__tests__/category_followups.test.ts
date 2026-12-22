import { describe, expect, it } from "vitest";
import {
  PROTOCOLS, PROTOCOL_SPECS, detectProtocolSymptoms, prefillFollowups,
  visibleFollowups, historyLines,
} from "../features/intake-flow/protocols";
import { EMPTY_ANSWERS, STEPS, toIntakeInput } from "../features/intake-flow/flow";
import { buildBrief, checkNewPrescription } from "../features/previsit-brief/engine";

describe("category-mapped follow-up protocols", () => {
  it("top 25 symptoms, each with branching en/te/hi questions", () => {
    expect(PROTOCOL_SPECS).toHaveLength(25);
    for (const spec of PROTOCOL_SPECS) {
      const qs = PROTOCOLS[spec.id];
      expect(qs.length).toBeGreaterThanOrEqual(6);
      for (const q of qs) {
        expect(q.category).toBeTruthy(); // internal category, no patient picker
        for (const lang of ["en", "te", "hi"] as const) {
          expect(q.text[lang].length).toBeGreaterThan(3);
          for (const o of q.options) expect(o.label[lang].length).toBeGreaterThan(0);
        }
      }
      expect(qs.some((q) => q.showIf)).toBe(true); // branching
      expect(qs.find((q) => q.questionId === "redFlagProbe")?.confirmRequired).toBe(true);
    }
  });

  it("patient complaint maps internally; negated symptoms excluded", () => {
    expect(detectProtocolSymptoms("Fever and cough since yesterday")).toEqual(
      expect.arrayContaining(["FEVER", "COUGH"]));
    expect(detectProtocolSymptoms("జ్వరం, దగ్గు")).toEqual(expect.arrayContaining(["FEVER", "COUGH"]));
    expect(detectProtocolSymptoms("No fever, only headache")).not.toContain("FEVER");
    expect(STEPS.indexOf("followups")).toBe(STEPS.indexOf("chiefComplaint") + 1);
  });

  it("prefill-skip: stated answers skipped, red-flag probe confirmed not skipped", () => {
    const text = "Fever started suddenly, getting worse, with chills. Took dolo. High fever.";
    const ids = detectProtocolSymptoms(text);
    const fp = prefillFollowups(text, ids);
    expect(fp.answers["FEVER:onset"]).toBe("sudden");
    expect(fp.answers["FEVER:pattern"]).toBe("worsening");
    expect(fp.answers["FEVER:associatedDetail"]).toContain("chills");
    expect(fp.answers["FEVER:treatment"]).toBe("paracetamol");
    expect(fp.skippedKeys).toContain("FEVER:onset");
    expect(fp.confirmKeys).toContain("FEVER:redFlagProbe");
    const visible = visibleFollowups(ids, fp.answers, fp.skippedKeys).map((q) => q.key);
    expect(visible).not.toContain("FEVER:onset");
    expect(visible).toContain("FEVER:redFlagProbe"); // confirm by tap
    expect(visible).toContain("FEVER:treatmentHelped"); // branch opened
  });

  it("branching: associated detail only after yes; treatment help only if taken", () => {
    const no = visibleFollowups(["COUGH"], { "COUGH:associated": "no", "COUGH:treatment": "none" }, [])
      .map((q) => q.questionId);
    expect(no).not.toContain("associatedDetail");
    expect(no).not.toContain("treatmentHelped");
    const yes = visibleFollowups(["COUGH"], { "COUGH:associated": "yes", "COUGH:treatment": "paracetamol" }, [])
      .map((q) => q.questionId);
    expect(yes).toContain("associatedDetail");
    expect(yes).toContain("treatmentHelped");
  });

  it("history reaches the brief uncollapsed, canonical English", async () => {
    const answers = { ...EMPTY_ANSWERS, chiefComplaint: "Chest pain",
      detectedSymptoms: ["CHEST_PAIN"],
      followupAnswers: { "CHEST_PAIN:onset": "sudden", "CHEST_PAIN:associatedDetail": "sweating" } };
    const input = toIntakeInput(answers);
    expect(input.history?.length).toBe(2);
    expect(input.history?.[0].category).toBe("cardiovascular");
    const brief = await buildBrief(input);
    expect(brief.history?.map((h) => h.answer)).toContain("Suddenly");
    expect(historyLines(["CHEST_PAIN"], answers.followupAnswers)[1].answer).toBe("sweating");
  });

  it("interaction check pre-visit and post-prescription gate", async () => {
    const brief = await buildBrief({
      patientRef: "SYN", language: "en", chiefComplaint: "Fever", symptoms: ["Fever"],
      medications: [{ name: "Warfarin" }], allergies: ["Penicillin"], conditions: [],
    });
    // new Bactrim vs current warfarin flags at prescribing time
    const rx = checkNewPrescription(brief, [{ name: "Bactrim" }]);
    expect(rx.flags.some((f) => /warfarin/i.test(f.drug_a + f.drug_b))).toBe(true);
    // new medicine matching recorded allergy flags major
    const allergy = checkNewPrescription(brief, [{ name: "Penicillin V" }]);
    expect(allergy.flags.some((f) => f.severity === "major" && /allergy/i.test(f.description))).toBe(true);
    // paracetamol now flags moderate vs warfarin (reviewer-gap fix)
    expect(checkNewPrescription(brief, [{ name: "Paracetamol" }]).flags
      .some((f) => f.severity === "moderate")).toBe(true);
    // unrelated new medicine: no flags invented
    expect(checkNewPrescription(brief, [{ name: "Cetirizine" }]).flags).toEqual([]);
  });
});
