import { describe, it, expect } from "vitest";
import { scanCanonical, fuzzyPhraseConfidence } from "@/services/canonical";
import { stabiliseText, confidenceTier } from "@/features/intake-flow/stabilise";
import { extractPrefill } from "@/features/intake-flow/prefill";
import { EMPTY_ANSWERS } from "@/features/intake-flow/flow";
import { getTypeahead } from "@/features/intake-flow/typeahead";
import { buildBrief, detectRedFlags } from "@/features/previsit-brief/engine";

// Evaluation set: natural utterances in en/te/hi + transliteration + typos.
// Thresholds are the contract: recall and negation accuracy must not regress.
const EVAL: { text: string; symptoms: string[]; negated?: string[] }[] = [
  { text: "fever and cough for 3 days", symptoms: ["Fever", "Cough"] },
  { text: "I have fevre and caugh since yesterday", symptoms: ["Fever", "Cough"] },
  { text: "hedache and body ache, feeling very tired", symptoms: ["Headache", "Body Aches"] },
  { text: "jwaram and daggu undi, chala balahinatha", symptoms: ["Fever", "Cough"] },
  { text: "bukaar hai aur khansi bhi, sir me dard hai", symptoms: ["Fever", "Cough", "Headache"] },
  { text: "జ్వరం మరియు దగ్గు ఉంది, తలనొప్పి కూడా", symptoms: ["Fever", "Cough", "Headache"] },
  { text: "बुखार और खांसी है, सिर दर्द भी है", symptoms: ["Fever", "Cough", "Headache"] },
  { text: "stomach pain and vomting since morning", symptoms: ["Abdominal Pain", "Vomiting"] },
  { text: "kadupu noppi, vantulu avutunnayi", symptoms: ["Abdominal Pain", "Vomiting"] },
  { text: "pet me dard hai, ulti ho rahi hai", symptoms: ["Abdominal Pain", "Vomiting"] },
  { text: "no fever, only cough", symptoms: ["Cough"], negated: ["Fever"] },
  { text: "fever but no chest pain", symptoms: ["Fever"], negated: ["Chest Pain"] },
  { text: "ఛాతీ నొప్పి లేదు, జ్వరం మాత్రమే", symptoms: ["Fever"], negated: ["Chest Pain"] },
  { text: "सीने में दर्द नहीं है, बुखार है", symptoms: ["Fever"], negated: ["Chest Pain"] },
  { text: "chest pain nahi hai, bukhar hai", symptoms: ["Fever"], negated: ["Chest Pain"] },
  { text: "breathlessness and chest tightness", symptoms: ["Dyspnea", "Chest Pain"] },
  { text: "swasa ibbandi undi", symptoms: ["Dyspnea"] },
  { text: "loose motions and weakness", symptoms: ["Diarrhea", "Weakness"] },
  { text: "gontu noppi, jalubu undi", symptoms: ["Sore Throat", "Nasal Congestion"] },
  { text: "dizziness and blurred vision", symptoms: ["Dizziness", "Blurred Vision"] },
];

describe("fuzzy stabilising — evaluation set", () => {
  it("symptom recall >= 90% and negation accuracy 100% on eval utterances", () => {
    let expected = 0, found = 0, negExpected = 0, negCorrect = 0;
    for (const c of EVAL) {
      const stab = stabiliseText(c.text);
      const labels = stab.symptoms.map((s) => s.label);
      for (const s of c.symptoms) { expected++; if (labels.includes(s)) found++; }
      for (const n of c.negated ?? []) {
        negExpected++;
        if (!labels.includes(n) && stab.negatedSymptoms.some((s) => s.label === n)) negCorrect++;
      }
    }
    expect(found / expected).toBeGreaterThanOrEqual(0.9);
    expect(negCorrect).toBe(negExpected);
  });

  it("confidence: exact > substring > folded/fuzzy, all in (0,1]", () => {
    expect(scanCanonical("fever")[0].confidence).toBe(1);
    const sub = scanCanonical("I have fever today")[0];
    expect(sub.confidence).toBeGreaterThan(0.9);
    const typo = scanCanonical("fevre")[0];
    expect(typo.label).toBe("Fever");
    expect(typo.confidence).toBeLessThan(1);
    expect(typo.confidence).toBeGreaterThan(0.7);
  });

  it("transliteration variants collide", () => {
    for (const v of ["jvaram", "jwaram", "bukhar", "bukaar"]) {
      expect(stabiliseText(v).symptoms.map((s) => s.label)).toContain("Fever");
    }
    expect(fuzzyPhraseConfidence("seene me dard hai", ["seene mein dard"])).toBeGreaterThan(0);
  });

  it("unmapped content is returned, never dropped", () => {
    const stab = stabiliseText("fever and my left knee makes a clicking sound");
    expect(stab.symptoms.map((s) => s.label)).toContain("Fever");
    expect(stab.unmapped.join(" ")).toMatch(/knee|clicking/);
  });

  it("medications: brand and typo recognised with confidence", () => {
    const stab = stabiliseText("taking ecosprin and metformn daily");
    const labels = stab.medications.map((m) => m.label);
    expect(labels).toContain("Ecosprin");
    expect(labels.some((l) => /metformin/i.test(l))).toBe(true);
  });

  it("prefill: typo/transliterated chief complaint fills and skips", () => {
    const r = extractPrefill(
      "jwaram daggu 3 rojulu, very severe, metformn teesukuntunna, diabetes undi",
      { ...EMPTY_ANSWERS, language: "te" },
    );
    expect(r.patch.symptoms).toMatch(/Fever/);
    expect(r.patch.conditions).toMatch(/Diabetes/);
    expect(r.filledSteps).toContain("symptoms");
  });

  it("prefill: negated red flag is not pre-filled", () => {
    const r = extractPrefill("fever, no chest pain", { ...EMPTY_ANSWERS });
    expect(r.redFlags).not.toContain("chestPain");
    const r2 = extractPrefill("fever and chest pain", { ...EMPTY_ANSWERS });
    expect(r2.redFlags).toContain("chestPain");
  });

  it("typeahead: typo query still suggests", () => {
    const labels = getTypeahead("symptoms", "fevre", "en").suggestions.map((s) => s.label);
    expect(labels).toContain("Fever");
    const meds = getTypeahead("medications", "metformn", "en").suggestions.map((s) => s.label);
    expect(meds.some((l) => /metformin/i.test(l))).toBe(true);
  });

  it("brief: unmapped + negated shown, negated chest pain does not flag", async () => {
    const brief = await buildBrief({
      patientRef: "SYNTHETIC-FUZZY", language: "en",
      chiefComplaint: "fever, no chest pain, left knee clicking sound",
      symptoms: ["Fever"], medications: [], allergies: [], conditions: [],
    });
    expect(brief.redFlags.map((f) => f.code)).not.toContain("RF-CHEST-PAIN");
    expect(brief.negatedSymptoms).toContain("Chest Pain");
    expect((brief.unmapped ?? []).join(" ")).toMatch(/knee|clicking/);
    const flags = detectRedFlags({
      patientRef: "X", language: "en", chiefComplaint: "chest pain since morning",
      symptoms: [], medications: [], allergies: [], conditions: [],
    });
    expect(flags.map((f) => f.code)).toContain("RF-CHEST-PAIN");
  });
});

describe("confidence tiers", () => {
  it("high auto-fills, medium confirms, low goes to doctor", () => {
    expect(confidenceTier(0.97)).toBe("high");
    expect(confidenceTier(0.85)).toBe("medium");
    expect(confidenceTier(0.5)).toBe("low");
  });
});
