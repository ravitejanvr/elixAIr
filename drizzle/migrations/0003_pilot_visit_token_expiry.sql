-- Pilot phase 1 (2026-12-22): visit-token expiry + single-use consumption.
--
-- Before this migration a patient_visits.visit_token never expired and was
-- never consumed: anyone holding an old intake link could re-open or
-- re-submit intake for that visit indefinitely (status check aside).
-- Additive only; existing RLS posture is unchanged (patient_visits and
-- previsit_briefs are clinic-scoped for authenticated users, no anon policy;
-- anon intake goes through service-role edge functions that validate the
-- token, now including expiry/consumption).
--
-- Apply BEFORE deploying the updated validate-intake / submit-intake /
-- submit-previsit-brief functions, which select these columns.

ALTER TABLE public.patient_visits
  ADD COLUMN IF NOT EXISTS visit_token_expires_at timestamptz
    DEFAULT (now() + interval '7 days'),
  ADD COLUMN IF NOT EXISTS visit_token_consumed_at timestamptz;

-- Backfill: tokens issued before this migration get a 24h grace window from
-- migration time, then die. Clinics re-issue a link by creating a new visit
-- (or clearing consumed_at / extending expiry as clinic staff under RLS).
UPDATE public.patient_visits
SET visit_token_expires_at = now() + interval '24 hours'
WHERE visit_token_expires_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_patient_visits_token_expiry
  ON public.patient_visits (visit_token_expires_at)
  WHERE visit_token_consumed_at IS NULL;

-- Atomic idempotency backstop for submit-previsit-brief: at most one brief
-- per visit, enforced by the database rather than a check-then-insert race.
-- Fails loudly if duplicate briefs already exist; resolve duplicates first.
CREATE UNIQUE INDEX IF NOT EXISTS uq_previsit_briefs_visit_id
  ON public.previsit_briefs (visit_id);
