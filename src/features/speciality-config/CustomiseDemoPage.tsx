import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, Copy, Lock, RotateCcw, Settings2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
  type BriefSectionId, type ConfigLayer, type SpecialityId, type StoredConfig,
} from "./config";

// Admin/demo customisation: pick a speciality preset, then toggle questions,
// red-flag choices, brief sections and languages. Edits are saved as the
// doctor layer over clinic base + preset (doctor wins). Safety items are
// locked and cannot be switched off. Demo/local only (localStorage);
// production stores the same JSON per clinic/doctor in the database.

const STEP_LABELS: Record<StepId, string> = {
  language: "Language", chiefComplaint: "Chief complaint (voice/text)",
  durationSeverity: "Duration & severity", redFlags: "Red-flag checklist",
  symptoms: "Other symptoms", medications: "Medicines", allergies: "Allergies",
  conditions: "Long-term conditions", speciality: "Speciality question",
  uploads: "Upload prescriptions/reports", consent: "Consent", review: "Review",
};
const SECTION_LABELS: Record<BriefSectionId, string> = {
  summary: "Summary", redFlags: "Red-flag alerts", symptoms: "Symptoms (SNOMED)",
  medications: "Medications", allergiesConditions: "Allergies & conditions",
  interaction: "Interaction check", timeline: "Timeline", signOff: "Doctor sign-off", audit: "Audit ledger",
};
const LANG_LABELS: Record<Language, string> = { en: "English", te: "తెలుగు Telugu", hi: "हिन्दी Hindi" };

function ToggleRow({ label, hint, checked, locked, onChange }: {
  label: string; hint?: string; checked: boolean; locked?: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-b border-border/60 py-2 last:border-0">
      <div className="min-w-0">
        <p className="flex items-center gap-1.5 text-sm font-medium">
          {label}
          {locked && <Lock className="h-3.5 w-3.5 text-muted-foreground" aria-label="Locked for safety" />}
        </p>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      <Switch checked={checked} disabled={locked} onCheckedChange={onChange} aria-label={label} />
    </div>
  );
}

