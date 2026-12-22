/**
 * Intake → pipeline → brief adapter (Phase 1 guideline integration).
 *
 * The Pre-Visit Brief is a projection of `runClinicalPipeline` output,
 * not a parallel engine: this module maps an IntakeInput into the single
 * entrypoint's PipelineInput, and projects the PipelineOutput back into
 * brief fields (canonical symptoms/SNOMED, safety flags, missing fields,
 * doctor questions). No clinical rules live here — safety detection is
 * the shared must-not-miss evaluator inside the pipeline.
 *
 * Negation: raw chief-complaint/free-text is NOT passed to the pipeline
 * (the evaluator matches present-tense terms). Only positively-stabilised
 * symptom labels, explicit intake symptoms and red-flag checklist phrases
 * go in, so "no chest pain" cannot flag.
 */
import { canonicalize, getCanonicalEntry } from "@/services/canonical";
import { analyzeSafety } from "@/services/safety";
import type { SafetyAlert } from "@/services/pipeline/types";
import type { PipelineInput, PipelineOutput } from "@/services/pipeline/types";
import { RED_FLAG_CANONICAL, type RedFlagId } from "../intake-flow/flow";
import { stabiliseText, type StabilisedText } from "../intake-flow/stabilise";
import type { CodedTerm, IntakeInput, RedFlag } from "./types";

export interface PreparedIntake {
  input: PipelineInput;
  stabilised: StabilisedText;
}

/** Checklist phrases embedded in freeText by toIntakeInput(). */
function checklistPhrases(freeText?: string): string[] {
  const m = freeText?.match(/Red-flag checklist:\s*([^.]+)/i);
  if (!m) return [];
  return m[1].split(",").map((s) => s.trim()).filter(Boolean);
}

export function intakeToPipelineInput(i: IntakeInput): PreparedIntake {
  const stabilised = stabiliseText(
    [i.chiefComplaint, i.freeText ?? "", i.voiceTranscript ?? ""].join(". "),
  );
  const negated = new Set(stabilised.negatedSymptoms.map((e) => e.label.toLowerCase()));
  const positive = (s: string) => !negated.has(s.trim().toLowerCase());

  const haystack = [i.chiefComplaint, i.freeText ?? "", i.voiceTranscript ?? ""].join(". ");
  const symptoms = [
    ...i.symptoms.filter(positive),
    ...checklistPhrases(i.freeText),
    ...stabilised.redFlagPhrases.flatMap((e) => {
      // Fainting escalates, palpitations alone are advisory — don't let
      // the combined checklist phrase upgrade a palpitations-only mention.
      if (e.label === "faintingPalpitations") {
        return [
          ...(/faint|passed out|बेहोश|మూర్ఛపోయాను/i.test(haystack) ? ["Fainting"] : []),
          ...(/palpitation|heart racing/i.test(haystack) ? ["Palpitations"] : []),
        ];
      }
      const phrase = RED_FLAG_CANONICAL[e.label as Exclude<RedFlagId, "none">];
      return phrase ? [phrase] : [];
    }),
    ...stabilised.symptoms.map((e) => e.label).filter(positive),
  ];

  return {
    stabilised,
    input: {
      input_type: "form",
      symptoms: [...new Set(symptoms)],
      patient_id: i.patientRef,
      medical_history: i.conditions,
      current_medications: i.medications.map((m) => m.name),
      allergies: i.allergies,
      symptom_duration: i.duration ?? null,
      severity: i.severity ?? null,
    },
  };
}

/**
 * Brief red-flag codes are the stable UI/audit vocabulary; map the
 * evaluator's rule_ids onto them. Unmapped escalation rules surface with
 * their rule_id so nothing is silently dropped.
 */
