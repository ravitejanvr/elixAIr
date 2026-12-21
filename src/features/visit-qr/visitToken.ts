// SYNTHETIC DEMO ONLY — no real patient data, no server, no security claim.
//
// One QR/link per patient-visit, tied to one clinic + one doctor, expiring
// and single-use. In this demo the token is a self-contained encoded payload
// (so a QR scanned on another phone can open the intake) and single-use /
// doctor-view state lives in the creating browser's localStorage. That is
// NOT production protection: anyone with the link can read the payload, and
// single-use cannot be enforced across devices without a server.
//
// Production path (existing code): patient_visits.visit_token +
// validate-intake / submit-previsit-brief edge functions. Before pilot that
// needs: hashed token at rest, visit_token_expires_at, atomic consume on
// submit (today only a 409 duplicate-brief check), rate limiting, RLS-scoped
// doctor view, DPDP consent/retention records. See QR_E2E_TEST.md.
import type { PreVisitBrief } from "../previsit-brief/types";

export interface VisitPayload {
  v: 1;
  demo: true;
  clinicId: string;
  clinicName: string;
  doctorId: string;
  doctorName: string;
  patientRef: string; // synthetic reference only, e.g. SYNTHETIC-001
  visitId: string;
  nonce: string;
  iat: number; // epoch ms
  exp: number; // epoch ms
}

export type TokenStatus = "valid" | "expired" | "used" | "invalid";

const b64urlEncode = (s: string) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(s)))
    .replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const b64urlDecode = (s: string) =>
  new TextDecoder().decode(
    Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)),
  );

// Integrity checksum only (catches truncation/tampering in the demo).
// It is not a signature and provides no security.
function checksum(s: string): string {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, "0") + (h1 >>> 0).toString(16).padStart(8, "0");
}

const randomId = (prefix: string) =>
  `${prefix}-${Array.from(crypto.getRandomValues(new Uint8Array(9)), (b) =>
    b.toString(16).padStart(2, "0")).join("")}`;

export interface CreateVisitInput {
  clinicId: string; clinicName: string;
  doctorId: string; doctorName: string;
  patientRef: string;
  ttlMinutes?: number;
}

export function createVisitToken(
  input: CreateVisitInput,
  now = Date.now(),
  nonce = randomId("n"),
): { token: string; payload: VisitPayload } {
  const payload: VisitPayload = {
    v: 1, demo: true,
    clinicId: input.clinicId, clinicName: input.clinicName,
    doctorId: input.doctorId, doctorName: input.doctorName,
    patientRef: input.patientRef,
    visitId: randomId("visit"), nonce,
    iat: now, exp: now + (input.ttlMinutes ?? 120) * 60_000,
  };
  const body = b64urlEncode(JSON.stringify(payload));
  return { token: `${body}.${checksum(body)}`, payload };
}

export function parseVisitToken(token: string | null | undefined): VisitPayload | null {
  if (!token) return null;
  const [body, sum, ...rest] = token.split(".");
  if (!body || !sum || rest.length || checksum(body) !== sum) return null;
  try {
    const p = JSON.parse(b64urlDecode(body)) as VisitPayload;
    if (p.v !== 1 || p.demo !== true || !p.clinicId || !p.doctorId ||
        !p.patientRef || !p.nonce || typeof p.exp !== "number") return null;
    return p;
  } catch { return null; }
}

export const visitLink = (origin: string, token: string) =>
  `${origin}/intake-flow?visit=${encodeURIComponent(token)}`;

// ── Store: visits created/opened/submitted in this browser (demo) ──
export interface StoredVisit {
  payload: VisitPayload;
  usedAt?: string;
  brief?: PreVisitBrief;
}
export interface KeyValueStorage {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}
const STORE_KEY = "dataelixair.qr-demo.v1";

export class VisitStore {
  constructor(private storage: KeyValueStorage) {}
  private read(): Record<string, StoredVisit> {
    try { return JSON.parse(this.storage.getItem(STORE_KEY) ?? "{}"); }
    catch { return {}; }
  }
  private write(all: Record<string, StoredVisit>) {
    this.storage.setItem(STORE_KEY, JSON.stringify(all));
  }
  register(payload: VisitPayload) {
    const all = this.read();
    if (!all[payload.nonce]) { all[payload.nonce] = { payload }; this.write(all); }
  }
  /** Patient opens link: valid only if well-formed, unexpired, unused. */
  open(token: string | null, now = Date.now()): { status: TokenStatus; payload?: VisitPayload } {
    const payload = parseVisitToken(token);
    if (!payload) return { status: "invalid" };
    if (now > payload.exp) return { status: "expired", payload };
    if (this.read()[payload.nonce]?.usedAt) return { status: "used", payload };
    this.register(payload); // scanned on a different browser than creator
    return { status: "valid", payload };
  }
  /** Patient submits: consumes the token (single-use). Second submit fails. */
  submit(token: string, brief: PreVisitBrief, now = Date.now()):
    { ok: true; payload: VisitPayload } | { ok: false; status: TokenStatus } {
    const opened = this.open(token, now);
    if (opened.status !== "valid" || !opened.payload) return { ok: false, status: opened.status };
    const all = this.read();
    all[opened.payload.nonce] = {
      payload: opened.payload, usedAt: new Date(now).toISOString(), brief,
    };
    this.write(all);
    return { ok: true, payload: opened.payload };
  }
  /** Doctor view: only briefs for this clinic + doctor. */
  doctorBriefs(clinicId: string, doctorId: string): StoredVisit[] {
    return Object.values(this.read())
      .filter((v) => v.brief && v.payload.clinicId === clinicId && v.payload.doctorId === doctorId)
      .sort((a, b) => (b.usedAt ?? "").localeCompare(a.usedAt ?? ""));
  }
  reset() { this.storage.removeItem(STORE_KEY); }
}

export const browserVisitStore = () => new VisitStore(window.localStorage);
