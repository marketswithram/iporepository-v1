

-- Upgrade the rotation function installed by 027. Applying this migration does
-- not generate a code. CREATE OR REPLACE keeps the existing admin RPC grants.
CREATE OR REPLACE FUNCTION public.admin_rotate_registration_code()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  previous_hash text;
  candidate bigint;
  new_code text;
  rotated_at timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an active administrator can generate a registration code.' USING ERRCODE = '42501';
  END IF;

  SELECT code_hash INTO STRICT previous_hash FROM registration_private.settings FOR UPDATE;
  LOOP
    -- The first 32 bits of a random UUID are random. Accept a multiple of 100,000,000
    -- possible samples so all eight-digit codes, including leading zeroes, are equally likely.
    candidate := ('x' || left(gen_random_uuid()::text, 8))::bit(32)::bigint;
    CONTINUE WHEN candidate >= 4200000000;
    new_code := lpad((candidate % 100000000)::text, 8, '0');
    EXIT WHEN previous_hash IS NULL OR extensions.crypt(new_code, previous_hash) <> previous_hash;
  END LOOP;

  UPDATE registration_private.settings
    SET code_hash = extensions.crypt(new_code, extensions.gen_salt('bf', 10))
    WHERE singleton = true;
  -- Only live passes can authorize a signup. Only unexpired attempt windows
  -- can throttle the new code. Verification already cleans up expired rows.
  rotated_at := clock_timestamp();
  DELETE FROM registration_private.passes
    WHERE expires_at > rotated_at;
  DELETE FROM registration_private.code_attempts
    WHERE window_start >= date_bin(interval '10 minutes', rotated_at, timestamptz '2000-01-01 00:00:00+00');
  RETURN new_code;
END;
$$;


