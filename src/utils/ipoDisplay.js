/**
 * ipoDisplay.js - turns the stored IPO details into the text and rows shown on the IPO page and in the
 * admin preview. Both screens use these helpers, so a value looks the same in the preview as on the page.
 *
 * Values may be numbers (new imports) or display strings such as "14.25x" / "21.50%" (IPOs imported earlier);
 * both are shown correctly.
 */
import { FIN_METRICS, IPO_FIELDS } from './ipoSchema.js'
import { MONTH_NAMES, humanizeKey } from './ipoNormalizers.js'

export const DASH = '—'

const isEmpty = (v) => v === null || v === undefined || v === ''

/** A finite number from a number or a numeric string (the database may return NUMERIC as text); else null. */
export function toNum(v) {
  if (isEmpty(v) || typeof v === 'boolean') return null
  const n =
    typeof v === 'number' ? v : Number(String(v).replace(/[₹,%\s]/g, ''))
  return Number.isFinite(n) ? n : null
}

/** 4,05,00,091  /  183.06  (Indian digit grouping, at most `max` decimals). */
export function fmtNum(v, max = 2) {
  const n = toNum(v)
  return n === null
    ? DASH
    : n.toLocaleString('en-IN', {
        minimumFractionDigits: 0,
        maximumFractionDigits: max,
      })
}

export const fmtRupees = (v) => (toNum(v) === null ? DASH : `₹${fmtNum(v)}`)

/** +₹7 / -₹3 / ₹0 (a grey market premium can be negative). */
export function fmtSignedRupees(v) {
  const n = toNum(v)
  if (n === null) return DASH
  return `${n > 0 ? '+' : n < 0 ? '-' : ''}₹${fmtNum(Math.abs(n))}`
}

/** 183.06 -> "₹183.06 Cr"; text that is already formatted ("₹ 500.00 Cr") is shown as it is. */
export function fmtCrore(v) {
  if (isEmpty(v)) return DASH
  const n = toNum(v)
  return n === null ? String(v) : `₹${fmtNum(n)} Cr`
}

export function fmtPercent(v) {
  if (isEmpty(v)) return DASH
  const n = toNum(v)
  return n === null ? String(v) : `${fmtNum(n)}%`
}

export function fmtTimes(v) {
  if (isEmpty(v)) return DASH
  const n = toNum(v)
  return n === null ? String(v) : `${fmtNum(n)}x`
}

/** A KPI / financial value with the unit of its row: '%', '₹', '₹ crore' / 'cr', 'x' or none. */
export function fmtUnit(v, unit) {
  if (isEmpty(v)) return DASH
  switch (unit) {
    case '%':
      return fmtPercent(v)
    case '₹':
      return fmtRupees(v)
    case '₹ crore':
      return fmtCrore(v)
    case 'x':
      return fmtTimes(v)
    default:
      return typeof v === 'string' && toNum(v) === null ? v : fmtNum(v)
  }
}

/** "2026-06-30" -> "30 Jun 2026"; labels like "FY26" are shown as they are. */
export function fmtPeriod(key) {
  const m = String(key).match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m
    ? `${parseInt(m[3], 10)} ${MONTH_NAMES[parseInt(m[2], 10) - 1] ?? m[2]} ${m[1]}`
    : String(key)
}

/** "2019-12" -> "Dec 2019". */
export function fmtIncorporation(v) {
  if (isEmpty(v)) return DASH
  const m = String(v).match(/^(\d{4})-(\d{2})$/)
  return m
    ? `${MONTH_NAMES[parseInt(m[2], 10) - 1] ?? m[2]} ${m[1]}`
    : String(v)
}

/** Value of a "key fact": numbers get Indian digit grouping, text is shown as it is. */
export const fmtFact = (v) =>
  typeof v === 'number' ? fmtNum(v) : isEmpty(v) ? DASH : String(v)

export function listText(v, fallback = DASH) {
  return Array.isArray(v) && v.length > 0 ? v.join(', ') : fallback
}

/** Only http(s) links are made clickable (the text comes from pasted JSON). */
export function safeHref(url) {
  const s = typeof url === 'string' ? url.trim() : ''
  return /^https?:\/\/\S+$/i.test(s) ? s : null
}

// Known third-party IPO trackers, portals, brokers, AI tools, or inline URLs in prose fields.
const THIRD_PARTY_REF_RE =
  /\b(?:ipo\s*gyani|chittorgarh|investor\s*gain|ipo\s*watch|ipo\s*central|ipo\s*ji|ipo\s*alerts?|ipo\s*mantra|moneycontrol|screener\.in|tickertape|trendlyne|economic\s+times|economictimes|livemint|business\s+standard|financial\s+express|chatgpt|openai|perplexity|gemini)\b|https?:\/\/\S+|\bwww\.\S+/i

/** True when a display string references a third-party tracker/site or embeds a URL. */
export function hasThirdPartyRef(value) {
  return typeof value === 'string' && THIRD_PARTY_REF_RE.test(value)
}

/**
 * Removes sentences containing third-party site names or inline URLs from prose text
 * (e.g. company summary, document notes, FAQ answers) while keeping clean facts intact.
 */
export function stripThirdPartySentences(text) {
  if (typeof text !== 'string') return ''
  const trimmed = text.trim()
  if (!trimmed) return ''
  if (!hasThirdPartyRef(trimmed)) return trimmed
  return trimmed
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => sentence && !hasThirdPartyRef(sentence))
    .join(' ')
    .trim()
}

/**
 * Returns a copy of `list` sorted by GMP % (`details.gmp_data.premium_percentage`)
 * from highest to lowest. Missing/non-numeric GMP % values are placed last while
 * preserving the original relative order for ties.
 */
