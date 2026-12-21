import { buildBrief, signOff } from "../previsit-brief/engine";
import type { IntakeInput, PreVisitBrief } from "../previsit-brief/types";

// Synthetic doctor-demo cases only. No real patient data, no server.
export interface DemoUpload { name: string; kind: "prescription" | "report" | "other"; note: string }
export interface DemoCase {
  id: string; title: string; ageSex: string; waitingMins: number;
  chiefComplaint: string; duration: string; severity: number;
  transcript: string; uploads: DemoUpload[]; timeline: { at: string; event: string }[];
  brief: PreVisitBrief;
}

const INPUTS: (IntakeInput & Omit<DemoCase, "brief">)[] = [
  {
    id: "case-chest-pain", title: "Chest pain — see first", ageSex: "58M · synthetic", waitingMins: 4,
    chiefComplaint: "Chest pain since morning", duration: "3 hours", severity: 5,
    symptoms: ["Chest pain", "Breathing difficulty"], language: "en", patientRef: "SYNTHETIC-101",
    medications: [{ name: "Aspirin", dose: "75mg", frequency: "once daily" }, { name: "Atorvastatin", dose: "20mg", frequency: "night" }],
    allergies: ["Sulfa"], conditions: ["Hypertension", "Diabetes"],
    transcript: "Chest pain since morning, a bit breathless when I walk. I take aspirin and atorvastatin. Allergic to sulfa.",
    uploads: [{ name: "old-ecg-report.pdf", kind: "report", note: "Previous ECG report — review original" }],
    timeline: [{ at: "09:02", event: "QR scanned" }, { at: "09:04", event: "Voice intake completed" }, { at: "09:04", event: "Red flag raised" }],
    voiceTranscript: "Chest pain since morning, breathless",
  },
  {
    id: "case-diabetes-meds", title: "Diabetes medicines review", ageSex: "64F · synthetic", waitingMins: 12,
    chiefComplaint: "Diabetes review, medicines confusion", duration: "2 weeks", severity: 3,
    symptoms: ["Fever"], language: "hi", patientRef: "SYNTHETIC-102",
    medications: [{ name: "Metformin", dose: "500mg", frequency: "twice daily" }, { name: "Warfarin", dose: "5mg", frequency: "once daily" }, { name: "Aspirin", dose: "75mg", frequency: "once daily" }],
    allergies: ["Penicillin"], conditions: ["Diabetes", "Hypertension"],
    transcript: "मुझे डायबिटीज़ है। Metformin 500mg दिन में दो बार, warfarin और aspirin लेती हूँ। Penicillin से allergy है।",
    uploads: [{ name: "prescription-last-month.jpg", kind: "prescription", note: "Last prescription photo — verify doses" }, { name: "hba1c-report.pdf", kind: "report", note: "HbA1c report — review original" }],
    timeline: [{ at: "08:51", event: "Link opened" }, { at: "08:54", event: "Uploads added (2)" }, { at: "08:55", event: "Interaction flag raised" }],
  },
  {
    id: "case-fever-cough", title: "Fever and cough", ageSex: "29F · synthetic", waitingMins: 18,
    chiefComplaint: "Fever and cough", duration: "3 days", severity: 2,
    symptoms: ["Fever", "Cough"], language: "te", patientRef: "SYNTHETIC-103",
    medications: [{ name: "Paracetamol", dose: "500mg", frequency: "as needed" }],
    allergies: [], conditions: [],
    transcript: "మూడు రోజులుగా జ్వరం, దగ్గు ఉంది. Paracetamol తీసుకుంటున్నాను. Allergy ఏమీ లేదు.",
    uploads: [],
    timeline: [{ at: "08:44", event: "QR scanned" }, { at: "08:46", event: "Telugu voice intake" }, { at: "08:46", event: "Brief ready" }],
  },
];

/** Red-flag first, then interaction/manual-review, severity, longest wait. */
export function sortQueue(cases: DemoCase[]): DemoCase[] {
  const score = (c: DemoCase) =>
    c.brief.redFlags.length * 1000 + c.brief.interaction.flags.length * 100 +
    (c.brief.requiresManualReview ? 50 : 0) + c.severity * 10 + Math.min(c.waitingMins, 60) / 10;
  return [...cases].sort((a, b) => score(b) - score(a));
}

export async function loadDemoCases(): Promise<DemoCase[]> {
  const cases = await Promise.all(INPUTS.map(async ({ symptoms, language, patientRef, medications, allergies, conditions, voiceTranscript, ...rest }) => ({
    ...rest,
    brief: await buildBrief({ symptoms, language, patientRef, medications, allergies, conditions, voiceTranscript, chiefComplaint: rest.chiefComplaint, duration: rest.duration, severity: rest.severity as 1|2|3|4|5 }),
  })));
  return sortQueue(cases);
}

/** Doctor edit: summary + medication list, recorded in audit. Never silent. */
export function editBrief(brief: PreVisitBrief, summary: string, medicationNames: string[]): PreVisitBrief {
  const at = new Date().toISOString();
  return { ...brief, summary: summary.trim() || brief.summary,
    medications: medicationNames.filter(Boolean).map((name) => ({ name })),
    audit: [...brief.audit, { event: "doctor_edit", at, detail: "summary/medications edited in demo" }] };
}

export { signOff };
