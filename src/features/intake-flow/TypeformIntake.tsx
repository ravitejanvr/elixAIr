import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, FileUp, Mic, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { buildBrief } from "../previsit-brief/engine";
import type { Language, PreVisitBrief } from "../previsit-brief/types";
import PreVisitBriefCard from "../previsit-brief/PreVisitBriefCard";
import {
  EMPTY_ANSWERS, LABELS, RED_FLAG_OPTIONS, STEPS, classifyUpload,
  toIntakeInput, validateStep, validateUpload,
  type IntakeAnswers, type StepId,
} from "./flow";

// One question at a time. Text + voice + uploads + consent + review → brief.
// Demo/local: answers and file metadata stay in the browser; nothing is
// uploaded to a server from this page. Production submission must go through
// the visit-token functions with storage RLS, scanning and retention controls.
const LANGS: { id: Language; label: string; speech: string }[] = [
  { id: "en", label: "English", speech: "en-IN" },
  { id: "te", label: "తెలుగు", speech: "te-IN" },
  { id: "hi", label: "हिन्दी", speech: "hi-IN" },
];

export default function TypeformIntake() {
  const [stepIdx, setStepIdx] = useState(0);
  const [a, setA] = useState<IntakeAnswers>(EMPTY_ANSWERS);
  const [error, setError] = useState("");
  const [brief, setBrief] = useState<PreVisitBrief | null>(null);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState("");
  const recogRef = useRef<{ stop: () => void } | null>(null);
  const step: StepId = STEPS[stepIdx];
  const t = LABELS[a.language];
  const set = (patch: Partial<IntakeAnswers>) => setA((p) => ({ ...p, ...patch }));

  const next = async () => {
    const err = validateStep(step, a);
    if (err) { setError(err); return; }
    setError("");
    if (step === "review") { setBrief(await buildBrief(toIntakeInput(a))); return; }
    setStepIdx((i) => Math.min(i + 1, STEPS.length - 1));
  };
  const back = () => { setError(""); setStepIdx((i) => Math.max(i - 1, 0)); };

  const toggleVoice = () => {
    if (listening) { recogRef.current?.stop(); setListening(false); return; }
    const SR = (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
      .SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    if (!SR) { setVoiceNote("Voice is not available in this browser — please type, or tell reception. Voice quality must be evaluated before pilot use."); return; }
    const recog = new (SR as new () => {
      lang: string; interimResults: boolean; stop: () => void; start: () => void;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onend: (() => void) | null; onerror: (() => void) | null;
    })();
    recog.lang = LANGS.find((l) => l.id === a.language)?.speech ?? "en-IN";
    recog.interimResults = false;
    recog.onresult = (e) => {
      const text = Array.from(e.results).map((r) => r[0].transcript).join(" ").trim();
      if (text) set({ voiceTranscript: text, chiefComplaint: a.chiefComplaint || text });
    };
    recog.onend = () => setListening(false);
    recog.onerror = () => { setListening(false); setVoiceNote("Voice capture failed — please type instead."); };
    recogRef.current = recog;
    setListening(true);
    recog.start();
  };

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const uploads = [...a.uploads];
    for (const f of Array.from(files)) {
      const err = validateUpload(f, uploads);
      if (err) { setError(err); return; }
      uploads.push({ name: f.name, type: f.type, size: f.size, kind: classifyUpload(f.name) });
    }
    setError(""); set({ uploads });
  };

  if (brief) return (
    <div className="space-y-4">
      <p className="flex items-center gap-2 text-sm"><CheckCircle2 className="h-4 w-4 text-primary" /> Brief prepared for doctor review. Assistive draft only — not a diagnosis.</p>
      <PreVisitBriefCard brief={brief} />
    </div>
  );

  const question: Record<StepId, string> = {
    language: "Which language would you like to use?",
    chiefComplaint: "What is bringing you in today?",
    durationSeverity: "How long, and how severe?",
    redFlags: "Do any of these apply right now?",
    symptoms: "Any other symptoms? (comma separated, optional)",
    medications: "Medicines you currently take (name and dose, comma separated)",
    allergies: "Allergies, especially to medicines (optional)",
    conditions: "Long-term conditions, e.g. diabetes, BP (optional)",
    uploads: t.uploads,
    consent: "Your consent",
    review: t.review,
  };

  return (
    <Card className="mx-auto w-full max-w-2xl shadow-card">
      <CardContent className="space-y-6 p-6 sm:p-8"
        onKeyDown={(e) => { if (e.key === "Enter" && step !== "chiefComplaint") { e.preventDefault(); void next(); } }}>
        <div className="space-y-2">
          <Progress value={((stepIdx + 1) / STEPS.length) * 100} aria-label="Intake progress" />
          <p className="text-xs text-muted-foreground">Question {stepIdx + 1} of {STEPS.length}</p>
        </div>
        <h2 className="font-display text-2xl font-bold">{question[step]}</h2>

        {step === "language" && (
          <div className="flex flex-wrap gap-3">
            {LANGS.map((l) => (
              <Button key={l.id} variant={a.language === l.id ? "default" : "outline"} onClick={() => set({ language: l.id })}>{l.label}</Button>
            ))}
          </div>
        )}

        {step === "chiefComplaint" && (
          <div className="space-y-3">
            <Textarea autoFocus rows={4} value={a.chiefComplaint} placeholder={t.type}
              onChange={(e) => set({ chiefComplaint: e.target.value })} aria-label="Chief complaint" />
            <Button type="button" variant="outline" onClick={toggleVoice}>
              {listening ? <Square className="mr-2 h-4 w-4" /> : <Mic className="mr-2 h-4 w-4" />}
              {listening ? "Stop" : t.speak}
            </Button>
            {a.voiceTranscript && <p className="text-sm text-muted-foreground">Heard: “{a.voiceTranscript}” — please correct the text above if needed.</p>}
            {voiceNote && <p className="text-sm text-muted-foreground">{voiceNote}</p>}
          </div>
        )}

        {step === "durationSeverity" && (
          <div className="space-y-4">
            <Input autoFocus value={a.duration} placeholder="e.g. 3 days" aria-label="Duration"
              onChange={(e) => set({ duration: e.target.value })} />
            <div className="flex gap-2" role="radiogroup" aria-label="Severity 1 to 5">
              {[1, 2, 3, 4, 5].map((n) => (
                <Button key={n} variant={a.severity === n ? "default" : "outline"}
                  onClick={() => set({ severity: n as IntakeAnswers["severity"] })}>{n}</Button>
              ))}
            </div>
          </div>
        )}

        {step === "redFlags" && (
          <div className="space-y-3">
            {RED_FLAG_OPTIONS.map((opt) => (
              <label key={opt} className="flex items-center gap-3 text-sm">
                <Checkbox checked={a.redFlagChecks.includes(opt)}
                  onCheckedChange={(c) => set({
                    redFlagChecks: opt === "None of these" && c ? [opt]
                      : c ? [...a.redFlagChecks.filter((r) => r !== "None of these"), opt]
                      : a.redFlagChecks.filter((r) => r !== opt),
                  })} />
                {opt}
              </label>
            ))}
            <p className="text-xs text-muted-foreground">If this is an emergency, seek urgent care / call 108 — do not wait for this form.</p>
          </div>
        )}

        {(["symptoms", "medications", "allergies", "conditions"] as StepId[]).includes(step) && (
          <Textarea autoFocus rows={3} placeholder={t.type} aria-label={question[step]}
            value={a[step as "symptoms" | "medications" | "allergies" | "conditions"]}
            onChange={(e) => set({ [step]: e.target.value } as Partial<IntakeAnswers>)} />
        )}

        {step === "uploads" && (
          <div className="space-y-3">
            <Label htmlFor="intake-files" className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-border p-4 text-sm">
              <FileUp className="h-4 w-4 text-primary" /> Add PDF or photo (max 5, 10 MB each)
            </Label>
            <input id="intake-files" type="file" multiple accept=".pdf,image/jpeg,image/png,image/webp" className="hidden"
              onChange={(e) => onFiles(e.target.files)} />
            <ul className="space-y-2 text-sm">
              {a.uploads.map((u) => (
                <li key={u.name} className="flex items-center justify-between rounded-lg border border-border px-3 py-2">
                  <span>{u.name} · {u.kind} · {(u.size / 1024).toFixed(0)} KB</span>
                  <button aria-label={`Remove ${u.name}`} onClick={() => set({ uploads: a.uploads.filter((x) => x.name !== u.name) })}>
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
            <p className="text-xs text-muted-foreground">Demo: files stay on this device and are listed for the doctor. Production upload requires secure storage, scanning and retention controls before pilot use.</p>
          </div>
        )}

        {step === "consent" && (
          <label className="flex items-start gap-3 text-sm leading-relaxed">
            <Checkbox checked={a.consent} onCheckedChange={(c) => set({ consent: c === true })} className="mt-1" />
            <span>{t.consent}</span>
          </label>
        )}

        {step === "review" && (
          <dl className="space-y-2 text-sm">
            {[
              ["Complaint", a.chiefComplaint || a.voiceTranscript], ["Duration / severity", `${a.duration} · ${a.severity}/5`],
              ["Red-flag checklist", a.redFlagChecks.join(", ")], ["Symptoms", a.symptoms || "—"],
              ["Medications", a.medications || "none stated — doctor to confirm"], ["Allergies", a.allergies || "none stated — doctor to confirm"],
              ["Conditions", a.conditions || "—"], ["Documents", a.uploads.map((u) => u.name).join(", ") || "none"],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-3"><dt className="w-36 shrink-0 font-semibold">{k}</dt><dd className="text-muted-foreground">{v}</dd></div>
            ))}
          </dl>
        )}

        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex justify-between">
          <Button variant="ghost" onClick={back} disabled={stepIdx === 0}><ArrowLeft className="mr-2 h-4 w-4" />{t.back}</Button>
          <Button onClick={() => void next()}>{step === "review" ? "Prepare brief" : t.next}<ArrowRight className="ml-2 h-4 w-4" /></Button>
        </div>
      </CardContent>
    </Card>
  );
}
