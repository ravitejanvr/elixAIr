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

GRANT SELECT, INSERT, UPDATE, DELETE ON public.previsit_briefs TO authenticated;
GRANT ALL ON public.previsit_briefs TO service_role;

ALTER TABLE public.previsit_briefs ENABLE ROW LEVEL SECURITY;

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