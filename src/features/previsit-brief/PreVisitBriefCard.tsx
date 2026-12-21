import { useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, Pill, ShieldAlert, Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { PreVisitBrief } from "./types";
import { signOff } from "./engine";

const langLabel = { en: "English", te: "Telugu", hi: "Hindi" } as const;

export default function PreVisitBriefCard({ brief: initial }: { brief: PreVisitBrief }) {
  const [brief, setBrief] = useState(initial);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const flagged = brief.redFlags.length > 0 || brief.interaction.flags.length > 0 || brief.requiresManualReview;

  return (
    <Card aria-label="Pre-visit brief" className="mx-auto w-full max-w-3xl overflow-hidden shadow-card">
      <div className="h-[3px] gradient-teal" />
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-primary">Pre-Visit Brief + Medication Safety</p>
            <CardTitle className="font-display text-2xl">{brief.patientRef}</CardTitle>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge variant="outline">{langLabel[brief.language]} intake</Badge>
            <Badge variant={flagged ? "destructive" : "secondary"}>{flagged ? "Doctor review required" : "Ready for review"}</Badge>
          </div>
        </div>
        <p className="text-sm leading-relaxed text-muted-foreground">{brief.summary}</p>
      </CardHeader>

      <CardContent className="space-y-5">
        {brief.redFlags.map((f) => (
          <div key={f.code} role="alert" className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <p><strong>{f.label}.</strong> {f.action}</p>
          </div>
        ))}

        <section aria-label="Symptoms">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Stethoscope className="h-4 w-4 text-primary" /> Symptoms</h3>
          <div className="flex flex-wrap gap-2">
            {brief.symptoms.map((s) => (
              <Badge key={s.text} variant="outline" className="font-normal">
                {s.text}{s.code ? ` · SNOMED ${s.code}` : " · uncoded"}
              </Badge>
            ))}
          </div>
        </section>

        <div className="grid gap-4 sm:grid-cols-2">
          <section aria-label="Medications" className="rounded-xl border border-border bg-background p-4">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Pill className="h-4 w-4 text-primary" /> Medications</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {brief.medications.length ? brief.medications.map((m) => <li key={m.name}>{m.name}{m.dose ? ` ${m.dose}` : ""}{m.frequency ? ` · ${m.frequency}` : ""}</li>) : <li>None recorded — confirm with patient</li>}
            </ul>
          </section>
          <section aria-label="Allergies and conditions" className="rounded-xl border border-border bg-background p-4">
            <h3 className="mb-2 text-sm font-semibold">Allergies &amp; conditions</h3>
            <p className="text-sm text-muted-foreground">Allergies: {brief.allergies.join(", ") || "none recorded — confirm"}</p>
            <p className="mt-1 text-sm text-muted-foreground">Conditions: {brief.conditions.join(", ") || "none recorded"}</p>
          </section>
        </div>

        <section aria-label="Medication interaction check" className={`rounded-xl border p-4 text-sm ${brief.interaction.status === "unavailable" || brief.interaction.flags.length ? "border-destructive/30 bg-destructive/10" : "border-border bg-background"}`}>
          <h3 className="mb-1 flex items-center gap-2 font-semibold">
            {brief.interaction.status === "unavailable" || brief.interaction.flags.length
              ? <AlertTriangle className="h-4 w-4 text-destructive" />
              : <CheckCircle2 className="h-4 w-4 text-primary" />}
            Medication interaction check
          </h3>
          <p className="text-muted-foreground">
            {brief.interaction.status === "unavailable"
              ? `NOT CHECKED — ${brief.interaction.error ?? "interaction service unavailable"}. Manual review required; do not treat as clear.`
              : brief.interaction.flags.length
                ? brief.interaction.flags.map((f) => `${f.drug_a} + ${f.drug_b}: ${f.description} (${f.severity})`).join("; ")
                : "No known pair found in the local check. This is not a guarantee — confirm the full medication list."}
          </p>
        </section>

        {brief.signOff.status === "pending" ? (
          <div className="space-y-3 border-t border-border pt-5">
            <div className="space-y-2">
              <Label htmlFor="override-reason">Override reason {flagged ? "(required — flags present)" : "(optional)"}</Label>
              <Input id="override-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Why is it safe to proceed despite the flags?" />
            </div>
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
            <Button className="w-full sm:w-auto" onClick={() => { try { setBrief(signOff(brief, "doctor-demo", reason || undefined)); setErr(""); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } }}>
              <ClipboardCheck className="mr-2 h-4 w-4" /> Doctor sign-off
            </Button>
            <p className="text-xs text-muted-foreground">Assistive draft only — the doctor remains responsible for clinical decisions.</p>
          </div>
        ) : (
          <p className="flex items-center gap-2 border-t border-border pt-5 text-sm">
            <CheckCircle2 className="h-4 w-4 text-primary" />
            Signed ({brief.signOff.status}) by {brief.signOff.doctorRef} · {brief.signOff.signedAt}
            {brief.signOff.overrideReason ? ` · Override: ${brief.signOff.overrideReason}` : ""}
          </p>
        )}

        <details className="rounded-xl border border-border bg-background p-4 text-sm">
          <summary className="cursor-pointer font-semibold">Audit ledger</summary>
          <ul className="mt-3 space-y-1 font-mono text-xs text-muted-foreground">
            {brief.audit.map((a, i) => <li key={i}>{a.at} · {a.event} · {a.detail}</li>)}
          </ul>
        </details>
      </CardContent>
    </Card>
  );
}
