-- Fix terminology_canonicalize timing out on common diagnosis terms.
--
-- Root cause (found during ROADMAP item 13 live verification, 2026-10-03):
-- terminology_search's `%` trigram match always used the default
-- pg_trgm.similarity_threshold GUC (0.3), regardless of what min_score the
-- caller actually wanted. For a common term like "pneumonia" — which shares
-- trigrams with many SNOMED designations (viral/bacterial/aspiration/
-- community-acquired pneumonia, bronchopneumonia, etc.) — a 0.3 threshold
-- lets through a large candidate set from terminology.concept_search, and
-- computing+sorting similarity() over all of them blew the statement
-- timeout. Rare terms (e.g. "pulmonary embolism") have few candidates at
-- 0.3 and returned fine, so the bug only showed up for common/high-value
-- terms — exactly the ones most worth resolving.
--
-- Fix: terminology_search now accepts a min_score parameter and sets
-- pg_trgm.similarity_threshold to it (via SET LOCAL, transaction-scoped —
-- safe under PostgREST's per-request transaction and connection pooling)
-- before the search, so the GIN trigram index itself only returns
-- candidates at or above the real threshold the caller cares about. This
-- is strictly a performance fix: nothing below min_score would have
-- survived the existing post-filter anyway, so results are unchanged for
-- any query that previously completed, and queries that previously timed
-- out should now return the same best-match quickly.
--
-- Backward compatible: min_score defaults to 0.3 (the same value the old
-- hardcoded GUC default produced), so the existing "search"/"autocomplete"/
-- "fuzzy" ops in terminology-service/index.ts, which call terminology_search
-- without passing min_score, are unaffected.

CREATE OR REPLACE FUNCTION public.terminology_search(
  q text,
  system_short_name text DEFAULT 'snomed-ct',
  limit_n int DEFAULT 20,
  min_score real DEFAULT 0.3
) RETURNS TABLE (
  code text,
  preferred_term text,
  matched_term text,
  language text,
  source text,
  score real
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, terminology
AS $$
DECLARE
  cs_id uuid;
  q_norm text;
BEGIN
  SELECT id INTO cs_id FROM terminology.code_systems WHERE short_name = system_short_name;
  IF cs_id IS NULL THEN RETURN; END IF;
  q_norm := lower(unaccent(coalesce(q, '')));
  IF length(q_norm) < 2 THEN RETURN; END IF;
  EXECUTE format('SET LOCAL pg_trgm.similarity_threshold = %L', greatest(min_score, 0.1)::text);
  RETURN QUERY
  SELECT cs.code, cs.preferred_term, cs.term, cs.language, cs.source,
         (similarity(cs.term_norm, q_norm) * cs.weight)::real AS score
  FROM terminology.concept_search cs
  WHERE cs.code_system_id = cs_id
    AND cs.active
    AND cs.term_norm % q_norm
  ORDER BY score DESC
  LIMIT limit_n;
END;
$$;
REVOKE ALL ON FUNCTION public.terminology_search(text, text, int, real) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.terminology_search(text, text, int, real) TO authenticated;

-- terminology_canonicalize now threads its own p_min_score into the search
-- itself instead of only post-filtering the top-5 after the fact.
CREATE OR REPLACE FUNCTION public.terminology_canonicalize(p_q text, p_system text DEFAULT 'snomed-ct', p_min_score real DEFAULT 0.35)
RETURNS json LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public, terminology AS $$
DECLARE hit record;
BEGIN
  SELECT s.code, s.preferred_term, s.matched_term, s.score, s.language, s.source INTO hit
    FROM public.terminology_search(p_q, p_system, 5, p_min_score) s ORDER BY s.score DESC LIMIT 1;
  IF hit IS NULL OR hit.score < p_min_score THEN
    RETURN json_build_object('matched', false, 'q', p_q);
  END IF;
  RETURN json_build_object('matched', true, 'q', p_q, 'code', hit.code, 'display', hit.preferred_term,
    'matched_term', hit.matched_term, 'score', hit.score, 'language', hit.language, 'source', hit.source);
END $$;

-- Follow-up (applied live 2026-10-03): the STABLE version above failed at
-- runtime with "SET is not allowed in a non-volatile function", and the old
-- 3-arg signature coexisted causing PostgREST overload ambiguity. Fix: drop
-- the old signature, recreate as VOLATILE, restore anon execute (the
-- terminology-service edge function calls this with the anon key).
DROP FUNCTION IF EXISTS public.terminology_search(text, text, integer);

CREATE OR REPLACE FUNCTION public.terminology_search(
  q text,
  system_short_name text DEFAULT 'snomed-ct',
  limit_n int DEFAULT 20,
  min_score real DEFAULT 0.3
) RETURNS TABLE (
  code text,
  preferred_term text,
  matched_term text,
  language text,
  source text,
  score real
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, terminology
AS $$
DECLARE
  cs_id uuid;
  q_norm text;
BEGIN
  SELECT id INTO cs_id FROM terminology.code_systems WHERE short_name = system_short_name;
  IF cs_id IS NULL THEN RETURN; END IF;
  q_norm := lower(unaccent(coalesce(q, '')));
  IF length(q_norm) < 2 THEN RETURN; END IF;
  EXECUTE format('SET LOCAL pg_trgm.similarity_threshold = %L', greatest(min_score, 0.1)::text);
  RETURN QUERY
  SELECT cs.code, cs.preferred_term, cs.term, cs.language, cs.source,
         (similarity(cs.term_norm, q_norm) * cs.weight)::real AS score
  FROM terminology.concept_search cs
  WHERE cs.code_system_id = cs_id
    AND cs.active
    AND cs.term_norm % q_norm
  ORDER BY score DESC
  LIMIT limit_n;
END;
$$;
GRANT EXECUTE ON FUNCTION public.terminology_search(text, text, int, real) TO anon;
GRANT EXECUTE ON FUNCTION public.terminology_search(text, text, int, real) TO authenticated;
