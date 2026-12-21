import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import SEO from "@/components/SEO";
import PreVisitBriefCard from "../previsit-brief/PreVisitBriefCard";
import {
  browserVisitStore, createVisitToken, visitLink,
  type StoredVisit, type VisitPayload,
} from "./visitToken";

// Synthetic end-to-end test: clinic/doctor creates a visit QR → patient opens
// Typeform intake → submits → brief appears in this doctor view → link is
// single-use and expires. Demo/local only; no real patient data, nothing is
// sent to a server. See QR_E2E_TEST.md for the production path.
const SYNTHETIC = {
  clinicId: "clinic-demo-1", clinicName: "Demo Clinic (synthetic)",
  doctorId: "doctor-demo-1", doctorName: "Dr Demo (synthetic)",
  patientRef: "SYNTHETIC-001",
};

export default function QrDemoPage() {
  const [patientRef, setPatientRef] = useState(SYNTHETIC.patientRef);
  const [ttl, setTtl] = useState(120);
  const [created, setCreated] = useState<{ token: string; payload: VisitPayload } | null>(null);
  const [briefs, setBriefs] = useState<StoredVisit[]>([]);

  const refresh = useCallback(() => {
    setBriefs(browserVisitStore().doctorBriefs(SYNTHETIC.clinicId, SYNTHETIC.doctorId));
  }, []);
  useEffect(refresh, [refresh]);

  const create = () => {
    const result = createVisitToken({ ...SYNTHETIC, patientRef: patientRef.trim() || SYNTHETIC.patientRef, ttlMinutes: ttl });
    browserVisitStore().register(result.payload);
    setCreated(result);
  };
  const link = created ? visitLink(window.location.origin, created.token) : "";

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10">
      <SEO title="QR Visit Demo | DATAelixAIr" description="Synthetic QR pre-visit intake test." noindex />
      <div>
        <h1 className="text-2xl font-bold">QR visit — end-to-end test</h1>
        <p className="mt-2 rounded-md border border-amber-500/50 bg-amber-500/10 p-3 text-sm">
          Synthetic demo only. No real patient data; nothing is sent to a server.
          One QR per patient-visit, tied to {SYNTHETIC.clinicName} / {SYNTHETIC.doctorName},
          expiring and single-use in this browser. Production needs server-side
          hashed tokens, expiry and atomic consume — see QR_E2E_TEST.md.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle>1. Clinic creates visit QR</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <label className="block text-sm">Synthetic patient reference
            <Input value={patientRef} onChange={(e) => setPatientRef(e.target.value)} />
          </label>
          <label className="block text-sm">Link expires after (minutes)
            <Input type="number" min={1} value={ttl}
              onChange={(e) => setTtl(Math.max(1, Number(e.target.value) || 1))} />
          </label>
          <Button onClick={create}>Create visit QR</Button>
          {created && (
            <div className="space-y-3 text-center">
              <div className="flex justify-center" id="visit-qr-svg">
                <QRCodeSVG value={link} size={220} level="M" includeMargin />
              </div>
              <p className="break-all text-xs text-muted-foreground">{link}</p>
              <p className="text-sm">
                Patient {created.payload.patientRef} · expires{" "}
                {new Date(created.payload.exp).toLocaleString()} · single-use
              </p>
              <Button asChild variant="outline">
                <a href={link} target="_blank" rel="noreferrer">2. Open as patient</a>
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>3. Doctor view — {SYNTHETIC.doctorName}</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Button variant="outline" onClick={refresh}>Refresh briefs</Button>
            <Button variant="ghost" onClick={() => { browserVisitStore().reset(); setCreated(null); refresh(); }}>
              Reset demo
            </Button>
          </div>
          {briefs.length === 0 && (
            <p className="text-sm text-muted-foreground">
              No submitted briefs yet. Create a QR, complete the patient intake, then refresh.
            </p>
          )}
          {briefs.map((v) => v.brief && (
            <div key={v.payload.nonce} className="space-y-2">
              <p className="text-sm font-medium">
                {v.payload.patientRef} · submitted {v.usedAt ? new Date(v.usedAt).toLocaleString() : ""}
              </p>
              <PreVisitBriefCard brief={v.brief} doctor={{ id: v.payload.doctorId, name: v.payload.doctorName }} />
            </div>
          ))}
          <p className="text-xs text-muted-foreground">
            4. Re-open the same link after submitting: it must show “already used”.
            An expired link must show “expired”.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
