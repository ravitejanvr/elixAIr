// DPDP pilot consent + retention contract (phase 2, 2026-12-22).
// Pilot defaults only — NOT a compliance claim. Clinic (Data Fiduciary)
// may shorten retention in its DPA; Indian health-data counsel must review
// notice wording, retention periods and grievance handling before pilot.

export const CONSENT_NOTICE_VERSION = "dpdp-intake-2026.12.22-1";

export const CONSENT_PURPOSES = [
  "prepare_previsit_brief",
  "medication_safety_check",
  "clinic_visit_management",
] as const;
export type ConsentPurpose = (typeof CONSENT_PURPOSES)[number];

export type ConsentLanguage = "en" | "te" | "hi";

export interface ConsentRecord {
  noticeVersion: string;
  language: ConsentLanguage;
  purposes: ConsentPurpose[];
  granted: true;
  grantedAt: string; // ISO timestamp supplied by caller (deterministic)
  guardianConsent: boolean; // true when a parent/guardian consents for a child
}

/** Retention pilot defaults, in days from creation. Clinic-configurable. */
export const RETENTION_DAYS = {
  previsitBrief: 90, // brief + raw intake text
  uploads: 30, // prescriptions/reports uploaded by patient
  consentRecord: 1095, // proof of consent, kept after withdrawal/erasure
  auditLog: 365,
  dataSubjectRequest: 1095,
} as const;
export type RetentionCategory = keyof typeof RETENTION_DAYS;

export function buildConsentRecord(input: {
  language: ConsentLanguage;
  grantedAt: string;
  guardianConsent?: boolean;
}): ConsentRecord {
  if (!["en", "te", "hi"].includes(input.language)) {
    throw new Error(`Unsupported consent language: ${input.language}`);
  }
  if (Number.isNaN(Date.parse(input.grantedAt))) {
    throw new Error("grantedAt must be an ISO timestamp");
  }
  return {
    noticeVersion: CONSENT_NOTICE_VERSION,
    language: input.language,
    purposes: [...CONSENT_PURPOSES],
    granted: true,
    grantedAt: input.grantedAt,
    guardianConsent: input.guardianConsent ?? false,
  };
}

/** Server-side gate: a brief may only be stored with a current consent. */
export function validateConsentSubmission(value: unknown): ConsentRecord {
  if (!value || typeof value !== "object") throw new Error("consent is required");
  const c = value as Record<string, unknown>;
  if (c.granted !== true) throw new Error("consent must be granted");
  if (c.noticeVersion !== CONSENT_NOTICE_VERSION) {
    throw new Error("consent notice version is not current");
  }
  return buildConsentRecord({
    language: c.language as ConsentLanguage,
    grantedAt: typeof c.grantedAt === "string" ? c.grantedAt : new Date().toISOString(),
    guardianConsent: c.guardianConsent === true,
  });
}

export function retentionDeleteAfter(category: RetentionCategory, createdAt: string): string {
  const start = Date.parse(createdAt);
  if (Number.isNaN(start)) throw new Error("createdAt must be an ISO timestamp");
  return new Date(start + RETENTION_DAYS[category] * 86_400_000).toISOString();
}

export function isRetentionExpired(
  category: RetentionCategory,
  createdAt: string,
  now: string,
): boolean {
  return Date.parse(now) >= Date.parse(retentionDeleteAfter(category, createdAt));
}

export const DATA_SUBJECT_REQUEST_TYPES = [
  "access",
  "correction",
  "erasure",
  "withdraw_consent",
  "grievance",
] as const;
export type DataSubjectRequestType = (typeof DATA_SUBJECT_REQUEST_TYPES)[number];

/** What erasure/withdrawal must remove vs. what is retained as proof. */
export function erasurePlan(): { delete: string[]; retain: string[] } {
  return {
    delete: ["previsit_briefs.brief", "previsit_briefs.raw_text", "patient_uploads"],
    retain: ["consent_records (proof, no clinical content)", "data_subject_requests", "audit_logs"],
  };
}
