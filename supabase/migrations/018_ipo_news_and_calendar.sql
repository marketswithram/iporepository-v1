-- ============================================================
-- 018_ipo_news_and_calendar.sql
-- 1. IPO News       - published by admins, readable by everyone
-- 2. IPO Calendar   - public function built from the existing IPO dates
-- 3. IPO Schedule   - admin function to edit open / close / listing dates
--
-- Run this file once in the Supabase SQL editor (it is safe to re-run).
-- Depends on: is_admin() (003), set_updated_at() (001), ipo_details (008).
-- ============================================================

-- ── 1. ipo_news table ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.ipo_news (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  headline           TEXT        NOT NULL,
  source_name        TEXT        NOT NULL,
  source_url         TEXT,                                   -- optional link to the original article
  news_date          DATE        NOT NULL DEFAULT ((NOW() AT TIME ZONE 'Asia/Kolkata')::DATE),
  news_tags          TEXT[]      NOT NULL DEFAULT '{}',      -- e.g. IPO Update, Listing, SME
  market_trend_tags  TEXT[]      NOT NULL DEFAULT '{}',      -- e.g. Bullish, Neutral, Bearish
  created_by         UUID        REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at         TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT ipo_news_headline_len CHECK (char_length(btrim(headline)) BETWEEN 5 AND 300),
  CONSTRAINT ipo_news_source_len   CHECK (char_length(btrim(source_name)) BETWEEN 1 AND 120),
  CONSTRAINT ipo_news_source_url   CHECK (source_url IS NULL OR source_url ~* '^https?://\S+$'),
  CONSTRAINT ipo_news_tags_size    CHECK (cardinality(news_tags) <= 10 AND cardinality(market_trend_tags) <= 5)
);

CREATE INDEX IF NOT EXISTS idx_ipo_news_date  ON public.ipo_news (news_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ipo_news_tags  ON public.ipo_news USING GIN (news_tags);
CREATE INDEX IF NOT EXISTS idx_ipo_news_trend ON public.ipo_news USING GIN (market_trend_tags);

CREATE OR REPLACE TRIGGER trg_ipo_news_updated_at
  BEFORE UPDATE ON public.ipo_news
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── 2. Row Level Security: everyone reads, only admins write ──
ALTER TABLE public.ipo_news ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON TABLE public.ipo_news TO anon;
GRANT ALL    ON TABLE public.ipo_news TO authenticated;
GRANT ALL    ON TABLE public.ipo_news TO service_role;

DROP POLICY IF EXISTS "ipo_news_select_all"   ON public.ipo_news;
CREATE POLICY "ipo_news_select_all" ON public.ipo_news
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS "ipo_news_insert_admin" ON public.ipo_news;
CREATE POLICY "ipo_news_insert_admin" ON public.ipo_news
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ipo_news_update_admin" ON public.ipo_news;
CREATE POLICY "ipo_news_update_admin" ON public.ipo_news
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ipo_news_delete_admin" ON public.ipo_news;
CREATE POLICY "ipo_news_delete_admin" ON public.ipo_news
  FOR DELETE USING (public.is_admin());

-- ── 3. Public IPO calendar ───────────────────────────────────
-- The calendar needs no table of its own: every IPO already has its open date (ipos.start_date),
-- close date (ipos.end_date) and listing date (ipo_details.listing_date), so editing an IPO updates the
-- calendar automatically.
--
-- Why a function: ipo_details is only readable by logged-out visitors while an IPO is OPEN (008), so a plain
-- query would hide the listing date of closed IPOs. This SECURITY DEFINER function returns only the
-- calendar fields (no prices or financials) for published IPOs (never DRAFT / CANCELLED).
-- The page turns each row into one entry per bidding day (open..close, inclusive) plus one on the listing date.
CREATE OR REPLACE FUNCTION public.get_public_ipo_calendar(p_from DATE, p_to DATE)
RETURNS TABLE (
  id             UUID,
  ipo_code       TEXT,
  ipo_name       TEXT,
  company_name   TEXT,
  status         TEXT,
  ipo_type       TEXT,
  market_segment TEXT,
  start_date     DATE,
  end_date       DATE,
  listing_date   DATE
)
LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_from IS NULL OR p_to IS NULL THEN
    RAISE EXCEPTION 'Both p_from and p_to are required.';
  END IF;
  IF p_to < p_from THEN
    RAISE EXCEPTION 'p_to must be on or after p_from.';
  END IF;
  IF p_to - p_from > 400 THEN
    RAISE EXCEPTION 'The date range is too large (maximum 400 days).';
  END IF;

  RETURN QUERY
  SELECT i.id, i.ipo_code, i.ipo_name, d.company_name, i.status,
         d.ipo_type, d.market_segment,
         i.start_date, i.end_date, d.listing_date
  FROM public.ipos i
  LEFT JOIN public.ipo_details d ON d.ipo_id = i.id
  WHERE i.status NOT IN ('DRAFT', 'CANCELLED')
    AND (
      -- the bidding window overlaps the requested range
      (i.start_date IS NOT NULL
        AND i.start_date <= p_to
        AND COALESCE(i.end_date, i.start_date) >= p_from)
      -- or the listing day falls inside it
      OR (d.listing_date IS NOT NULL AND d.listing_date BETWEEN p_from AND p_to)
    )
  ORDER BY COALESCE(i.start_date, d.listing_date), i.ipo_name;
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_ipo_calendar(DATE, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_ipo_calendar(DATE, DATE) TO anon, authenticated, service_role;

-- ── 4. Admin: edit the schedule of an IPO ────────────────────
-- Changes the open date, close date and (optionally) the listing date in one step.
-- The listing date lives in ipo_details; the row is created if the IPO was added manually without one.
CREATE OR REPLACE FUNCTION public.admin_update_ipo_schedule(
  p_ipo_id       UUID,
  p_start_date   DATE,
  p_end_date     DATE,
  p_listing_date DATE DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Unauthorized: Only active administrators can edit the IPO schedule.';
  END IF;
  IF p_start_date IS NULL OR p_end_date IS NULL THEN
    RAISE EXCEPTION 'The open date and the close date are required.';
  END IF;
  IF p_end_date < p_start_date THEN
    RAISE EXCEPTION 'The close date must be on or after the open date.';
  END IF;
  IF p_listing_date IS NOT NULL AND p_listing_date < p_end_date THEN
    RAISE EXCEPTION 'The listing date must be on or after the close date.';
  END IF;

  UPDATE public.ipos
     SET start_date = p_start_date,
         end_date   = p_end_date
   WHERE id = p_ipo_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'IPO not found.';
  END IF;

  IF p_listing_date IS NULL THEN
    UPDATE public.ipo_details SET listing_date = NULL WHERE ipo_id = p_ipo_id;
  ELSE
    INSERT INTO public.ipo_details (ipo_id, listing_date, source)
    VALUES (p_ipo_id, p_listing_date, 'Manual entry')
    ON CONFLICT (ipo_id) DO UPDATE SET listing_date = EXCLUDED.listing_date;
  END IF;

  RETURN jsonb_build_object(
    'success',      TRUE,
    'ipo_id',       p_ipo_id,
    'start_date',   p_start_date,
    'end_date',     p_end_date,
    'listing_date', p_listing_date
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_ipo_schedule(UUID, DATE, DATE, DATE) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_ipo_schedule(UUID, DATE, DATE, DATE) TO authenticated, service_role;


