import type { IntakeInput, PreVisitBrief } from "./types";
import type { IntakeData } from "@/components/IntakeSummary";

/** TEST slice: Pre-Visit Brief -> Clinical Cockpit prefill contract.
 *  Pure projection, no clinical rules: safety/interaction findings are
 *  carried from the brief (pipeline output), never recomputed here. */
export interface CockpitPrefill {
  patientRef: string;
  chiefComplaint: string;
  symptoms: string[];
  duration: string;
  severityLabel: string;
  priorMeds: { name: string; dose: string; frequency: string }[];
  allergies: string[];
  medicalHistory: string[];
  familySocial: string;
  hpiDraft: string;
  safetyWarnings: string;
  doctorQuestions: string[];
  missingFields: string[];
  requiresManualReview: boolean;
  intakeData: IntakeData;
  provenance: string;
}

const severityLabel = (s?: number) => !s ? "" : s <= 2 ? "Mild" : s === 3 ? "Moderate" : "Severe";

export function briefToCockpitPrefill(intake: IntakeInput, brief: PreVisitBrief): CockpitPrefill {
  const familySocial = intake.freeText?.match(/Family\/social history:\s*([^.]+)/i)?.[1]?.trim() ?? "";
  const medsText = intake.medications.map(m => [m.name, m.dose, m.frequency].filter(Boolean).join(" ")).join(", ");
  const historyText = (brief.history ?? []).map(h => `${h.question} ${h.answer}`).join(" ");
  const hpiDraft = [
    `${intake.chiefComplaint}${intake.duration ? ` for ${intake.duration}` : ""}${intake.severity ? `, severity ${intake.severity}/5` : ""}.`,
    intake.symptoms.length ? `Associated: ${intake.symptoms.join(", ")}.` : "",
    historyText,
    intake.conditions.length ? `Past history: ${intake.conditions.join(", ")}.` : "",
    familySocial ? `Family/social: ${familySocial}.` : "",
    medsText ? `Current medicines: ${medsText}.` : "",
    intake.allergies.length ? `Allergies: ${intake.allergies.join(", ")}.` : "",
    brief.unmapped?.length ? `Patient words to review: ${brief.unmapped.join("; ")}.` : "",
  ].filter(Boolean).join(" ");
  const safetyWarnings = [
    ...brief.redFlags.map(r => `${r.label} — ${r.action}`),
    ...brief.interaction.flags.map(f => `${f.drug_a} + ${f.drug_b} (${f.severity}): ${f.description}`),
    brief.interaction.status === "unavailable" ? "Interaction check NOT completed — manual review required." : "",
    brief.pipelineStatus === "INCOMPLETE" ? `Brief incomplete; missing: ${(brief.missingFields ?? []).join(", ") || "unspecified"}.` : "",
  ].filter(Boolean).join("\n");
  return {
    patientRef: brief.patientRef,
    chiefComplaint: intake.chiefComplaint,
    symptoms: brief.symptoms.map(s => s.text),
    duration: intake.duration ?? "",
    severityLabel: severityLabel(intake.severity),
    priorMeds: intake.medications.map(m => ({ name: m.name, dose: m.dose ?? "", frequency: m.frequency ?? "" })),
    allergies: intake.allergies,
    medicalHistory: intake.conditions,
    familySocial, hpiDraft, safetyWarnings,
    doctorQuestions: brief.doctorQuestions ?? [],
    missingFields: brief.missingFields ?? [],
    requiresManualReview: brief.requiresManualReview,
    intakeData: {
      chief_complaint: intake.chiefComplaint,
      symptom_duration: intake.duration ?? null,
      pain_score: intake.severity ? intake.severity * 2 : null,
      allergies_noted: intake.allergies.join(", ") || null,
      pregnancy_status: /pregnan/i.test(familySocial) ? familySocial : null,
      priority: brief.redFlags.length ? "urgent" : null,
      notes: brief.summary,
      current_medications: medsText,
    },
    provenance: `previsit-brief:${brief.id} pipeline=${brief.pipelineStatus ?? "unknown"} lang=${brief.language}`,
  };
}
