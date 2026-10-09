-- ROADMAP item 11: Pre-Visit Brief demo.
-- Additive only: one new nullable column on patient_visits (abuse-vector guard
-- for the paid LLM extraction call — one extraction per visit) and one new
-- dedicated table, kept separate from triage so the demo path can never
-- silently write into the live production intake table (see
-- src/tests/contract/previsit_brief_separation.test.ts).

ALTER TABLE public.patient_visits
  ADD COLUMN IF NOT EXISTS previsit_extracted_at timestamptz;

CREATE TABLE IF NOT EXISTS public.previsit_briefs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  visit_id uuid NOT NULL REFERENCES public.patient_visits(id),
  patient_id uuid NOT NULL REFERENCES public.patients(id),
  clinic_id uuid NOT NULL REFERENCES public.clinics(id),
  raw_text text NOT NULL,
  brief jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.previsit_briefs ENABLE ROW LEVEL SECURITY;

-- No anon policy, by design — same posture as triage (see
-- 20260309185853_...sql:48-49, which deliberately dropped triage's anon
-- insert policy). Anon writes/reads for this feature go only through the
-- previsit-brief-extract / submit-previsit-brief edge functions, which use
-- the service-role key and so bypass RLS entirely; this policy is a backstop
-- for any future direct client query, not the real security boundary.
CREATE POLICY "Clinic staff manage previsit briefs"
  ON public.previsit_briefs FOR ALL TO authenticated
  USING (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.clinic_id = previsit_briefs.clinic_id
  ))
  WITH CHECK (EXISTS (
    SELECT 1 FROM profiles WHERE profiles.user_id = auth.uid() AND profiles.clinic_id = previsit_briefs.clinic_id
  ));

CREATE INDEX IF NOT EXISTS idx_previsit_briefs_visit_id ON public.previsit_briefs(visit_id);
CREATE INDEX IF NOT EXISTS idx_previsit_briefs_patient_id ON public.previsit_briefs(patient_id);
CREATE INDEX IF NOT EXISTS idx_previsit_briefs_clinic_id ON public.previsit_briefs(clinic_id);
