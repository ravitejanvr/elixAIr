import { useEffect, useState } from "react";
import { buildBrief, DEMO_INTAKE } from "./engine";
import PreVisitBriefCard from "./PreVisitBriefCard";
import type { Language, PreVisitBrief } from "./types";

// Synthetic demo only — no real patient data. All three languages shown.
const LANGS: { id: Language; label: string }[] = [
  { id: "en", label: "English" },
  { id: "te", label: "తెలుగు" },
  { id: "hi", label: "हिन्दी" },
];
const DEMO_BY_LANG: Record<Language, Partial<typeof DEMO_INTAKE>> = {
  en: { chiefComplaint: "Fever and cough", symptoms: ["Fever", "Cough"], duration: "3 days", allergies: ["Penicillin"], conditions: ["Diabetes"] },
  te: { chiefComplaint: "జ్వరం, దగ్గు", symptoms: ["జ్వరం", "దగ్గు"], duration: "3 రోజులు", allergies: ["Penicillin"], conditions: ["మధుమేహం"] },
  hi: { chiefComplaint: "बुखार और खाँसी", symptoms: ["बुखार", "खाँसी"], duration: "3 दिन", allergies: ["Penicillin"], conditions: ["मधुमेह"] },
};
export default function PreVisitDemo() {
  const [lang, setLang] = useState<Language>("en");
  const [brief, setBrief] = useState<PreVisitBrief | null>(null);
  useEffect(() => {
    setBrief(null);
    buildBrief({ ...DEMO_INTAKE, ...DEMO_BY_LANG[lang], language: lang }).then(setBrief);
  }, [lang]);
  return (
    <main className="container mx-auto px-4 py-12">
      <div className="mx-auto mb-8 max-w-3xl text-center">
        <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary">Synthetic demo</p>
        <h1 className="font-display text-3xl font-extrabold tracking-tight">One-page brief before the consultation</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Patient intake in English, Telugu or Hindi becomes a structured brief with red flags,
          medication-safety checks and doctor sign-off. No real patient data is used here.
        </p>
        <div className="mt-5 inline-flex rounded-full border border-border bg-background p-1" role="tablist" aria-label="Demo language">
          {LANGS.map((l) => (
            <button key={l.id} role="tab" aria-selected={lang === l.id} onClick={() => setLang(l.id)}
              className={`rounded-full px-5 py-2 text-sm font-medium transition ${lang === l.id ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"}`}>
              {l.label}
            </button>
          ))}
        </div>
      </div>
      {brief ? <PreVisitBriefCard key={lang} brief={brief} /> : <p className="text-center text-sm text-muted-foreground">Loading synthetic demo…</p>}
    </main>
  );
}
