-- Pilot phase 2 (2026-12-22): DPDP consent records, retention, deletion.
-- Pilot defaults only; counsel + clinic DPA must confirm before real patients.
-- Apply BEFORE deploying the updated submit-previsit-brief function, which
-- writes consent_records and previsit_briefs.retention_delete_after.

CREATE TABLE IF NOT EXISTS public.consent_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id),
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  visit_id uuid REFERENCES public.patient_visits(id),
  notice_version text NOT NULL,
  language text NOT NULL CHECK (language IN ('en','te','hi')),
  purposes text[] NOT NULL,
  guardian_consent boolean NOT NULL DEFAULT false,
  granted_at timestamptz NOT NULL DEFAULT now(),
  withdrawn_at timestamptz
);

CREATE TABLE IF NOT EXISTS public.data_subject_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id),
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  request_type text NOT NULL CHECK (request_type IN
    ('access','correction','erasure','withdraw_consent','grievance')),
  status text NOT NULL DEFAULT 'received' CHECK (status IN
    ('received','in_progress','completed','rejected_legal_hold')),
  received_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  notes text
);

ALTER TABLE public.previsit_briefs
  ADD COLUMN IF NOT EXISTS retention_delete_after timestamptz,
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Backfill pilot default: briefs expire 90 days after creation.
UPDATE public.previsit_briefs
SET retention_delete_after = created_at + interval '90 days'
WHERE retention_delete_after IS NULL;

CREATE INDEX IF NOT EXISTS idx_consent_records_patient
  ON public.consent_records (clinic_id, patient_id);
CREATE INDEX IF NOT EXISTS idx_dsr_clinic_status
  ON public.data_subject_requests (clinic_id, status);
CREATE INDEX IF NOT EXISTS idx_previsit_briefs_retention
  ON public.previsit_briefs (retention_delete_after)
  WHERE deleted_at IS NULL;

ALTER TABLE public.consent_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.data_subject_requests ENABLE ROW LEVEL SECURITY;

-- Clinic-scoped for authenticated staff; no anon policy. Patient writes go
-- only through service-role edge functions (visit-token gated).
CREATE POLICY "Clinic staff manage consent records"
  ON public.consent_records FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.clinic_id = consent_records.clinic_id))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.clinic_id = consent_records.clinic_id));

CREATE POLICY "Clinic staff manage data subject requests"
  ON public.data_subject_requests FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.clinic_id = data_subject_requests.clinic_id))
  WITH CHECK (EXISTS (SELECT 1 FROM profiles
    WHERE profiles.user_id = auth.uid()
      AND profiles.clinic_id = data_subject_requests.clinic_id));

-- Retention purge: deletes expired brief content. Run on a schedule
-- (pg_cron / scheduled function) only after counsel confirms periods.
-- Consent records and request records are retained as proof (no clinical
-- content). Legal hold: set retention_delete_after NULL to exempt a row.
CREATE OR REPLACE FUNCTION public.purge_expired_previsit_briefs()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE purged integer;
BEGIN
  WITH expired AS (
    DELETE FROM public.previsit_briefs
    WHERE retention_delete_after IS NOT NULL
      AND retention_delete_after <= now()
    RETURNING id
  )
  SELECT count(*) INTO purged FROM expired;
  RETURN purged;
END;
$$;
REVOKE ALL ON FUNCTION public.purge_expired_previsit_briefs() FROM PUBLIC, anon, authenticated;
