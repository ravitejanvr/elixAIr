# DPDP pilot runbook (phase 2, 2026-12-22)

Pilot preparation only — **not** a DPDP compliance claim. Indian health-data
counsel must review notice wording, retention periods, DPA and grievance
handling before any real patient uses the system.

## Roles
- Clinic = Data Fiduciary. DATAelixAIr = Data Processor (DPA per clinic).
- Patient = Data Principal. Children: parent/guardian consent recorded
  (`guardian_consent` on the consent record).

## Consent
- Notice version `dpdp-intake-2026.12.22-1`, shown in English/Telugu/Hindi
  before submission; purposes: prepare brief, medication-safety check,
  clinic visit management. Separate from treatment consent.
- `submit-previsit-brief` rejects submissions without current-version
  consent and writes a `consent_records` row before storing the brief.
- Withdrawal: clinic records a `data_subject_requests` row
  (`withdraw_consent`), sets `consent_records.withdrawn_at`, and stops
  further brief processing for that patient. A care record the clinic must
  keep by law is not deleted by withdrawal.

## Retention pilot defaults (clinic may shorten; legal hold exempt)
| Data | Default |
|---|---|
| Pre-visit brief + raw intake | 90 days |
| Patient uploads | 30 days |
| Consent record (proof, no clinical content) | 3 years |
| Audit logs | 1 year |
| Data-subject request record | 3 years |

`previsit_briefs.retention_delete_after` is set at insert;
`purge_expired_previsit_briefs()` deletes expired rows (service-role only).
Schedule it (pg_cron/scheduled function) only after counsel confirms
periods; set `retention_delete_after = NULL` for legal hold. Backups must
expire on the same schedule — verify with the hosting provider.

## Access / correction / erasure / grievance
1. Patient asks clinic desk (first contact) or the privacy email.
2. Clinic logs `data_subject_requests` (type, received date), verifies
   identity, completes within the period counsel confirms.
3. Erasure deletes brief content, raw text and uploads; consent/request/
   audit records are retained as proof. Mark `completed_at`, or
   `rejected_legal_hold` with notes where law requires retention.

## Before pilot (open)
- [ ] Counsel review: notice, retention, DPA template, grievance officer.
- [ ] Vendor DPAs + residency/no-training terms: Supabase/Lovable Cloud,
      any LLM/STT provider actually enabled; name them in the notice.
- [ ] Apply migration `20261222130000_pilot_dpdp_consent_retention.sql`
      live, regenerate types, deploy updated submit function, verify a
      consent-less submission is rejected and an expired brief purges.
- [ ] Breach runbook: DPDP + CERT-In notification timelines, incident log.
- [ ] Upload storage RLS, virus scanning, 30-day upload purge job.
