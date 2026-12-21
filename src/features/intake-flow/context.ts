import type { IntakeAnswers } from "./flow";
import { extractDurationSlot, extractSeveritySlot } from "./prefill";
import { getCanonicalEntry } from "@/services/canonical";

// One accumulating context object (approved audit design A): every answer
// merges here with provenance + confidence. Next question = highest-value
// missing slot only; filled slots are never re-asked; low confidence is
// confirmed back, not blank re-asked. Category is internal only — the
// patient never picks one.

export interface ContextSlot<T> {
  value: T | null;
  confidence: number;
  sourceQuote: string;
  sourceStep: string;
  status: "filled" | "confirm" | "missing";
}
export interface SymptomContext {
  canonicalId: string;
  category: string;
  duration: ContextSlot<string>;
  severity: ContextSlot<number>;
  followups: Record<string, string>;
}
export interface IntakeContext {
  symptoms: SymptomContext[];
  duration: ContextSlot<string>;
  severity: ContextSlot<number>;
  medications: string[];
  allergies: string[];
  conditions: string[];
  redFlags: string[];
  completeness: number; // 0-100, minimum-viable-context progress
  unresolved: string[];
  provenance: { slot: string; quote: string; confidence: number; step: string }[];
}

const slot = <T,>(value: T | null, confidence: number, quote: string, step: string): ContextSlot<T> => ({
  value, confidence, sourceQuote: quote, sourceStep: step,
  status: value == null || value === "" ? "missing" : confidence < 0.8 ? "confirm" : "filled",
});

export function buildContext(a: IntakeAnswers, sourceText = "", sourceStep = "chiefComplaint"): IntakeContext {
  const text = sourceText || a.chiefComplaint || a.voiceTranscript;
  const d = extractDurationSlot(text);
  const s = extractSeveritySlot(text);
  const duration = slot<string>(
    a.duration.trim() || d?.value || null,
    a.duration.trim() ? 1 : d?.confidence ?? 0,
    d?.sourceQuote ?? "", a.duration.trim() ? "durationSeverity" : sourceStep);
  const severity = slot<number>(
    a.severity ?? s?.value ?? null,
    a.severity ? 1 : s?.confidence ?? 0,
    s?.sourceQuote ?? "", a.severity ? "durationSeverity" : sourceStep);
  const symptoms: SymptomContext[] = a.detectedSymptoms.map((id) => ({
    canonicalId: id,
    category: getCanonicalEntry(id)?.category ?? "general",
    duration, severity,
    followups: Object.fromEntries(
      Object.entries(a.followupAnswers).filter(([k]) => k.startsWith(`${id}:`))),
  }));
  const list = (v: string) => v.split(/[,\n;]/).map((x) => x.trim()).filter(Boolean);
  const checks: [string, boolean][] = [
    ["complaint", !!(a.chiefComplaint.trim() || a.voiceTranscript.trim())],
    ["duration", duration.status !== "missing"],
    ["severity", severity.status !== "missing"],
    ["redFlags", a.redFlagChecks.length > 0],
    ["medications", !!a.medications.trim()],
    ["allergies", !!a.allergies.trim()],
    ["conditions", !!a.conditions.trim()],
    ["consent", a.consent],
  ];
  const unresolved = checks.filter(([, ok]) => !ok).map(([k]) => k);
  return {
    symptoms, duration, severity,
    medications: list(a.medications), allergies: list(a.allergies),
    conditions: list(a.conditions),
    redFlags: a.redFlagChecks.filter((r) => r !== "none"),
    completeness: Math.round((checks.length - unresolved.length) / checks.length * 100),
    unresolved,
    provenance: [
      ...(duration.sourceQuote ? [{ slot: "duration", quote: duration.sourceQuote, confidence: duration.confidence, step: duration.sourceStep }] : []),
      ...(severity.sourceQuote ? [{ slot: "severity", quote: severity.sourceQuote, confidence: severity.confidence, step: severity.sourceStep }] : []),
    ],
  };
}

/** Slots still to ask, in doctor-history priority order. Filled = suppressed. */
export function missingSlots(ctx: IntakeContext): string[] {
  return ctx.unresolved;
}
