
-- Catch-up migration — sync-recovery audit, 2026-10-02.
--
-- Scopes has_role()/is_clinic_member() to answer only for the calling user (or
-- service role), matching what's already live. Confirmed via a live query
-- (pg_get_functiondef) run directly against the database on 2026-10-02: both
-- functions already carry this guard in production. Git's last record of these
-- functions (20260223021303) predates the guard — a fresh `supabase db push`
-- from this repo alone would deploy the original, unscoped versions, which
-- answered has_role(_user_id, _role)/is_clinic_member(_user_id, _clinic_id) for
-- ANY passed-in user id, not just the caller's own, letting an authenticated
-- caller probe other users' roles and clinic membership.
--
-- is_clinic_member itself has no CREATE in git at all (first appearance is this
-- catch-up); it exists live with the same caller-scope pattern as has_role, so
-- both are defined together here to match the live pg_get_functiondef output
-- exactly. See ROADMAP.md item 29 for the full record.

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (
    _user_id = auth.uid()
    OR coalesce(auth.jwt()->>'role', 'service_role') = 'service_role'
  ) AND EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  )
$function$;

CREATE OR REPLACE FUNCTION public.is_clinic_member(_user_id uuid, _clinic_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (
    _user_id = auth.uid()
    OR coalesce(auth.jwt()->>'role', 'service_role') = 'service_role'
  ) AND (
    EXISTS (SELECT 1 FROM public.clinic_members WHERE user_id = _user_id AND clinic_id = _clinic_id)
    OR EXISTS (SELECT 1 FROM public.profiles WHERE user_id = _user_id AND clinic_id = _clinic_id)
  );
$function$;
