import type { IntakeInput, Language, Medication } from "../previsit-brief/types";

// Native Typeform-like intake: one question at a time, clinical branching,
// patient data stays in this app (no third-party form service).

export type StepId =
  | "language" | "chiefComplaint" | "durationSeverity" | "redFlags"
  | "symptoms" | "medications" | "allergies" | "conditions"
  | "uploads" | "consent" | "review";

export const STEPS: StepId[] = [
  "language", "chiefComplaint", "durationSeverity", "redFlags",
  "symptoms", "medications", "allergies", "conditions",
  "uploads", "consent", "review",
];

export interface UploadMeta { name: string; type: string; size: number; kind: "prescription" | "report" | "other" }

export interface IntakeAnswers {
  language: Language;
  chiefComplaint: string;
  voiceTranscript: string;
  duration: string;
  severity: 1 | 2 | 3 | 4 | 5 | null;
  redFlagChecks: string[];
  symptoms: string;
  medications: string;
  allergies: string;
  conditions: string;
  uploads: UploadMeta[];
  consent: boolean;
}

export const EMPTY_ANSWERS: IntakeAnswers = {
  language: "en", chiefComplaint: "", voiceTranscript: "", duration: "",
  severity: null, redFlagChecks: [], symptoms: "", medications: "",
  allergies: "", conditions: "", uploads: [], consent: false,
};

export const RED_FLAG_OPTIONS = [
  "Chest pain", "Breathing difficulty", "Weakness or slurred speech",
  "Bleeding", "Pregnancy with pain or bleeding", "Thoughts of self-harm", "None of these",
] as const;

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export function validateUpload(file: { name: string; type: string; size: number }, existing: UploadMeta[]): string | null {
  if (existing.length >= MAX_FILES) return `Maximum ${MAX_FILES} files.`;
  if (!ACCEPTED_TYPES.includes(file.type)) return `"${file.name}": only PDF or photo (JPG/PNG/WebP) files are accepted.`;
  if (file.size > MAX_FILE_BYTES) return `"${file.name}" is over 10 MB.`;
  if (file.size === 0) return `"${file.name}" is empty.`;
  return null;
}

export function classifyUpload(name: string): UploadMeta["kind"] {
  const n = name.toLowerCase();
  if (/prescription|rx|medicine/.test(n)) return "prescription";
  if (/report|lab|blood|xray|x-ray|scan/.test(n)) return "report";
  return "other";
}

export const parseList = (s: string): string[] =>
  s.split(/[,\n;]/).map((x) => x.trim()).filter(Boolean);

export function parseMedications(s: string): Medication[] {
  return parseList(s).map((entry) => {
    const m = entry.match(/^(.+?)\s+(\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|iu))\b(.*)$/i);
    return m ? { name: m[1].trim(), dose: m[2].trim(), frequency: m[3].trim() || undefined } : { name: entry };
  });
}

/** Returns an error message, or null when the step may advance. */
export function validateStep(step: StepId, a: IntakeAnswers): string | null {
  switch (step) {
    case "chiefComplaint":
      return (a.chiefComplaint.trim() || a.voiceTranscript.trim())
        ? null : "Please tell us, in your own words, what is bringing you in today.";
    case "durationSeverity":
      if (!a.duration.trim()) return "How long has this been going on?";
      if (!a.severity) return "Please rate severity from 1 to 5.";
      return null;
    case "redFlags":
      return a.redFlagChecks.length ? null : "Please select any that apply, or “None of these”.";
    case "consent":
      return a.consent ? null : "Consent is required before we prepare your brief.";
    default:
      return null; // symptoms/meds/allergies/conditions/uploads optional, confirmed at review
  }
}

export function toIntakeInput(a: IntakeAnswers, patientRef = "INTAKE-DEMO"): IntakeInput {
  const redFlagText = a.redFlagChecks.filter((r) => r !== "None of these").join(", ");
  return {
    patientRef, language: a.language,
    chiefComplaint: a.chiefComplaint.trim() || a.voiceTranscript.trim(),
    symptoms: parseList(a.symptoms),
    duration: a.duration.trim() || undefined,
    severity: a.severity ?? undefined,
    medications: parseMedications(a.medications),
    allergies: parseList(a.allergies),
    conditions: parseList(a.conditions),
    freeText: [
      redFlagText ? `Red-flag checklist: ${redFlagText}` : "",
      a.uploads.length ? `Documents provided (${a.uploads.length}): ${a.uploads.map((u) => `${u.name} [${u.kind}]`).join(", ")} — doctor to review originals` : "",
      "Consent given for brief preparation (intake flow).",
    ].filter(Boolean).join(" "),
    voiceTranscript: a.voiceTranscript.trim() || undefined,
  };
}

export const LABELS: Record<Language, Record<string, string>> = {
  en: { next: "Continue", back: "Back", review: "Review your answers", consent: "I consent to my answers and documents being used to prepare a brief for my doctor. I understand this is not a diagnosis and the doctor decides.", uploads: "Previous prescriptions or reports (optional)", speak: "Tap to speak", type: "Type here…" },
  te: { next: "కొనసాగించు", back: "వెనుకకు", review: "మీ సమాధానాలను చూడండి", consent: "నా సమాధానాలు, పత్రాలు నా వైద్యుడి కోసం సారాంశం తయారుచేయడానికి వాడటానికి నేను అంగీకరిస్తున్నాను. ఇది రోగ నిర్ధారణ కాదని, వైద్యుడే నిర్ణయిస్తారని నాకు తెలుసు.", uploads: "పాత ప్రిస్క్రిప్షన్లు లేదా నివేదికలు (ఐచ్ఛికం)", speak: "మాట్లాడటానికి నొక్కండి", type: "ఇక్కడ రాయండి…" },
  hi: { next: "जारी रखें", back: "पीछे", review: "अपने उत्तर देखें", consent: "मैं सहमत हूँ कि मेरे उत्तर और दस्तावेज़ मेरे डॉक्टर के लिए सारांश तैयार करने में उपयोग हों। मैं समझता/समझती हूँ कि यह निदान नहीं है और डॉक्टर ही निर्णय लेते हैं।", uploads: "पिछले प्रिस्क्रिप्शन या रिपोर्ट (वैकल्पिक)", speak: "बोलने के लिए दबाएँ", type: "यहाँ लिखें…" },
};
