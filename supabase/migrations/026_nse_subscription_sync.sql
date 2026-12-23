-- ============================================================
-- 026_nse_subscription_sync.sql
-- Adds optional NSE symbol / series and sync timestamp columns
-- to public.ipo_details so hourly sync jobs can update
-- subscription_data for all future OPEN IPOs.
-- ============================================================

ALTER TABLE public.ipo_details
  ADD COLUMN IF NOT EXISTS nse_symbol TEXT,
  ADD COLUMN IF NOT EXISTS nse_series TEXT NOT NULL DEFAULT 'EQ',
  ADD COLUMN IF NOT EXISTS subscription_synced_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_ipo_details_nse_symbol
  ON public.ipo_details (nse_symbol)
  WHERE nse_symbol IS NOT NULL;
