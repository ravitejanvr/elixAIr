import { useEffect, useState } from "react";
import { buildBrief } from "./engine";
import { briefToCockpitPrefill, type CockpitPrefill } from "./cockpit_prefill";
import type { IntakeInput } from "./types";

/** Synthetic test evidence: intake -> pipeline brief -> cockpit prefill.
 *  Mirrors cockpit columns; production cockpit receives same contract
 *  via router state { preVisit: { intake, brief } }. */
const SYNTHETIC: IntakeInput = {
  patientRef: "SYNTHETIC-COCKPIT-001", language: "en",
  chiefComplaint: "Headache", symptoms: ["Headache", "Nausea", "Photophobia"],
  duration: "2 days", severity: 3,
  medications: [{ name: "Warfarin" }, { name: "Bactrim" }],
  allergies: ["Penicillin"], conditions: ["Hypertension"],
  freeText: "Family/social history: father has hypertension, no smoking. Consent given for brief preparation (intake flow).",
  history: [{ symptom: "Headache", category: "neurological", question: "Onset?", answer: "Gradual, left side." }],
};

export default function CockpitPrefillDemo() {
  const [p, setP] = useState<CockpitPrefill | null>(null);
  useEffect(() => { buildBrief(SYNTHETIC).then(b => setP(briefToCockpitPrefill(SYNTHETIC, b))); }, []);
  if (!p) return <main style={{ padding: 24, fontFamily: "system-ui" }}>Building brief via pipeline…</main>;
  const col = { border: "1px solid #dbe3ea", borderRadius: 12, padding: 16, background: "#fff" } as const;
  const h = { fontSize: 12, letterSpacing: 1, color: "#64748b", textTransform: "uppercase" as const };
  return (
    <main style={{ padding: 24, fontFamily: "system-ui", background: "#f6f8fa", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 22 }}>Pre-Visit Brief → Clinical Cockpit (synthetic test)</h1>
      <p style={{ color: "#475569" }}>{p.provenance} · manual review: {String(p.requiresManualReview)}</p>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr 1fr", gap: 16 }}>
        <section style={col}><div style={h}>Left · Context</div>
          <p><b>{p.patientRef}</b></p><p>Chief complaint: <b>{p.chiefComplaint}</b></p>
          <p>Symptoms: {p.symptoms.join(", ")}</p><p>Duration: {p.duration} · {p.severityLabel}</p>
          <p>Medicines: {p.priorMeds.map(m => m.name).join(", ")}</p>
          <p>Allergies: {p.allergies.join(", ")}</p><p>History: {p.medicalHistory.join(", ")}</p>
          <p>Family/social: {p.familySocial}</p></section>
        <section style={col}><div style={h}>Centre · HPI / SOAP draft</div><p>{p.hpiDraft}</p>
          <div style={h}>Safety warnings</div><pre style={{ whiteSpace: "pre-wrap", color: "#b91c1c" }}>{p.safetyWarnings || "None"}</pre></section>
        <section style={col}><div style={h}>Right · Copilot inputs</div>
          <p>Doctor questions:</p><ul>{p.doctorQuestions.map(q => <li key={q}>{q}</li>)}</ul>
          <p>Missing: {p.missingFields.join(", ") || "none"}</p>
          <p>Priority: {p.intakeData.priority ?? "routine"}</p></section>
      </div>
    </main>
  );
}
