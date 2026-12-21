import { describe, expect, it } from "vitest";
import {
  VisitStore, createVisitToken, parseVisitToken, visitLink,
  type KeyValueStorage,
} from "../features/visit-qr/visitToken";
import { EMPTY_ANSWERS, toIntakeInput, type IntakeAnswers } from "../features/intake-flow/flow";
import { buildBrief } from "../features/previsit-brief/engine";

// Synthetic end-to-end: clinic/doctor creates visit QR → patient opens
// Typeform intake answers → brief → doctor view → single-use + expiry.
const memoryStorage = (): KeyValueStorage => {
  const m = new Map<string, string>();
  return {
    getItem: (k) => m.get(k) ?? null,
    setItem: (k, v) => void m.set(k, v),
    removeItem: (k) => void m.delete(k),
  };
};
const CLINIC = {
  clinicId: "clinic-demo-1", clinicName: "Demo Clinic (synthetic)",
  doctorId: "doctor-demo-1", doctorName: "Dr Demo (synthetic)",
  patientRef: "SYNTHETIC-001",
};

describe("QR visit end-to-end (synthetic)", () => {
  it("clinic creates QR link; patient submits; brief appears only for that doctor; link then used", async () => {
    const store = new VisitStore(memoryStorage());
    const now = Date.parse("2026-12-21T08:00:00Z");
    const { token, payload } = createVisitToken({ ...CLINIC, ttlMinutes: 120 }, now, "n-test-1");
    store.register(payload);
    const link = visitLink("https://elixair.uk", token);
    expect(link).toContain("/intake-flow?visit=");
    expect(parseVisitToken(token)?.patientRef).toBe("SYNTHETIC-001");

    // Patient opens link
    expect(store.open(token, now + 60_000).status).toBe("valid");

    // Patient completes Typeform intake (synthetic answers)
    const answers: IntakeAnswers = {
      ...EMPTY_ANSWERS, language: "en",
      chiefComplaint: "Fever and cough", duration: "3 days", severity: 3,
      redFlagChecks: ["none"], symptoms: "fever, cough",
      medications: "Paracetamol 500mg twice daily, Warfarin 5mg once daily, Aspirin 75mg once daily",
      allergies: "Penicillin", conditions: "Diabetes", consent: true,
    };
    const brief = await buildBrief(toIntakeInput(answers, payload.patientRef));
    expect(brief.patientRef).toBe("SYNTHETIC-001");
    expect(brief.allergies).toContain("Penicillin");

    // Submit consumes token; doctor view shows brief, other doctor does not
    expect(store.submit(token, brief, now + 120_000).ok).toBe(true);
    const doctorView = store.doctorBriefs(CLINIC.clinicId, CLINIC.doctorId);
    expect(doctorView).toHaveLength(1);
    expect(doctorView[0].brief?.summary).toBeTruthy();
    expect(store.doctorBriefs(CLINIC.clinicId, "doctor-other")).toHaveLength(0);
    expect(store.doctorBriefs("clinic-other", CLINIC.doctorId)).toHaveLength(0);

    // Single-use: reopening and resubmitting are rejected
    expect(store.open(token, now + 180_000).status).toBe("used");
    expect(store.submit(token, brief, now + 180_000)).toEqual({ ok: false, status: "used" });
    expect(store.doctorBriefs(CLINIC.clinicId, CLINIC.doctorId)).toHaveLength(1);
  });

  it("expired and tampered links are rejected", () => {
    const store = new VisitStore(memoryStorage());
    const now = Date.parse("2026-12-21T08:00:00Z");
    const { token, payload } = createVisitToken({ ...CLINIC, ttlMinutes: 30 }, now, "n-test-2");
    store.register(payload);
    expect(store.open(token, now + 31 * 60_000).status).toBe("expired");
    expect(store.open(token.slice(0, -2) + "xx", now).status).toBe("invalid");
    expect(store.open("not-a-token", now).status).toBe("invalid");
    expect(store.open(null, now).status).toBe("invalid");
  });

  it("different patients/doctors get different tokens", () => {
    const now = Date.now();
    const a = createVisitToken(CLINIC, now, "n-a");
    const b = createVisitToken({ ...CLINIC, patientRef: "SYNTHETIC-002", doctorId: "doctor-demo-2" }, now, "n-b");
    expect(a.token).not.toBe(b.token);
    expect(parseVisitToken(b.token)?.doctorId).toBe("doctor-demo-2");
  });
});
