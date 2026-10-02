
-- Catch-up migration — sync-recovery audit, 2026-10-02.
--
-- Locks reasoning_cache/knowledge_cache and increment_lexicon_usage down to
-- service-role-only, matching what's already live. Confirmed via live queries
-- (information_schema.role_table_grants, role_routine_grants) run directly
-- against the database on 2026-10-02: neither cache table currently grants
-- anon/authenticated anything, and increment_lexicon_usage is EXECUTE-only for
-- service_role (and the table owner). Git has no record of either change.
--
-- 1. The "Authenticated users can read {reasoning,knowledge} cache" SELECT
--    policies (created 20260311215521 / 20260312050343) were never dropped by
--    any later migration — INSERT/UPDATE were locked to service_role
--    (20260407203103 through 20260407210519), but SELECT stayed open to every
--    authenticated user. These tables can hold real case wording from live
--    consultations (see cache_tables_server_only.test.ts), so that gap matters.
--    A fresh `supabase db push` from this repo alone would still deploy it.
--
-- 2. Table-level grants to anon/authenticated are revoked outright to match
--    the live grant state exactly, not just the RLS policy layer.
--
-- 3. increment_lexicon_usage (20260307094329) was created with no explicit
--    GRANT/REVOKE, which defaults to PUBLIC EXECUTE in Postgres — callable
--    unauthenticated. Matching live: service_role only.
--
-- See ROADMAP.md item 29 for the full record.

DROP POLICY IF EXISTS "Authenticated users can read reasoning cache" ON public.reasoning_cache;
DROP POLICY IF EXISTS "Authenticated users can read knowledge cache" ON public.knowledge_cache;

REVOKE ALL ON public.reasoning_cache FROM anon, authenticated;
REVOKE ALL ON public.knowledge_cache FROM anon, authenticated;
GRANT ALL ON public.reasoning_cache TO service_role;
GRANT ALL ON public.knowledge_cache TO service_role;

REVOKE EXECUTE ON FUNCTION public.increment_lexicon_usage(uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.increment_lexicon_usage(uuid[]) TO service_role;