export function sortByGmpPercentDesc(list) {
  if (!Array.isArray(list)) return []
  return [...list].sort((a, b) => {
    const gmpA = toNum(a?.details?.gmp_data?.premium_percentage)
    const gmpB = toNum(b?.details?.gmp_data?.premium_percentage)
    if (gmpA === null && gmpB === null) return 0
    if (gmpA === null) return 1
    if (gmpB === null) return -1
    return gmpB - gmpA
  })
}

/** "Fresh issue", "Fresh issue + 25% OFS", "100% offer for sale" or a dash. */
export function freshOfsText(d) {
  const ofs = toNum(d?.ofs_percentage)
  if (d?.fresh_issue === false) return '100% offer for sale'
  if (d?.fresh_issue === true)
    return ofs > 0 ? `Fresh issue + ${fmtNum(ofs)}% OFS` : 'Fresh issue'
  return DASH
}

// ── KPI block ───────────────────────────────────────────────────────────────

const KPI_FIELDS = IPO_FIELDS.filter(
  (f) => f.group === 'kpi' && f.type === 'metric',
)

/**
 * The "Financial Ratios & Key Indicators" block.
 *  - ratios that come per reporting period (ROE, ROCE ...) become table rows with one column per period
 *  - every other indicator (P/BV, EPS, P/E, promoter holding, market cap, or a ratio with a single value) is a card
 */
export function buildKpiView(kpi) {
  const k = kpi && typeof kpi === 'object' ? kpi : {}
  const rows = []
  const cards = []
  const seen = new Set()

  for (const f of KPI_FIELDS) {
    const key = f.to[0].split('.').pop()
    const value = k[key]
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      rows.push({ key, label: f.label, unit: f.unit ?? '', values: value })
      Object.keys(value).forEach((p) => seen.add(p))
    } else {
      cards.push({
        key,
        label: f.label,
        text: fmtUnit(value, f.unit ?? ''),
        empty: isEmpty(value),
      })
    }
  }

  const order = Array.isArray(k.reporting_periods)
    ? k.reporting_periods.map(String)
    : []
  const periods = [
    ...order.filter((p) => seen.has(p)),
    ...[...seen].filter((p) => !order.includes(p)),
  ]
  return { periods, rows, cards }
}

// ── financial statements block ──────────────────────────────────────────────

/** Rows of the financial table: the known metrics first, then any other metric found in the data. */
export function buildFinancialView(fin) {
  const periodsObj =
    fin?.periods &&
    typeof fin.periods === 'object' &&
    !Array.isArray(fin.periods)
      ? fin.periods
      : {}
  const periods = Object.keys(periodsObj)
  const knownKeys = new Set(FIN_METRICS.map((m) => m.key))

  const extraKeys = []
  for (const p of periods) {
    for (const key of Object.keys(periodsObj[p] ?? {})) {
      if (!knownKeys.has(key) && !extraKeys.includes(key)) extraKeys.push(key)
    }
  }

  const defs = [
    ...FIN_METRICS.map((m) => ({
      key: m.key,
      label: m.label,
      unit: m.unit === 'cr' ? '' : m.unit,
    })),
    ...extraKeys.map((key) => ({ key, label: humanizeKey(key), unit: '' })),
  ]
  const rows = defs
    .map((def) => ({
      ...def,
      cells: periods.map((p) => {
        const v = periodsObj[p]?.[def.key]
        return {
          period: p,
          empty: isEmpty(v),
          text: isEmpty(v) ? DASH : fmtUnit(v, def.unit),
        }
      }),
    }))
    .filter((row) => row.cells.some((c) => !c.empty)) // a metric nobody reported is not shown as a row of dashes

  return { periods, rows }
}

// ── page model ──────────────────────────────────────────────────────────────

/**
 * One model for both screens. The public page reads the database row (gmp_data, kpi_data ...); the admin
 * preview reads the canonical object (gmp, kpi ...). Either shape works.
 */
export function buildDisplayModel({
  ipo_price,
  status,
  start_date,
  end_date,
  details,
}) {
  const d = details || {}
  return {
    ipo_price,
    status,
    start_date,
    end_date,
    d,
    gmp: d.gmp_data || d.gmp || {},
    sub: d.subscription_data || d.subscription || {},
    quota: d.reservation_quota || {},
    issue: d.issue_details || {},
    lots: Array.isArray(d.lot_size_details) ? d.lot_size_details : [],
    kpi: d.kpi_data || d.kpi || {},
    fin: d.financials_data || d.financials || {},
    comp: d.company_details || {},
    contact: d.company_contact || {},
    docs: d.official_documents || {},
    faqs: d.faq_data || d.faq || [],
  }
}

/** Issue price band ("₹252 – ₹265", or single price if min/max match or only one is set). */
export function formatPriceBand(details, fallbackPrice) {
  const d = details || {}
  const min = toNum(d.min_price)
  const max = toNum(d.max_price)
  if (min !== null && max !== null) {
    return min === max ? fmtRupees(max) : `${fmtRupees(min)} – ${fmtRupees(max)}`
  }
  if (max !== null) return fmtRupees(max)
  if (min !== null) return fmtRupees(min)
  return fmtRupees(fallbackPrice)
}

/** Listing exchange label ("NSE / BSE"), or null when not recorded. */
export function formatExchanges(details) {
  const raw = details?.exchanges
  if (Array.isArray(raw)) {
    const clean = raw.map((e) => String(e || '').trim()).filter(Boolean)
    return clean.length ? clean.join(' / ') : null
  }
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  return null
}
