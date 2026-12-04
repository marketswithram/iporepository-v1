// Helpers for the IPO Listing Performance table (Home page + admin form).
//
// Per IPO, two values come from the IPO record (list date, issue price per share) and four are entered by an
// admin: list price, listing gain %, subscription (x) and day 3 performance %.

export const DASH = '—'

// Same limits as the CHECK constraints in migration 019
export const LIMITS = { percentMin: -100, percentMax: 100000 }

/** A number from a database value or a form string; null for empty or invalid. */
export function toNumber(value) {
  if (value === null || value === undefined) return null
  if (typeof value === 'string' && value.trim() === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

const round2 = (n) => Math.round((n + Number.EPSILON) * 100) / 100

/** Issue price per share from the IPO details: the cut-off price, else the upper price band. null when neither is known. */
export function issuePriceOf(details) {
  const cutoff = toNumber(details?.cutoff_price)
  if (cutoff > 0) return cutoff
  const max = toNumber(details?.max_price)
  return max > 0 ? max : null
}

/** (list price - issue price) / issue price, in %, rounded to 2 decimals. null when a price is missing. */
export function computeListingGain(listPrice, issuePrice) {
  const list = toNumber(listPrice)
  const issue = toNumber(issuePrice)
  if (!(list > 0) || !(issue > 0)) return null
  return round2(((list - issue) / issue) * 100)
}

/**
 * The listing gain to show. A gain typed by the admin wins; otherwise it is calculated.
 * Returns { value, calculated } - value is null when it cannot be known.
 */
export function resolveListingGain(row) {
  const typed = toNumber(row?.listing_gain_percent)
  if (typed !== null) return { value: typed, calculated: false }
  return {
    value: computeListingGain(row?.list_price, row?.issue_price),
    calculated: true,
  }
}

export function formatPrice(value) {
  const n = toNumber(value)
  if (n === null) return DASH
  return (
    '₹' +
    new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(n)
  )
}

/** +12.5%, -3.2%, 0%. */
export function formatSignedPercent(value) {
  const n = toNumber(value)
  if (n === null) return DASH
  const abs = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 2,
  }).format(Math.abs(n))
  if (n > 0) return `+${abs}%`
  if (n < 0) return `-${abs}%`
  return `${abs}%`
}

/** 69.43x */
export function formatTimes(value) {
  const n = toNumber(value)
  if (n === null) return DASH
  return (
    new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 }).format(n) + 'x'
  )
}

/** Text colour for a gain / performance figure: green up, red down. */
export function changeClass(value) {
  const n = toNumber(value)
  if (n === null || n === 0) return 'text-gray-700'
  return n > 0 ? 'text-green-600 font-semibold' : 'text-red-600 font-semibold'
}

// ── Admin form ──────────────────────────────────────────────

export function emptyPerformanceForm() {
  return {
    ipoId: '',
    listPrice: '',
    listingGainPercent: '',
    subscriptionTimes: '',
    day3PerformancePercent: '',
  }
}

const text = (v) => (v === null || v === undefined ? '' : String(v))

export function performanceToForm(row) {
  return {
    ipoId: row.ipo_id ?? '',
    listPrice: text(row.list_price),
    listingGainPercent: text(row.listing_gain_percent),
    subscriptionTimes: text(row.subscription_times),
    day3PerformancePercent: text(row.day3_performance_percent),
  }
}

function checkNumber(raw, label, { min, max, minExclusive = false }) {
  const str = String(raw ?? '').trim()
  if (str === '') return ''
  const n = Number(str)
  if (!Number.isFinite(n)) return `${label} must be a number.`
  if (minExclusive ? n <= min : n < min)
    return `${label} must be ${minExclusive ? 'greater than' : 'at least'} ${min}.`
  if (max !== undefined && n > max) return `${label} must be at most ${max}.`
  return ''
}

/** field -> message. Empty object = valid. At least one of the four values is required. */
export function validatePerformanceForm(form) {
  const errors = {}
  if (!form.ipoId) errors.ipoId = 'Choose the IPO.'

  const checks = {
    listPrice: checkNumber(form.listPrice, 'List price', {
      min: 0,
      minExclusive: true,
    }),
    listingGainPercent: checkNumber(form.listingGainPercent, 'Listing gain', {
      min: LIMITS.percentMin,
      max: LIMITS.percentMax,
    }),
    subscriptionTimes: checkNumber(form.subscriptionTimes, 'Subscription', {
      min: 0,
    }),
    day3PerformancePercent: checkNumber(
      form.day3PerformancePercent,
      'Day 3 performance',
      { min: LIMITS.percentMin, max: LIMITS.percentMax },
    ),
  }
  for (const [field, message] of Object.entries(checks))
    if (message) errors[field] = message

  const anyValue = [
    'listPrice',
    'listingGainPercent',
    'subscriptionTimes',
    'day3PerformancePercent',
  ].some((f) => String(form[f] ?? '').trim() !== '')
  if (!anyValue)
    errors.form =
      'Enter at least one value (list price, listing gain, subscription or day 3 performance).'

  return errors
}

/** Database row for a valid form: empty fields become null. */
export function buildPerformancePayload(form) {
  return {
    ipo_id: form.ipoId,
    list_price: toNumber(form.listPrice),
    listing_gain_percent: toNumber(form.listingGainPercent),
    subscription_times: toNumber(form.subscriptionTimes),
    day3_performance_percent: toNumber(form.day3PerformancePercent),
  }
}
