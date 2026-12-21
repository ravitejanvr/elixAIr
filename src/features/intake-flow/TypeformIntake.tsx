import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, ChevronUp, FileUp, Mic, Square, X } from "lucide-react";
import { buildBrief } from "../previsit-brief/engine";
import type { Language, PreVisitBrief } from "../previsit-brief/types";
import PreVisitBriefCard from "../previsit-brief/PreVisitBriefCard";
import {
  EMPTY_ANSWERS, classifyUpload,
  toIntakeInput, validateStep, validateUpload,
  type IntakeAnswers, type RedFlagId, type StepId,
} from "./flow";
import {
  SPECIALITY_PRESETS, effectiveStoredConfig, stepsForConfig,
  type ResolvedConfig,
} from "../speciality-config/config";
import { INTAKE_STRINGS } from "./i18n";
import { extractPrefill, findNextStepIndex, findPrevStepIndex } from "./prefill";
import { buildContext } from "./context";
import {
  applySuggestion, getTypeahead,
  type Suggestion, type SuggestionStep, type TypeaheadResult,
} from "./typeahead";
import type { SpecialityId } from "../speciality-config/config";
import {
  detectProtocolSymptoms, prefillFollowups, visibleFollowups, historyLines,
} from "./protocols";

// Exact Typeform feel, native implementation (patient data stays in-app):
// full-screen, one question centred, large type, numbered question with
// arrow, letter-key choices, underline inputs, OK + "press Enter", slide
// transitions, top progress bar, chevron navigation bottom-right.
// Demo/local: answers/files stay in browser. Production must use visit-token
// route with storage RLS, scanning, retention and DPDP consent records.
const LANGS: { id: Language; label: string; speech: string }[] = [
  { id: "en", label: "English", speech: "en-IN" },
  { id: "te", label: "తెలుగు", speech: "te-IN" },
  { id: "hi", label: "हिन्दी", speech: "hi-IN" },
];
const LETTERS = "ABCDEFGHIJ";

const underline =
  "w-full resize-none border-0 border-b-2 border-primary/40 bg-transparent pb-3 text-xl leading-relaxed text-foreground placeholder:text-muted-foreground/50 focus:border-primary focus:outline-none sm:text-2xl";

