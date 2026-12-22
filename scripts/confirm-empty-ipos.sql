

-- One-time correction for the three confirmed December 2026 IPOs.
-- Run in the Supabase SQL Editor for this project. Safe to rerun.
BEGIN;

DO $$
DECLARE
  targets uuid[] := '{}';
  item record;
BEGIN
  -- Lock the IPOs first. The participation trigger from 021 checks the
  -- same rows, so new applications cannot race this correction.
  FOR item IN
    SELECT i.id, i.ipo_code, i.status, i.overall_profit
    FROM public.ipos i
    JOIN (VALUES
      ('IPO1002', 'Social Worth Technologies IPO'),
      ('IPO1004', 'Oravel Stays (OYO) IPO'),
      ('IPO1008', 'Svatantra Microfin IPO')
    ) AS expected(code, name)
      ON i.ipo_code = expected.code AND i.ipo_name = expected.name
    ORDER BY i.ipo_code
    FOR UPDATE OF i
  LOOP
    IF item.status IS DISTINCT FROM 'COMPLETED' OR coalesce(item.overall_profit, 0) <> 0 THEN
      RAISE EXCEPTION '% is not completed or has nonzero profit. No changes made.', item.ipo_code;
    END IF;
    targets := array_append(targets, item.id);
  END LOOP;

  IF cardinality(targets) <> 3 THEN
    RAISE EXCEPTION 'Expected three matching IPO codes and names. No changes made.';
  END IF;

  IF EXISTS (SELECT 1 FROM public.ipo_participations WHERE ipo_id = ANY(targets))
    OR EXISTS (SELECT 1 FROM public.user_ipo_profits WHERE ipo_id = ANY(targets))
    OR EXISTS (SELECT 1 FROM public.ipo_settlement_runs WHERE ipo_id = ANY(targets)) THEN
    RAISE EXCEPTION 'Found participants, profit entries or a settlement run. No changes made.';
  END IF;

  -- Preserve the original completion and listing dates.
  UPDATE public.ipos
  SET completed_without_applications = true, overall_profit = 0
  WHERE id = ANY(targets)
    AND (NOT completed_without_applications OR overall_profit IS NULL);
END;
$$;

SELECT ipo_code, ipo_name, status, completed_without_applications, overall_profit
FROM public.ipos WHERE ipo_code IN ('IPO1002', 'IPO1004', 'IPO1008')
ORDER BY ipo_code;

COMMIT;


