import { useState } from "react";
import { AlertTriangle, CheckCircle2, ClipboardCheck, Pill, ShieldAlert, Stethoscope } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { DoctorIdentity, DoctorSignature, InteractionResult, PreVisitBrief } from "./types";
import { signOff, checkNewPrescription, applyDoctorQuickEdit, type QuickEditField } from "./engine";
import { BRIEF_STRINGS } from "./i18n";
import SignaturePad, { SignatureDisplay, SigningCertificateDetails } from "./SignaturePad";
import type { BriefSectionId } from "../speciality-config/config";

export default function PreVisitBriefCard({ brief: initial, sections, doctor = { id: "doctor-demo-1", name: "Dr Demo (synthetic)" } }: {
  brief: PreVisitBrief;
  /** Named doctor this brief is assigned to; only they sign it off. */
  doctor?: DoctorIdentity;
  /** Speciality-config brief sections. Safety sections (red flags,
   *  interaction, sign-off) always render regardless of config. */
  sections?: BriefSectionId[];
}) {
  const show = (id: BriefSectionId) =>
    !sections || sections.includes(id) || id === "redFlags" || id === "interaction" || id === "signOff";
  const [brief, setBrief] = useState(initial);
  const [reason, setReason] = useState("");
  const [err, setErr] = useState("");
  const [signature, setSignature] = useState<DoctorSignature | null>(null);
  const [newRx, setNewRx] = useState("");
  const [newRxResult, setNewRxResult] = useState<InteractionResult | null>(null);
  const [quickField, setQuickField] = useState<QuickEditField | null>(null);
  const [quickValue, setQuickValue] = useState("");
  const quickFields: QuickEditField[] = [...new Set<QuickEditField>([
    ...((brief.missingFields ?? []).filter((f): f is QuickEditField => ["patient_age","patient_sex","duration","severity"].includes(f))),
    ...(brief.medications.length === 0 ? ["medications" as const] : []),
    ...(brief.allergies.length === 0 && !brief.allergiesConfirmed ? ["allergies" as const] : []),
  ])];
  const saveQuick = (field: QuickEditField, value: string) => {
    try { setBrief(applyDoctorQuickEdit(brief, field, value, doctor.name)); setQuickField(null); setQuickValue(""); setErr(""); }
    catch (e) { setErr(e instanceof Error ? e.message : "Check value"); }
  };
  const flagged = brief.redFlags.length > 0 || brief.interaction.flags.length > 0 || brief.requiresManualReview;
  const t = BRIEF_STRINGS[brief.language];
  const interactionFlags = [...new Map(brief.interaction.flags.map((f) => [`${f.drug_a}+${f.drug_b}+${f.severity}`, f])).values()];

  return (
    <Card aria-label={t.eyebrow} lang={brief.language} className="mx-auto w-full max-w-5xl overflow-visible rounded-2xl border-border/70 bg-card shadow-lg print:max-w-none print:rounded-none print:shadow-none">
      <div className="h-[3px] gradient-teal" />
      <CardHeader className="space-y-4 border-b border-border/60 pb-5">
        <div data-testid="brief-patient-strip" className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div aria-hidden className="flex h-11 w-11 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{brief.patientRef.slice(0,2).toUpperCase()}</div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">{t.eyebrow}</p>
              <CardTitle className="font-display text-xl leading-tight">{brief.patientRef}</CardTitle>
              <p className="text-xs text-muted-foreground">{brief.patientAge ? `${brief.patientAge}y` : ""}{brief.patientSex ? ` · ${brief.patientSex}` : ""}{(brief.patientAge || brief.patientSex) ? " · " : ""}{new Date(brief.createdAt).toLocaleString()} · {brief.pipelineStatus === "INCOMPLETE" ? "Incomplete intake" : "Complete intake"}</p>
            </div>
          </div>
          <Badge variant={flagged ? "destructive" : "secondary"} className="rounded-full px-3 py-1">{brief.redFlags.length ? "🔴 Red flag — review now" : flagged ? t.doctorReviewRequired : "🟢 " + t.readyForReview}</Badge>
        </div>
        {show("summary") && <div className="rounded-xl bg-muted/50 px-4 py-3"><p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">Summary</p><p className="mt-1 text-[15px] font-medium leading-relaxed">{brief.summary}</p></div>}
      </CardHeader>

      <CardContent className="space-y-5">
        {brief.redFlags.length>0 && <div data-testid="alert-strip" className="-mx-6 -mt-2 space-y-2 bg-destructive/10 px-6 py-3">{brief.redFlags.map((f) => (
          <div key={f.code} role="alert" className="flex gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-sm">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
            <p><strong>{t.redFlags[f.code]?.label ?? f.label}.</strong> {t.redFlags[f.code]?.action ?? f.action}</p>
          </div>
        ))}</div>}

        <div className="grid gap-6 md:grid-cols-2"><div className="space-y-5">
        {show("symptoms") && <section aria-label={t.symptoms} className="rounded-xl border border-border bg-background p-4">
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Stethoscope className="h-4 w-4 text-primary" /> {t.symptoms}</h3>
          <div className="flex flex-wrap gap-2">
            {brief.symptoms.map((s) => (
              <Badge key={s.text} variant="outline" className="font-normal">
                {s.text}
              </Badge>
            ))}
          </div>
        </section>}
        {show("allergiesConditions") && <section aria-label={t.allergiesConditions} className="rounded-xl border border-border bg-background p-4">
          <h3 className="mb-2 text-sm font-semibold">{t.allergiesConditions}</h3>
          <p className="text-sm text-muted-foreground">{t.allergies}: {brief.allergies.join(", ") || t.noneRecordedConfirmShort}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t.conditions}: {brief.conditions.join(", ") || t.noneRecorded}</p>
        </section>}
        {((brief.unmapped?.length ?? 0) > 0 || (brief.lowConfidence?.length ?? 0) > 0 || (brief.negatedSymptoms?.length ?? 0) > 0) && (
          <section aria-label={t.unmappedTitle} className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
            <h3 className="flex items-center gap-2 font-semibold">
              <AlertTriangle className="h-4 w-4 text-amber-600" /> {t.unmappedTitle}
            </h3>
            {(brief.unmapped?.length ?? 0) > 0 && <>
              <p className="text-muted-foreground">{t.unmappedNote}</p>
              <ul className="mt-1 list-disc space-y-1 pl-5">
                {brief.unmapped!.map((u) => <li key={u}>“{u}”</li>)}
              </ul>
            </>}
            {(brief.lowConfidence?.length ?? 0) > 0 && (
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
                {brief.lowConfidence!.map((n, i) => (
                  <li key={i}>“{n.text}” → {n.label} ({Math.round(n.confidence * 100)}%) · {t.lowConfidenceNote}</li>
                ))}
              </ul>
            )}
            {(brief.negatedSymptoms?.length ?? 0) > 0 && (
              <p className="mt-2 text-muted-foreground">{t.negatedNote}: {brief.negatedSymptoms!.join(", ")}</p>
            )}
          </section>
        )}
        </div><div className="space-y-5">
        {(show("medications") || show("allergiesConditions")) && <div className="space-y-4">
          {show("medications") && <section aria-label={t.medications} className="rounded-xl border border-border bg-background p-4">
            <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold"><Pill className="h-4 w-4 text-primary" /> {t.medications}</h3>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {brief.medications.length ? brief.medications.map((m) => <li key={m.name}>{m.name}{m.dose ? ` ${m.dose}` : ""}{m.frequency ? ` · ${m.frequency}` : ""}</li>) : <li>{t.noneRecordedConfirm}</li>}
            </ul>
          </section>}
        </div>}


        <section aria-label={t.interactionCheck} className={`rounded-xl border p-4 text-sm ${brief.interaction.status === "unavailable" || brief.interaction.flags.length ? "border-destructive/30 bg-destructive/10" : "border-border bg-background"}`}>
          <h3 className="mb-1 flex items-center gap-2 font-semibold">
            {brief.interaction.status === "unavailable" || brief.interaction.flags.length
              ? <AlertTriangle className="h-4 w-4 text-destructive" />
              : <CheckCircle2 className="h-4 w-4 text-primary" />}
            {t.interactionCheck}
          </h3>
          {interactionFlags.length > 0 && (
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {interactionFlags.map((f, i) => (
                <li key={i}>
                  <strong>{f.drug_a} + {f.drug_b}</strong> ({t.severityWords[f.severity] ?? f.severity}):{" "}
                  {t.interactionDescriptions[`${f.drug_a}+${f.drug_b}`] ?? f.description}
                </li>
              ))}
            </ul>
          )}
          {brief.interaction.status === "unavailable" && (
            <p role="alert" className="mt-1 font-medium text-destructive">{t.notChecked(brief.interaction.error)}</p>
          )}
          {brief.interaction.status !== "unavailable" && brief.interaction.flags.length === 0 && (
            <p className="text-muted-foreground">{t.interactionClear}</p>
          )}
        </section></div></div>

        <section aria-label={t.newRxTitle} className="rounded-xl border border-border bg-background p-4 text-sm">
          <h3 className="mb-2 font-semibold">{t.newRxTitle}</h3>
          <div className="flex flex-wrap gap-2">
            <Input aria-label={t.newRxTitle} value={newRx} onChange={(e) => setNewRx(e.target.value)}
              placeholder={t.newRxPlaceholder} className="min-w-56 flex-1" />
            <Button type="button" variant="outline" onClick={() => setNewRxResult(
              checkNewPrescription(brief, newRx.split(",").map((s) => s.trim()).filter(Boolean).map((name) => ({ name }))))}>
              {t.newRxCheck}
            </Button>
          </div>
          {newRxResult && (newRxResult.flags.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-destructive">
              {newRxResult.flags.map((f, i) => (
                <li key={i}><strong>{f.drug_a} + {f.drug_b}</strong> ({t.severityWords[f.severity] ?? f.severity}): {f.description}</li>
              ))}
            </ul>
          ) : newRxResult.status === "unavailable" ? (
            <p role="alert" className="mt-2 font-medium text-destructive">{t.notChecked(newRxResult.error)}</p>
          ) : (
            <p className="mt-2 text-muted-foreground">{t.newRxClear}</p>
          ))}
        </section>

        {(brief.history?.length ?? 0) > 0 && (
          <section aria-label={t.historyTitle} className="rounded-xl border border-border bg-background p-4 text-sm">
            <h3 className="mb-2 font-semibold">{t.historyTitle} · timeline</h3>
            <ul className="space-y-1 text-muted-foreground">
              {brief.history!.map((h, i) => (
                <li key={i}><strong className="text-foreground">{h.symptom}</strong> — {h.question} <span className="font-medium text-foreground">{h.answer}</span></li>
              ))}
            </ul>
          </section>
        )}

        {((brief.doctorQuestions?.length ?? 0) > 0 || (brief.missingFields?.length ?? 0) > 0 || quickFields.length > 0) && (
          <section aria-label="Doctor questions" className="rounded-xl border border-border bg-background p-4 text-sm">
            <h3 className="mb-2 font-semibold">For the doctor{brief.pipelineStatus === "INCOMPLETE" ? " · incomplete intake" : ""}</h3>
            {quickFields.length > 0 && brief.signOff.status === "pending" && (
              <div data-testid="doctor-quick-edit" className="mb-3 print:hidden">
                <p className="mb-2 font-medium">{t.quickEditTitle}</p>
                <div className="flex flex-wrap gap-2">
                  {quickFields.map((f) => (
                    <button key={f} type="button" onClick={() => { setQuickField(f); setQuickValue(""); }}
                      className={`rounded-full border px-3 py-1.5 text-sm font-medium transition ${quickField === f ? "border-primary bg-primary text-primary-foreground" : "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10"}`}>
                      + {t.quickEditFields[f] ?? f}
                    </button>
                  ))}
                </div>
                {quickField && (
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {quickField === "patient_sex" ? ["Female","Male","Other"].map((v) => (
                      <Button key={v} type="button" variant="outline" size="sm" onClick={() => saveQuick(quickField, v)}>{v}</Button>
                    )) : quickField === "severity" ? [1,2,3,4,5].map((v) => (
                      <Button key={v} type="button" variant="outline" size="sm" onClick={() => saveQuick(quickField, String(v))}>{v}</Button>
                    )) : quickField === "duration" ? ["1 day","3 days","1 week","2 weeks"].map((v) => (
                      <Button key={v} type="button" variant="outline" size="sm" onClick={() => saveQuick(quickField, v)}>{v}</Button>
                    )) : quickField === "allergies" ? (
                      <Button type="button" variant="outline" size="sm" onClick={() => saveQuick(quickField, "none")}>No known allergy</Button>
                    ) : null}
                    <Input autoFocus aria-label={t.quickEditFields[quickField]} value={quickValue}
                      inputMode={quickField === "patient_age" ? "numeric" : undefined}
                      onChange={(e) => setQuickValue(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter") saveQuick(quickField, quickValue); }}
                      placeholder={t.quickEditFields[quickField]} className="w-44" />
                    <Button type="button" size="sm" onClick={() => saveQuick(quickField, quickValue)}>{t.quickEditSave}</Button>
                  </div>
                )}
              </div>
            )}
            <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
              {(brief.doctorQuestions ?? []).map((q, i) => <li key={i}>{q}</li>)}
            </ul>
          </section>
        )}

        {brief.signOff.status === "pending" ? (
          <div data-testid="sticky-signoff" className="sticky bottom-0 z-10 -mx-6 space-y-3 border-t border-border bg-background/95 px-6 py-5 backdrop-blur">
            <div className="space-y-2">
              <Label htmlFor="override-reason">{t.overrideReason} {flagged ? t.requiredFlags : t.optional}</Label>
              <Input id="override-reason" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={t.overridePlaceholder} />
            </div>
            <SignaturePad doctorName={doctor.name} onChange={setSignature} labels={{
              acknowledgement: t.acknowledgement, doctorLabel: t.doctorLabel,
              nameLabel: t.nameLabel, signatureLabel: t.signatureLabel, dateLabel: t.dateLabel,
            }} />
            {err && <p role="alert" className="text-sm text-destructive">{err}</p>}
            <Button className="w-full sm:w-auto" onClick={() => { if (brief.requiresManualReview && !reason.trim()) { setErr(t.overrideRequiredError); return; } if (!signature) { setErr(t.signatureRequiredError); return; } try { setBrief(signOff(brief, { doctorRef: doctor.id, doctorName: doctor.name, signature }, reason || undefined)); setErr(""); } catch { setErr(t.signatureRequiredError); } }}>
              <ClipboardCheck className="mr-2 h-4 w-4" /> {t.adoptAndSign} — {doctor.name}
            </Button>
            <p className="text-xs text-muted-foreground">{t.assistiveNote}</p>
          </div>
        ) : (
          <div className="border-t border-border pt-5 text-sm">
            <p className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-primary" />
              {t.signedBy} {brief.signOff.doctorName ?? brief.signOff.doctorRef} · {brief.signOff.signedAt ? new Date(brief.signOff.signedAt).toLocaleString() : ""}
              {brief.signOff.overrideReason ? ` · ${t.overridePrefix}: ${brief.signOff.overrideReason}` : ""}
            </p>
            <SignatureDisplay signature={brief.signOff.signature} />
            <SigningCertificateDetails certificate={brief.signOff.certificate} />
          </div>
        )}

        {show("audit") && <section aria-label={t.auditLedger} className="rounded-xl border border-border bg-background p-4 text-sm print:hidden">
          <h3 className="font-semibold">{t.auditLedger} / source</h3>
          <ul className="mt-3 space-y-1 font-mono text-xs text-muted-foreground">
            {brief.audit.map((a, i) => <li key={i}>{a.at} · {t.auditEvents[a.event] ?? a.event} · {a.detail}</li>)}
          </ul>
        </section>}
      </CardContent>
    </Card>
  );
}
