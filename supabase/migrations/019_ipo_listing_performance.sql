-- ============================================================
-- 019_ipo_listing_performance.sql
-- IPO Listing Performance (Home page section)
--
--   From the IPO record (read live, never copied):
--     List date    = ipo_details.listing_date
--     Issue price  = ipo_details.cutoff_price, else ipo_details.max_price   (per share)
--   Entered by an admin, per IPO (this table):
--     List price, Listing gain %, Subscription (x), Day 3 performance %
--
-- Run this file once in the Supabase SQL editor (it is safe to re-run).
-- Depends on: is_admin() (003), set_updated_at() (001), ipo_details (008).
-- ============================================================

-- ── 1. Table: one row per IPO, filled in by an admin ─────────
CREATE TABLE IF NOT EXISTS public.ipo_listing_performance (
  ipo_id                    UUID          PRIMARY KEY REFERENCES public.ipos(id) ON DELETE CASCADE,
  list_price                NUMERIC(15,2),                 -- price per share on the listing day
  listing_gain_percent      NUMERIC(9,2),                  -- NULL = the page calculates it from list price and issue price
  subscription_times        NUMERIC(10,2),                 -- e.g. 69.43 means 69.43x
  day3_performance_percent  NUMERIC(9,2),                  -- change on day 3, in %
  created_by                UUID          REFERENCES public.profiles(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at                TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  updated_at                TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
  CONSTRAINT ipo_lp_list_price_positive CHECK (list_price IS NULL OR list_price > 0),
  CONSTRAINT ipo_lp_gain_range          CHECK (listing_gain_percent IS NULL OR listing_gain_percent BETWEEN -100 AND 100000),
  CONSTRAINT ipo_lp_subscription_range  CHECK (subscription_times IS NULL OR subscription_times >= 0),
  CONSTRAINT ipo_lp_day3_range          CHECK (day3_performance_percent IS NULL OR day3_performance_percent BETWEEN -100 AND 100000)
);

CREATE OR REPLACE TRIGGER trg_ipo_listing_performance_updated_at
  BEFORE UPDATE ON public.ipo_listing_performance
  FOR EACH ROW EXECUTE FUNCTION set_updated_at();

-- ── 2. Row Level Security ────────────────────────────────────
-- Only admins touch the table directly. The public page reads through get_public_listing_performance()
-- below, which also hides draft and cancelled IPOs.
ALTER TABLE public.ipo_listing_performance ENABLE ROW LEVEL SECURITY;

GRANT ALL ON TABLE public.ipo_listing_performance TO authenticated;
GRANT ALL ON TABLE public.ipo_listing_performance TO service_role;

DROP POLICY IF EXISTS "ipo_lp_select_admin" ON public.ipo_listing_performance;
CREATE POLICY "ipo_lp_select_admin" ON public.ipo_listing_performance
  FOR SELECT USING (public.is_admin());

DROP POLICY IF EXISTS "ipo_lp_insert_admin" ON public.ipo_listing_performance;
CREATE POLICY "ipo_lp_insert_admin" ON public.ipo_listing_performance
  FOR INSERT WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ipo_lp_update_admin" ON public.ipo_listing_performance;
CREATE POLICY "ipo_lp_update_admin" ON public.ipo_listing_performance
  FOR UPDATE USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "ipo_lp_delete_admin" ON public.ipo_listing_performance;
CREATE POLICY "ipo_lp_delete_admin" ON public.ipo_listing_performance
  FOR DELETE USING (public.is_admin());

-- ── 3. Public read for the Home page ─────────────────────────
-- Returns, newest listing first:
--   * every published IPO whose listing date is today (India) or earlier, and
--   * every published IPO an admin has entered performance data for.
-- SECURITY DEFINER because ipo_details (listing date, prices) is hidden from logged-out visitors once an IPO
-- is no longer OPEN (008). Only the columns shown on the page are returned.
-- listing_gain_percent is what the admin typed (NULL when not typed); the page calculates it from
-- list_price and issue_price in that case.
CREATE OR REPLACE FUNCTION public.get_public_listing_performance(p_limit INTEGER DEFAULT 50)
RETURNS TABLE (
  ipo_id                    UUID,
  ipo_code                  TEXT,
  ipo_name                  TEXT,
  company_name              TEXT,
  status                    TEXT,
  listing_date              DATE,
  issue_price               NUMERIC,
  list_price                NUMERIC,
  listing_gain_percent      NUMERIC,
  subscription_times        NUMERIC,
  day3_performance_percent  NUMERIC
)
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.id, i.ipo_code, i.ipo_name, d.company_name, i.status,
         d.listing_date,
         COALESCE(d.cutoff_price, d.max_price),
         p.list_price, p.listing_gain_percent, p.subscription_times, p.day3_performance_percent
  FROM public.ipos i
  LEFT JOIN public.ipo_details d ON d.ipo_id = i.id
  LEFT JOIN public.ipo_listing_performance p ON p.ipo_id = i.id
  WHERE i.status NOT IN ('DRAFT', 'CANCELLED')
    AND (
      (d.listing_date IS NOT NULL AND d.listing_date <= (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE)
      OR p.ipo_id IS NOT NULL
    )
  ORDER BY COALESCE(d.listing_date, i.end_date, i.start_date) DESC NULLS LAST, i.ipo_name
  LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200);
$$;

REVOKE ALL ON FUNCTION public.get_public_listing_performance(INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_listing_performance(INTEGER) TO anon, authenticated, service_role;


