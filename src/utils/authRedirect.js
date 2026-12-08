/**
 * Only allow same-origin relative paths so ?redirect= cannot bounce users off-site
 * or back onto auth screens after signing in.
 */
export function getSafeRedirectPath(raw) {
  if (typeof raw !== 'string') return null
  const trimmed = raw.trim()
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.startsWith('/\\')
  ) {
    return null
  }
  if (/^\/(login|register|forgot-password|reset-password)\b/i.test(trimmed)) {
    return null
  }
  return trimmed
}

export function buildLoginRedirectPath(target) {
  const safe = getSafeRedirectPath(target)
  return safe ? `/login?redirect=${encodeURIComponent(safe)}` : '/login'
}

/** Resolve the post-login target from ?redirect= first, then React Router state.from. */
export function resolveRedirectTarget(location) {
  const params = new URLSearchParams(location?.search || '')
  const fromQuery = getSafeRedirectPath(params.get('redirect'))
  if (fromQuery) return fromQuery

  const fromState = location?.state?.from
  if (fromState?.pathname) {
    const candidate = `${fromState.pathname}${fromState.search || ''}${fromState.hash || ''}`
    return getSafeRedirectPath(candidate)
  }
  return null
}
