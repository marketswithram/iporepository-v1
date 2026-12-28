import { supabase } from '../lib/supabaseClient'

export async function verifyRegistrationCode(code) {
  const { data, error } = await supabase.rpc('check_registration_code', {
    p_code: code,
  })
  if (error)
    throw new Error('Could not verify the registration code. Please try again.')

  switch (data?.status) {
    case 'ok':
      if (typeof data.pass === 'string' && data.pass) return data.pass
      break
    case 'invalid':
      throw new Error(
        'That code is incorrect. Check the current code with your admin.',
      )
    case 'unavailable':
      throw new Error('Registration is closed until an admin generates a code.')
    case 'rate_limited':
      throw new Error(
        'Too many attempts. Please wait a few minutes before trying again.',
      )
  }
  throw new Error('Could not verify the registration code. Please try again.')
}

export async function isRegistrationPassValid(pass) {
  const { data, error } = await supabase.rpc('registration_pass_is_valid', {
    p_pass: pass,
  })
  if (error || typeof data !== 'boolean') {
    throw new Error('Could not check the registration pass.')
  }
  return data
}

export async function rotateRegistrationCode() {
  const { data, error } = await supabase.rpc('admin_rotate_registration_code')
  if (error?.code === 'PGRST202') {
    throw new Error(
      'Apply database migration 027 to enable registration codes for this project.',
    )
  }
  if (error)
    throw new Error(
      error.message || 'Could not generate the registration code.',
    )
  if (typeof data !== 'string' || !/^\d{8}$/.test(data)) {
    throw new Error(
      'Could not read the generated code. Generate a new one to share.',
    )
  }
  return data
}
