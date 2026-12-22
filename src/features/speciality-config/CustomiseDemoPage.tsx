import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Activity, Baby, Building2, Check, ChevronRight, ClipboardList, Code2, Copy,
  FileText, Flower2, Globe2, HeartPulse, ListChecks, Lock, Mic, Play,
  RotateCcw, ShieldCheck, Smartphone, Stethoscope, TriangleAlert,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import SEO from "@/components/SEO";
import { RED_FLAG_OPTIONS, STEPS, type RedFlagId, type StepId } from "../intake-flow/flow";
import { INTAKE_STRINGS } from "../intake-flow/i18n";
import type { Language } from "../previsit-brief/types";
import {
  ALL_LANGUAGES, BRIEF_SECTIONS, LOCKED_BRIEF_SECTIONS, LOCKED_STEPS,
  SPECIALITY_IDS, SPECIALITY_PRESETS, encodeConfigParam, loadStoredConfig,
  resolveConfig, saveStoredConfig, stepsForConfig,
  type BriefSectionId, type ConfigLayer, type ResolvedConfig, type SpecialityId, type StoredConfig,
} from "./config";

// Clinic customisation settings (modern SaaS layout): preset gallery on top,
// settings cards on the left, a sticky live phone preview on the right that
// reflects every toggle as the doctor makes it. Edits are saved as the doctor
// layer over clinic base + preset (doctor wins). Safety items are locked and
// cannot be switched off — guardrails also live in resolveConfig(), so a
// hand-edited config cannot disable consent, red flags, the interaction
// check or sign-off. Demo/local only (localStorage); production stores the
// same JSON per clinic/doctor in the database.

const STEP_LABELS: Record<StepId, string> = {
  language: "Language", chiefComplaint: "Chief complaint (voice/text)", followups: "Doctor-style follow-up questions",
  durationSeverity: "Duration & severity", redFlags: "Red-flag checklist",
  symptoms: "Other symptoms", medications: "Medicines", allergies: "Allergies",
  conditions: "Long-term conditions", familySocial: "Family/social history", speciality: "Speciality question",
  uploads: "Upload prescriptions/reports", consent: "Consent", review: "Review",
};
const SECTION_LABELS: Record<BriefSectionId, string> = {
  summary: "Summary", redFlags: "Red-flag alerts", symptoms: "Symptoms",
  medications: "Medications", allergiesConditions: "Allergies & conditions",
  interaction: "Interaction check", timeline: "Timeline", signOff: "Doctor sign-off", audit: "Audit ledger",
};
const LANG_LABELS: Record<Language, string> = { en: "English", te: "తెలుగు", hi: "हिन्दी" };
const LANG_NAMES: Record<Language, string> = { en: "English", te: "Telugu", hi: "Hindi" };

const PRESET_ICONS: Record<SpecialityId, typeof Stethoscope> = {
  gp: Stethoscope, diabetes: Activity, cardiology: HeartPulse,
  paediatrics: Baby, gynae: Flower2,
};
const PRESET_ACCENTS: Record<SpecialityId, string> = {
  gp: "from-sky-500/15 to-sky-500/5 text-sky-600 dark:text-sky-400",
  diabetes: "from-violet-500/15 to-violet-500/5 text-violet-600 dark:text-violet-400",
  cardiology: "from-rose-500/15 to-rose-500/5 text-rose-600 dark:text-rose-400",
  paediatrics: "from-amber-500/15 to-amber-500/5 text-amber-600 dark:text-amber-400",
  gynae: "from-fuchsia-500/15 to-fuchsia-500/5 text-fuchsia-600 dark:text-fuchsia-400",
};

function SectionCard({ icon: Icon, title, description, badge, children }: {
  icon: typeof Stethoscope; title: string; description: string; badge?: string; children: ReactNode;
}) {
  return (
    <section className="overflow-hidden rounded-2xl border border-border/70 bg-card shadow-[0_1px_2px_hsl(var(--foreground)/0.04)]">
      <header className="flex items-start gap-3 border-b border-border/60 px-5 py-4">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-[15px] font-semibold tracking-tight">{title}</h2>
          <p className="mt-0.5 text-[13px] leading-snug text-muted-foreground">{description}</p>
        </div>
        {badge && (
          <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-[11px] font-medium tabular-nums text-muted-foreground">
            {badge}
          </span>
        )}
      </header>
      <div className="px-5 py-3">{children}</div>
    </section>
  );
}

