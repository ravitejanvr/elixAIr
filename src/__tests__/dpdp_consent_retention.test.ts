import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  CONSENT_NOTICE_VERSION,
  buildConsentRecord,
  erasurePlan,
  isRetentionExpired,
  retentionDeleteAfter,
  validateConsentSubmission,
} from "@/features/privacy/consent";
import { INTAKE_STRINGS } from "@/features/intake-flow/i18n";

describe("DPDP consent + retention (pilot phase 2)", () => {
  it("builds a versioned consent record", () => {
    const r = buildConsentRecord({ language: "te", grantedAt: "2026-12-22T10:00:00.000Z" });
    expect(r.noticeVersion).toBe(CONSENT_NOTICE_VERSION);
    expect(r.purposes).toContain("prepare_previsit_brief");
    expect(r.guardianConsent).toBe(false);
  });

  it("rejects missing, ungranted or stale-version consent", () => {
    expect(() => validateConsentSubmission(null)).toThrow();
    expect(() => validateConsentSubmission({ granted: false })).toThrow();
    expect(() =>
      validateConsentSubmission({ granted: true, noticeVersion: "old", language: "en" }),
    ).toThrow();
    expect(
      validateConsentSubmission({
        granted: true, noticeVersion: CONSENT_NOTICE_VERSION, language: "hi",
      }).language,
    ).toBe("hi");
  });

  it("retention defaults expire briefs at 90 days, uploads at 30", () => {
    expect(retentionDeleteAfter("previsitBrief", "2026-12-22T00:00:00.000Z"))
      .toBe("2027-03-22T00:00:00.000Z");
    expect(isRetentionExpired("uploads", "2026-12-22T00:00:00.000Z", "2027-01-21T00:00:00.000Z"))
      .toBe(true);
    expect(isRetentionExpired("uploads", "2026-12-22T00:00:00.000Z", "2027-01-20T00:00:00.000Z"))
      .toBe(false);
  });

  it("erasure deletes clinical content, retains proof records", () => {
    const plan = erasurePlan();
    expect(plan.delete.join(" ")).toContain("raw_text");
    expect(plan.retain.join(" ")).toContain("consent_records");
  });

  it("consent notice exists in en/te/hi with retention + rights", () => {
    for (const lang of ["en", "te", "hi"] as const) {
      expect(INTAKE_STRINGS[lang].consentNotice.length).toBeGreaterThan(80);
      expect(INTAKE_STRINGS[lang].consentNotice).toContain("90");
      expect(INTAKE_STRINGS[lang].consentNotice).toContain("30");
    }
  });

  it("edge function consent gate matches the shared notice version", () => {
    const fn = readFileSync("supabase/functions/submit-previsit-brief/index.ts", "utf8");
    expect(fn).toContain(CONSENT_NOTICE_VERSION);
    expect(fn).toContain("consent_records");
    expect(fn).toContain("retention_delete_after");
  });

  it("migration creates consent/request tables with RLS and purge", () => {
    const sql = readFileSync(
      "supabase/migrations/20261222130000_pilot_dpdp_consent_retention.sql", "utf8");
    expect(sql).toContain("consent_records");
    expect(sql).toContain("data_subject_requests");
    expect(sql).toContain("ENABLE ROW LEVEL SECURITY");
    expect(sql).toContain("purge_expired_previsit_briefs");
    expect(sql).not.toContain("TO anon");
  });
});
