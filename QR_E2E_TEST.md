# QR visit — single end-to-end test case (synthetic)

Demo/local only. No real patient data, no server write, no Lovable deploy.

## How it differentiates patient / doctor / hospital

Each visit QR encodes one token tied to exactly one
`clinicId + doctorId + patientRef + visitId + nonce`, with issued/expiry
times. A different patient or doctor gets a different token. The doctor
view only lists briefs matching that clinic + doctor.

## Test case

1. Clinic/doctor opens `/qr-demo`, creates QR for `SYNTHETIC-001`
   (Demo Clinic / Dr Demo, synthetic), expiry 120 minutes.
2. Patient scans QR / opens `/intake-flow?visit=<token>` — Typeform intake
   (language → complaint text/voice → duration/severity → red flags →
   symptoms → medications → allergies → conditions → uploads → consent →
   review). Smart pre-fill/skip applies.
3. Patient submits → thank-you screen (patient does not see doctor brief),
   token consumed.
4. Doctor view on `/qr-demo` → Refresh briefs → brief for SYNTHETIC-001
   appears with red flags, interaction check, sign-off/audit.
5. Re-open same link → "already been used". Expired link → "expired".
   Tampered link → "invalid".

Automated: `src/__tests__/qr_visit_e2e.test.ts` covers create → open →
answers → brief → doctor-only visibility → single-use rejection, plus
expiry/tamper rejection and per-patient/doctor token separation.

## Honest limits / production path

Demo token is a self-contained encoded payload with an integrity checksum,
not a signature; single-use/doctor state is in the creating browser's
localStorage, so cross-device single-use is not enforced and anyone with
the link can read the payload. Do not use with real patients.

Production already has `patient_visits.visit_token`, `validate-intake` and
`submit-previsit-brief` edge functions (duplicate brief → 409). Before
pilot: hashed token at rest, `visit_token_expires_at`, atomic consume on
submit, per-token/IP rate limiting, RLS-scoped doctor view, upload storage
RLS + virus scanning, DPDP consent/retention/deletion records, audit log.