const toggleIn = <T,>(xs: T[], x: T, on: boolean): T[] =>
  on ? [...new Set([...xs, x])] : xs.filter((y) => y !== x);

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
    <div className="mx-auto max-w-6xl px-3 py-5 sm:px-4">
      <SEO title="Customise by speciality | DATAelixAIr" description="Speciality presets and clinic/doctor customisation demo." noindex />
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Settings2 className="h-6 w-6 text-primary" /> Customise for your clinic</h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Pick a speciality preset, then toggle questions, red flags, brief sections and languages.
            Inheritance: <strong>clinic base → speciality preset → doctor override</strong> (doctor wins).
            Safety items are locked — customisation never disables consent, red flags, interaction check or sign-off.
            Demo only: saved in this browser; production stores the same JSON per clinic/doctor.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => update({ clinic: {}, doctor: {} })}>
            <RotateCcw className="mr-2 h-4 w-4" /> Reset
          </Button>
          <Button asChild><Link to={previewLink}>Open patient intake preview</Link></Button>
          <Button asChild variant="outline"><Link to="/doctor-demo">Doctor demo</Link></Button>
        </div>
      </header>

      {/* Speciality presets */}
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5" role="radiogroup" aria-label="Speciality preset">
        {SPECIALITY_IDS.map((id) => {
          const p = SPECIALITY_PRESETS[id];
          const active = effective.speciality === id;
          return (
            <button key={id} type="button" role="radio" aria-checked={active} onClick={() => chooseSpeciality(id)}
              className={`rounded-xl border p-3 text-left transition ${active ? "border-primary bg-primary/5 shadow-[inset_0_0_0_1px_hsl(var(--primary))]" : "border-border bg-card hover:border-primary/50"}`}>
              <p className="flex items-center justify-between font-semibold">{p.label}{active && <Check className="h-4 w-4 text-primary" />}</p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{p.description}</p>
              <div className="mt-2 flex flex-wrap gap-1">
                {p.focusAreas.map((f) => <Badge key={f} variant="outline" className="text-[10px]">{f}</Badge>)}
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Clinic & doctor</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Clinic name (clinic layer)
                <Input className="mt-1" value={effective.clinicName}
                  onChange={(e) => setClinic({ clinicName: e.target.value })} /></label>
              <label className="text-sm">Doctor name (doctor layer)
                <Input className="mt-1" value={effective.doctorName}
                  onChange={(e) => setDoctor({ doctorName: e.target.value })} /></label>
              <div className="sm:col-span-2">
                <p className="mb-1 text-sm font-medium">Languages offered</p>
                {ALL_LANGUAGES.map((l) => (
                  <ToggleRow key={l} label={LANG_LABELS[l]}
                    hint={effective.defaultLanguage === l ? "Default language" : undefined}
                    checked={effective.languages.includes(l)}
                    locked={effective.languages.length === 1 && effective.languages.includes(l)}
                    onChange={(on) => setDoctor({ languages: toggleIn(effective.languages, l, on) })} />
                ))}
                <label className="mt-2 block text-sm">Default language
                  <select aria-label="Default language" className="mt-1 w-full rounded-md border bg-background p-2"
                    value={effective.defaultLanguage}
                    onChange={(e) => setDoctor({ defaultLanguage: e.target.value as Language })}>
                    {effective.languages.map((l) => <option key={l} value={l}>{LANG_LABELS[l]}</option>)}
                  </select></label>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Patient questions ({stepsForConfig(effective).length} shown)</CardTitle></CardHeader>
            <CardContent>
              {STEPS.map((step) => (
                <ToggleRow key={step} label={STEP_LABELS[step]}
                  hint={step === "speciality" ? effective.specialityQuestion.en : undefined}
                  checked={effective.enabledSteps.includes(step)}
                  locked={LOCKED_STEPS.includes(step)}
                  onChange={(on) => setDoctor({ enabledSteps: toggleIn(effective.enabledSteps, step, on) })} />
              ))}
              <label className="mt-3 block text-sm">Speciality question (English — Telugu/Hindi from preset)
                <Input className="mt-1" value={effective.specialityQuestion.en}
                  onChange={(e) => setDoctor({
                    specialityQuestion: { ...effective.specialityQuestion, en: e.target.value },
                  })} /></label>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-base">Red-flag checklist choices</CardTitle></CardHeader>
            <CardContent>
              {RED_FLAG_OPTIONS.map((id: RedFlagId) => (
                <ToggleRow key={id} label={INTAKE_STRINGS.en.redFlags[id]}
                  checked={effective.redFlagOptions.includes(id)}
                  locked={id === "none"}
                  onChange={(on) => setDoctor({ redFlagOptions: toggleIn(effective.redFlagOptions, id, on) })} />
              ))}
              <p className="mt-2 text-xs text-muted-foreground">
                Preset for {preset.label}: {preset.redFlagOptions.map((r) => INTAKE_STRINGS.en.redFlags[r]).join(", ")}.
                Engine red-flag detection still runs on everything the patient says, even if a choice is hidden.
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Doctor brief sections</CardTitle></CardHeader>
            <CardContent>
              {BRIEF_SECTIONS.map((id) => (
                <ToggleRow key={id} label={SECTION_LABELS[id]}
                  checked={effective.briefSections.includes(id)}
                  locked={LOCKED_BRIEF_SECTIONS.includes(id)}
                  onChange={(on) => setDoctor({ briefSections: toggleIn(effective.briefSections, id, on) })} />
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Effective config JSON */}
      <Card className="mt-4">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <CardTitle className="text-base">Effective config JSON (version {effective.version})</CardTitle>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => {
              void navigator.clipboard?.writeText(JSON.stringify(stored, null, 2));
              setCopied(true); setTimeout(() => setCopied(false), 2000);
            }}><Copy className="mr-1 h-4 w-4" /> {copied ? "Copied" : "Copy layers JSON"}</Button>
            <Button asChild size="sm"><Link to={previewLink}>Preview as patient</Link></Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Patient will see {stepsForConfig(effective).length} questions in {effective.languages.join("/")}
            {" "}for {effective.doctorName} at {effective.clinicName} ({preset.label}).
            The preview link carries this exact config; a saved config also applies to plain /intake-flow in this browser.
          </p>
          <pre className="max-h-80 overflow-auto rounded-lg bg-muted p-3 text-xs">{JSON.stringify(effective, null, 2)}</pre>
          <div>
            <label className="text-sm font-medium" htmlFor="import-config">Import layers JSON</label>
            <textarea id="import-config" rows={3} value={importText} onChange={(e) => setImportText(e.target.value)}
              placeholder='{"clinic":{"clinicName":"…"},"doctor":{"speciality":"diabetes"}}'
              className="mt-1 w-full rounded-md border bg-background p-2 font-mono text-xs" />
            {importError && <p role="alert" className="mt-1 text-sm text-destructive">{importError}</p>}
            <Button className="mt-2" variant="outline" size="sm" onClick={importJson} disabled={!importText.trim()}>
              Import config
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
