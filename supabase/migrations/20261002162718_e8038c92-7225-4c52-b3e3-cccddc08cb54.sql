
-- Baseline migration for insights_articles — sync-recovery audit, 2026-10-02.
--
-- This table and its single RLS policy already exist on the live database (343 rows,
-- seeded directly for automated medical research ingestion) but had zero migration
-- history anywhere in git — a fresh `supabase db push` from this repo alone would
-- produce a database missing this table entirely. Schema cross-verified from two
-- independent sources that agreed exactly: Lovable's own live-schema report, and a
-- separately-run pg_dump of the production database (not just Lovable's report of
-- itself) — see ROADMAP.md for the full sync-recovery record.
--
-- This migration documents the existing live shape; it does not change any live
-- behavior.

CREATE TABLE public.insights_articles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  source text NOT NULL DEFAULT '',
  url text NOT NULL,
  summary text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'Research & Evidence',
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  is_active boolean NOT NULL DEFAULT true,
  slug text NOT NULL,
  clinical_relevance text,
  is_verified boolean NOT NULL DEFAULT false,
  CONSTRAINT insights_articles_slug_unique UNIQUE (slug),
  CONSTRAINT insights_articles_url_unique UNIQUE (url)
);

ALTER TABLE public.insights_articles ENABLE ROW LEVEL SECURITY;

-- The only policy present on the live table: public (including anon) may read
-- active articles. No client-facing INSERT/UPDATE/DELETE policy exists — writes
-- are service-role only (the ingestion pipeline), consistent with every other
-- write-restricted table in this schema.
CREATE POLICY "Anyone can view active insights"
  ON public.insights_articles FOR SELECT
  TO public
  USING (is_active = true);
