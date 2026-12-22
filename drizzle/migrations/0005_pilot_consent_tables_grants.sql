GRANT SELECT, INSERT, UPDATE, DELETE ON public.consent_records, public.data_subject_requests TO authenticated;
GRANT ALL ON public.consent_records, public.data_subject_requests TO service_role;