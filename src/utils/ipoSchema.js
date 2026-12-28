/**
 * ipoSchema.js - the ONE list of fields of the IPO JSON import.
 *
 * Everything that has to agree about a field is generated from this list, so they cannot drift apart again:
 *   - the importer           (ipoFieldMapper.js)  reads `src` paths, first one is the official name
 *   - the missing-fields     (ipoMissingFields.js) checks the value found at `to`
 *     review + manual fill
 *   - the ChatGPT prompt     (ipoJsonPrompt.js)   asks for `src[0]` with `label`, `unit` and `hint`
 *
 * A field:
 *   id        unique key (used by the manual-fill panel)
 *   group     IPO_GROUPS id (how the missing list is grouped)
 *   label     what the admin sees
 *   type      text | longtext | number | int | bool | date | list | croreText | metric   (simple, can be typed in)
 *             registrar                                                                  (typed in as a name)
 *             lots | periods | faq | extras                                              (tables: JSON only)
 *   required  cannot be created without it (and cannot be ignored)
 *   flag      false = never reported as missing (it has a default, or is only a helper)
 *   prompt    false = not asked from ChatGPT
 *   unit      shown in the prompt / panel: '₹', '%', '₹ crore', 'shares', 'x'
 *   hint      one line for ChatGPT and for the admin
 *   src       paths in the pasted JSON. src[0] is the official name; the others are accepted aliases
 *             (older format + the names ChatGPT used on its own).
 *   to        paths in the canonical object (details.* is what the database function stores)
 *   derive    (values, raw) => value, used only when nothing was found at `src`
 *   defaultValue  used when nothing was found and nothing could be derived
 */
import {
  normalizeString,
  normalizeNumber,
  normalizeInt,
  normalizeBool,
  normalizeList,
  normalizeMetric,
  normalizeCroreText,
  normalizeDate,
  parseIsoDate,
  isBlank,
  isValidCalendarDate,
  round2,
  humanizeKey,
  getByPath,
} from './ipoNormalizers.js'

// The JSON sections the importer understands (anything else is reported as "not imported").
export const IPO_SECTIONS = [
  'ipo_details',
  'ipo_dates',
  'gmp',
  'subscription',
  'reservation_quota',
  'issue_details',
  'lot_size_details',
  'kpi',
  'financials',
  'company_details',
  'company_contact',
  'official_documents',
  'faq',
]

// Order of the groups in the missing-fields panel.
export const IPO_GROUPS = [
  { id: 'basics', label: 'IPO basics' },
  { id: 'price', label: 'Price & lot size' },
  { id: 'issue', label: 'Issue size & shares' },
  { id: 'dates', label: 'Schedule' },
  { id: 'gmp', label: 'Grey market premium (GMP)' },
  { id: 'subs', label: 'Subscription' },
  { id: 'quota', label: 'Reservation quota' },
  { id: 'lots', label: 'Lot size & application breakdown' },
  { id: 'kpi', label: 'Financial ratios & key indicators' },
  { id: 'fin', label: 'Financial statements' },
  { id: 'company', label: 'Company & promoters' },
  { id: 'contact', label: 'Contact details' },
  { id: 'docs', label: 'Documents' },
  { id: 'faq', label: 'FAQs' },
]

export const DEFAULT_GMP_DISCLAIMER =
  'GMP is unofficial and for informational purposes only. It is not official exchange data and does not guarantee listing gains.'

// The rows of the "Financial Statements" table. `key` is the name stored; `aliases` are the names accepted
// inside each period; `promptKey` is the name asked from ChatGPT.
export const FIN_METRICS = [
  {
    key: 'total_income',
    promptKey: 'total_income',
    label: 'Total Income',
    unit: 'cr',
    aliases: [
      'total_income',
      'revenue',
      'total_revenue',
      'revenue_from_operations',
    ],
  },
  {
    key: 'net_profit',
    promptKey: 'net_profit_pat',
    label: 'Net Profit / PAT',
    unit: 'cr',
    aliases: ['net_profit', 'net_profit_pat', 'pat', 'profit_after_tax'],
  },
  {
    key: 'ebitda',
    promptKey: 'ebitda',
    label: 'EBITDA',
    unit: 'cr',
    aliases: ['ebitda'],
  },
  {
    key: 'borrowings',
    promptKey: 'borrowings',
    label: 'Borrowings',
    unit: 'cr',
    aliases: ['borrowings', 'total_borrowings'],
  },
  {
    key: 'roe',
    promptKey: 'roe_percentage',
    label: 'ROE',
    unit: '%',
    aliases: ['roe', 'roe_percentage'],
  },
  {
    key: 'roce',
    promptKey: 'roce_percentage',
    label: 'ROCE',
    unit: '%',
    aliases: ['roce', 'roce_percentage'],
  },
  {
    key: 'debt_equity',
    promptKey: 'debt_equity',
    label: 'Debt / Equity',
    unit: '',
    aliases: ['debt_equity', 'debt_to_equity', 'debt_equity_ratio'],
  },
  {
    key: 'assets',
    promptKey: 'assets',
    label: 'Total Assets',
    unit: 'cr',
    aliases: ['assets', 'total_assets'],
  },
]

// ── table parsers ───────────────────────────────────────────────────────────

const firstDefined = (obj, keys) => {
  for (const k of keys)
    if (obj[k] !== undefined && obj[k] !== null) return obj[k]
  return null
}

export function parseLots(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((l) => l && typeof l === 'object')
    .map((l) => ({
      category:
        normalizeString(firstDefined(l, ['category', 'type', 'name'])) ||
        'Retail',
      lots: normalizeNumber(
        firstDefined(l, [
          'minimum_lots',
          'min_lots',
          'lots',
          'lot',
          'number_of_lots',
          'no_of_lots',
        ]),
      ),
      shares: normalizeNumber(
        firstDefined(l, ['shares', 'minimum_shares', 'min_shares', 'quantity']),
      ),
      amount: normalizeNumber(
        firstDefined(l, [
          'amount',
          'application_amount',
          'investment_amount',
          'minimum_amount',
          'min_amount',
          'value',
        ]),
      ),
    })) // a row with no number in it (an unfilled row of the prompt format) carries nothing
    .filter((l) => l.lots !== null || l.shares !== null || l.amount !== null)
}

