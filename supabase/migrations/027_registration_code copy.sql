

-- Apply alongside the updated registration and admin pages. Public signup closes
-- when this migration commits. An existing admin can open it from /admin/users
-- with Registration code > Generate & copy. No Auth dashboard hook is required.
BEGIN;

CREATE SCHEMA IF NOT EXISTS registration_private;
REVOKE ALL ON SCHEMA registration_private FROM PUBLIC, anon, authenticated, service_role;

CREATE TABLE IF NOT EXISTS registration_private.settings (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  code_hash text
);
INSERT INTO registration_private.settings (singleton) VALUES (true) ON CONFLICT DO NOTHING;

CREATE TABLE IF NOT EXISTS registration_private.passes (
  token uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  expires_at timestamptz NOT NULL
);

CREATE TABLE IF NOT EXISTS registration_private.code_attempts (
  client_key bytea PRIMARY KEY,
  window_start timestamptz NOT NULL,
  attempts integer NOT NULL
);

-- Only the gate's owner-executed functions access these tables.
ALTER TABLE registration_private.settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_private.passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE registration_private.code_attempts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA registration_private FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_rotate_registration_code()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  previous_hash text;
  candidate bigint;
  new_code text;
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
  -- Rotating the shared code revokes all its passes and resets its attempt counters.
  DELETE FROM registration_private.passes;
  DELETE FROM registration_private.code_attempts;
  RETURN new_code;
END;
$$;

CREATE OR REPLACE FUNCTION public.check_registration_code(p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  stored_hash text;
  headers jsonb := nullif(current_setting('request.headers', true), '')::jsonb;
  source_key bytea;
  current_window timestamptz;
  source_attempts integer;
  total_attempts integer;
  issued_pass uuid;
BEGIN
  -- Use one lock order for verification, rotation and pass consumption.
  SELECT code_hash INTO STRICT stored_hash FROM registration_private.settings FOR UPDATE;
  IF stored_hash IS NULL THEN
    RETURN jsonb_build_object('status', 'unavailable');
  END IF;

  source_key := sha256(convert_to(left(coalesce(
    nullif(headers->>'cf-connecting-ip', ''),
    nullif(trim(split_part(headers->>'x-forwarded-for', ',', 1)), ''),
    'unknown'
  ), 128), 'UTF8'));
  current_window := date_bin(interval '10 minutes', clock_timestamp(), timestamptz '2000-01-01 00:00:00+00');
  DELETE FROM registration_private.code_attempts WHERE window_start < current_window;
  SELECT coalesce(max(attempts) FILTER (WHERE client_key = source_key), 0), coalesce(sum(attempts), 0)
    INTO source_attempts, total_attempts FROM registration_private.code_attempts;
  -- The aggregate limit applies even when client addresses change or are unavailable.
  IF source_attempts >= 10 OR total_attempts >= 200 THEN
    RETURN jsonb_build_object('status', 'rate_limited');
  END IF;
  INSERT INTO registration_private.code_attempts AS counter (client_key, window_start, attempts)
    VALUES (source_key, current_window, 1)
    ON CONFLICT (client_key) DO UPDATE SET attempts = counter.attempts + 1;

  IF p_code IS NULL OR p_code !~ '^[0-9]{8}$' THEN
    RETURN jsonb_build_object('status', 'invalid');
  END IF;
  IF extensions.crypt(p_code, stored_hash) <> stored_hash THEN
    RETURN jsonb_build_object('status', 'invalid');
  END IF;

  DELETE FROM registration_private.passes WHERE expires_at <= clock_timestamp();
  INSERT INTO registration_private.passes (expires_at) VALUES (clock_timestamp() + interval '30 minutes')
    RETURNING token INTO issued_pass;
  RETURN jsonb_build_object('status', 'ok', 'pass', issued_pass);
END;
$$;

CREATE OR REPLACE FUNCTION public.registration_pass_is_valid(p_pass uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (
    SELECT FROM registration_private.passes WHERE token = p_pass AND expires_at > statement_timestamp()
  );
$$;

CREATE OR REPLACE FUNCTION registration_private.require_registration_pass()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  supplied_pass text := NEW.raw_user_meta_data->>'registration_pass';
BEGIN
  NEW.raw_user_meta_data := coalesce(NEW.raw_user_meta_data, '{}'::jsonb) - 'registration_pass';

  -- Trusted admin RPCs run with the calling admin's verified JWT subject. Public
  -- Supabase Auth signups have no admin actor, regardless of the submitted metadata.
  IF public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF supplied_pass IS NULL OR supplied_pass !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    RAISE EXCEPTION 'registration_pass_invalid';
  END IF;
  PERFORM 1 FROM registration_private.settings FOR SHARE;
  DELETE FROM registration_private.passes WHERE token = supplied_pass::uuid AND expires_at > clock_timestamp();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'registration_pass_invalid';
  END IF;

  -- handle_new_user runs AFTER INSERT. Public signups always enter that trigger as
  -- pending members; role and approval fields supplied by a client have no authority.
  NEW.raw_user_meta_data := NEW.raw_user_meta_data || '{"role":"user","is_approved":false,"approval_status":"PENDING"}'::jsonb;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS require_registration_pass ON auth.users;
CREATE TRIGGER require_registration_pass BEFORE INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION registration_private.require_registration_pass();

-- A signed-in user recovering a missing profile can only create a pending member.
-- The admin provisioning RPC and the auth trigger insert profiles as their owners.
DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (
    id = auth.uid() AND role = 'user' AND NOT is_approved AND approval_status = 'PENDING'
    AND approved_at IS NULL AND approved_by IS NULL
  );

REVOKE ALL ON FUNCTION registration_private.require_registration_pass() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_rotate_registration_code() FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.check_registration_code(text) FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.registration_pass_is_valid(uuid) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_rotate_registration_code() TO authenticated;
GRANT EXECUTE ON FUNCTION public.check_registration_code(text), public.registration_pass_is_valid(uuid) TO anon, authenticated;

COMMIT;


