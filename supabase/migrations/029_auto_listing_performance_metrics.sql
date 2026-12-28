-- ============================================================
-- 029_auto_listing_performance_metrics.sql
-- Auto-fill Subscription (times) and Day 3 GMP % for listing
-- performance once an IPO's bidding period closes (12:00 AM IST
-- the day after end_date, or status CLOSED/PROCESSING/COMPLETED).
--
--   * Never overwrites values manually saved by an admin.
--   * Pulls subscription_times from ipo_details.subscription_data->>'total'.
--   * Pulls day3_performance_percent from ipo_details.gmp_data->>'premium_percentage'.
--
-- Run once in the Supabase SQL Editor (safe to re-run).
-- Depends on: 008 (ipo_details), 019 (ipo_listing_performance).
-- ============================================================

-- ── 1. Safe numeric text parser ──────────────────────────────
CREATE OR REPLACE FUNCTION public.try_parse_numeric(p_value TEXT)
RETURNS NUMERIC
LANGUAGE plpgsql IMMUTABLE
AS $$
DECLARE
  v_clean TEXT;
BEGIN
  IF p_value IS NULL THEN
    RETURN NULL;
  END IF;

  -- Remove commas, currency/percent/times suffixes, plus sign, and spaces
  v_clean := REGEXP_REPLACE(TRIM(p_value), '[,₹%\+\s]', '', 'g');
  v_clean := REGEXP_REPLACE(v_clean, '(?:times|[x×])$', '', 'i');

  IF v_clean = '' OR v_clean !~ '^-?[0-9]+(\.[0-9]+)?$' THEN
    RETURN NULL;
  END IF;

  RETURN ROUND(v_clean::NUMERIC, 2);
EXCEPTION WHEN OTHERS THEN
  RETURN NULL;
END;
$$;

-- ── 2. Update public read RPC with automatic closed-IPO fallback ─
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
  SELECT
    i.id,
    i.ipo_code,
    i.ipo_name,
    d.company_name,
    i.status,
    d.listing_date,
    COALESCE(d.cutoff_price, d.max_price),
    p.list_price,
    p.listing_gain_percent,
    COALESCE(
      p.subscription_times,
      CASE
        WHEN (i.end_date IS NOT NULL AND i.end_date < (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE)
          OR i.status IN ('CLOSED', 'PROCESSING', 'COMPLETED')
        THEN CASE
          WHEN public.try_parse_numeric(d.subscription_data->>'total') >= 0
          THEN public.try_parse_numeric(d.subscription_data->>'total')
        END
      END
    ) AS subscription_times,
    COALESCE(
      p.day3_performance_percent,
      CASE
        WHEN (i.end_date IS NOT NULL AND i.end_date < (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE)
          OR i.status IN ('CLOSED', 'PROCESSING', 'COMPLETED')
        THEN CASE
          WHEN public.try_parse_numeric(d.gmp_data->>'premium_percentage') BETWEEN -100 AND 100000
          THEN public.try_parse_numeric(d.gmp_data->>'premium_percentage')
        END
      END
    ) AS day3_performance_percent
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

-- ── 3. Snapshot helper to persist closed IPO metrics ─────────
-- Safe to run manually, from a daily 12:00 AM IST cron job (18:30 UTC),
-- or via pg_cron:
--   SELECT cron.schedule(
--     'sync-closed-listing-performance',
--     '30 18 * * *',
--     $$SELECT public.sync_closed_listing_performance();$$
--   );
CREATE OR REPLACE FUNCTION public.sync_closed_listing_performance()
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
BEGIN
  WITH candidates AS (
    SELECT
      i.id AS ipo_id,
      CASE
        WHEN public.try_parse_numeric(d.subscription_data->>'total') >= 0
        THEN public.try_parse_numeric(d.subscription_data->>'total')
      END AS auto_sub,
      CASE
        WHEN public.try_parse_numeric(d.gmp_data->>'premium_percentage') BETWEEN -100 AND 100000
        THEN public.try_parse_numeric(d.gmp_data->>'premium_percentage')
      END AS auto_gmp
    FROM public.ipos i
    JOIN public.ipo_details d ON d.ipo_id = i.id
    WHERE i.status NOT IN ('DRAFT', 'CANCELLED')
      AND (
        (i.end_date IS NOT NULL AND i.end_date < (NOW() AT TIME ZONE 'Asia/Kolkata')::DATE)
        OR i.status IN ('CLOSED', 'PROCESSING', 'COMPLETED')
      )
  ),
  upserted AS (
    INSERT INTO public.ipo_listing_performance (
      ipo_id,
      subscription_times,
      day3_performance_percent
    )
    SELECT c.ipo_id, c.auto_sub, c.auto_gmp
    FROM candidates c
    WHERE c.auto_sub IS NOT NULL OR c.auto_gmp IS NOT NULL
    ON CONFLICT (ipo_id) DO UPDATE SET
      subscription_times = COALESCE(ipo_listing_performance.subscription_times, EXCLUDED.subscription_times),
      day3_performance_percent = COALESCE(ipo_listing_performance.day3_performance_percent, EXCLUDED.day3_performance_percent),
      updated_at = NOW()
    WHERE
      (ipo_listing_performance.subscription_times IS NULL AND EXCLUDED.subscription_times IS NOT NULL)
      OR (ipo_listing_performance.day3_performance_percent IS NULL AND EXCLUDED.day3_performance_percent IS NOT NULL)
    RETURNING 1
  )
  SELECT COUNT(*) INTO v_count FROM upserted;

  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.sync_closed_listing_performance() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.sync_closed_listing_performance() TO service_role;
