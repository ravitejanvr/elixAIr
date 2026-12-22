import {
  scanCanonical, fuzzyPhraseConfidence, unmappedSegments, similarity,
  foldTransliteration, normalizeText, type FuzzyMatch,
} from "@/services/canonical";
import { medicationVocabulary } from "../previsit-brief/interactions";

// Stabilising layer: turn messy patient text/voice transcript into
// structured entities with confidence, honouring negation, and return
// whatever could not be mapped so the doctor sees it — never dropped.
// Deterministic fuzzy rules (see services/canonical/fuzzy.ts), no LLM.

export interface StabilisedEntity {
  label: string;
  confidence: number;
  matchedText: string;
  negated: boolean;
}

export interface StabilisedText {
  symptoms: StabilisedEntity[];
  /** Symptom mentions the patient denied — recorded, not presented as present. */
  negatedSymptoms: StabilisedEntity[];
  conditions: StabilisedEntity[];
  redFlagPhrases: StabilisedEntity[];
  medications: StabilisedEntity[];
  /** Content no vocabulary recognised — doctor must review original. */
  unmapped: string[];
  /** Matches below this confidence should be eyeballed by the doctor. */
  lowConfidence: StabilisedEntity[];
}

export const LOW_CONFIDENCE = 0.9;
/** Confidence tiers: high auto-fills, medium is shown to confirm,
 *  low is never auto-filled — it goes to the doctor as unmapped. */
export type ConfidenceTier = "high" | "medium" | "low";
export const confidenceTier = (c: number): ConfidenceTier =>
  c >= 0.9 ? "high" : c >= 0.8 ? "medium" : "low";

// Indic/transliterated symptom phrases the canonical map does not carry.
export const EXTRA_SYMPTOM_TERMS: { phrase: string; canonicalId: string }[] = [
  { phrase: "తలనొప్పి", canonicalId: "HEADACHE" }, { phrase: "सिर दर्द", canonicalId: "HEADACHE" },
  { phrase: "tala noppi", canonicalId: "HEADACHE" },
  { phrase: "కడుపు నొప్పి", canonicalId: "ABDOMINAL_PAIN" }, { phrase: "पेट दर्द", canonicalId: "ABDOMINAL_PAIN" },
  { phrase: "గొంతు నొప్పి", canonicalId: "SORE_THROAT" }, { phrase: "गले में दर्द", canonicalId: "SORE_THROAT" },
  { phrase: "వాంతులు", canonicalId: "VOMITING" }, { phrase: "उल्टी", canonicalId: "VOMITING" },
  { phrase: "vantulu", canonicalId: "VOMITING" },
  { phrase: "విరేచనాలు", canonicalId: "DIARRHEA" }, { phrase: "दस्त", canonicalId: "DIARRHEA" },
  { phrase: "శ్వాస ఇబ్బంది", canonicalId: "DYSPNEA" }, { phrase: "सांस लेने में तकलीफ", canonicalId: "DYSPNEA" },
  { phrase: "ఊపిరి ఆడటం కష్టం", canonicalId: "DYSPNEA" },
  { phrase: "ఒళ్లు నొప్పులు", canonicalId: "BODY_ACHES" }, { phrase: "बदन दर्द", canonicalId: "BODY_ACHES" },
  { phrase: "బలహీనత", canonicalId: "WEAKNESS" }, { phrase: "कमजोरी", canonicalId: "WEAKNESS" },
  { phrase: "jvaram", canonicalId: "FEVER" }, { phrase: "daggu", canonicalId: "COUGH" },
  { phrase: "jalubu", canonicalId: "NASAL_CONGESTION" },
  { phrase: "kadupu noppi", canonicalId: "ABDOMINAL_PAIN" },
  { phrase: "swasa ibbandi", canonicalId: "DYSPNEA" }, { phrase: "svasa ibbandi", canonicalId: "DYSPNEA" },
  { phrase: "gontu noppi", canonicalId: "SORE_THROAT" }, { phrase: "జలుబు", canonicalId: "NASAL_CONGESTION" },
  { phrase: "जुकाम", canonicalId: "NASAL_CONGESTION" },
];

export const CONDITION_PHRASES: [string, string[]][] = [
  ["Diabetes", ["diabetes", "diabetic", "sugar patient", "మధుమేహం", "షుగర్", "मधुमेह", "शुगर", "madhumeham"]],
  ["High blood pressure", ["high blood pressure", "hypertension", "bp patient", "blood pressure", "రక్తపోటు", "బీపీ", "उच्च रक्तचाप", "बीपी", "रक्तचाप"]],
  ["Asthma", ["asthma", "ఆస్తమా", "अस्थमा", "dama"]],
  ["Thyroid disorder", ["thyroid", "థైరాయిడ్", "थायरॉयड", "थायराइड"]],
  ["Heart disease", ["heart disease", "heart problem", "గుండె జబ్బు", "हृदय रोग", "दिल की बीमारी"]],
  ["Kidney disease", ["kidney disease", "kidney problem", "మూత్రపిండ", "गुर्दे की बीमारी", "किडनी"]],
  ["High cholesterol", ["cholesterol", "కొలెస్ట్రాల్", "कोलेस्ट्रॉल"]],
  ["Epilepsy", ["epilepsy", "fits", "మూర్ఛ", "मिर्गी"]],
  ["Arthritis", ["arthritis", "కీళ్ల నొప్పులు", "गठिया"]],
  ["COPD", ["copd"]],
];

