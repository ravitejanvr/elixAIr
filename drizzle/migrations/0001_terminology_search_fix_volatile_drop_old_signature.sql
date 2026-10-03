DROP FUNCTION public.terminology_search(text, text, integer);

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