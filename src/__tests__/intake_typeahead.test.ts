import { describe, it, expect } from "vitest";
import { applySuggestion, getTypeahead } from "../features/intake-flow/typeahead";
import { medicationVocabulary } from "../features/previsit-brief/interactions";

const labels = (step: Parameters<typeof getTypeahead>[0], value: string,
  lang: Parameters<typeof getTypeahead>[2] = "en", spec?: Parameters<typeof getTypeahead>[3]) =>
  getTypeahead(step, value, lang, spec).suggestions.map((s) => s.label);

describe("one-letter typeahead", () => {
  it("single letter shows symptom suggestions", () => {
    expect(labels("symptoms", "f")).toContain("Fever");
    expect(labels("chiefComplaint", "c")).toContain("Cough");
    expect(getTypeahead("symptoms", "", "en").suggestions).toEqual([]);
    expect(getTypeahead("symptoms", "fever, ", "en").suggestions).toEqual([]);
  });

  it("completes multi-word terms and trailing fragments in free text", () => {
    const r = getTypeahead("chiefComplaint", "chest p", "en");
    expect(r.suggestions.map((s) => s.label)).toContain("Chest pain");
    expect(applySuggestion("chiefComplaint", "chest p", r, r.suggestions[0]))
      .toMatch(/^Chest pain /);
    expect(labels("chiefComplaint", "fever and c")).toContain("Cough");
  });

  it("medicines include brands with generic hint and generics", () => {
    const r = getTypeahead("medications", "e", "en");
    const ecosprin = r.suggestions.find((s) => s.label === "Ecosprin");
    expect(ecosprin?.hint).toContain("Aspirin");
    expect(labels("medications", "b")).toContain("Bactrim");
    expect(labels("medications", "met")).toContain("Metformin");
    expect(medicationVocabulary().some((m) => m.name === "Dolo")).toBe(true);
  });

  it("list steps append comma and do not re-suggest entered items", () => {
    const r = getTypeahead("medications", "Warfarin, e", "en");
    const pick = r.suggestions.find((s) => s.label === "Ecosprin")!;
    expect(applySuggestion("medications", "Warfarin, e", r, pick))
      .toBe("Warfarin, Ecosprin, ");
    expect(labels("symptoms", "Fever, f")).not.toContain("Fever");
  });

  it("allergies and conditions suggest from one letter", () => {
    expect(labels("allergies", "p")).toContain("Penicillin");
    expect(labels("conditions", "d")).toContain("Diabetes");
    expect(labels("conditions", "h")).toContain("High blood pressure");
  });

  it("Telugu and Hindi: script, transliteration and localised labels", () => {
    expect(labels("symptoms", "జ", "te")).toContain("జ్వరం");
    expect(labels("symptoms", "ब", "hi")).toContain("बुखार");
    // transliteration typed in Telugu UI still finds it, label localised
    expect(labels("symptoms", "jv", "te")).toContain("జ్వరం");
    expect(labels("symptoms", "buk", "hi")).toContain("बुखार");
    expect(labels("conditions", "మ", "te")).toContain("మధుమేహం (షుగర్)");
    expect(labels("allergies", "प", "hi")).toContain("पेनिसिलिन");
    // medicine names stay English (recognised by interaction check)
    expect(labels("medications", "e", "te")).toContain("Ecosprin");
  });

  it("speciality terms follow the preset", () => {
    expect(labels("speciality", "f", "en", "diabetes")).toContain("Fasting sugar");
    expect(labels("speciality", "h", "en", "diabetes")).toContain("HbA1c");
    expect(labels("speciality", "l", "en", "gynae")).toContain("Last period date");
    expect(labels("speciality", "e", "en", "cardiology")).toContain("Previous ECG");
    expect(labels("speciality", "ఖ", "te", "diabetes")).toContain("ఖాళీ కడుపుతో షుగర్");
    expect(labels("speciality", "f", "en", "gp")).not.toContain("Fasting sugar");
  });
});