/** "crore" / "crores" / "Cr" -> "₹ in Crores" (the way the financial table header reads); other text is kept. */
export function normalizeFinancialUnit(value) {
  const s = normalizeString(value)
  if (!s) return null
  if (/^(₹\s*in\s*)?(crores?|cr)\.?$/i.test(s)) return '₹ in Crores'
  if (/^(₹\s*in\s*)?(lakhs?|lacs?)\.?$/i.test(s)) return '₹ in Lakhs'
  if (/^(₹\s*in\s*)?(millions?|mn)\.?$/i.test(s)) return '₹ in Millions'
  return s
}
export function parseFaq(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((f) => f && typeof f === 'object')
    .map((f) => ({
      question: normalizeString(f.question ?? f.q),
      answer: normalizeString(f.answer ?? f.a),
    }))
    .filter((f) => f.question && f.answer)
}

export function parseRegistrar(raw) {
  if (raw === null || raw === undefined) return null
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    const reg = {
      name: normalizeString(raw.name),
      phone: normalizeString(raw.phone),
      email: normalizeString(raw.email),
      website: normalizeString(raw.website),
    }
    return reg.name ? reg : null
  }
  const name = normalizeString(raw)
  return name ? { name } : null
}

/**
 * Financial statements by period. Accepts { FY24: {...} } or [{ period: 'FY24', ... }].
 * Known metrics are stored under their canonical key (net_profit_pat -> net_profit, roe_percentage -> roe),
 * every other metric inside a period is kept under its own key and shown with a readable label.
 */
export function parseFinancialPeriods(raw) {
  let entries = []
  if (Array.isArray(raw)) {
    entries = raw
      .filter((p) => p && typeof p === 'object')
      .map((p, i) => [
        String(p.period ?? p.year ?? p.label ?? p.name ?? `Period ${i + 1}`),
        p,
      ])
  } else if (raw && typeof raw === 'object') {
    entries = Object.entries(raw)
  }

  const out = {}
  for (const [period, values] of entries) {
    if (!values || typeof values !== 'object' || Array.isArray(values)) continue
    const row = {}
    const used = new Set()
    for (const m of FIN_METRICS) {
      let found = null
      for (const alias of m.aliases) {
        used.add(alias)
        if (
          found === null &&
          values[alias] !== undefined &&
          values[alias] !== null
        )
          found = normalizeNumber(values[alias])
      }
      row[m.key] = found
    }
    for (const [k, v] of Object.entries(values)) {
      if (used.has(k) || v === null || v === undefined || typeof v === 'object')
        continue
      const n = normalizeNumber(v)
      row[k] = n !== null ? n : normalizeString(v)
    } // a year with no number in it (an unfilled year of the prompt format) carries nothing
    if (Object.values(row).some((v) => v !== null && v !== undefined))
      out[period] = row
  }
  return out
}

// company_details keys that have their own field; every OTHER key becomes a "key fact" so nothing is lost.
const COMPANY_KNOWN_KEYS = new Set([
  'name',
  'industry',
  'incorporation_month',
  'incorporation_year',
  'incorporation_date',
  'manufacturing_locations',
  'countries_exported_to',
  'ul_listed_certifications',
  'fm_approved_certifications',
  'customer_count',
  'facilities',
  'major_projects',
  'promoters',
  'summary',
  'about',
  'description',
  'business_activities',
  'major_customers',
  'key_facts',
])

export function parseCompanyKeyFacts(rawCompany) {
  if (!rawCompany || typeof rawCompany !== 'object') return []
  const facts = [] // already in the official shape

  if (Array.isArray(rawCompany.key_facts)) {
    for (const f of rawCompany.key_facts) {
      const label = normalizeString(f?.label)
      const value = f?.value
      if (label && !isBlank(value) && typeof value !== 'object')
        facts.push({ label, value })
    }
  }

  for (const [k, v] of Object.entries(rawCompany)) {
    if (COMPANY_KNOWN_KEYS.has(k) || isBlank(v)) continue
    let value = null
    if (typeof v === 'number' || typeof v === 'boolean') value = v
    else if (typeof v === 'string') value = normalizeString(v)
    else if (Array.isArray(v)) value = normalizeList(v).join(', ') || null
    if (value === null || value === '') continue
    facts.push({
      label: humanizeKey(k),
      value: typeof value === 'boolean' ? (value ? 'Yes' : 'No') : value,
    })
  }
  return facts
}

// ── the field list ──────────────────────────────────────────────────────────

const F = (def) => def
const SUBSCRIPTION_PERIOD_LABEL = /^(?:day\s+\d+|live\b|final\b|closed\b)/i

