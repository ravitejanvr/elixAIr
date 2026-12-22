import type { IntakeInput, Language, Medication } from "../previsit-brief/types";
import { INTAKE_STRINGS } from "./i18n";
import { historyLines } from "./protocols";

// Native Typeform-like intake: one question at a time, clinical branching,
// patient data stays in this app (no third-party form service).

export type StepId =
  | "language" | "chiefComplaint" | "followups" | "durationSeverity" | "redFlags"
  | "symptoms" | "medications" | "allergies" | "conditions" | "familySocial" | "speciality"
  | "uploads" | "consent" | "review";

export const STEPS: StepId[] = [
  "language", "chiefComplaint", "followups", "durationSeverity", "redFlags",
  "symptoms", "medications", "allergies", "conditions", "familySocial", "speciality",
  "uploads", "consent", "review",
];

export interface UploadMeta { name: string; type: string; size: number; kind: "prescription" | "report" | "other" }

export interface IntakeAnswers {
  language: Language;
  chiefComplaint: string;
  voiceTranscript: string;
  duration: string;
  severity: 1 | 2 | 3 | 4 | 5 | null;
  redFlagChecks: RedFlagId[];
  symptoms: string;
  medications: string;
  allergies: string;
  conditions: string;
  /** Family history + social history (smoking/alcohol/pregnancy where relevant). */
  familySocial: string;
  /** Answer to the speciality-preset question (see speciality-config). */
  specialityDetails: string;
  /** Canonical symptom IDs mapped internally from the complaint (no picker). */
  detectedSymptoms: string[];
  followupAnswers: Record<string, string>;
  uploads: UploadMeta[];
  consent: boolean;
}

export const EMPTY_ANSWERS: IntakeAnswers = {
  language: "en", chiefComplaint: "", voiceTranscript: "", duration: "",
  severity: null, redFlagChecks: [], symptoms: "", medications: "",
  allergies: "", conditions: "", familySocial: "", specialityDetails: "", detectedSymptoms: [], followupAnswers: {}, uploads: [], consent: false,
};

// Language-neutral IDs: selections survive a language switch, labels come
// from INTAKE_STRINGS[lang].redFlags, and the canonical English below is
// what reaches the brief/engine so red-flag detection fires in any language.
export type RedFlagId =
  | "chestPain" | "breathingDifficulty" | "weaknessSlurred" | "bleeding"
  | "pregnancyPainBleeding" | "selfHarm"
  // Speciality-preset flags (diabetes / cardiology / paediatrics / gynae)
  | "lowBloodSugar" | "footWoundUlcer" | "faintingPalpitations"
  | "infantFeverPoorFeeding" | "reducedFetalMovement" | "severeHeadacheVision"
  | "none";

export const RED_FLAG_OPTIONS: RedFlagId[] = [
  "chestPain", "breathingDifficulty", "weaknessSlurred", "bleeding",
  "pregnancyPainBleeding", "selfHarm",
  "lowBloodSugar", "footWoundUlcer", "faintingPalpitations",
  "infantFeverPoorFeeding", "reducedFetalMovement", "severeHeadacheVision",
  "none",
];

export const RED_FLAG_CANONICAL: Record<Exclude<RedFlagId, "none">, string> = {
  chestPain: "Chest pain",
  breathingDifficulty: "Breathing difficulty",
  weaknessSlurred: "Weakness or slurred speech",
  bleeding: "Bleeding",
  pregnancyPainBleeding: "Pregnancy with pain or bleeding",
  selfHarm: "Thoughts of self-harm",
  lowBloodSugar: "Low blood sugar episode",
  footWoundUlcer: "Foot wound or ulcer",
  faintingPalpitations: "Fainting or palpitations",
  infantFeverPoorFeeding: "Baby/child fever with poor feeding",
  reducedFetalMovement: "Reduced baby movements in pregnancy",
  severeHeadacheVision: "Severe headache or vision changes",
};

export const MAX_FILES = 5;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export function validateUpload(
  file: { name: string; type: string; size: number },
  existing: UploadMeta[],
  language: Language = "en",
): string | null {
  const e = INTAKE_STRINGS[language].errors;
  if (existing.length >= MAX_FILES) return e.maxFiles(MAX_FILES);
  if (!ACCEPTED_TYPES.includes(file.type)) return e.uploadType(file.name);
  if (file.size > MAX_FILE_BYTES) return e.uploadSize(file.name);
  if (file.size === 0) return e.uploadEmpty(file.name);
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

/** Returns a localised error message, or null when the step may advance. */
export function validateStep(step: StepId, a: IntakeAnswers): string | null {
  const e = INTAKE_STRINGS[a.language].errors;
  switch (step) {
    case "chiefComplaint":
      return (a.chiefComplaint.trim() || a.voiceTranscript.trim()) ? null : e.chiefComplaint;
    case "durationSeverity":
      if (!a.duration.trim()) return e.duration;
      if (!a.severity) return e.severity;
      return null;
    case "redFlags":
      return a.redFlagChecks.length ? null : e.redFlags;
    case "consent":
      return a.consent ? null : e.consent;
    default:
      return null; // symptoms/meds/allergies/conditions/uploads optional, confirmed at review
  }
}

export function toIntakeInput(a: IntakeAnswers, patientRef = "INTAKE-DEMO", specialityLabel?: string): IntakeInput {
  const redFlagText = a.redFlagChecks
    .filter((r): r is Exclude<RedFlagId, "none"> => r !== "none")
    .map((r) => RED_FLAG_CANONICAL[r])
    .join(", ");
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
      a.familySocial.trim() ? `Family/social history: ${a.familySocial.trim()}` : "",
      a.specialityDetails.trim() ? `${specialityLabel ?? "Speciality"} details: ${a.specialityDetails.trim()}` : "",
      a.uploads.length ? `Documents provided (${a.uploads.length}): ${a.uploads.map((u) => `${u.name} [${u.kind}]`).join(", ")} — doctor to review originals` : "",
      "Consent given for brief preparation (intake flow).",
    ].filter(Boolean).join(" "),
    voiceTranscript: a.voiceTranscript.trim() || undefined,
    history: historyLines(a.detectedSymptoms, a.followupAnswers),
  };
}

