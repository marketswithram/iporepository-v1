import { normalizeIso, todayIso, daysBetweenIso } from './ipoCalendar.js'
import { hasThirdPartyRef, toNum } from './ipoDisplay.js'
import { MONTH_NAMES } from './ipoNormalizers.js'
import { BIDDING_CUTOFF_IST } from './ipoPhase.js'

const IST_OFFSET = '+05:30'
const dateOptions = {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: 'short',
  day: '2-digit',
}
const dateFormat = new Intl.DateTimeFormat('en-GB', dateOptions)
const timestampFormat = new Intl.DateTimeFormat('en-GB', {
  ...dateOptions,
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
})

export function subscriptionFillPercent(value) {
  const multiple = toNum(
    typeof value === 'string'
      ? value.replace(/(?:[x×]|times)\s*$/i, '')
      : value,
  )
  return Math.min(1, Math.max(0, multiple ?? 0)) * 100
}

function subscriptionClosesAt(endDate) {
  const day = normalizeIso(endDate)
  return day ? Date.parse(`${day}T${BIDDING_CUTOFF_IST}:00${IST_OFFSET}`) : null
}

/** NSE publishes wall-clock times in India. Saved ISO timestamps may have their own offset. */
export function subscriptionTimestampMs(value) {
  if (typeof value !== 'string') return null
  let text = value.trim().replace(/^(?:updated\s+)?as\s+on\s+/i, '')
  const nse = /^(\d{1,2})[- ]([A-Za-z]{3})[- ](\d{4})\s+(.+)$/.exec(text)
  if (nse) {
    const month = MONTH_NAMES.findIndex(
      (name) => name.toLowerCase() === nse[2].toLowerCase(),
    )
    if (month === -1) return null
    text = `${nse[3]}-${String(month + 1).padStart(2, '0')}-${nse[1].padStart(2, '0')}T${nse[4]}`
  }
  const match =
    /^(\d{4}-\d{2}-\d{2})[T ](\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?)\s*(Z|[+-]\d{2}:?\d{2}|IST)?$/i.exec(
      text,
    )
  if (!match || !normalizeIso(match[1])) return null
  const zone =
    !match[3] || match[3].toUpperCase() === 'IST' ? IST_OFFSET : match[3]
  const millis = Date.parse(`${match[1]}T${match[2]}${zone}`)
  return Number.isFinite(millis) ? millis : null
}

function cleanLabel(value) {
  return typeof value === 'string' && !hasThirdPartyRef(value)
    ? value.trim()
    : ''
}

function isUpcomingLabel(label) {
  return /^(?:upcoming|not\s+(?:yet\s+)?open|opens?\s+soon|pre[- ]?open)/i.test(
    label.trim(),
  )
}

function isFinalLabel(label) {
  // Imports can qualify the status with a day, e.g. "Day 3 (Final)".
  const status = label
    .replace(/^day\s+\d+[\s(–—:-]*/i, '')
    .replace(/\)$/, '')
    .trim()
  return /^(?:final(?: subscription| figures| tracker)?|closed|(?:bidding|subscription) (?:is )?closed)$/i.test(
    status,
  )
}

export function subscriptionDisplay(model, nowMs) {
  const { sub, d, start_date, end_date } = model
  const close = subscriptionClosesAt(end_date)
  const savedPeriod = cleanLabel(sub.period_label) // Older imports stored the source's as_of timestamp in the period label.
  const datedPeriod = subscriptionTimestampMs(savedPeriod) !== null
  const period = datedPeriod ? '' : savedPeriod
  const tracker = cleanLabel(sub.tracker_status)
  const final =
    (close !== null && nowMs >= close) ||
    ['CLOSED', 'PROCESSING', 'COMPLETED'].includes(model.status) ||
    isFinalLabel(period) ||
    isFinalLabel(tracker)
  const timestamp =
    cleanLabel(sub.as_of) ||
    cleanLabel(d?.subscription_synced_at) ||
    (datedPeriod ? savedPeriod : '')
  const millis = subscriptionTimestampMs(timestamp)
  const open = normalizeIso(start_date)
  const opensAt = open ? Date.parse(`${open}T00:00:00${IST_OFFSET}`) : null
  const upcoming =
    opensAt === null ? model.status === 'UPCOMING' : nowMs < opensAt
  let updatedLabel = timestamp
  if (final || upcoming) {
    // A date-only source already specifies the Indian calendar day.
    const day = millis ?? subscriptionTimestampMs(`${timestamp} 00:00`)
    updatedLabel = day === null ? '' : dateFormat.format(day)
  } else if (millis !== null) {
    updatedLabel = `${timestampFormat.format(millis)} IST`
  }

  let periodLabel = period || 'Current Period'
  if (!upcoming && !final && isUpcomingLabel(periodLabel)) {
    periodLabel = 'Live subscription'
  }
  const dayLabel = /\bDay\s+(\d+)\b/i.exec(period)
  if (dayLabel && open && millis !== null) {
    const updatedDay = todayIso(new Date(millis)) // Imported day numbers can outlive a snapshot. Don't invent a replacement
    // day number when trading holidays or weekends might be involved.
    if (daysBetweenIso(open, updatedDay) + 1 !== Number(dayLabel[1]))
      periodLabel = 'Live subscription'
  }
  const trackerLabel = final
    ? 'Final'
    : !upcoming && (!tracker || isUpcomingLabel(tracker))
      ? 'Live Tracker'
      : tracker || 'Live Tracker'
  return {
    opensAt,
    closesAt: close,
    periodLabel: final ? 'Final subscription' : periodLabel,
    trackerLabel,
    updatedLabel,
    disclaimer: final
      ? 'Bidding has closed. Figures reflect the latest recorded subscription update.'
      : 'Subscription figures may change during the bidding period.',
  }
}