export const IPO_FIELDS = [
  // ── ipo_details ──
  F({
    id: 'ipo_name',
    group: 'basics',
    label: 'IPO name',
    type: 'text',
    required: true,
    hint: 'Full name of the IPO, e.g. "Example Industries IPO"',
    src: ['ipo_details.ipo_name', 'ipo_details.name', 'ipo_name', 'name'],
    to: ['ipo_name'],
  }),
  F({
    id: 'company_name',
    group: 'basics',
    label: 'Company name',
    type: 'text',
    flag: false,
    hint: 'Legal company name, e.g. "Example Industries Limited"',
    src: ['ipo_details.company_name', 'company_details.name', 'company_name'],
    derive: (v) => v.ipo_name,
    to: [
      'company_name',
      'details.company_name',
      'details.company_details.name',
    ],
  }),
  F({
    id: 'ipo_type',
    group: 'basics',
    label: 'IPO type',
    type: 'text',
    hint: 'Mainboard or SME',
    src: ['ipo_details.ipo_type', 'ipo_details.type', 'ipo_type'],
    to: ['details.ipo_type'],
  }),
  F({
    id: 'market_segment',
    group: 'basics',
    label: 'Market segment',
    type: 'text',
    hint: 'Segment shown on the IPO page, e.g. Mainboard',
    src: [
      'ipo_details.market_segment',
      'ipo_details.segment',
      'market_segment',
    ],
    to: ['details.market_segment'],
  }),
  F({
    id: 'exchanges',
    group: 'basics',
    label: 'Listing exchanges',
    type: 'list',
    hint: 'Exchanges the shares will list on, e.g. ["BSE","NSE"]',
    src: ['ipo_details.exchange', 'ipo_details.exchanges', 'exchanges'],
    to: ['details.exchanges'],
  }),
  F({
    id: 'sale_type',
    group: 'basics',
    label: 'Sale type',
    type: 'text',
    hint: 'Book Building or Fixed Price',
    src: ['ipo_details.sale_type'],
    to: ['details.sale_type'],
  }),
  F({
    id: 'issue_type',
    group: 'basics',
    label: 'Issue type',
    type: 'text',
    hint: 'Fresh Issue, Offer for Sale, or Fresh Issue & Offer for Sale',
    src: ['ipo_details.issue_type'],
    to: ['details.issue_type'],
  }),
  F({
    id: 'currency',
    group: 'basics',
    label: 'Currency',
    type: 'text',
    flag: false,
    prompt: false,
    src: ['ipo_details.currency', 'currency'],
    defaultValue: 'INR',
    to: ['details.currency'],
  }),

  F({
    id: 'face_value',
    group: 'price',
    label: 'Face value per share',
    type: 'number',
    unit: '₹',
    hint: 'Face value of one share, e.g. 10',
    src: ['ipo_details.face_value_per_share', 'ipo_details.face_value'],
    to: ['details.face_value'],
  }),
  F({
    id: 'min_price',
    group: 'price',
    label: 'Price band - minimum',
    type: 'number',
    unit: '₹',
    hint: 'Lower end of the price band per share',
    src: [
      'ipo_details.price_band.minimum',
      'ipo_details.minimum_price',
      'ipo_details.min_price',
    ],
    to: ['details.min_price'],
  }),
  F({
    id: 'max_price',
    group: 'price',
    label: 'Price band - maximum',
    type: 'number',
    unit: '₹',
    hint: 'Upper end of the price band per share (the issue price)',
    src: [
      'ipo_details.price_band.maximum',
      'ipo_details.maximum_price',
      'ipo_details.max_price',
      'ipo_details.price',
    ],
    to: ['details.max_price'],
  }),
  F({
    id: 'cutoff_price',
    group: 'price',
    label: 'Cut-off price',
    type: 'number',
    unit: '₹',
    hint: 'Cut-off price per share (normally the upper end of the price band)',
    src: ['ipo_details.cut_off_price', 'ipo_details.cutoff_price'],
    derive: (v) => v.max_price,
    to: ['details.cutoff_price'],
  }),
  F({
    id: 'lot_size',
    group: 'price',
    label: 'Lot size',
    type: 'int',
    unit: 'shares',
    positive: true,
    hint: 'Shares in one lot (whole number)',
    src: ['ipo_details.lot_size', 'lot_size'],
    to: ['details.lot_size'],
  }),
  F({
    id: 'min_investment',
    group: 'price',
    label: 'Minimum investment (1 lot)',
    type: 'number',
    unit: '₹',
    hint: 'Amount for 1 lot at the upper price band = lot size x maximum price',
    src: ['ipo_details.minimum_investment', 'ipo_details.min_investment'],
    derive: (v) =>
      v.lot_size > 0 && v.max_price > 0
        ? round2(v.lot_size * v.max_price)
        : null,
    to: ['details.min_investment'],
  }),
  F({
    id: 'ipo_price',
    group: 'price',
    label: 'IPO price per lot (amount used for applications)',
    type: 'number',
    unit: '₹',
    required: true,
    positive: true,
    prompt: false,
    hint: 'Money needed to apply for 1 lot',
    src: [],
    derive: (v, raw) => {
      if (v.min_investment > 0) return v.min_investment
      if (v.cutoff_price > 0 && v.lot_size > 0)
        return round2(v.cutoff_price * v.lot_size) // no fallback to the per-share price: that would put a wrong application amount on every participant
      const legacy = Number(raw?.ipo_price)
      return legacy > 0 ? legacy : null
    },
    to: ['ipo_price'],
  }),

  F({
    id: 'issue_size',
    group: 'issue',
    label: 'Total issue size',
    type: 'croreText',
    unit: '₹ crore',
    hint: 'Total size of the issue in ₹ crore, e.g. 183.06',
    src: [
      'ipo_details.issue_size_crore',
      'ipo_details.issue_size_displayed_crore',
      'ipo_details.issue_size',
      'issue_details.total_issue_size_crore',
      'issue_details.total_issue_size',
    ],
    to: ['details.issue_size', 'details.issue_details.total_issue_size'],
  }),
  F({
    id: 'fresh_issue',
    group: 'issue',
    label: 'Fresh issue?',
    type: 'bool',
    hint: 'true if the issue includes a fresh issue of shares, false if it is 100% offer for sale',
    src: ['ipo_details.fresh_issue'],
    derive: (v) =>
      v.ofs_percentage === 100 ? false : v.ofs_percentage === 0 ? true : null,
    to: ['details.fresh_issue'],
  }),
  F({
    id: 'fresh_issue_shares',
    group: 'issue',
    label: 'Fresh issue shares',
    type: 'number',
    unit: 'shares',
    hint: 'Number of new shares being issued (0 if none)',
    src: ['ipo_details.fresh_issue_shares', 'issue_details.fresh_issue_shares'],
    to: ['details.issue_details.fresh_issue_shares'],
  }),
  F({
    id: 'ofs_percentage',
    group: 'issue',
    label: 'Offer for sale (% of issue)',
    type: 'number',
    unit: '%',
    hint: 'Share of the issue that is offer for sale (0 if none)',
    src: ['ipo_details.ofs_percentage'],
    to: ['details.ofs_percentage'],
  }),
  F({
    id: 'ofs_shares',
    group: 'issue',
    label: 'Offer for sale shares',
    type: 'number',
    unit: 'shares',
    hint: 'Number of shares in the offer for sale (0 if none)',
    src: ['ipo_details.ofs_shares'],
    to: ['details.ofs_shares'],
  }),
  F({
    id: 'pre_issue_shares',
    group: 'issue',
    label: 'Pre-issue shares',
    type: 'number',
    unit: 'shares',
    hint: 'Shares outstanding before the issue',
    src: ['ipo_details.pre_issue_shares'],
    to: ['details.pre_issue_shares'],
  }),
  F({
    id: 'post_issue_shares',
    group: 'issue',
    label: 'Post-issue shares',
    type: 'number',
    unit: 'shares',
    hint: 'Shares outstanding after the issue',
    src: ['ipo_details.post_issue_shares'],
    to: ['details.post_issue_shares'],
  }),
  F({
    id: 'company_proceeds',
    group: 'issue',
    label: 'Company proceeds from the issue',
    type: 'number',
    unit: '₹ crore',
    hint: 'Money the company receives from the fresh issue, in ₹ crore (0 for 100% offer for sale)',
    src: [
      'ipo_details.company_proceeds_from_issue',
      'ipo_details.company_proceeds',
    ],
    to: ['details.company_proceeds'],
  }), // ── ipo_dates ──

  F({
    id: 'start_date',
    group: 'dates',
    label: 'IPO opens',
    type: 'date',
    required: true,
    hint: 'Bidding opens (YYYY-MM-DD)',
    src: [
      'ipo_dates.open_date',
      'ipo_dates.opening_date',
      'ipo_dates.start_date',
      'start_date',
    ],
    to: ['start_date', 'details.start_date'],
  }),
  F({
    id: 'end_date',
    group: 'dates',
    label: 'IPO closes',
    type: 'date',
    required: true,
    hint: 'Bidding closes (YYYY-MM-DD)',
    src: [
      'ipo_dates.close_date',
      'ipo_dates.closing_date',
      'ipo_dates.end_date',
      'end_date',
    ],
    to: ['end_date', 'details.end_date'],
  }),
  F({
    id: 'allotment_date',
    group: 'dates',
    label: 'Basis of allotment',
    type: 'date',
    hint: 'Allotment finalisation date',
    src: ['ipo_dates.allotment_date', 'ipo_dates.basis_of_allotment'],
    to: ['details.allotment_date'],
  }),
  F({
    id: 'refund_date',
    group: 'dates',
    label: 'Initiation of refunds',
    type: 'date',
    hint: 'Date refunds are started for non-allotted applicants',
    src: [
      'ipo_dates.refund_date',
      'ipo_dates.initiation_of_refunds',
      'ipo_dates.refund_date_displayed',
      'ipo_dates.refund_and_demat_credit_date_in_description',
    ],
    to: ['details.refund_date'],
  }),
  F({
    id: 'demat_credit_date',
    group: 'dates',
    label: 'Credit of shares to demat',
    type: 'date',
    hint: 'Date allotted shares reach the demat account',
    src: [
      'ipo_dates.demat_credit_date',
      'ipo_dates.credit_of_shares_to_demat',
      'ipo_dates.refund_and_demat_credit_date_in_description',
    ],
    to: ['details.demat_credit_date'],
  }),
  F({
    id: 'listing_date',
    group: 'dates',
    label: 'Listing date',
    type: 'date',
    hint: 'Date the shares list on the exchange',
    src: ['ipo_dates.listing_date'],
    to: ['details.listing_date'],
  }), // ── gmp ──

  F({
    id: 'gmp_premium',
    group: 'gmp',
    label: 'GMP premium',
    type: 'number',
    unit: '₹',
    hint: 'Current grey market premium per share (can be negative)',
    src: ['gmp.premium', 'gmp.gmp'],
    to: ['details.gmp.premium'],
  }),
  F({
    id: 'gmp_premium_pct',
    group: 'gmp',
    label: 'GMP premium (%)',
    type: 'number',
    unit: '%',
    hint: 'Premium as a percentage of the issue price',
    src: ['gmp.premium_percentage', 'gmp.gmp_percentage'],
    to: ['details.gmp.premium_percentage'],
  }),
  F({
    id: 'gmp_est_price',
    group: 'gmp',
    label: 'Estimated listing price',
    type: 'number',
    unit: '₹',
    hint: 'Issue price + GMP',
    src: ['gmp.estimated_listing_price'],
    to: ['details.gmp.estimated_listing_price'],
  }),
  F({
    id: 'gmp_formula',
    group: 'gmp',
    label: 'Listing price formula',
    type: 'text',
    flag: false,
    templateValue: 'Upper price band + GMP',
    hint: 'How the estimated listing price is calculated, e.g. "Upper price band + GMP"',
    src: ['gmp.estimated_listing_price_formula'],
    to: ['details.gmp.estimated_listing_price_formula'],
  }),
  F({
    id: 'gmp_profit_per_lot',
    group: 'gmp',
    label: 'Estimated profit per lot',
    type: 'number',
    unit: '₹',
    hint: 'GMP x lot size',
    src: ['gmp.estimated_profit_per_lot'],
    to: ['details.gmp.estimated_profit_per_lot'],
  }),
  F({
    id: 'gmp_lot_size',
    group: 'gmp',
    label: 'GMP lot size',
    type: 'int',
    flag: false,
    unit: 'shares',
    hint: 'Lot size used for the GMP profit',
    src: ['gmp.lot_size'],
    derive: (v) => v.lot_size,
    to: ['details.gmp.lot_size'],
  }),
  F({
    id: 'gmp_updated',
    group: 'gmp',
    label: 'GMP last updated',
    type: 'text',
    flag: false,
    hint: 'How fresh the GMP is, e.g. "2m ago" or "30 Oct 2026, 10:15"',
    src: ['gmp.source_update_label', 'gmp.updated_label', 'gmp.time'],
    to: ['details.gmp.source_update_label'],
  }),
  F({
    id: 'gmp_official',
    group: 'gmp',
    label: 'GMP is official exchange data',
    type: 'bool',
    flag: false,
    templateValue: false,
    hint: 'Always false - GMP is never official exchange data',
    src: [
      'gmp.is_official_exchange_data',
      'gmp.official_exchange_data',
      'gmp.is_official',
    ],
    defaultValue: false,
    to: ['details.gmp.is_official'],
  }),
  F({
    id: 'gmp_note',
    group: 'gmp',
    label: 'GMP disclaimer',
    type: 'longtext',
    flag: false,
    templateValue: 'GMP is unofficial and does not guarantee listing gains.',
    hint: 'Short disclaimer that GMP is unofficial (keep the sentence from the format)',
    src: ['gmp.note', 'gmp.disclaimer', 'gmp.disclaimer_note'],
    defaultValue: DEFAULT_GMP_DISCLAIMER,
    to: ['details.gmp.disclaimer'],
  }), // ── subscription ──

  F({
    id: 'sub_total',
    group: 'subs',
    label: 'Total subscription',
    type: 'number',
    unit: 'x',
    hint: 'Overall subscription in times, e.g. 3.79 (no "x")',
    src: [
      'subscription.total_subscription_times',
      'subscription.total_subscription_multiple_displayed',
      'subscription.total_subscription',
      'subscription.total',
      'subscription.multiple',
    ],
    to: ['details.subscription.total'],
  }),
  F({
    id: 'sub_retail',
    group: 'subs',
    label: 'Retail (RII) subscription',
    type: 'number',
    unit: 'x',
    hint: 'Retail subscription in times; null if not published yet',
    src: [
      'subscription.retail_subscription_times',
      'subscription.retail_subscription',
      'subscription.retail',
    ],
    to: ['details.subscription.retail'],
  }),
  F({
    id: 'sub_nii',
    group: 'subs',
    label: 'NII / HNI subscription',
    type: 'number',
    unit: 'x',
    hint: 'NII / HNI subscription in times; null if not published yet',
    src: [
      'subscription.nii_subscription_times',
      'subscription.nii_subscription',
      'subscription.nii',
    ],
    to: ['details.subscription.nii'],
  }),
  F({
    id: 'sub_qib',
    group: 'subs',
    label: 'QIB subscription',
    type: 'number',
    unit: 'x',
    hint: 'QIB subscription in times; null if not published yet',
    src: [
      'subscription.qib_subscription_times',
      'subscription.qib_subscription',
      'subscription.qib',
    ],
    to: ['details.subscription.qib'],
  }),
  F({
    id: 'sub_employees',
    group: 'subs',
    label: 'Employee subscription',
    type: 'number',
    unit: 'x',
    flag: false,
    hint: 'Employee subscription in times, when published',
    src: ['subscription.employees', 'subscription.employee_subscription_times'],
    to: ['details.subscription.employees'],
  }),
  F({
    id: 'sub_period',
    group: 'subs',
    label: 'Subscription day / period',
    type: 'text',
    flag: false,
    hint: 'e.g. "Day 2 - Live" or "Day 3 (Final)"',
    src: [
      'subscription.subscription_period_label',
      'subscription.period_label',
      'subscription.day',
    ],
    derive: (_, raw) => {
      const legacyLabel = raw.subscription?.as_of
      return SUBSCRIPTION_PERIOD_LABEL.test(legacyLabel) ? legacyLabel : null
    },
    to: ['details.subscription.period_label'],
  }),
  F({
    id: 'sub_as_of',
    group: 'subs',
    label: 'Subscription last updated',
    type: 'text',
    flag: false,
    hint: 'Date and time of the subscription figures, with timezone when available',
    src: [
      'subscription.as_of',
      'subscription.last_updated',
      'subscription.updated_at',
    ],
    parse: (value) =>
      SUBSCRIPTION_PERIOD_LABEL.test(value) ? null : normalizeString(value),
    to: ['details.subscription.as_of'],
  }),
  F({
    id: 'sub_status',
    group: 'subs',
    label: 'Subscription tracker status',
    type: 'text',
    flag: false,
    hint: 'e.g. "Live" or "Closed"',
    src: [
      'subscription.source_tracker_status',
      'subscription.tracker_status',
      'subscription.status',
    ],
    to: ['details.subscription.tracker_status'],
  }),
  F({
    id: 'sub_note',
    group: 'subs',
    label: 'Subscription note',
    type: 'longtext',
    flag: false,
    hint: 'Optional reader-facing note on subscription figures (do not mention any website or source name)',
    src: [
      'subscription.note',
      'subscription.disclaimer',
      'subscription.explanatory_note',
    ],
    to: ['details.subscription.disclaimer'],
  }), // ── reservation_quota ──

  F({
    id: 'quota_qib',
    group: 'quota',
    label: 'QIB quota',
    type: 'number',
    unit: '%',
    hint: 'Percentage of the issue reserved for QIBs',
    src: ['reservation_quota.qib_percentage', 'reservation_quota.qib'],
    to: ['details.reservation_quota.qib_percentage'],
  }),
  F({
    id: 'quota_retail',
    group: 'quota',
    label: 'Retail quota',
    type: 'number',
    unit: '%',
    hint: 'Percentage of the issue reserved for retail investors',
    src: ['reservation_quota.retail_percentage', 'reservation_quota.retail'],
    to: ['details.reservation_quota.retail_percentage'],
  }),
  F({
    id: 'quota_nii',
    group: 'quota',
    label: 'NII / HNI quota',
    type: 'number',
    unit: '%',
    hint: 'Percentage of the issue reserved for NII / HNI',
    src: ['reservation_quota.nii_percentage', 'reservation_quota.nii'],
    to: ['details.reservation_quota.nii_percentage'],
  }), // ── issue_details ──

  F({
    id: 'retail_issue_size',
    group: 'issue',
    label: 'Retail portion of the issue',
    type: 'croreText',
    unit: '₹ crore',
    hint: 'Size of the retail quota in ₹ crore',
    src: [
      'issue_details.retail_issue_size_crore',
      'issue_details.retail_issue_size',
    ],
    to: ['details.issue_details.retail_issue_size'],
  }),
  F({
    id: 'fresh_issue_amount',
    group: 'issue',
    label: 'Fresh issue amount',
    type: 'croreText',
    unit: '₹ crore',
    hint: 'Fresh issue size in ₹ crore (0 if none)',
    src: [
      'issue_details.fresh_issue_amount_crore',
      'issue_details.fresh_issue_amount',
    ],
    to: ['details.issue_details.fresh_issue_amount'],
  }),
  F({
    id: 'ofs_amount',
    group: 'issue',
    label: 'Offer for sale amount',
    type: 'croreText',
    unit: '₹ crore',
    hint: 'Offer for sale size in ₹ crore (0 if none)',
    src: ['issue_details.ofs_amount_crore', 'issue_details.ofs_amount'],
    to: ['details.issue_details.ofs_amount'],
  }),
  F({
    id: 'objects_of_issue',
    group: 'issue',
    label: 'Objects of the issue',
    type: 'list',
    hint: 'What the money will be used for, one string per item',
    src: [
      'issue_details.objects_of_issue',
      'issue_details.objects_of_the_issue',
      'issue_details.objects',
    ],
    to: ['details.issue_details.objects_of_the_issue'],
  }),
  F({
    id: 'lead_managers',
    group: 'issue',
    label: 'Book running lead managers',
    type: 'list',
    hint: 'Names of the lead managers',
    src: [
      'issue_details.lead_managers',
      'issue_details.book_running_lead_managers',
    ],
    to: ['details.issue_details.lead_managers'],
  }),
  F({
    id: 'registrar',
    group: 'issue',
    label: 'Registrar',
    type: 'registrar',
    hint: 'Registrar to the issue, e.g. "KFin Technologies Limited"',
    src: ['issue_details.registrar'],
    parse: parseRegistrar,
    to: ['details.issue_details.registrar'],
  }), // ── lot_size_details ──

  F({
    id: 'lot_size_details',
    group: 'lots',
    label: 'Lot size & application breakdown (Retail, S-HNI, B-HNI)',
    type: 'lots',
    hint: 'Exactly three rows: Retail, S-HNI and B-HNI, each with the MINIMUM application',
    guide: [
      ['lot_size_details[].category', 'string', 'Retail, S-HNI or B-HNI'],
      [
        'lot_size_details[].minimum_lots',
        'whole number',
        'Minimum number of lots for this category',
      ],
      ['lot_size_details[].shares', 'whole number', 'minimum_lots x lot size'],
      ['lot_size_details[].amount', 'number (₹)', 'shares x upper price band'],
    ],
    src: ['lot_size_details'],
    parse: parseLots,
    to: ['details.lot_size_details'],
  }), // ── kpi ──

  F({
    id: 'kpi_periods',
    group: 'kpi',
    label: 'KPI reporting periods',
    type: 'list',
    flag: false,
    templateValue: ['PERIOD_1_END_DATE', 'PERIOD_2_END_DATE'],
    hint: 'Period-end dates of the KPI columns, newest first (YYYY-MM-DD)',
    src: ['kpi.reporting_periods'],
    to: ['details.kpi.reporting_periods'],
  }),
  F({
    id: 'kpi_roe',
    group: 'kpi',
    periodBased: true,
    label: 'ROE',
    type: 'metric',
    unit: '%',
    hint: 'Return on equity for each reporting period',
    src: ['kpi.roe_percentage', 'kpi.roe'],
    to: ['details.kpi.roe'],
  }),
  F({
    id: 'kpi_roce',
    group: 'kpi',
    periodBased: true,
    label: 'ROCE',
    type: 'metric',
    unit: '%',
    hint: 'Return on capital employed for each reporting period',
    src: ['kpi.roce_percentage', 'kpi.roce'],
    to: ['details.kpi.roce'],
  }),
  F({
    id: 'kpi_debt_equity',
    group: 'kpi',
    periodBased: true,
    label: 'Debt / Equity',
    type: 'metric',
    hint: 'Debt to equity ratio for each reporting period',
    src: ['kpi.debt_equity', 'kpi.debt_to_equity', 'kpi.debt_equity_ratio'],
    to: ['details.kpi.debt_to_equity'],
  }),
  F({
    id: 'kpi_ronw',
    group: 'kpi',
    periodBased: true,
    label: 'RoNW',
    type: 'metric',
    unit: '%',
    hint: 'Return on net worth for each reporting period',
    src: ['kpi.ronw_percentage', 'kpi.ronw'],
    to: ['details.kpi.ronw'],
  }),
  F({
    id: 'kpi_pat_margin',
    group: 'kpi',
    periodBased: true,
    label: 'PAT margin',
    type: 'metric',
    unit: '%',
    hint: 'Profit after tax margin for each reporting period',
    src: ['kpi.pat_margin_percentage', 'kpi.pat_margin'],
    to: ['details.kpi.pat_margin'],
  }),
  F({
    id: 'kpi_ebitda_margin',
    group: 'kpi',
    periodBased: true,
    label: 'EBITDA margin',
    type: 'metric',
    unit: '%',
    hint: 'EBITDA margin for each reporting period',
    src: ['kpi.ebitda_margin_percentage', 'kpi.ebitda_margin'],
    to: ['details.kpi.ebitda_margin'],
  }),
  F({
    id: 'kpi_pb',
    group: 'kpi',
    label: 'Price to book value (P/BV)',
    type: 'metric',
    hint: 'Price to book value',
    src: ['kpi.price_to_book_value', 'kpi.price_to_book', 'kpi.pbv'],
    to: ['details.kpi.price_to_book'],
  }),
  F({
    id: 'kpi_pre_eps',
    group: 'kpi',
    label: 'Pre-IPO EPS',
    type: 'metric',
    unit: '₹',
    hint: 'Earnings per share before the IPO',
    src: ['kpi.eps.pre_ipo', 'kpi.pre_ipo_eps'],
    to: ['details.kpi.pre_ipo_eps'],
  }),
  F({
    id: 'kpi_post_eps',
    group: 'kpi',
    label: 'Post-IPO EPS',
    type: 'metric',
    unit: '₹',
    hint: 'Earnings per share after the IPO',
    src: ['kpi.eps.post_ipo', 'kpi.post_ipo_eps'],
    to: ['details.kpi.post_ipo_eps'],
  }),
  F({
    id: 'kpi_pre_pe',
    group: 'kpi',
    label: 'Pre-IPO P/E',
    type: 'metric',
    hint: 'Price to earnings before the IPO',
    src: ['kpi.pe_ratio.pre_ipo', 'kpi.pre_ipo_pe'],
    to: ['details.kpi.pre_ipo_pe'],
  }),
  F({
    id: 'kpi_post_pe',
    group: 'kpi',
    label: 'Post-IPO P/E',
    type: 'metric',
    hint: 'Price to earnings after the IPO',
    src: ['kpi.pe_ratio.post_ipo', 'kpi.post_ipo_pe'],
    to: ['details.kpi.post_ipo_pe'],
  }),
  F({
    id: 'kpi_pre_promoter',
    group: 'kpi',
    label: 'Pre-IPO promoter holding',
    type: 'metric',
    unit: '%',
    hint: 'Promoter holding before the IPO',
    src: [
      'kpi.promoter_holding_percentage.pre_ipo',
      'kpi.pre_ipo_promoter_holding',
    ],
    to: ['details.kpi.pre_ipo_promoter_holding'],
  }),
  F({
    id: 'kpi_post_promoter',
    group: 'kpi',
    label: 'Post-IPO promoter holding',
    type: 'metric',
    unit: '%',
    hint: 'Promoter holding after the IPO',
    src: [
      'kpi.promoter_holding_percentage.post_ipo',
      'kpi.post_ipo_promoter_holding',
    ],
    to: ['details.kpi.post_ipo_promoter_holding'],
  }),
  F({
    id: 'kpi_market_cap',
    group: 'kpi',
    label: 'Market capitalisation',
    type: 'metric',
    unit: '₹ crore',
    hint: 'Market cap at the issue price, in ₹ crore',
    src: [
      'kpi.market_cap_crore',
      'kpi.market_capitalization',
      'kpi.market_cap',
    ],
    to: ['details.kpi.market_capitalization'],
  }), // ── financials ──

  F({
    id: 'fin_periods',
    group: 'fin',
    label:
      'Financial statements (total income, net profit, EBITDA, borrowings, assets, ROE, ROCE)',
    type: 'periods',
    hint: 'One object per financial year (the last 3 you can find, e.g. FY24, FY25, FY26), amounts in ₹ crore',
    guide: [
      [
        'financials.periods.<year>',
        'object',
        'Key is the financial year label, e.g. "FY26"',
      ],
      ...FIN_METRICS.map((m) => [
        `financials.periods.<year>.${m.promptKey}`,
        m.unit === 'cr'
          ? 'number (₹ crore)'
          : m.unit === '%'
            ? 'number (%)'
            : 'number',
        m.label,
      ]),
    ],
    src: ['financials.periods'],
    parse: parseFinancialPeriods,
    to: ['details.financials.periods'],
  }),
  F({
    id: 'fin_currency',
    group: 'fin',
    label: 'Financials currency',
    type: 'text',
    flag: false,
    templateValue: 'INR',
    hint: 'Always INR',
    src: ['financials.currency'],
    defaultValue: 'INR',
    to: ['details.financials.currency'],
  }),
  F({
    id: 'fin_unit',
    group: 'fin',
    label: 'Financials unit',
    type: 'text',
    flag: false,
    templateValue: 'crore',
    hint: 'Always crore',
    src: ['financials.unit'],
    parse: normalizeFinancialUnit,
    defaultValue: '₹ in Crores',
    to: ['details.financials.unit'],
  }), // ── company_details ──

  F({
    id: 'company_summary',
    group: 'company',
    label: 'Company summary',
    type: 'longtext',
    hint: 'Two or three sentences on what the company does',
    src: [
      'company_details.summary',
      'company_details.about',
      'company_details.description',
    ],
    to: ['details.company_details.summary'],
  }),
  F({
    id: 'industry',
    group: 'company',
    label: 'Industry',
    type: 'text',
    hint: 'Industry / sector',
    src: ['company_details.industry'],
    to: ['details.company_details.industry'],
  }),
  F({
    id: 'incorporation_month',
    group: 'company',
    label: 'Incorporation (month / year)',
    type: 'text',
    hint: 'YYYY-MM, e.g. 2019-12',
    src: [
      'company_details.incorporation_month',
      'company_details.incorporation_year',
      'company_details.incorporation_date',
    ],
    to: ['details.company_details.incorporation_month'],
  }),
  F({
    id: 'manufacturing_locations',
    group: 'company',
    label: 'Manufacturing / office locations',
    type: 'list',
    hint: 'One string per location',
    src: ['company_details.manufacturing_locations'],
    to: ['details.company_details.manufacturing_locations'],
  }),
  F({
    id: 'business_activities',
    group: 'company',
    label: 'Business activities',
    type: 'list',
    hint: 'What the company does, one string per activity',
    src: ['company_details.business_activities'],
    to: ['details.company_details.business_activities'],
  }),
  F({
    id: 'major_customers',
    group: 'company',
    label: 'Major customers',
    type: 'list',
    hint: 'Largest customers, one string per name',
    src: ['company_details.major_customers'],
    to: ['details.company_details.major_customers'],
  }),
  F({
    id: 'promoters',
    group: 'company',
    label: 'Promoters',
    type: 'list',
    hint: 'Names of the promoters',
    src: ['company_details.promoters'],
    to: ['details.company_details.promoters'],
  }),
  F({
    id: 'company_key_facts',
    group: 'company',
    label: 'Other company facts (employees, capacity, ...)',
    type: 'extras',
    flag: false,
    hint: 'Other useful company facts, such as employees, plant capacity or plant area',
    guide: [
      [
        'company_details.key_facts[].label',
        'string',
        'Name of the fact, e.g. "Total employees (as of 30 Jun 2026)"',
      ],
      [
        'company_details.key_facts[].value',
        'number or string',
        'Its value, e.g. 164 or "123,153 tonnes per annum"',
      ],
    ],
    src: ['company_details'],
    promptSrc: 'company_details.key_facts',
    to: ['details.company_details.key_facts'],
  }), // older keys, still imported when present (not asked from ChatGPT, never reported as missing)

  F({
    id: 'countries_exported_to',
    group: 'company',
    label: 'Countries exported to',
    type: 'list',
    flag: false,
    prompt: false,
    src: ['company_details.countries_exported_to'],
    to: ['details.company_details.countries_exported_to'],
  }),
  F({
    id: 'ul_certifications',
    group: 'company',
    label: 'UL listed certifications',
    type: 'list',
    flag: false,
    prompt: false,
    src: ['company_details.ul_listed_certifications'],
    to: ['details.company_details.ul_listed_certifications'],
  }),
  F({
    id: 'fm_certifications',
    group: 'company',
    label: 'FM approved certifications',
    type: 'list',
    flag: false,
    prompt: false,
    src: ['company_details.fm_approved_certifications'],
    to: ['details.company_details.fm_approved_certifications'],
  }),
  F({
    id: 'customer_count',
    group: 'company',
    label: 'Customer count',
    type: 'number',
    flag: false,
    prompt: false,
    src: ['company_details.customer_count'],
    to: ['details.company_details.customer_count'],
  }),
  F({
    id: 'facilities',
    group: 'company',
    label: 'Facilities',
    type: 'list',
    flag: false,
    prompt: false,
    src: ['company_details.facilities'],
    to: ['details.company_details.facilities'],
  }),
  F({
    id: 'major_projects',
    group: 'company',
    label: 'Major projects',
    type: 'list',
    flag: false,
    prompt: false,
    src: ['company_details.major_projects'],
    to: ['details.company_details.major_projects'],
  }), // ── company_contact ──

  F({
    id: 'contact_address',
    group: 'contact',
    label: 'Registered office address',
    type: 'longtext',
    hint: 'Registered office address',
    src: ['company_contact.address'],
    to: ['details.company_contact.address'],
  }),
  F({
    id: 'contact_phone',
    group: 'contact',
    label: 'Phone',
    type: 'text',
    hint: 'Company phone number',
    src: ['company_contact.phone'],
    to: ['details.company_contact.phone'],
  }),
  F({
    id: 'contact_email',
    group: 'contact',
    label: 'Email',
    type: 'text',
    hint: 'Company email (investor relations / compliance)',
    src: ['company_contact.email'],
    to: ['details.company_contact.email'],
  }),
  F({
    id: 'contact_website',
    group: 'contact',
    label: 'Website',
    type: 'text',
    hint: 'Company website, full https:// link',
    src: ['company_contact.website'],
    to: ['details.company_contact.website'],
  }), // ── official_documents ──

  F({
    id: 'drhp_link',
    group: 'docs',
    label: 'DRHP link',
    type: 'text',
    hint: 'Link to the draft red herring prospectus',
    src: ['official_documents.drhp', 'official_documents.drhp_link'],
    to: ['details.official_documents.drhp_link'],
  }),
  F({
    id: 'rhp_link',
    group: 'docs',
    label: 'RHP link',
    type: 'text',
    hint: 'Link to the red herring prospectus',
    src: ['official_documents.rhp', 'official_documents.rhp_link'],
    to: ['details.official_documents.rhp_link'],
  }),
  F({
    id: 'document_notes',
    group: 'docs',
    label: 'Documents note',
    type: 'longtext',
    flag: false,
    hint: 'Where the documents can be found',
    src: [
      'official_documents.note',
      'official_documents.notes',
      'official_documents.document_notes',
    ],
    to: ['details.official_documents.document_notes'],
  }), // ── faq ──

  F({
    id: 'faq',
    group: 'faq',
    label: 'FAQs',
    type: 'faq',
    hint: '8 to 10 short, factual questions and answers about this IPO',
    guide: [
      ['faq[].question', 'string', 'A question an applicant would ask'],
      ['faq[].answer', 'string', 'A short factual answer'],
    ],
    src: ['faq'],
    parse: parseFaq,
    to: ['details.faq'],
  }),
]