export const RED_FLAG_PHRASE_SETS: [string, string[]][] = [
  ["chestPain", ["chest pain", "chest tightness", "ఛాతీ నొప్పి", "सीने में दर्द", "seene mein dard"]],
  ["breathingDifficulty", ["breathing difficulty", "difficulty breathing", "shortness of breath", "breathlessness", "can't breathe", "శ్వాస ఇబ్బంది", "ఊపిరి ఆడటం కష్టం", "सांस लेने में तकलीफ", "सांस की तकलीफ"]],
  ["weaknessSlurred", ["slurred speech", "speech slurred", "face drooping", "one-sided weakness", "weakness on one side", "మాట తడబడ", "बोलने में लड़खड़ाहट"]],
  ["bleeding", ["bleeding", "blood loss", "రక్తస్రావం", "रक्तस्राव", "खून बह"]],
  ["selfHarm", ["self-harm", "self harm", "kill myself", "suicidal", "ఆత్మహాని", "आत्महानि", "खुद को मार"]],
  ["lowBloodSugar", ["low blood sugar", "hypoglycaemia", "hypoglycemia", "sugar dropped", "షుగర్ తగ్గ", "शुगर कम"]],
  ["footWoundUlcer", ["foot wound", "foot ulcer", "wound on foot", "పాదాల గాయం", "पैर का घाव"]],
  ["faintingPalpitations", ["fainted", "fainting", "palpitations", "heart racing", "మూర్ఛపోయాను", "बेहोश"]],
  ["infantFeverPoorFeeding", ["baby has fever", "child has fever", "not feeding", "poor feeding", "పిల్లలకు జ్వరం", "बच्चे को बुखार"]],
  ["reducedFetalMovement", ["baby movements reduced", "reduced baby movements", "baby not moving", "బిడ్డ కదలికలు తగ్గ", "बच्चे की हलचल कम"]],
  ["severeHeadacheVision", ["severe headache", "vision changes", "blurred vision", "తీవ్రమైన తలనొప్పి", "तेज़ सिर दर्द"]],
  ["pregnancyPainBleeding", ["pregnancy with pain", "pregnant and bleeding", "pregnancy bleeding", "pregnant with pain", "గర్భం నొప్పి", "गर्भावस्था में दर्द"]],
];

const entity = (label: string, confidence: number, matchedText = label): StabilisedEntity =>
  ({ label, confidence, matchedText, negated: false });

/** Fuzzy medicine mentions: exact brand/generic, else typo-tolerant. */
export function stabiliseMedications(text: string): StabilisedEntity[] {
  const norm = normalizeText(text);
  const out: StabilisedEntity[] = [];
  const seen = new Set<string>();
  for (const med of medicationVocabulary()) {
    const names = [med.name.toLowerCase()]; // name only: aliases would duplicate generics (Aspirin -> Ecosprin...)
    let conf = fuzzyPhraseConfidence(norm, names);
    if (!conf) {
      // Typo check on single tokens for longer names ("metformn").
      for (const tok of norm.split(/\s+/)) {
        if (tok.length < 6) continue;
        for (const name of names) {
          if (name.includes(" ") || Math.abs(name.length - tok.length) > 2) continue;
          const sim = Math.max(similarity(tok, name), similarity(foldTransliteration(tok), foldTransliteration(name)));
          if (sim >= 0.82) conf = Math.max(conf, Math.round(sim * 100) / 100);
        }
      }
    }
    if (conf && !seen.has(med.name)) { seen.add(med.name); out.push(entity(med.name, conf)); }
  }
  return out.sort((a, b) => b.confidence - a.confidence);
}

/** Full stabilise pass over one free-text answer / transcript. */
export function stabiliseText(text: string): StabilisedText {
  const symptomMatches: FuzzyMatch[] = scanCanonical(text, EXTRA_SYMPTOM_TERMS);
  const symptoms = symptomMatches.filter((m) => !m.negated)
    .map((m) => ({ label: m.label, confidence: m.confidence, matchedText: m.matchedText, negated: false }));
  const negatedSymptoms = symptomMatches.filter((m) => m.negated)
    .map((m) => ({ label: m.label, confidence: m.confidence, matchedText: m.matchedText, negated: true }));

  const conditions = CONDITION_PHRASES
    .map(([label, phrases]) => entity(label, fuzzyPhraseConfidence(text, phrases)))
    .filter((c) => c.confidence > 0);
  const redFlagPhrases = RED_FLAG_PHRASE_SETS
    .map(([id, phrases]) => entity(id, fuzzyPhraseConfidence(text, phrases)))
    .filter((c) => c.confidence > 0);
  const medications = stabiliseMedications(text);

  // Unmapped: content not covered by symptom spans and not a recognised
  // condition/medicine word. Shown to the doctor, never dropped.
  const recognised = new Set(
    [...conditions, ...medications].flatMap((e) => e.label.toLowerCase().split(/\s+/)),
  );
  const unmapped = unmappedSegments(text, symptomMatches)
    .map((seg) => seg.split(/\s+/).filter((w) => !recognised.has(w)).join(" "))
    .filter((seg) => seg.trim().length >= 3);

  const lowConfidence = [...symptoms, ...conditions, ...medications]
    .filter((e) => e.confidence < LOW_CONFIDENCE);

  return { symptoms, negatedSymptoms, conditions, redFlagPhrases, medications, unmapped, lowConfidence };
}
