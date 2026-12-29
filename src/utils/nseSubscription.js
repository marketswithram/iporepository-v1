/**
 * nseSubscription.js - pure helpers for extracting an NSE symbol/series from an admin-entered
 * issue URL (or plain symbol) and parsing the NSE issue-information JSON payload into the
 * app's `ipo_details.subscription_data` shape.
 *
 * Uses `activeCat.dataList` (combined NSE + BSE active category figures) when available,
 * falling back to `bidDetails` (NSE-only) only if `activeCat.dataList` is missing/empty.
 */

import { subscriptionTimestampMs } from './subscriptionDisplay.js'

const VALID_SYMBOL_RE = /^[A-Z0-9&_-]{1,30}$/
const VALID_SERIES_RE = /^[A-Z0-9]{1,6}$/

/** Round a finite number to 2 decimal places (avoiding -0). */
function round2(n) {
  const r = Math.round(n * 100) / 100
  return Object.is(r, -0) ? 0 : r
}

/** Parse a plain or scientific-notation numeric string from NSE JSON. */
function parseNseNumber(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null
  const s = String(raw).replace(/,/g, '').trim()
  if (!s) return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

/**
 * Extracts `{ symbol, series }` from either:
 * - A full NSE URL like `https://www.nseindia.in/market-data/issue-information?symbol=SDE&series=EQ&type=Active`
 * - A bare symbol like `SDE` or `CARLINDIA`
 * Returns `null` when empty or invalid.
 */
export function parseNseIssueUrl(input) {
  const raw = String(input ?? '').trim()
  if (!raw) return null

  if (/^https?:\/\//i.test(raw)) {
    let url
    try {
      url = new URL(raw)
    } catch {
      return null
    }
    const symbol = (url.searchParams.get('symbol') || '').trim().toUpperCase()
    const series = (url.searchParams.get('series') || 'EQ').trim().toUpperCase()
    if (!VALID_SYMBOL_RE.test(symbol)) return null
    if (!VALID_SERIES_RE.test(series)) return null
    return { symbol, series }
  }

  const symbol = raw.toUpperCase()
  if (!VALID_SYMBOL_RE.test(symbol)) return null
  return { symbol, series: 'EQ' }
}

/** Builds the canonical NSE issue-information URL for display in the Admin modal. */
export function formatNseIssueUrl(symbol, series = 'EQ') {
  const sym = String(symbol ?? '')
    .trim()
    .toUpperCase()
  if (!sym) return ''
  const ser =
    String(series || 'EQ')
      .trim()
      .toUpperCase() || 'EQ'
  return `https://www.nseindia.in/market-data/issue-information?symbol=${encodeURIComponent(sym)}&series=${encodeURIComponent(ser)}&type=Active`
}

/**
 * Classifies one row from `activeCat.dataList` / `bidDetails`.
 * Matches primarily by category label, using `srNo` only as a fallback for top-level rows
 * (`1` = QIB, `2` = NII, `3` = RII, `4` = Employees). Skips sub-rows like `1(a)`, `2.1`, `3(a)`.
 */
function classifyRow(row) {
  const category = String(row?.category ?? '')
    .trim()
    .toLowerCase()
  const srNo =
    row?.srNo === null || row?.srNo === undefined ? '' : String(row.srNo).trim()

  // Header row in activeCat.dataList
  if (category === 'category' || srNo.toLowerCase() === 'sr.no.') return null

  // Total row
  if (category === 'total') return 'total'

  // Ignore sub-category breakdowns (1(a), 2.1, 2.1(a), 3(b), 4(a)...)
  if (srNo && !/^\d+$/.test(srNo)) return null

  if (/qualified institutional|\bqibs?\b/.test(category)) return 'qib'
  if (/non institutional|\bnii\b|\bnib\b/.test(category)) return 'nii'
  if (
    /retail individual|\briis?\b|individual investors?|\bind\s+category\b/.test(
      category,
    )
  )
    return 'retail'
  if (/\bemployees?\b|\bemp\b/.test(category)) return 'employees'

  // Fallback to top-level Sr.No if category wording differs
  if (srNo === '1') return 'qib'
  if (srNo === '2') return 'nii'
  if (srNo === '3') return 'retail'
  if (srNo === '4') return 'employees'

  return null
}

/**
 * Cleans NSE's update timestamp string (e.g. `"Updated as on 23-Dec-2026 17:00:00"` ->
 * `"23-Dec-2026 17:00:00"`).
 */
function cleanUpdateTime(raw) {
  const s = String(raw ?? '').trim()
  if (!s) return null
  return s.replace(/^(updated\s+)?as\s+on\s+/i, '').trim() || null
}

/**
 * Parses an NSE issue-information JSON payload into normalized subscription figures.
 * Returns `null` if no valid category figures are found (so callers never overwrite
 * good saved data with empty results).
 */
function extractSharesBid(row) {
  return parseNseNumber(
    row?.noOfSharesBid ?? row?.noofSharesBid ?? row?.noOfsharesBid ?? row?.sharesBid,
  )
}

function extractSharesOffered(row) {
  return parseNseNumber(
    row?.noOfShareOffered ?? row?.noOfSharesOffered ?? row?.sharesOffered,
  )
}

function extractRowMultiple(row, fallbackOffered) {
  // activeCat uses `noOfTotalMeant`; bidDetails uses `noOfTime`
  const direct = parseNseNumber(row?.noOfTotalMeant ?? row?.noOfTime)
  const bid = extractSharesBid(row)
  const offered = extractSharesOffered(row)
  // On some SME payloads NSE sends 0 in noOfTotalMeant/noOfShareOffered while actual sharesBid is populated.
  if (direct === null || direct === 0) {
    const denom = offered > 0 ? offered : fallbackOffered
    if (bid > 0 && denom > 0) return bid / denom
  }
  return direct
}

function parseRows(rows, fallbackOfferedByKey) {
  // Detect when NSE lacks offered-share data for the issue (common on SME payloads where
  // total/QIB/NII report noOfShareOffered=0 / noOfTotalMeant=0.00 while Retail can carry a stale value).
  const nseMissingOffered = rows.some((row) => {
    const key = classifyRow(row)
    if (!key || !['total', 'qib', 'nii'].includes(key)) return false
    const offered = extractSharesOffered(row)
    const direct = parseNseNumber(row?.noOfTotalMeant ?? row?.noOfTime)
    const bid = extractSharesBid(row)
    return bid > 0 && !(offered > 0) && !(direct > 0)
  })

  const out = {
    qib: null,
    nii: null,
    retail: null,
    employees: null,
    total: null,
  }
  let foundAny = false
  for (const row of rows) {
    const key = classifyRow(row)
    if (!key) continue
    const fallbackDenom = fallbackOfferedByKey?.[key] ?? null
    let num
    if (nseMissingOffered && fallbackDenom > 0) {
      const bid = extractSharesBid(row)
      num = bid !== null ? bid / fallbackDenom : null
    } else {
      num = extractRowMultiple(row, fallbackDenom)
    }
    if (num === null) continue
    out[key] = round2(num)
    foundAny = true
  }
  return foundAny ? out : null
}

function hasNonZero(parsed) {
  return (
    parsed !== null &&
    ['total', 'qib', 'nii', 'retail', 'employees'].some(
      (key) => typeof parsed[key] === 'number' && parsed[key] > 0,
    )
  )
}

/** Reads optional admin-saved exact net offered shares from `ipo_details.reservation_quota.offered_shares`. */
export function extractSavedOfferedShares(reservationQuota) {
  const src = reservationQuota?.offered_shares
  if (!src || typeof src !== 'object') return null
  const out = {
    total: parseNseNumber(src.total),
    qib: parseNseNumber(src.qib),
    nii: parseNseNumber(src.nii),
    retail: parseNseNumber(src.retail),
    employees: parseNseNumber(src.employees),
  }
  const hasAny = Object.values(out).some((v) => v !== null && v > 0)
  return hasAny ? out : null
}

export function parseNseSubscription(payload, fallbackOfferedByKey = null) {
  if (!payload || typeof payload !== 'object') return null

  const activeRows = Array.isArray(payload.activeCat?.dataList)
    ? payload.activeCat.dataList
    : []
  const bidRows = Array.isArray(payload.bidDetails) ? payload.bidDetails : []
  if (activeRows.length === 0 && bidRows.length === 0) return null

  const activeParsed =
    activeRows.length > 0 ? parseRows(activeRows, fallbackOfferedByKey) : null
  const bidParsed =
    bidRows.length > 0 ? parseRows(bidRows, fallbackOfferedByKey) : null

  let out = activeParsed || bidParsed
  // Prefer bidDetails when activeCat returns zeros (seen on some SME issues).
  if (
    activeParsed &&
    bidParsed &&
    !(activeParsed.total > 0) &&
    hasNonZero(bidParsed)
  ) {
    out = {
      qib:
        activeParsed.qib > 0
          ? activeParsed.qib
          : (bidParsed.qib ?? activeParsed.qib),
      nii:
        activeParsed.nii > 0
          ? activeParsed.nii
          : (bidParsed.nii ?? activeParsed.nii),
      retail:
        activeParsed.retail > 0
          ? activeParsed.retail
          : (bidParsed.retail ?? activeParsed.retail),
      employees: activeParsed.employees ?? bidParsed.employees,
      total:
        activeParsed.total > 0
          ? activeParsed.total
          : (bidParsed.total ?? activeParsed.total),
    }
  }

  if (!out) return null

  const asOf =
    cleanUpdateTime(payload.activeCat?.updateTime) ||
    cleanUpdateTime(payload.demandGraphALL?.timestamp) ||
    cleanUpdateTime(payload.demandGraph?.timestamp) ||
    null

  return {
    ...out,
    as_of: asOf,
  }
}

/**
 * Merges freshly parsed NSE subscription figures into existing `subscription_data`
 * without wiping existing fields such as `period_label` or `tracker_status`.
 */
export function mergeSubscriptionData(
  existing,
  parsed,
  receivedAt = new Date().toISOString(),
) {
  const base = existing && typeof existing === 'object' ? existing : {}
  if (!parsed) return base
  const incomingTime = subscriptionTimestampMs(parsed.as_of)
  const savedTime = subscriptionTimestampMs(base.as_of)
  if (incomingTime !== null && savedTime !== null && incomingTime < savedTime)
    return base

  const keep = (incoming, previous) => {
    if (incoming === null) return previous ?? null
    // Never overwrite a positive saved figure with 0 from an incomplete NSE SME response.
    if (incoming === 0 && parseNseNumber(previous) > 0) return previous
    return incoming
  }

  const figures = {
    total: keep(parsed.total, base.total),
    qib: keep(parsed.qib, base.qib),
    nii: keep(parsed.nii, base.nii),
    retail: keep(parsed.retail, base.retail),
    employees: parsed.employees === 0 && parseNseNumber(base.employees) > 0
      ? base.employees
      : parsed.employees,
  }
  const changed = Object.entries(figures).some(
    ([key, value]) => parseNseNumber(value) !== parseNseNumber(base[key]),
  )
  return {
    ...base,
    ...figures,
    as_of: parsed.as_of || (changed ? receivedAt : base.as_of || receivedAt),
    tracker_status: base.tracker_status || 'Live Tracker',
  }
}