export const FIELD_BY_ID = Object.fromEntries(IPO_FIELDS.map((f) => [f.id, f]))

// Lists and tables are always stored as [] / {} (never null): the database function and the pages rely on it.
const EMPTY_BY_TYPE = {
  list: () => [],
  lots: () => [],
  faq: () => [],
  extras: () => [],
  periods: () => ({}),
}
/** The "nothing here" value of a field type: [] / {} for lists and tables, otherwise undefined. */
export const emptyValueFor = (type) =>
  EMPTY_BY_TYPE[type] ? EMPTY_BY_TYPE[type]() : undefined

// Fields the admin can type into the missing-fields panel (everything except the JSON-only tables).
export const FILLABLE_TYPES = new Set([
  'text',
  'longtext',
  'number',
  'int',
  'bool',
  'date',
  'list',
  'croreText',
  'metric',
  'registrar',
])
export const isFillable = (field) => FILLABLE_TYPES.has(field.type)

// ── reading one field from the pasted JSON ──────────────────────────────────

export function parseFieldValue(field, rawValue) {
  if (field.parse) return field.parse(rawValue) // a field's own parser always wins over the type default
  switch (field.type) {
    case 'text':
    case 'longtext':
      return normalizeString(rawValue)
    case 'number':
      return normalizeNumber(rawValue)
    case 'int':
      return normalizeInt(rawValue)
    case 'bool':
      return normalizeBool(rawValue)
    case 'date':
      return field.required ? normalizeDate(rawValue) : parseIsoDate(rawValue)
    case 'list':
      return normalizeList(rawValue)
    case 'croreText':
      return normalizeCroreText(rawValue)
    case 'metric':
      return normalizeMetric(rawValue)
    default:
      return field.parse ? field.parse(rawValue) : rawValue
  }
}

