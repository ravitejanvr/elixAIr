import { describe, expect, it } from "vitest";
import { EMPTY_ANSWERS, STEPS, toIntakeInput } from "../features/intake-flow/flow";
import { INTAKE_STRINGS } from "../features/intake-flow/i18n";

// Flowchart (22 Dec 2026): language -> complaint -> HPI follow-ups ->
// duration/severity -> red flags -> history/meds/allergies/family-social ->
// uploads -> consent -> review -> pipeline brief.
describe("pre-visit intake flowchart", () => {
  it("orders steps as standard history-taking", () => {
    const order = ["language","chiefComplaint","followups","durationSeverity","redFlags","symptoms","medications","allergies","conditions","familySocial","uploads","consent","review"];
    const idx = order.map((s) => STEPS.indexOf(s as never));
    expect(idx.every((v, i) => i === 0 || v > idx[i - 1])).toBe(true);
  });
  it("family/social reaches the brief input and is translated", () => {
    const input = toIntakeInput({ ...EMPTY_ANSWERS, chiefComplaint: "fever", familySocial: "father diabetic, no smoking", consent: true });
    expect(input.freeText).toContain("Family/social history: father diabetic, no smoking");
    for (const lang of ["en", "te", "hi"] as const) {
      expect(INTAKE_STRINGS[lang].questions.familySocial.length).toBeGreaterThan(5);
      expect(INTAKE_STRINGS[lang].reviewLabels.familySocial.length).toBeGreaterThan(2);
    }
  });
});
