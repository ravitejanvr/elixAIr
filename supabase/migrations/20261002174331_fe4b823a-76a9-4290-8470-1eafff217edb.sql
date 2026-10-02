
-- Catch-up migration — sync-recovery audit, 2026-10-02.
--
-- Drops two anon-accessible token-validation policies that were already dropped
-- on the live database but had no corresponding migration in git. Confirmed via
-- a live query (pg_policies) run directly against the database on 2026-10-02:
-- neither policy currently exists on the live schema. Without this migration, a
-- fresh `supabase db push` from this repo alone would recreate them, reopening a
-- header-matched anon-read path that the live database has not had for some
-- time.
--
-- Originally created by 20260309185853 ("Anon validate visit by token", on
-- patient_visits) and 20260309191349 ("Validate report token by value", on
-- report_tokens). Checking client code for the headers these policies matched
-- (x-visit-token, x-report-token) found zero occurrences anywhere in src/ — the
-- policies were never actually exercised by VisitStatus.tsx/VisitJourney.tsx in
-- the first place, so this migration (matching what's already live) introduces
-- no regression for real traffic. See ROADMAP.md item 29 for the full record.

DROP POLICY IF EXISTS "Anon validate visit by token" ON public.patient_visits;
DROP POLICY IF EXISTS "Validate report token by value" ON public.report_tokens;