/** True when a parsed value must count as "not found" (0 and false are real values). */
export function isMissingValue(field, value) {
  if (value === undefined || value === null) return true
  switch (field.type) {
    case 'bool':
      return typeof value !== 'boolean'
    case 'date':
      return typeof value !== 'string' || !isValidCalendarDate(value)
    case 'metric':
      return typeof value === 'object'
        ? !Object.values(value).some((v) => v !== null && v !== undefined)
        : false
    case 'registrar':
      return !value?.name
    case 'lots':
    case 'faq':
      return !Array.isArray(value) || value.length === 0
    case 'periods':
      return typeof value !== 'object' || Object.keys(value).length === 0
    case 'extras':
      return !Array.isArray(value) || value.length === 0
    default:
      if (typeof value === 'string') return value.trim() === ''
      if (Array.isArray(value)) return value.length === 0
      if (typeof value === 'number')
        return (
          !Number.isFinite(value) || (field.positive === true && value <= 0)
        )
      return false
  }
}

/** The first alias that holds a usable value: { value, path } or { value: null, path: null }. */
export function readField(field, raw) {
  if (field.type === 'extras') {
    const facts = parseCompanyKeyFacts(raw?.company_details)
    return { value: facts, path: facts.length ? 'company_details' : null }
  }
  for (const path of field.src) {
    const rawValue = getByPath(raw, path)
    if (isBlank(rawValue)) continue
    const parsed = parseFieldValue(field, rawValue)
    if (
      !isMissingValue(field, parsed) ||
      (field.required && field.type === 'date' && parsed)
    ) {
      return { value: parsed, path }
    }
  }
  return { value: null, path: null }
}