function ToggleRow({ label, hint, checked, locked, onChange }: {
  label: string; hint?: string; checked: boolean; locked?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="-mx-2 flex items-center justify-between gap-3 rounded-xl px-2 py-2.5 transition-colors hover:bg-muted/50">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium leading-tight">
          {label}
          {locked && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              <Lock className="h-3 w-3" /> Safety locked
            </span>
          )}
        </p>
        {hint && <p className="mt-0.5 truncate text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch checked={checked} disabled={locked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

const toggleIn = <T,>(xs: T[], x: T, on: boolean): T[] =>
  on ? [...new Set([...xs, x])] : xs.filter((y) => y !== x);

/** Live phone preview: what the patient sees, updating with every toggle. */
function PhonePreview({ effective, previewLink }: { effective: ResolvedConfig; previewLink: string }) {
  const [tab, setTab] = useState<"patient" | "brief">("patient");
  const lang = effective.defaultLanguage;
  const strings = INTAKE_STRINGS[lang];
  const steps = stepsForConfig(effective);
  const preset = SPECIALITY_PRESETS[effective.speciality];

  return (
    <div className="lg:sticky lg:top-20">
      <div className="mb-3 flex items-center justify-between">
        <p className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <Smartphone className="h-4 w-4 text-primary" /> Live preview
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
          </span>
        </p>
        <div className="flex rounded-full border border-border/70 bg-muted/60 p-0.5 text-xs font-medium" role="tablist" aria-label="Preview type">
          {(["patient", "brief"] as const).map((t) => (
            <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
              className={`rounded-full px-3 py-1 capitalize transition ${tab === t ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
              {t === "patient" ? "Patient" : "Doctor brief"}
            </button>
          ))}
        </div>
      </div>

      {/* Device frame */}
      <div className="mx-auto w-full max-w-[340px] rounded-[2.6rem] border border-foreground/15 bg-foreground/[0.04] p-2 shadow-[0_24px_50px_-20px_hsl(var(--foreground)/0.35)]">
        <div className="overflow-hidden rounded-[2.1rem] bg-background">
          <div className="relative flex items-center justify-center pt-2">
            <span className="h-5 w-24 rounded-full bg-foreground/90" aria-hidden />
          </div>

          {tab === "patient" ? (
            <div className="px-5 pb-6 pt-3">
              <p className="truncate text-[11px] font-semibold uppercase tracking-widest text-primary">
                {effective.clinicName}
              </p>
              <p className="truncate text-xs text-muted-foreground">{effective.doctorName} · {preset.label}</p>

              <div className="mt-4 flex gap-1.5" aria-label="Languages offered">
                {effective.languages.map((l) => (
                  <span key={l}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${l === lang ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {LANG_LABELS[l]}
                  </span>
                ))}
              </div>

              <div className="mt-5 h-1 overflow-hidden rounded-full bg-muted" aria-hidden>
                <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.round((2 / Math.max(steps.length, 1)) * 100)}%` }} />
              </div>
              <p className="mt-2 text-[11px] tabular-nums text-muted-foreground">
                {strings.questionOf(2, steps.length)}
              </p>

              <p className="mt-3 text-[19px] font-semibold leading-snug tracking-tight">
                <span className="mr-1.5 text-primary">2 →</span>{strings.questions.chiefComplaint}
              </p>
              <div className="mt-4 border-b-2 border-primary/60 pb-2 text-[15px] text-muted-foreground/70">
                {strings.typePlaceholder}
              </div>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-muted-foreground">
                <Mic className="h-3.5 w-3.5" /> {strings.speak}
              </span>
              <div className="mt-4 flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground">
                  {strings.ok} <Check className="h-4 w-4" />
                </span>
                <span className="text-[11px] text-muted-foreground">{strings.pressEnter}</span>
              </div>

              {effective.enabledSteps.includes("speciality") && (
                <div className="mt-5 rounded-2xl bg-muted/60 p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {preset.label} question
                  </p>
                  <p className="mt-1 text-[13px] font-medium leading-snug">{effective.specialityQuestion[lang]}</p>
                </div>
              )}

              <ol className="mt-5 space-y-1 border-t border-border/60 pt-3">
                {steps.map((step, i) => (
                  <li key={step} className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span className="w-4 text-right tabular-nums">{i + 1}</span>
                    <span className={step === "chiefComplaint" ? "font-semibold text-foreground" : undefined}>
                      {STEP_LABELS[step]}
                    </span>
                    {LOCKED_STEPS.includes(step) && <Lock className="h-3 w-3 opacity-60" aria-label="Safety locked" />}
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="px-5 pb-6 pt-3">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-primary">Pre-visit brief</p>
              <p className="mt-0.5 truncate text-sm font-semibold tracking-tight">{effective.doctorName}</p>
              <p className="truncate text-xs text-muted-foreground">{effective.clinicName} · {preset.label}</p>
              <div className="mt-4 space-y-2">
                {BRIEF_SECTIONS.filter((s) => effective.briefSections.includes(s)).map((s) => (
                  <div key={s} className="flex items-center justify-between rounded-xl border border-border/60 px-3 py-2.5">
                    <span className="text-[13px] font-medium">{SECTION_LABELS[s]}</span>
                    {LOCKED_BRIEF_SECTIONS.includes(s)
                      ? <span className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400"><Lock className="h-3 w-3" /> Locked</span>
                      : <Check className="h-3.5 w-3.5 text-primary" />}
                  </div>
                ))}
              </div>
              <p className="mt-4 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                Red-flag alerts, interaction check and sign-off can never be switched off.
              </p>
            </div>
          )}
        </div>
      </div>

      <Button asChild className="mt-4 w-full rounded-xl">
        <Link to={previewLink}><Play className="mr-2 h-4 w-4" /> Open patient intake preview</Link>
      </Button>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        {steps.length} questions · {effective.languages.map((l) => LANG_NAMES[l]).join(" / ")} · saved in this browser (demo)
      </p>
    </div>
  );
}

export default function CustomiseDemoPage() {
  const [stored, setStored] = useState<StoredConfig>(() => loadStoredConfig());
  const [copied, setCopied] = useState(false);
  const [importText, setImportText] = useState("");
  const [importError, setImportError] = useState("");
  const effective = useMemo(() => resolveConfig(stored), [stored]);
  const preset = SPECIALITY_PRESETS[effective.speciality];

  const update = (next: StoredConfig) => { setStored(next); saveStoredConfig(next); };
  const setDoctor = (patch: ConfigLayer) =>
    update({ ...stored, doctor: { ...stored.doctor, ...patch } });
  const setClinic = (patch: ConfigLayer) =>
    update({ ...stored, clinic: { ...stored.clinic, ...patch } });

  const chooseSpeciality = (id: SpecialityId) =>
    // Switching preset clears doctor clinical overrides so the new preset shows.
    update({
      clinic: stored.clinic,
      doctor: { speciality: id, clinicName: stored.doctor.clinicName, doctorName: stored.doctor.doctorName },
    });

  const previewLink = `/intake-flow?config=${encodeConfigParam(effective)}`;

  const importJson = () => {
    try {
      const parsed = JSON.parse(importText) as Partial<StoredConfig>;
      if (!parsed.doctor && !parsed.clinic) throw new Error("shape");
      update({ clinic: parsed.clinic ?? {}, doctor: parsed.doctor ?? {} });
      setImportError(""); setImportText("");
    } catch {
      setImportError("That is not valid config JSON ({ clinic, doctor } layers expected).");
    }
  };

  return (
    <div className="min-h-screen bg-[radial-gradient(60rem_30rem_at_80%_-10%,hsl(var(--primary)/0.08),transparent)]">
      <SEO title="Customise by speciality | DATAelixAIr" description="Speciality presets and clinic/doctor customisation demo." noindex />
      <div className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6">
        {/* Header */}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              Clinic settings · Customisation
            </p>
            <h1 className="mt-1.5 text-3xl font-bold tracking-tight sm:text-4xl">
              Make intake yours, {effective.doctorName.replace(/\s*\(synthetic\)\s*/i, "")}
            </h1>
            <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
              Start from a speciality preset, then fine-tune questions, red flags, brief
              sections and languages. The phone preview updates live. Inheritance:
              clinic base → speciality preset → doctor override, doctor wins.
            </p>
            <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium">
              {[
                `${stepsForConfig(effective).length} patient questions`,
                effective.languages.map((l) => LANG_NAMES[l]).join(" · "),
                preset.label,
              ].map((chip) => (
                <span key={chip} className="rounded-full border border-border/70 bg-card px-3 py-1.5">{chip}</span>
              ))}
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" /> Safety checks always on
              </span>
            </div>
          </div>
          <div className="flex shrink-0 gap-2">
            <Button variant="ghost" className="rounded-xl" onClick={() => update({ clinic: {}, doctor: {} })}>
              <RotateCcw className="mr-2 h-4 w-4" /> Reset
            </Button>
            <Button asChild variant="outline" className="rounded-xl">
              <Link to="/doctor-demo">Doctor demo <ChevronRight className="ml-1 h-4 w-4" /></Link>
            </Button>
          </div>
        </header>

        {/* Preset gallery */}
        <section aria-label="Speciality preset" className="mt-8">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold tracking-tight">Speciality preset</h2>
              <p className="text-sm text-muted-foreground">One tap sets the questions, red flags and brief for your practice.</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5" role="radiogroup" aria-label="Speciality preset">
            {SPECIALITY_IDS.map((id) => {
              const p = SPECIALITY_PRESETS[id];
              const Icon = PRESET_ICONS[id];
              const active = effective.speciality === id;
              return (
                <button key={id} type="button" role="radio" aria-checked={active} onClick={() => chooseSpeciality(id)}
                  className={`group relative overflow-hidden rounded-2xl border bg-card p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_30px_-14px_hsl(var(--foreground)/0.35)] ${active ? "border-primary shadow-[0_0_0_1px_hsl(var(--primary)),0_12px_30px_-14px_hsl(var(--primary)/0.5)]" : "border-border/70"}`}>
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${PRESET_ACCENTS[id]}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  {active && (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary-foreground">
                      <Check className="h-3 w-3" /> Active
                    </span>
                  )}
                  <p className="mt-3 text-[15px] font-semibold leading-tight tracking-tight">{p.label}</p>
                  <p className="mt-1 line-clamp-3 text-[13px] leading-snug text-muted-foreground">{p.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {p.focusAreas.slice(0, 3).map((f) => (
                      <span key={f} className="rounded-full bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground">{f}</span>
                    ))}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Settings + live preview */}
        <div className="mt-8 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
          <div className="space-y-5">
            <SectionCard icon={Building2} title="Clinic & doctor"
              description="Names patients see, and the languages your clinic offers.">
              <div className="grid gap-4 pt-1 sm:grid-cols-2">
                <label className="text-sm font-medium">Clinic name
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">clinic layer</span>
                  <Input className="mt-1.5 rounded-xl" value={effective.clinicName}
                    onChange={(e) => setClinic({ clinicName: e.target.value })} /></label>
                <label className="text-sm font-medium">Doctor name
                  <span className="ml-1.5 text-xs font-normal text-muted-foreground">doctor layer</span>
                  <Input className="mt-1.5 rounded-xl" value={effective.doctorName}
                    onChange={(e) => setDoctor({ doctorName: e.target.value })} /></label>
              </div>
              <div className="mt-4 border-t border-border/60 pt-2">
                <p className="flex items-center gap-2 px-0 py-1 text-sm font-medium">
                  <Globe2 className="h-4 w-4 text-muted-foreground" /> Languages offered
                </p>
                {ALL_LANGUAGES.map((l) => (
                  <ToggleRow key={l} label={`${LANG_LABELS[l]} · ${LANG_NAMES[l]}`}
                    hint={effective.defaultLanguage === l ? "Opens in this language" : undefined}
                    checked={effective.languages.includes(l)}
                    locked={effective.languages.length === 1 && effective.languages.includes(l)}
                    onChange={(on) => setDoctor({ languages: toggleIn(effective.languages, l, on) })} />
                ))}
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="text-sm text-muted-foreground">Default language</span>
                  <div className="flex rounded-full border border-border/70 bg-muted/60 p-0.5" role="radiogroup" aria-label="Default language">
                    {effective.languages.map((l) => (
                      <button key={l} type="button" role="radio" aria-checked={effective.defaultLanguage === l}
                        onClick={() => setDoctor({ defaultLanguage: l })}
                        className={`rounded-full px-3.5 py-1.5 text-[13px] font-medium transition ${effective.defaultLanguage === l ? "bg-background shadow-sm" : "text-muted-foreground hover:text-foreground"}`}>
                        {LANG_LABELS[l]}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </SectionCard>

            <SectionCard icon={ListChecks} title="Patient questions"
              description="What patients are asked before the visit, in flow order."
              badge={`${stepsForConfig(effective).length} of ${STEPS.length} shown`}>
              {STEPS.map((step) => (
                <ToggleRow key={step} label={STEP_LABELS[step]}
                  hint={step === "speciality" ? effective.specialityQuestion.en : undefined}
                  checked={effective.enabledSteps.includes(step)}
                  locked={LOCKED_STEPS.includes(step)}
                  onChange={(on) => setDoctor({ enabledSteps: toggleIn(effective.enabledSteps, step, on) })} />
              ))}
              <label className="mt-3 block border-t border-border/60 pt-4 text-sm font-medium">
                Speciality question
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">English — Telugu/Hindi from preset</span>
                <Input className="mt-1.5 rounded-xl" value={effective.specialityQuestion.en}
                  onChange={(e) => setDoctor({
                    specialityQuestion: { ...effective.specialityQuestion, en: e.target.value },
                  })} /></label>
            </SectionCard>

            <SectionCard icon={TriangleAlert} title="Red-flag checklist"
              description={`Choices patients can tap. Preset for ${preset.label} is pre-selected.`}
              badge={`${effective.redFlagOptions.length} choices`}>
              <div className="grid sm:grid-cols-2 sm:gap-x-6">
                {RED_FLAG_OPTIONS.map((id: RedFlagId) => (
                  <ToggleRow key={id} label={INTAKE_STRINGS.en.redFlags[id]}
                    checked={effective.redFlagOptions.includes(id)}
                    locked={id === "none"}
                    onChange={(on) => setDoctor({ redFlagOptions: toggleIn(effective.redFlagOptions, id, on) })} />
                ))}
              </div>
              <p className="mt-3 flex items-start gap-2 rounded-xl bg-sky-500/[0.07] px-3.5 py-3 text-[13px] leading-snug text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
                Hiding a choice never hides the risk: engine red-flag detection still runs on
                everything the patient says or types.
              </p>
            </SectionCard>

            <SectionCard icon={FileText} title="Doctor brief sections"
              description="What appears on your one-page brief before the consultation."
              badge={`${effective.briefSections.length} of ${BRIEF_SECTIONS.length} shown`}>
              <div className="grid sm:grid-cols-2 sm:gap-x-6">
                {BRIEF_SECTIONS.map((id) => (
                  <ToggleRow key={id} label={SECTION_LABELS[id]}
                    checked={effective.briefSections.includes(id)}
                    locked={LOCKED_BRIEF_SECTIONS.includes(id)}
                    onChange={(on) => setDoctor({ briefSections: toggleIn(effective.briefSections, id, on) })} />
                ))}
              </div>
            </SectionCard>

            {/* Advanced: config JSON */}
            <details className="group overflow-hidden rounded-2xl border border-border/70 bg-card">
              <summary className="flex cursor-pointer list-none items-center gap-3 px-5 py-4 [&::-webkit-details-marker]:hidden">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Code2 className="h-[18px] w-[18px]" />
                </span>
                <span className="flex-1">
                  <span className="block text-[15px] font-semibold tracking-tight">Advanced · config JSON</span>
                  <span className="block text-[13px] text-muted-foreground">
                    Version {effective.version} · the same document production stores per clinic/doctor.
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 text-muted-foreground transition-transform group-open:rotate-90" />
              </summary>
              <div className="space-y-3 border-t border-border/60 px-5 py-4">
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" className="rounded-lg" onClick={() => {
                    void navigator.clipboard?.writeText(JSON.stringify(stored, null, 2));
                    setCopied(true); setTimeout(() => setCopied(false), 2000);
                  }}><Copy className="mr-1.5 h-4 w-4" /> {copied ? "Copied" : "Copy layers JSON"}</Button>
                  <Button asChild size="sm" className="rounded-lg"><Link to={previewLink}>Preview as patient</Link></Button>
                </div>
                <p className="flex items-start gap-2 text-[13px] leading-snug text-muted-foreground">
                  <ClipboardList className="mt-0.5 h-4 w-4 shrink-0" />
                  The preview link carries this exact config; a saved config also applies to
                  plain /intake-flow in this browser. Demo only — no real patient details.
                </p>
                <pre className="max-h-80 overflow-auto rounded-xl bg-foreground/[0.04] p-4 font-mono text-xs leading-relaxed">{JSON.stringify(effective, null, 2)}</pre>
                <div>
                  <label className="text-sm font-medium" htmlFor="import-config">Import layers JSON</label>
                  <textarea id="import-config" rows={3} value={importText} onChange={(e) => setImportText(e.target.value)}
                    placeholder='{"clinic":{"clinicName":"…"},"doctor":{"speciality":"diabetes"}}'
                    className="mt-1.5 w-full rounded-xl border border-border bg-background p-3 font-mono text-xs outline-none focus:ring-2 focus:ring-ring" />
                  {importError && <p role="alert" className="mt-1.5 text-sm text-destructive">{importError}</p>}
                  <Button className="mt-2 rounded-lg" variant="outline" size="sm" onClick={importJson} disabled={!importText.trim()}>
                    Import config
                  </Button>
                </div>
              </div>
            </details>
          </div>

          <PhonePreview effective={effective} previewLink={previewLink} />
        </div>
      </div>
    </div>
  );
}
