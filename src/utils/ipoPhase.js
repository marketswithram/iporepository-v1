/**
 * ipoPhase.js - which stage an IPO is in for members and visitors, judged by its dates as well as its status.
 *
 * Admins usually create an IPO as OPEN ahead of its bidding dates, so status alone is not enough:
 *  - UPCOMING:  bidding has not started yet (start date after today, India time). View only, no applications.
 *  - OPEN:      status OPEN and bidding is running, up to 17:00 IST on the end date.
 *  - ALLOTMENT: bidding is over (17:01 IST onwards on the end date, or the admin set CLOSED / PROCESSING)
 *               and the listing date has not passed yet. Members can still apply while the status is OPEN.
 *  - CLOSED:    status COMPLETED, or the listing date has passed.
 */
import { normalizeIso, todayIso } from './ipoCalendar.js'
import { safeHref } from './ipoDisplay.js'

/** Bidding ends at 17:00 IST on the end date; from 17:01 the IPO is in allotment. */
export const BIDDING_CUTOFF_IST = '17:00'

const dayOf = (v) => (v ? String(v).slice(0, 10) : null)

/** Current date ('YYYY-MM-DD') and time ('HH:MM', 24h) in India. */
export function nowIst(now = new Date()) {
  const time = now.toLocaleTimeString('en-GB', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  return { date: todayIso(now), time }
}

/** True once bidding has ended: after 17:00 IST on the end date, or any day after it. */
export function isBiddingOver(ipo, now = nowIst()) {
  const end = dayOf(ipo?.end_date)
  if (!end) return false
  return end < now.date || (end === now.date && now.time > BIDDING_CUTOFF_IST)
}

/**
 * 'UPCOMING' | 'OPEN' | 'ALLOTMENT' | 'CLOSED' for an IPO row with status, start_date, end_date and
 * (optionally) details.listing_date. `now` is { date, time } in IST; defaults to the current moment.
 */
export function ipoPhase(ipo, now = nowIst()) {
  const status = (ipo?.status || '').toUpperCase()
  const start = dayOf(ipo?.start_date)
  const listing = dayOf(ipo?.details?.listing_date ?? ipo?.listing_date)

  if (status === 'COMPLETED') return 'CLOSED'
  // listing day has passed: done, whatever the status still says
  if (listing && listing < now.date) return 'CLOSED'
  if (status === 'CLOSED' || status === 'PROCESSING') return 'ALLOTMENT'
  if (status === 'UPCOMING' || (start && start > now.date)) return 'UPCOMING'
  if (status === 'OPEN') return isBiddingOver(ipo, now) ? 'ALLOTMENT' : 'OPEN'
  return 'CLOSED'
}

/** True while bidding has not started yet; such IPOs can be viewed but not applied for. */
export const isUpcomingIpo = (ipo, now) => ipoPhase(ipo, now) === 'UPCOMING'

// The registrar may be a plain name on older imports or an object with contact details.
function registrarStatusUrl(registrar) {
  const name = String(registrar?.name ?? registrar ?? '').trim()
  if (/^(mufg|link)\s+intime\b/i.test(name))
    return 'https://in.mpms.mufg.com/Initial_Offer/public-issues.html'
  if (/^big\s*share\b/i.test(name))
    return 'https://ipo.bigshareonline.com/ipo_Status.html'
  if (/^k\s*fin\s*tech(nologies)?\b/i.test(name))
    return 'https://ris.kfintech.com/ipostatus/ipos.aspx'
  return safeHref(registrar?.website)
}

// Only the Allotment & Listing tab replaces the normal card action.
export function allotmentAction(ipo, activeTab, now) {
  if (activeTab !== 'allotment') return null
  const date = normalizeIso(ipo.details?.allotment_date)
  const ready =
    date && (now.date > date || (now.date === date && now.time >= '20:00'))
  if (!ready) {
    if (ipo.status === 'OPEN') return null
    return date ? { opensOn: date } : { message: 'Allotment date pending' }
  }
  const url = registrarStatusUrl(ipo.details?.registrar)
  return url ? { url } : { message: 'Registrar link unavailable' }
}