const RULE_TO_RF: Record<string, { code: string; label: string }> = {
  acs: { code: "RF-CHEST-PAIN", label: "Chest pain — rule out ACS" },
  chest_pain_presentation: { code: "RF-CHEST-PAIN", label: "Chest pain — rule out ACS" },
  pulmonary_embolism: { code: "RF-BREATHLESS", label: "Breathing difficulty" },
  respiratory_distress: { code: "RF-BREATHLESS", label: "Breathing difficulty" },
  breathing_difficulty_presentation: { code: "RF-BREATHLESS", label: "Breathing difficulty" },
  stroke: { code: "RF-STROKE", label: "Possible stroke symptoms" },
  neurological_deficit: { code: "RF-STROKE", label: "Possible stroke symptoms" },
  self_harm_risk: { code: "RF-SELF-HARM", label: "Self-harm risk disclosed" },
  bleeding_presentation: { code: "RF-BLEED", label: "Bleeding reported" },
  pregnancy_pain_bleeding: { code: "RF-PREG", label: "Pregnancy with pain/bleeding" },
  hypoglycaemia_episode: { code: "RF-HYPOGLYCAEMIA", label: "Low blood sugar episode reported" },
  hypoglycemic_emergency: { code: "RF-HYPOGLYCAEMIA", label: "Low blood sugar episode reported" },
  diabetic_foot_wound: { code: "RF-FOOT-ULCER", label: "Foot wound/ulcer in diabetes context" },
  syncope_palpitations: { code: "RF-SYNCOPE", label: "Fainting or palpitations reported" },
  child_fever_poor_feeding: { code: "RF-CHILD-FEVER", label: "Child fever with poor feeding" },
  reduced_fetal_movement: { code: "RF-FETAL-MOVEMENT", label: "Reduced fetal movements" },
  severe_headache_vision: { code: "RF-HEADACHE-VISION", label: "Severe headache / vision changes" },
};

export interface BriefProjection {
  symptoms: CodedTerm[];
  /** Escalation-tier safety triggers only — these gate manual review. */
  redFlags: RedFlag[];
  /**
   * Advisory-tier triggers + pipeline questions, as doctor questions.
   * Advisory findings never become manual-review flags.
   */
  doctorQuestions: string[];
  missingFields: string[];
  status: "COMPLETE" | "INCOMPLETE";
}

export function projectPipelineToBrief(i: IntakeInput, output: PipelineOutput): BriefProjection {
  // Canonical symptoms/SNOMED: intake symptoms first (as entered), coded
  // via the canonical map; further canonical features the pipeline found
  // are appended with their canonical labels.
  const symptoms: CodedTerm[] = [];
  const covered = new Set<string>();
  for (const text of i.symptoms) {
    const feature = canonicalize([text], "patient").features[0];
    if (feature) covered.add(feature.feature_id);
    symptoms.push({
      text,
      system: "SNOMED CT",
      code: feature?.snomed_id ?? null,
      status: feature?.snomed_id ? "coded" : "uncoded",
    });
  }
  for (const feature of output.context.symptoms) {
    if (covered.has(feature.feature_id)) continue;
    covered.add(feature.feature_id);
    symptoms.push({
      text: getCanonicalEntry(feature.feature_id)?.label ?? feature.feature_id,
      system: "SNOMED CT",
      code: feature.snomed_id,
      status: feature.snomed_id ? "coded" : "uncoded",
    });
  }

  const { redFlags, doctorQuestions } = projectSafetyAlerts(output.safety.safety_alerts);
  for (const q of output.questions.questions) {
    if (q.priority === "critical" || q.priority === "high") doctorQuestions.push(q.text);
  }

  return {
    symptoms,
    redFlags,
    doctorQuestions: [...new Set(doctorQuestions)],
    missingFields: output.missing_fields.map((f) => f.field),
    status: output.status,
  };
}

/** Escalation alerts → brief red flags; advisory alerts → doctor questions. */
export function projectSafetyAlerts(alerts: SafetyAlert[]): { redFlags: RedFlag[]; doctorQuestions: string[] } {
  const redFlags: RedFlag[] = [];
  const seenCodes = new Set<string>();
  const doctorQuestions: string[] = [];
  for (const alert of alerts) {
    if (alert.severity === "critical") {
      const mapped = RULE_TO_RF[alert.alert_id];
      const code = mapped?.code ?? alert.alert_id;
      if (seenCodes.has(code)) continue;
      seenCodes.add(code);
      redFlags.push({ code, label: mapped?.label ?? alert.condition, action: alert.action });
    } else {
      doctorQuestions.push(`${alert.condition}: ${alert.action}`);
    }
  }
  return { redFlags, doctorQuestions };
}

/**
 * Synchronous safety evaluation for the historical sync `detectRedFlags`
 * API: same adapter input, same shared evaluator the pipeline's safety
 * stage calls — not a second rule set.
 */
export function evaluateIntakeSafety(i: IntakeInput): { redFlags: RedFlag[]; doctorQuestions: string[] } {
  const { input } = intakeToPipelineInput(i);
  const features = canonicalize(input.symptoms ?? [], "patient").features;
  const safety = analyzeSafety({
    features,
    vitals: input.vitals ?? null,
    patientAge: input.patient_age ?? null,
    rawSymptoms: input.symptoms ?? [],
    medicalHistory: input.medical_history ?? [],
    symptom_duration: input.symptom_duration ?? null,
  });
  return projectSafetyAlerts(safety.safety_alerts);
}