function Choice({
  letter, label, selected, onClick, lang,
}: { letter: string; label: string; selected: boolean; onClick: () => void; lang?: string }) {
  return (
    <button
      type="button" lang={lang} onClick={onClick} aria-pressed={selected}
      className={`group flex w-full items-center gap-3 rounded-md border px-3 py-3 text-left text-base transition-all duration-150 sm:text-lg ${
        selected
          ? "border-primary bg-primary/10 shadow-[inset_0_0_0_1px_hsl(var(--primary))]"
          : "border-primary/40 bg-primary/[0.03] hover:bg-primary/10"
      }`}
    >
      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded border text-xs font-semibold ${
        selected ? "border-primary bg-primary text-primary-foreground" : "border-primary/50 bg-background text-primary"
      }`}>
        {letter}
      </span>
      <span className="flex-1">{label}</span>
      {selected && <Check className="h-5 w-5 shrink-0 text-primary" />}
    </button>
  );
}

/**
 * Textarea with one-letter typeahead: typing the first letter shows
 * suggestions (symptoms / medicines incl. brands / allergies / conditions /
 * speciality terms, en/te/hi + transliteration). Tap to pick, or
 * ArrowUp/ArrowDown + Enter. Enter with nothing highlighted still advances
 * the form as before; Escape dismisses the list.
 */
function TypeaheadTextarea({
  step, value, onChange, language, speciality, rows, placeholder, ariaLabel,
}: {
  step: SuggestionStep;
  value: string;
  onChange: (value: string) => void;
  language: Language;
  speciality: SpecialityId;
  rows: number;
  placeholder?: string;
  ariaLabel: string;
}) {
  const [dismissedFor, setDismissedFor] = useState<string | null>(null);
  const [highlight, setHighlight] = useState(-1);
  const ref = useRef<HTMLTextAreaElement>(null);
  const result: TypeaheadResult = getTypeahead(step, value, language, speciality);
  const open = result.suggestions.length > 0 && dismissedFor !== value;
  const listId = `typeahead-${step}`;

  const pick = (s: Suggestion) => {
    onChange(applySuggestion(step, value, result, s));
    setHighlight(-1);
    // Keep focus and put the cursor after the inserted term.
    requestAnimationFrame(() => {
      const el = ref.current;
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    });
  };

  return (
    <div className="relative">
      <textarea
        ref={ref} autoFocus rows={rows} value={value} placeholder={placeholder}
        className={underline} aria-label={ariaLabel}
        role="combobox" aria-expanded={open} aria-controls={listId} aria-autocomplete="list"
        aria-activedescendant={open && highlight >= 0 ? `${listId}-${highlight}` : undefined}
        onChange={(e) => { setDismissedFor(null); setHighlight(-1); onChange(e.target.value); }}
        onKeyDown={(e) => {
          if (!open) return;
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            const n = result.suggestions.length;
            setHighlight((h) => e.key === "ArrowDown" ? (h + 1) % n : (h - 1 + n) % n);
          } else if (e.key === "Enter" && highlight >= 0) {
            e.preventDefault();
            e.stopPropagation(); // picking a suggestion must not advance the step
            pick(result.suggestions[highlight]);
          } else if (e.key === "Escape") {
            setDismissedFor(value);
            setHighlight(-1);
          }
        }}
      />
      {open && (
        <ul id={listId} role="listbox" aria-label={INTAKE_STRINGS[language].suggestionsLabel}
          className="absolute inset-x-0 top-full z-30 mt-2 max-w-lg overflow-hidden rounded-md border border-primary/30 bg-background shadow-lg">
          {result.suggestions.map((s, i) => (
            <li key={`${s.label}-${i}`} id={`${listId}-${i}`} role="option" aria-selected={i === highlight}>
              <button
                type="button"
                className={`flex w-full items-baseline gap-3 px-4 py-3 text-left text-base transition sm:text-lg ${
                  i === highlight ? "bg-primary/15" : "hover:bg-primary/10"
                }`}
                onMouseDown={(e) => { e.preventDefault(); pick(s); }}
                onMouseEnter={() => setHighlight(i)}
              >
                <span className="flex-1">{s.label}</span>
                {s.hint && <span className="shrink-0 text-sm text-muted-foreground">{s.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function TypeformIntake({
  language,
  onLanguageChange,
  patientRef,
  onComplete,
  config: configProp,
}: {
  language?: Language;
  onLanguageChange?: (language: Language) => void;
  /** Speciality/clinic/doctor config: enabled steps, red-flag options,
   *  languages, speciality question and brief sections. Defaults to the
   *  config saved in the customisation demo (GP preset if none). */
  config?: ResolvedConfig;
  /** Visit-token mode: brief goes to the doctor via onComplete; the patient
   *  sees a thank-you screen, not the doctor brief. */
  patientRef?: string;
  onComplete?: (brief: PreVisitBrief) => void | Promise<void>;
} = {}) {
  const [stepIdx, setStepIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [config] = useState<ResolvedConfig>(() => configProp ?? effectiveStoredConfig());
  const steps = stepsForConfig(config);
  const langs = LANGS.filter((l) => config.languages.includes(l.id));
  const redFlagOptions = config.redFlagOptions;
  const [a, setA] = useState<IntakeAnswers>({
    ...EMPTY_ANSWERS,
    language: language && config.languages.includes(language) ? language : config.defaultLanguage,
  });
  const [error, setError] = useState("");
  const [brief, setBrief] = useState<PreVisitBrief | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState("");
  const [recordSecs, setRecordSecs] = useState(0);
  const wantListening = useRef(false);
  const [voiceNote, setVoiceNote] = useState("");
  // Steps already answered inside the chief complaint (voice/text): skipped,
  // but editable at review. Red flags are pre-filled, never skipped.
  const [prefilledSteps, setPrefilledSteps] = useState<StepId[]>([]);
  const [redFlagConfirmPending, setRedFlagConfirmPending] = useState(false);
  // Doctor-style follow-ups: symptoms mapped internally from the complaint
  // (patient never picks a category), asked one at a time with branching.
  const [followSkipped, setFollowSkipped] = useState<string[]>([]);
  const [followIdx, setFollowIdx] = useState(0);
  const followQuestions = visibleFollowups(a.detectedSymptoms, a.followupAnswers, followSkipped);
  const followQ = followQuestions[Math.min(followIdx, Math.max(0, followQuestions.length - 1))];
  const recogRef = useRef<{ stop: () => void } | null>(null);
  const advanceTimer = useRef<number | undefined>(undefined);
  const step: StepId = steps[Math.min(stepIdx, steps.length - 1)];
  const t = INTAKE_STRINGS[a.language];
  const set = (patch: Partial<IntakeAnswers>) => setA((p) => ({ ...p, ...patch }));
  const complaintText = a.chiefComplaint.trim() || a.voiceTranscript.trim();

  const next = useCallback(async () => {
    const err = validateStep(step, a);
    if (err) { setError(err); return; }
    if (step === "redFlags" && redFlagConfirmPending) { setError(t.confirmRedFlagsError); return; }
    setError("");
    if (step === "review") {
      const ctx = buildContext(a);
      const input = toIntakeInput(a, patientRef, SPECIALITY_PRESETS[config.speciality].label);
      input.freeText = [input.freeText,
        `Context completeness ${ctx.completeness}%; unresolved: ${ctx.unresolved.join(", ") || "none"}; provenance: ${ctx.provenance.map((x) => `${x.slot} ${(x.confidence * 100).toFixed(0)}% from "${x.quote}"`).join("; ") || "direct answers"}.`,
      ].filter(Boolean).join(" ");
      const built = await buildBrief(input);
      if (onComplete) { await onComplete(built); setSubmitted(true); }
      else setBrief(built);
      return;
    }
    if (step === "followups") {
      if (followQ && !a.followupAnswers[followQ.key]) { setError(t.chooseOne); return; }
      if (followIdx < followQuestions.length - 1) { setDirection(1); setFollowIdx(followIdx + 1); return; }
    }
    let filled = prefilledSteps;
    // Context builds at EVERY step: anything volunteered in a free-text
    // answer is extracted and merged, so later steps never re-ask it.
    if (["symptoms", "medications", "allergies", "conditions", "speciality"].includes(step)) {
      const volunteered = step === "speciality" ? a.specialityDetails
        : a[step as "symptoms" | "medications" | "allergies" | "conditions"];
      if (volunteered.trim()) {
        const r = extractPrefill(volunteered, a);
        if (Object.keys(r.patch).length) setA((p) => ({ ...p, ...r.patch }));
        filled = [...new Set([...filled, ...r.filledSteps])];
        setPrefilledSteps(filled);
        if (r.redFlags.length) setRedFlagConfirmPending(true);
      }
    }
    if (step === "chiefComplaint") {
      const detected = detectProtocolSymptoms(complaintText);
      const fp = prefillFollowups(complaintText, detected);
      const remaining = visibleFollowups(detected, fp.answers, fp.skippedKeys);
      setFollowSkipped(fp.skippedKeys);
      setFollowIdx(0);
      setA((p) => ({ ...p, detectedSymptoms: detected,
        followupAnswers: { ...fp.answers, ...p.followupAnswers } }));
      // Smart pre-fill: answers already given in voice/text fill later steps.
      const result = extractPrefill(complaintText, a);
      if (Object.keys(result.patch).length) setA((p) => ({ ...p, ...result.patch }));
      filled = remaining.length ? result.filledSteps : [...result.filledSteps, "followups" as StepId];
      setPrefilledSteps(filled);
      setRedFlagConfirmPending(result.redFlags.length > 0);
    }
    setDirection(1);
    setStepIdx((i) => findNextStepIndex(i, filled, steps));
  }, [step, a, complaintText, prefilledSteps, redFlagConfirmPending, t, patientRef, onComplete, config, steps, followQ, followIdx, followQuestions.length]);

  const back = useCallback(() => {
    window.clearTimeout(advanceTimer.current);
    setError("");
    if (brief) { setBrief(null); return; }
    setDirection(-1);
    if (step === "followups" && followIdx > 0) { setFollowIdx(followIdx - 1); return; }
    setStepIdx((i) => findPrevStepIndex(i, prefilledSteps, steps));
  }, [brief, prefilledSteps, steps, step, followIdx]);

  const chooseLanguage = (id: Language) => {
    set({ language: id });
    setError(""); setVoiceNote("");
    onLanguageChange?.(id);
    // Typeform single-choice auto-advance
    window.clearTimeout(advanceTimer.current);
    advanceTimer.current = window.setTimeout(() => {
      setDirection(1);
      setStepIdx(1);
    }, 300);
  };

  const toggleRedFlag = (opt: RedFlagId) => {
    setRedFlagConfirmPending(false);
    set({
      redFlagChecks: opt === "none" && !a.redFlagChecks.includes(opt) ? [opt]
        : a.redFlagChecks.includes(opt) ? a.redFlagChecks.filter((r) => r !== opt)
        : [...a.redFlagChecks.filter((r) => r !== "none"), opt],
    });
  };

  // Keyboard: Enter continues (Shift+Enter = newline in long text),
  // letter keys pick choices, number keys pick severity.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (brief) return;
      const target = e.target as HTMLElement | null;
      const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA");
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void next();
        return;
      }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      const letterIdx = LETTERS.indexOf(e.key.toUpperCase());
      if (step === "language" && letterIdx >= 0 && letterIdx < langs.length) chooseLanguage(langs[letterIdx].id);
      else if (step === "redFlags" && letterIdx >= 0 && letterIdx < redFlagOptions.length) toggleRedFlag(redFlagOptions[letterIdx]);
      else if (step === "consent" && letterIdx === 0) set({ consent: !a.consent });
      else if (step === "durationSeverity" && /^[1-5]$/.test(e.key)) set({ severity: Number(e.key) as IntakeAnswers["severity"] });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [next, step, a.consent, a.redFlagChecks, brief]);

  // Record-until-stop: press to start, stays active (continuous +
  // interim results, auto-restart on browser silence) until the patient
  // taps stop; then the transcript is shown editable before continuing.
  const toggleVoice = () => {
    if (listening) {
      wantListening.current = false;
      recogRef.current?.stop();
      setListening(false);
      setInterim("");
      return;
    }
    const SR = (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
      .SpeechRecognition ?? (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    if (!SR) { setVoiceNote(t.voiceUnavailable); return; }
    const recog = new (SR as new () => {
      lang: string; interimResults: boolean; continuous: boolean; stop: () => void; start: () => void;
      onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
      onend: (() => void) | null; onerror: (() => void) | null;
    })();
    recog.lang = LANGS.find((l) => l.id === a.language)?.speech ?? "en-IN";
    recog.continuous = true;
    recog.interimResults = true;
    recog.onresult = (e) => {
      let finalText = ""; let interimText = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalText += r[0].transcript + " ";
        else interimText += r[0].transcript;
      }
      setInterim(interimText.trim());
      if (finalText.trim()) {
        setA((p) => {
          const transcript = `${p.voiceTranscript} ${finalText.trim()}`.trim();
          return { ...p, voiceTranscript: transcript,
            chiefComplaint: p.chiefComplaint && p.chiefComplaint !== p.voiceTranscript
              ? p.chiefComplaint : transcript };
        });
      }
    };
    recog.onend = () => {
      // Browser stopped on silence — restart unless the patient tapped stop.
      if (wantListening.current) { try { recog.start(); return; } catch { /* fall through */ } }
      setListening(false); setInterim("");
    };
    recog.onerror = () => {
      if (!wantListening.current) { setListening(false); setVoiceNote(t.voiceFailed); }
    };
    recogRef.current = recog;
    wantListening.current = true;
    setRecordSecs(0);
    setListening(true);
    recog.start();
  };
  useEffect(() => {
    if (!listening) return;
    const id = window.setInterval(() => setRecordSecs((v) => v + 1), 1000);
    return () => window.clearInterval(id);
  }, [listening]);

  const onFiles = (files: FileList | null) => {
    if (!files) return;
    const uploads = [...a.uploads];
    for (const f of Array.from(files)) {
      const err = validateUpload(f, uploads, a.language);
      if (err) { setError(err); return; }
      uploads.push({ name: f.name, type: f.type, size: f.size, kind: classifyUpload(f.name) });
    }
    setError(""); set({ uploads });
  };

  const progress = brief || submitted ? 100 : ((stepIdx + 1) / steps.length) * 100;

  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-background text-foreground" lang={a.language}>
      {/* progress bar, Typeform-style */}
      <div className="fixed inset-x-0 top-0 z-20 h-1 bg-primary/15" role="progressbar"
        aria-label={t.progressLabel} aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full bg-primary transition-all duration-500 ease-out" style={{ width: `${progress}%` }} />
      </div>
      <header className="flex items-center justify-between px-5 pt-5 sm:px-8">
        <span className="text-sm font-bold tracking-tight">DATAelixAIr <span className="font-normal text-muted-foreground">· {config.clinicName} · {SPECIALITY_PRESETS[config.speciality].label}</span></span>
        <span className="text-xs text-muted-foreground">{t.questionOf(Math.min(stepIdx + 1, steps.length), steps.length)}</span>
      </header>

      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col justify-center px-6 py-16 sm:px-10">
        {submitted ? (
          <div key="submitted" className="space-y-4 text-center motion-safe:animate-typeform-in">
            <Check className="mx-auto h-14 w-14 text-primary" />
            <p className="text-2xl font-semibold">{t.briefPrepared}</p>
            <p className="text-muted-foreground">You may close this page. This link has now been used and cannot be opened again.</p>
          </div>
        ) : brief ? (
          <div key="brief" className="space-y-5 motion-safe:animate-typeform-in">
            <p className="flex items-center gap-2 text-lg"><Check className="h-5 w-5 text-primary" /> {t.briefPrepared}</p>
            <PreVisitBriefCard brief={brief} sections={config.briefSections} doctor={{ id: "doctor-demo-1", name: config.doctorName }} />
          </div>
        ) : (
          <div key={step} className={direction === 1 ? "motion-safe:animate-typeform-in" : "motion-safe:animate-typeform-in-back"}>
            <div className="flex items-start gap-3">
              <span className="mt-2 shrink-0 text-sm font-medium text-primary sm:mt-3">
                {stepIdx + 1} <span aria-hidden>→</span>
              </span>
              <div className="min-w-0 flex-1">
                <h1 className="text-2xl font-normal leading-snug sm:text-[32px] sm:leading-[1.3]">
                  {step === "speciality" ? config.specialityQuestion[a.language]
                    : step === "followups" && followQ ? followQ.text[a.language] : t.questions[step]}
                </h1>
                {step === "speciality" && config.focusAreas.length > 0 && (
                  <p className="mt-3 text-sm text-muted-foreground">{config.focusAreas.join(" · ")}</p>
                )}
                {step === "language" && <p className="mt-3 text-xs text-muted-foreground">{t.pageIntro}</p>}
                {(step === "language" || step === "consent") && (
                  <p className="mt-2 text-sm text-muted-foreground">{t.chooseOne}</p>
                )}
                {step === "redFlags" && <p className="mt-2 text-sm text-muted-foreground">{t.chooseMany}</p>}
                {step === "redFlags" && redFlagConfirmPending && (
                  <p className="mt-2 text-sm font-medium text-primary">{t.confirmRedFlagsNote}</p>
                )}

                <div className="mt-8">
                  {step === "language" && (
                    <div className="max-w-md space-y-2">
                      {langs.map((l, i) => (
                        <Choice key={l.id} letter={LETTERS[i]} label={l.label} lang={l.id}
                          selected={a.language === l.id} onClick={() => chooseLanguage(l.id)} />
                      ))}
                    </div>
                  )}

                  {step === "chiefComplaint" && (
                    <div className="space-y-4">
                      <TypeaheadTextarea step="chiefComplaint" rows={2} value={a.chiefComplaint}
                        placeholder={t.typePlaceholder} ariaLabel={t.chiefComplaintLabel}
                        language={a.language} speciality={config.speciality}
                        onChange={(v) => set({ chiefComplaint: v })} />
                      <button type="button" onClick={toggleVoice}
                        className="inline-flex items-center gap-2 rounded-md border border-primary/40 bg-primary/[0.03] px-4 py-2 text-base text-primary transition hover:bg-primary/10">
                        {listening ? <Square className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                        {listening ? t.stop : t.speak}
                      </button>
                      {listening && (
                        <p className="flex items-center gap-2 text-sm font-medium text-primary" role="status">
                          <span className="relative flex h-3 w-3">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-60 motion-reduce:animate-none" />
                            <span className="relative inline-flex h-3 w-3 rounded-full bg-red-600" />
                          </span>
                          {Math.floor(recordSecs / 60)}:{String(recordSecs % 60).padStart(2, "0")}
                          {interim ? ` · ${interim}` : ""}
                        </p>
                      )}
                      {a.voiceTranscript && !listening && (
                        <label className="block text-sm text-muted-foreground">
                          {t.heard("")}
                          <textarea rows={2} value={a.voiceTranscript} aria-label={t.heard("")}
                            className={underline + " mt-1 text-base sm:text-lg"}
                            onChange={(e) => set({ voiceTranscript: e.target.value, chiefComplaint: e.target.value })} />
                        </label>
                      )}
                      {voiceNote && <p className="text-sm text-muted-foreground">{voiceNote}</p>}
                    </div>
                  )}

                  {step === "followups" && followQ && (
                    <div className="max-w-lg space-y-2">
                      <p className="pb-1 text-sm text-muted-foreground">
                        {followQ.symptomLabel[a.language]} · {followIdx + 1}/{followQuestions.length}
                        {followQ.confirmRequired ? " · " + t.confirmRedFlagsNote : ""}
                      </p>
                      {followQ.options.map((opt, i) => {
                        const current = (a.followupAnswers[followQ.key] ?? "").split(",").filter(Boolean);
                        const selected = current.includes(opt.value);
                        return (
                          <Choice key={opt.value} letter={LETTERS[i]} label={opt.label[a.language]}
                            selected={selected}
                            onClick={() => {
                              const nextVals = followQ.multi
                                ? selected ? current.filter((v) => v !== opt.value) : [...current, opt.value]
                                : [opt.value];
                              set({ followupAnswers: { ...a.followupAnswers, [followQ.key]: nextVals.join(",") } });
                              setError("");
                            }} />
                        );
                      })}
                    </div>
                  )}

                  {step === "durationSeverity" && (
                    <div className="space-y-10">
                      {buildContext(a).duration.status === "confirm" && (
                        <p className="text-sm font-medium text-primary">
                          {a.duration} — {t.confirmRedFlagsNote}
                        </p>
                      )}
                      <input autoFocus value={a.duration} placeholder={t.durationPlaceholder} aria-label={t.durationLabel}
                        className={underline} onChange={(e) => set({ duration: e.target.value })} />
                      <div>
                        <div className="flex max-w-md gap-2" role="radiogroup" aria-label={t.severityLabel}>
                          {[1, 2, 3, 4, 5].map((n) => (
                            <button key={n} type="button" aria-pressed={a.severity === n}
                              onClick={() => set({ severity: n as IntakeAnswers["severity"] })}
                              className={`flex h-12 flex-1 items-center justify-center rounded-md border text-lg transition ${
                                a.severity === n
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-primary/40 bg-primary/[0.03] text-primary hover:bg-primary/10"
                              }`}>
                              {n}
                            </button>
                          ))}
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">{t.severityHint}</p>
                      </div>
                    </div>
                  )}

                  {step === "redFlags" && (
                    <div className="max-w-lg space-y-2">
                      {redFlagOptions.map((opt, i) => (
                        <Choice key={opt} letter={LETTERS[i]} label={t.redFlags[opt]}
                          selected={a.redFlagChecks.includes(opt)} onClick={() => toggleRedFlag(opt)} />
                      ))}
                      <p className="pt-3 text-sm text-muted-foreground">{t.emergencyNote}</p>
                    </div>
                  )}

                  {(["symptoms", "medications", "allergies", "conditions"] as const).includes(step as "symptoms") && (
                    <TypeaheadTextarea step={step as SuggestionStep} rows={2} ariaLabel={t.questions[step]}
                      placeholder={t.placeholders[step as keyof typeof t.placeholders]}
                      language={a.language} speciality={config.speciality}
                      value={a[step as "symptoms" | "medications" | "allergies" | "conditions"]}
                      onChange={(v) => set({ [step]: v } as Partial<IntakeAnswers>)} />
                  )}

                  {step === "speciality" && (
                    <TypeaheadTextarea step="speciality" rows={3} ariaLabel={config.specialityQuestion[a.language]}
                      placeholder={config.specialityPlaceholder[a.language]}
                      language={a.language} speciality={config.speciality}
                      value={a.specialityDetails}
                      onChange={(v) => set({ specialityDetails: v })} />
                  )}

                  {step === "uploads" && (
                    <div className="space-y-4">
                      <label htmlFor="intake-files"
                        className="flex max-w-lg cursor-pointer items-center gap-3 rounded-md border border-dashed border-primary/50 bg-primary/[0.03] px-4 py-6 text-base text-primary transition hover:bg-primary/10">
                        <FileUp className="h-5 w-5 shrink-0" /> {t.addFiles}
                      </label>
                      <input id="intake-files" type="file" multiple accept=".pdf,image/jpeg,image/png,image/webp" className="hidden"
                        onChange={(e) => onFiles(e.target.files)} />
                      <ul className="max-w-lg space-y-2">
                        {a.uploads.map((u) => (
                          <li key={u.name} className="flex items-center justify-between rounded-md border border-primary/30 px-3 py-2 text-sm">
                            <span>{u.name} · {t.uploadKinds[u.kind]} · {(u.size / 1024).toFixed(0)} KB</span>
                            <button aria-label={t.removeFile(u.name)} onClick={() => set({ uploads: a.uploads.filter((x) => x.name !== u.name) })}>
                              <X className="h-4 w-4" />
                            </button>
                          </li>
                        ))}
                      </ul>
                      <p className="text-sm text-muted-foreground">{t.uploadDemoNote}</p>
                    </div>
                  )}

                  {step === "consent" && (
                    <div className="max-w-lg">
                      <Choice letter="A" label={t.consent} selected={a.consent}
                        onClick={() => set({ consent: !a.consent })} />
                    </div>
                  )}

                  {step === "review" && (
                    <dl className="space-y-3 text-base">
                      {([
                        ["chiefComplaint", t.reviewLabels.complaint, a.chiefComplaint || a.voiceTranscript],
                        ["followups", t.reviewLabels.followups,
                          historyLines(a.detectedSymptoms, a.followupAnswers)
                            .map((h) => `${h.symptom}: ${h.answer}`).join("; ") || "—"],
                        ["durationSeverity", t.reviewLabels.durationSeverity, `${a.duration} · ${a.severity}/5`],
                        ["redFlags", t.reviewLabels.redFlags, a.redFlagChecks.map((r) => t.redFlags[r]).join(", ")],
                        ["symptoms", t.reviewLabels.symptoms, a.symptoms || "—"],
                        ["medications", t.reviewLabels.medications, a.medications || t.noneStatedDoctorConfirm],
                        ["allergies", t.reviewLabels.allergies, a.allergies || t.noneStatedDoctorConfirm],
                        ["conditions", t.reviewLabels.conditions, a.conditions || "—"],
                        ["speciality", t.reviewLabels.speciality, a.specialityDetails || "—"],
                        ["uploads", t.reviewLabels.documents, a.uploads.map((u) => u.name).join(", ") || t.none],
                      ] as [StepId, string, string][])
                        .filter(([editStep]) => steps.includes(editStep) || editStep === "chiefComplaint")
                        .map(([editStep, k, v]) => (
                        <div key={k} className="flex items-baseline gap-4 border-b border-border/60 pb-2">
                          <dt className="w-40 shrink-0 font-medium">{k}</dt>
                          <dd className="flex-1 text-muted-foreground">{v}</dd>
                          <button type="button" className="shrink-0 text-sm font-medium text-primary hover:underline"
                            onClick={() => { setDirection(-1); setStepIdx(Math.max(0, steps.indexOf(editStep))); }}>
                            {t.edit}
                          </button>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>

                {error && (
                  <p role="alert" className="mt-5 inline-block rounded bg-destructive/10 px-3 py-1.5 text-sm text-destructive">
                    {error}
                  </p>
                )}

                <div className="mt-10 flex items-center gap-3">
                  <button type="button" onClick={() => void next()}
                    className="inline-flex items-center gap-2 rounded-md bg-primary px-6 py-2.5 text-base font-semibold text-primary-foreground shadow-sm transition hover:brightness-110 active:scale-[0.98]">
                    {step === "review" ? t.prepareBrief : t.ok}
                    {step !== "review" && <Check className="h-4 w-4" strokeWidth={3} />}
                  </button>
                  <span className="hidden text-xs text-muted-foreground sm:inline">{t.pressEnter}</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Typeform chevron navigation, bottom-right */}
      <nav className="fixed bottom-5 right-5 z-20 flex overflow-hidden rounded-md border border-border bg-background shadow-sm sm:bottom-8 sm:right-8"
        aria-label={t.progressLabel}>
        <button type="button" onClick={back} disabled={stepIdx === 0 && !brief} aria-label={t.back}
          className="flex h-9 w-10 items-center justify-center text-primary transition hover:bg-primary/10 disabled:opacity-30">
          <ChevronUp className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => void next()} disabled={!!brief} aria-label={t.next}
          className="flex h-9 w-10 items-center justify-center border-l border-border text-primary transition hover:bg-primary/10 disabled:opacity-30">
          <ChevronDown className="h-5 w-5" />
        </button>
      </nav>
    </div>
  );
}
