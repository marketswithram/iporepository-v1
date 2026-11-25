-- =============================================================================
-- Migration 013: Per-user refund / tax / settlement totals
-- =============================================================================
-- get_user_profit_loss_summary (migration 005) added up refund_amount, tax_amount and
-- final_settlement_amount of the WHOLE participation for everybody who appears on it. An
-- account holder was therefore shown the investor's refund, the investor's tax and the full
-- settlement (for example a holder with a Rs 20 profit share showed a Rs 100 settlement and the
-- investor's Rs 14,739 refund). The same applied to the admin user page.
--
-- Each person now gets only their own part of a participation. It is the same split the
-- Incentive tab previews and submit_ipo_results records in user_ipo_profits:
--
--   investor = account holder (direct)
--       the whole result, unchanged
--   investor (applied through somebody else's account)
--       refund and tax reserve in full; settlement = the recorded settlement with its profit
--       part replaced by the investor's 80% (ROUND(profit * 0.8, 2))
--   account holder (somebody else invested through this account)
--       no refund, no tax; settlement = their 20% profit share (ROUND(profit * 0.2, 2)),
--       counted only when it is > 0, exactly like submit_ipo_results
--
-- total_profit / total_loss / net_profit still come from user_ipo_profits, and the IPO counts
-- are unchanged. The signature is unchanged too, so no application change is needed.
-- Safe to run more than once.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_user_profit_loss_summary(p_user_id UUID DEFAULT NULL)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER STABLE SET search_path = public AS $$
DECLARE
  v_uid    UUID := COALESCE(p_user_id, auth.uid());
  v_result JSONB;
BEGIN
  WITH mine AS (
    SELECT
      p.ipo_id,
      r.allotted,
      -- the person who contributed the money; when no investor is stored it is the account holder
      COALESCE(p.investor_user_id, p.user_id) = v_uid                AS is_investor,
      COALESCE(p.investor_user_id, p.user_id) <> p.user_id           AS is_split,
      COALESCE(r.profit_amount, 0)                                   AS profit,
      COALESCE(r.refund_amount, 0)                                   AS refund,
      COALESCE(r.tax_amount, 0)                                      AS tax,
      COALESCE(r.final_settlement_amount, 0)                         AS settlement
    FROM public.ipo_participations p
    LEFT JOIN public.ipo_results r ON r.participation_id = p.id
    WHERE p.user_id = v_uid OR p.investor_user_id = v_uid
  ),
  shares AS (
    SELECT
      m.*,
      ROUND(m.profit * 0.8, 2)              AS investor_profit,
      GREATEST(ROUND(m.profit * 0.2, 2), 0) AS holder_profit
    FROM mine m
  )
  SELECT jsonb_build_object(
    'total_ipos',         COUNT(DISTINCT ipo_id),
    'total_allotted',     COUNT(DISTINCT ipo_id) FILTER (WHERE allotted = TRUE),
    'total_not_allotted', GREATEST(0, COUNT(DISTINCT ipo_id) - COUNT(DISTINCT ipo_id) FILTER (WHERE allotted = TRUE)),
    'total_profit',
      COALESCE((SELECT SUM(up.total_profit) FROM public.user_ipo_profits up
                WHERE up.user_id = v_uid AND up.total_profit > 0), 0),
    'total_loss',
      COALESCE((SELECT ABS(SUM(up.total_profit)) FROM public.user_ipo_profits up
                WHERE up.user_id = v_uid AND up.total_profit < 0), 0),
    'net_profit',
      COALESCE((SELECT SUM(up.total_profit) FROM public.user_ipo_profits up
                WHERE up.user_id = v_uid), 0),
    -- refund and tax belong to the investor only
    'total_refund',     COALESCE(SUM(refund) FILTER (WHERE is_investor), 0),
    'total_tax',        COALESCE(SUM(tax)    FILTER (WHERE is_investor), 0),
    'total_settlement', COALESCE(SUM(
      CASE
        WHEN NOT is_split THEN settlement                           -- direct: unchanged
        WHEN is_investor  THEN settlement - profit + investor_profit -- investor: 80% of the profit
        ELSE holder_profit                                          -- account holder: 20% only
      END
    ), 0)
  )
  INTO v_result
  FROM shares;

  RETURN v_result;
END;
$$;


