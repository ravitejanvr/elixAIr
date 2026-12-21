import { useCallback, useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { AlertTriangle, CheckCircle2, Clock, FileText, Mic, Pencil, Printer, QrCode, RefreshCw, Search, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import SEO from "@/components/SEO";
import { browserVisitStore, createVisitToken, visitLink } from "../visit-qr/visitToken";
import { editBrief, loadDemoCases, signOff, type DemoCase } from "./demoCases";
import { Link } from "react-router-dom";
import { SPECIALITY_PRESETS, effectiveStoredConfig, sectionEnabled } from "../speciality-config/config";
import SignaturePad, { SignatureDisplay, SigningCertificateDetails } from "../previsit-brief/SignaturePad";
import type { DoctorSignature } from "../previsit-brief/types";

// Perfect-demo surface for a doctor: queue (red-flag first) → one-screen
// brief → source transcript/uploads → edit/sign-off → print. Synthetic
// cases only; QR generator creates a real demo intake link. No server,
// no real patient data. Production: RLS doctor view + server tokens.
const CLINIC = { clinicId: "clinic-demo-1", clinicName: "Demo Clinic (synthetic)", doctorId: "doctor-demo-1", doctorName: "Dr Demo (synthetic)" };

export default function DoctorDemoPage() {
  const [cases, setCases] = useState<DemoCase[] | null>(null);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState("");
  const [medsDraft, setMedsDraft] = useState("");
  const [reason, setReason] = useState("");
  const [actionError, setActionError] = useState("");
  const [signature, setSignature] = useState<DoctorSignature | null>(null);
  const [showQr, setShowQr] = useState(false);
  const [qrRef, setQrRef] = useState("SYNTHETIC-104");
  const [qr, setQr] = useState<{ link: string; exp: number } | null>(null);
  const [config] = useState(effectiveStoredConfig);
  const showSection = (id: Parameters<typeof sectionEnabled>[1]) => sectionEnabled(config, id);

  const load = useCallback(async () => {
    setCases(null); setError("");
    try {
      const loaded = await loadDemoCases();
      setCases(loaded); setSelectedId(loaded[0]?.id ?? "");
    } catch { setError("Could not prepare demo briefs. Please retry."); }
  }, []);
  useEffect(() => { const t = setTimeout(load, 450); return () => clearTimeout(t); }, [load]);

  const visible = useMemo(() => (cases ?? []).filter((c) =>
    `${c.title} ${c.brief.patientRef} ${c.chiefComplaint}`.toLowerCase().includes(query.toLowerCase())), [cases, query]);
  const selected = visible.find((c) => c.id === selectedId) ?? visible[0];

  const update = (next: DemoCase) => setCases((cs) => cs?.map((c) => c.id === next.id ? next : c) ?? cs);

  const createQr = () => {
    const { token, payload } = createVisitToken({ ...CLINIC, patientRef: qrRef.trim() || "SYNTHETIC-104", ttlMinutes: 120 });
    browserVisitStore().register(payload);
    setQr({ link: visitLink(window.location.origin, token), exp: payload.exp });
  };

  return (
    <div className="mx-auto max-w-7xl px-3 py-5 sm:px-4">
      <SEO title="Doctor Demo | DATAelixAIr" description="Synthetic doctor demo: queue, pre-visit brief, QR intake." noindex />
      <style>{`@media print { body * { visibility: hidden; } #print-brief, #print-brief * { visibility: visible; } #print-brief { position: absolute; inset: 0; } .no-print { display: none !important; } }`}</style>

      <header className="no-print mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Doctor demo — waiting briefs</h1>
          <p className="text-sm text-muted-foreground">{config.doctorName} · {config.clinicName} · {SPECIALITY_PRESETS[config.speciality].label} preset · synthetic cases only, assistive — doctor decides</p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline"><Link to="/customise-demo">Customise speciality</Link></Button>
          <Button variant="outline" onClick={() => setShowQr((s) => !s)}><QrCode className="mr-2 h-4 w-4" /> New patient QR</Button>
          <Button variant="ghost" onClick={load}><RefreshCw className="mr-2 h-4 w-4" /> Reset demo</Button>
        </div>
      </header>

      {showQr && (
        <Card className="no-print mb-4"><CardContent className="flex flex-wrap items-center gap-4 pt-6">
          <label className="text-sm">Synthetic patient ref
            <Input value={qrRef} onChange={(e) => setQrRef(e.target.value)} className="mt-1 w-52" /></label>
          <Button onClick={createQr} className="mt-5">Generate QR</Button>
          {qr && <div className="flex items-center gap-4">
            <QRCodeSVG value={qr.link} size={128} level="M" includeMargin />
            <div className="max-w-md text-sm">
              <p className="break-all text-xs text-muted-foreground">{qr.link}</p>
              <p className="mt-1">Single-use · expires {new Date(qr.exp).toLocaleTimeString()} · patient opens Typeform intake</p>
              <Button asChild variant="outline" size="sm" className="mt-2"><a href={qr.link} target="_blank" rel="noreferrer">Open as patient</a></Button>
            </div></div>}
        </CardContent></Card>
      )}

      {error && <Card className="no-print"><CardContent className="pt-6 text-center">
        <AlertTriangle className="mx-auto mb-2 h-6 w-6 text-destructive" /><p>{error}</p>
        <Button className="mt-3" onClick={load}>Retry</Button></CardContent></Card>}

      {!cases && !error && <div aria-label="Loading briefs" className="grid gap-4 lg:grid-cols-[280px_1fr_300px]">
        {[0,1,2].map((i) => <div key={i} className="h-64 animate-pulse rounded-xl bg-muted" />)}</div>}

      {cases && (
        <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)_300px]">
          {/* Queue */}
          <section aria-label="Patient queue" className="no-print">
            <div className="relative mb-2"><Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input aria-label="Search queue" placeholder="Search queue…" value={query} onChange={(e) => setQuery(e.target.value)} className="pl-8" /></div>
            {visible.length === 0
              ? <Card><CardContent className="pt-6 text-center text-sm text-muted-foreground">No briefs match. Clear search or generate a patient QR.</CardContent></Card>
              : <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col lg:overflow-visible">
                  {visible.map((c) => (
                    <button key={c.id} onClick={() => { setSelectedId(c.id); setEditing(false); setActionError(""); setSignature(null); }}
                      className={`min-w-[220px] rounded-xl border p-3 text-left lg:min-w-0 ${selected?.id === c.id ? "border-primary bg-primary/5" : "border-border bg-card"}`}>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">{c.brief.patientRef}</span>
                        {c.brief.redFlags.length > 0
                          ? <Badge variant="destructive"><ShieldAlert className="mr-1 h-3 w-3" />Red flag</Badge>
                          : c.brief.interaction.flags.length > 0
                            ? <Badge variant="secondary">Medication alert</Badge>
                            : <Badge variant="outline">Routine</Badge>}
                      </div>
                      <p className="mt-1 text-sm">{c.title}</p>
                      <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" /> waiting {c.waitingMins} min · severity {c.severity}/5 · {c.ageSex}
                        {c.brief.signOff.status !== "pending" && " · signed ✓"}</p>
                    </button>))}
                </div>}
          </section>

          {/* One-screen brief */}
          {selected && (
            <article id="print-brief" className="rounded-xl border border-border bg-card p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div><p className="text-xs uppercase tracking-wide text-primary">Pre-visit brief · synthetic</p>
                  <h2 className="text-xl font-bold">{selected.brief.patientRef} — {selected.title}</h2>
                  <p className="text-sm text-muted-foreground">{selected.ageSex} · {selected.duration} · severity {selected.severity}/5</p></div>
                <Button variant="outline" size="sm" className="no-print" onClick={() => window.print()}><Printer className="mr-2 h-4 w-4" /> Print / PDF</Button>
              </div>

              {selected.brief.redFlags.map((f) => (
                <div key={f.code} role="alert" className="mt-3 flex gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm">
                  <ShieldAlert className="h-5 w-5 shrink-0 text-destructive" /><p><strong>{f.label}.</strong> {f.action}</p></div>))}
              {selected.brief.interaction.flags.map((f) => (
                <div key={`${f.drug_a}-${f.drug_b}`} role="alert" className="mt-3 flex gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                  <AlertTriangle className="h-5 w-5 shrink-0" /><p><strong>{f.drug_a} + {f.drug_b}:</strong> {f.description}</p></div>))}
              {selected.brief.interaction.status === "unavailable" && (
                <p role="alert" className="mt-3 rounded-lg bg-destructive/10 p-3 text-sm">Interaction check NOT done — manual review required.</p>)}

              {showSection("summary") && <p className="mt-4 leading-relaxed">{selected.brief.summary}</p>}

              {(showSection("symptoms") || showSection("medications") || showSection("allergiesConditions")) && <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {showSection("symptoms") && <div className="rounded-lg border p-3"><h3 className="text-sm font-semibold">Symptoms</h3>
                  <div className="mt-2 flex flex-wrap gap-1">{selected.brief.symptoms.map((s) =>
                    <Badge key={s.text} variant="outline">{s.text}</Badge>)}</div></div>}
                {showSection("medications") && <div className="rounded-lg border p-3"><h3 className="text-sm font-semibold">Medications</h3>
                  <ul className="mt-1 list-disc pl-5 text-sm text-muted-foreground">{selected.brief.medications.length
                    ? selected.brief.medications.map((m) => <li key={m.name}>{m.name}{m.dose ? ` ${m.dose}` : ""}{m.frequency ? ` · ${m.frequency}` : ""}</li>)
                    : <li>None recorded — confirm</li>}</ul></div>}
                {showSection("allergiesConditions") && <div className="rounded-lg border p-3"><h3 className="text-sm font-semibold">Allergies / conditions</h3>
                  <p className="mt-1 text-sm text-muted-foreground">Allergies: {selected.brief.allergies.join(", ") || "none recorded — confirm"}</p>
                  <p className="text-sm text-muted-foreground">Conditions: {selected.brief.conditions.join(", ") || "none recorded"}</p></div>}
              </div>}

              {showSection("timeline") && <ol className="mt-4 space-y-1 border-l-2 border-border pl-4 text-sm text-muted-foreground" aria-label="Timeline">
                {selected.timeline.map((t) => <li key={t.at + t.event}><span className="font-mono text-xs">{t.at}</span> · {t.event}</li>)}
              </ol>}

              <div className="no-print mt-5 border-t pt-4">
                {selected.brief.signOff.status !== "pending"
                  ? <div className="text-sm"><p className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />
                      Signed off by {selected.brief.signOff.doctorName ?? selected.brief.signOff.doctorRef}
                      {selected.brief.signOff.signedAt ? ` · ${new Date(selected.brief.signOff.signedAt).toLocaleString()}` : ""}
                      {selected.brief.signOff.overrideReason ? ` · override: ${selected.brief.signOff.overrideReason}` : ""}</p>
                      <SignatureDisplay signature={selected.brief.signOff.signature} /><SigningCertificateDetails certificate={selected.brief.signOff.certificate} /></div>
                  : editing
                    ? <div className="space-y-2">
                        <label className="block text-sm">Summary<textarea aria-label="Edit summary" className="mt-1 w-full rounded-md border bg-background p-2" rows={3} value={summaryDraft} onChange={(e) => setSummaryDraft(e.target.value)} /></label>
                        <label className="block text-sm">Medications (comma separated)<Input aria-label="Edit medications" value={medsDraft} onChange={(e) => setMedsDraft(e.target.value)} /></label>
                        <div className="flex gap-2"><Button onClick={() => { update({ ...selected, brief: editBrief(selected.brief, summaryDraft, medsDraft.split(",").map((s) => s.trim())) }); setEditing(false); }}>Save edit</Button>
                        <Button variant="ghost" onClick={() => setEditing(false)}>Cancel</Button></div></div>
                    : <div className="space-y-2">
                        {selected.brief.requiresManualReview && <label className="block text-sm">Override / review reason (required with alerts)
                          <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. ECG ordered, reviewed with patient" /></label>}
                        <SignaturePad doctorName={config.doctorName} onChange={setSignature} labels={{
                          signAs: `Digital signature — ${config.doctorName}`, draw: "Draw", type: "Type", clear: "Clear",
                          typePlaceholder: "Type your signature",
                          drawHint: "Draw with finger, stylus or mouse. Stored with the sign-off time in the audit trail.",
                        }} />
                        {actionError && <p role="alert" className="text-sm text-destructive">{actionError}</p>}
                        <div className="flex flex-wrap gap-2">
                          <Button onClick={() => { if (!signature) { setActionError("Choose a style, draw, or type your signature before adopting."); return; } try { update({ ...selected, brief: signOff(selected.brief, { doctorRef: CLINIC.doctorId, doctorName: config.doctorName, signature }, reason || undefined) }); setSignature(null); setActionError(""); } catch { setActionError("Add a review reason before signing off a flagged brief."); } }}>
                            <CheckCircle2 className="mr-2 h-4 w-4" /> Adopt and Sign — {config.doctorName}</Button>
                          <Button variant="outline" onClick={() => { setSummaryDraft(selected.brief.summary); setMedsDraft(selected.brief.medications.map((m) => m.name).join(", ")); setEditing(true); }}>
                            <Pencil className="mr-2 h-4 w-4" /> Edit brief</Button>
                        </div></div>}
                {showSection("audit") && <details className="mt-3 text-xs text-muted-foreground"><summary className="cursor-pointer font-semibold">Audit trail</summary>
                  <ul className="mt-1 space-y-1 font-mono">{selected.brief.audit.map((a, i) => <li key={i}>{a.at} · {a.event} · {a.detail}</li>)}</ul></details>}
              </div>
            </article>
          )}

          {/* Source panel */}
          {selected && (
            <aside aria-label="Source transcript and uploads" className="no-print space-y-4">
              <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Mic className="h-4 w-4" /> What patient said</CardTitle></CardHeader>
                <CardContent><p lang={selected.brief.language} className="text-sm leading-relaxed">“{selected.transcript}”</p>
                <p className="mt-2 text-xs text-muted-foreground">Original transcript kept beside the brief — verify anything unclear with the patient.</p></CardContent></Card>
              <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><FileText className="h-4 w-4" /> Uploads</CardTitle></CardHeader>
                <CardContent>{selected.uploads.length === 0
                  ? <p className="text-sm text-muted-foreground">No documents uploaded for this visit.</p>
                  : <ul className="space-y-2 text-sm">{selected.uploads.map((u) => (
                      <li key={u.name} className="rounded-lg border p-2"><span className="font-medium">{u.name}</span>
                        <Badge variant="outline" className="ml-2">{u.kind}</Badge>
                        <p className="text-xs text-muted-foreground">{u.note}</p></li>))}</ul>}
                </CardContent></Card>
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
