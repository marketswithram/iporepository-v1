

-- =============================================================================
-- Migration 014: A loss is borne by the investor only
-- =============================================================================
-- Sharing rule for the profit share of ONE application (the same rule is previewed on the
-- Incentive tab of the automated settlement):
--
--   profit, investor = account holder       -> 100% to that person
--   profit, investor <> account holder      -> 80% investor / 20% account holder
--   loss  (profit share < 0)                -> the investor bears the whole share;
--                                              an account holder who only lent the account
--                                              bears none of it
--
-- Before this migration a loss was recorded as 80% for the investor and NOTHING for the account
-- holder, so 20% of every loss belonged to nobody.
--
-- Two functions are replaced. Signatures are unchanged and the file is safe to run more than once:
--   1. submit_ipo_results            writes the per-user profit ledger (user_ipo_profits)
--   2. get_user_profit_loss_summary  per-user refund / tax / settlement totals (see 013)
-- Everything else in both functions is exactly as before.
-- =============================================================================

-- -- 1. submit_ipo_results ----------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_ipo_results(
  p_ipo_id         UUID,
  p_import_id      UUID,
  p_overall_profit NUMERIC,
  p_results        JSONB
)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER AS $$
DECLARE
  v_row            JSONB;
  v_rows_ok        INTEGER := 0;
  v_result_status  TEXT;
  v_profit_share   NUMERIC;
  v_investor_uid   UUID;
  v_account_uid    UUID;
  v_investor_share NUMERIC;
  v_account_share  NUMERIC;
BEGIN
  IF NOT public.is_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'Unauthorized');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.ipos WHERE id = p_ipo_id AND status NOT IN ('CANCELLED')
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'IPO is cancelled');
  END IF;

  -- Duplicate prevention: clear previous profit records for this IPO
  DELETE FROM public.user_ipo_profits WHERE ipo_id = p_ipo_id;

  FOR v_row IN SELECT * FROM jsonb_array_elements(p_results)
  LOOP
    v_result_status := CASE
      WHEN (v_row->>'allotted')::BOOLEAN THEN 'ALLOTTED'
      WHEN (v_row->>'applied')::BOOLEAN  THEN 'NOT_ALLOTTED'
      ELSE 'REFUNDED'
    END;

    INSERT INTO public.ipo_results (
      participation_id, applied, allotted, lots, applied_from,
      refund_amount, profit_amount, tax_amount, final_settlement_amount, result_status
    ) VALUES (
      (v_row->>'participation_id')::UUID,
      COALESCE((v_row->>'applied')::BOOLEAN, true),
      COALESCE((v_row->>'allotted')::BOOLEAN, false),
      COALESCE((v_row->>'lots')::INTEGER, 0),
      v_row->>'applied_from',
      COALESCE((v_row->>'refund_amount')::NUMERIC, 0),
      COALESCE((v_row->>'profit_amount')::NUMERIC, 0),
      COALESCE((v_row->>'tax_amount')::NUMERIC, 0),
      COALESCE((v_row->>'final_settlement_amount')::NUMERIC, 0),
      v_result_status
    )
    ON CONFLICT (participation_id) DO UPDATE SET
      applied                 = EXCLUDED.applied,
      allotted                = EXCLUDED.allotted,
      lots                    = EXCLUDED.lots,
      applied_from            = EXCLUDED.applied_from,
      refund_amount           = EXCLUDED.refund_amount,
      profit_amount           = EXCLUDED.profit_amount,
      tax_amount              = EXCLUDED.tax_amount,
      final_settlement_amount = EXCLUDED.final_settlement_amount,
      result_status           = EXCLUDED.result_status,
      updated_at              = NOW();

    -- Profit distribution
    v_profit_share := COALESCE((v_row->>'profit_amount')::NUMERIC, 0);

    SELECT
      COALESCE(pp.investor_user_id, pp.user_id),
      pp.user_id
    INTO v_investor_uid, v_account_uid
    FROM public.ipo_participations pp
    WHERE pp.id = (v_row->>'participation_id')::UUID;

    IF v_investor_uid IS NULL THEN
      CONTINUE;
    END IF;

    IF v_investor_uid = v_account_uid THEN
      -- applied with their own account: the whole result is theirs
      v_investor_share := v_profit_share;
      v_account_share  := 0;
    ELSIF v_profit_share < 0 THEN
      -- a loss is borne by the investor only; the account holder bears none of it
      v_investor_share := v_profit_share;
      v_account_share  := 0;
    ELSE
      -- a profit is split 80% investor / 20% account holder
      v_investor_share := ROUND(v_profit_share * 0.8, 2);
      v_account_share  := ROUND(v_profit_share * 0.2, 2);
    END IF;

    -- Investor profit
    INSERT INTO public.user_ipo_profits (ipo_id, user_id, investor_share, account_holder_share, total_profit)
    VALUES (p_ipo_id, v_investor_uid, v_investor_share, 0, v_investor_share)
    ON CONFLICT (ipo_id, user_id) DO UPDATE SET
      investor_share = public.user_ipo_profits.investor_share + EXCLUDED.investor_share,
      total_profit   = public.user_ipo_profits.total_profit   + EXCLUDED.investor_share,
      updated_at     = NOW();

    -- Account holder profit (only if different person)
    IF v_investor_uid != v_account_uid AND v_account_share > 0 THEN
      INSERT INTO public.user_ipo_profits (ipo_id, user_id, investor_share, account_holder_share, total_profit)
      VALUES (p_ipo_id, v_account_uid, 0, v_account_share, v_account_share)
      ON CONFLICT (ipo_id, user_id) DO UPDATE SET
        account_holder_share = public.user_ipo_profits.account_holder_share + EXCLUDED.account_holder_share,
        total_profit         = public.user_ipo_profits.total_profit         + EXCLUDED.account_holder_share,
        updated_at           = NOW();
    END IF;

    v_rows_ok := v_rows_ok + 1;
  END LOOP;

  UPDATE public.ipos
  SET status = 'COMPLETED', overall_profit = p_overall_profit, completed_at = NOW()
  WHERE id = p_ipo_id;

  IF p_import_id IS NOT NULL THEN
    UPDATE public.ipo_result_imports
    SET status = 'COMPLETED', success_rows = v_rows_ok
    WHERE id = p_import_id;
  END IF;

  RETURN jsonb_build_object('success', true, 'rows_submitted', v_rows_ok);

EXCEPTION WHEN OTHERS THEN
  IF p_import_id IS NOT NULL THEN
    UPDATE public.ipo_result_imports
    SET status = 'FAILED', error_log = jsonb_build_object('error', SQLERRM)
    WHERE id = p_import_id;
  END IF;
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;

-- -- 2. get_user_profit_loss_summary -------------------------------------------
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
      CASE WHEN m.profit < 0 THEN m.profit ELSE ROUND(m.profit * 0.8, 2) END AS investor_profit,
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
        WHEN is_investor  THEN settlement - profit + investor_profit -- investor: 80% of a profit, all of a loss
        ELSE holder_profit                                          -- account holder: 20% only
      END
    ), 0)
  )
  INTO v_result
  FROM shares;

  RETURN v_result;
END;
$$;


