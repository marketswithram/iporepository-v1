// Helpers for the IPO calendar.
//
// Every date here is a plain 'YYYY-MM-DD' string. Dates are never turned into local Date objects
// (that is how a day silently moves in some time zones); all arithmetic uses UTC.

export const EVENT_TYPE = { BIDDING: 'BIDDING', LISTING: 'LISTING' }

// IPOs in these states are never shown to the public
const HIDDEN_STATUSES = new Set(['DRAFT', 'CANCELLED'])

const WEEKDAYS_MON_FIRST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
export { WEEKDAYS_MON_FIRST }

const pad = n => String(n).padStart(2, '0')

/** Read 'YYYY-MM-DD' (extra time text is ignored). Returns { y, m, d } (m is 1-12) or null when it is not a real date. */
export function parseIsoDate(value) {
    if (typeof value !== 'string') return null
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value.trim())
    if (!match) return null
    const y = Number(match[1])
    const m = Number(match[2])
    const d = Number(match[3])
    const probe = new Date(Date.UTC(y, m - 1, d))
    if (probe.getUTCFullYear() !== y || probe.getUTCMonth() !== m - 1 || probe.getUTCDate() !== d) return null
    return { y, m, d }
}

/** The 'YYYY-MM-DD' part of a date value, or null when it is empty or invalid. */
export function normalizeIso(value) {
    const p = parseIsoDate(value)
    return p ? `${p.y}-${pad(p.m)}-${pad(p.d)}` : null
}

export function toIso(y, m, d) { return `${y}-${pad(m)}-${pad(d)}` }

export function addDaysIso(iso, days) {
    const p = parseIsoDate(iso)
    const t = new Date(Date.UTC(p.y, p.m - 1, p.d + days))
    return toIso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
}

export function daysBetweenIso(fromIso, toIsoDate) {
    const a = parseIsoDate(fromIso)
    const b = parseIsoDate(toIsoDate)
    return Math.round((Date.UTC(b.y, b.m - 1, b.d) - Date.UTC(a.y, a.m - 1, a.d)) / 86400000)
}

/** Today's date in India (the app shows every date in IST). */
export function todayIso(now = new Date()) { return now.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) }

/** { year, month } for a 'YYYY-MM-DD'. month is 0-11 (like Date). */
export function monthOf(iso) {
    const p = parseIsoDate(iso)
    return { year: p.y, month: p.m - 1 }
}

export function shiftMonth(year, month, delta) {
    const t = new Date(Date.UTC(year, month + delta, 1))
    return { year: t.getUTCFullYear(), month: t.getUTCMonth() }
}

export function monthLabel(year, month) { return new Date(Date.UTC(year, month, 1)).toLocaleDateString('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' }) }

export function formatLongDate(iso) {
    const p = parseIsoDate(iso)
    if (!p) return ''
    return new Date(Date.UTC(p.y, p.m - 1, p.d)).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC', })
}

/**
 * The month as full weeks, Monday first. The days before and after the month that fill the first and last
 * week are included (inMonth = false) so the grid is always a rectangle.
 * Returns { weeks: [[{ iso, day, inMonth }]], from, to } where from / to are the first and last cell.
 */
export function getMonthGrid(year, month) {
    const firstWeekday = (new Date(Date.UTC(year, month, 1)).getUTCDay() + 6) % 7 // Monday = 0
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
    const cellCount = Math.ceil((firstWeekday + daysInMonth) / 7) * 7
    const firstCell = addDaysIso(toIso(year, month + 1, 1), -firstWeekday)
    const monthPrefix = `${year}-${pad(month + 1)}-`
    const weeks = []
    for (let i = 0; i < cellCount; i += 7) {
        const week = []
        for (let j = 0; j < 7; j++) {
            const iso = addDaysIso(firstCell, i + j)
            week.push({ iso, day: parseIsoDate(iso).d, inMonth: iso.startsWith(monthPrefix) })
        }
        weeks.push(week)
    }
    return { weeks, from: firstCell, to: addDaysIso(firstCell, cellCount - 1) }
}

/**
 * Turn IPO rows (as returned by get_public_ipo_calendar) into calendar entries.
 *
 *  - one BIDDING entry on every day from the open date to the close date, both included
 *    (open 29 Oct, close 2 Nov -> 29, 30, 31 Oct, 1 Nov, 2 Nov)
 *  - one LISTING entry on the listing date
 *
 * Only days inside [from, to] are produced. Returns a Map of 'YYYY-MM-DD' -> entries for that day,
 * bidding entries first, then listings, each sorted by IPO name.
 */
export function expandIpoEvents(ipos, { from, to }) {
    const byDate = new Map()
    const push = (iso, event) => {
        if (!byDate.has(iso)) byDate.set(iso, [])
        byDate.get(iso).push(event)
    }
    const rangeStart = normalizeIso(from)
    const rangeEnd = normalizeIso(to)
    if (!rangeStart || !rangeEnd || rangeEnd < rangeStart) return byDate

    for (const ipo of ipos || []) {
        if (!ipo || HIDDEN_STATUSES.has(String(ipo.status || '').toUpperCase())) continue
        const base = {
            ipoId: ipo.id,
            name: ipo.ipo_name || ipo.company_name || 'IPO',
            code: ipo.ipo_code || '',
            status: ipo.status || '',
            segment: ipo.market_segment || ipo.ipo_type || '',
        }
        // Bidding window: the open date alone is enough to place it (a missing close date means a one-day window)
        let open = normalizeIso(ipo.start_date)
        let close = normalizeIso(ipo.end_date)
        if (!open) open = close
        if (!close || close < open) close = open
        if (open) {
            const totalDays = daysBetweenIso(open, close) + 1
            const first = open > rangeStart ? open : rangeStart
            const last = close < rangeEnd ? close : rangeEnd
            for (let day = first; day <= last; day = addDaysIso(day, 1)) {
                const isOpen = day === open
                const isClose = day === close
                push(day, {
                    ...base,
                    key: `${ipo.id}:bidding:${day}`,
                    type: EVENT_TYPE.BIDDING,
                    date: day,
                    phase: isOpen && isClose ? 'OPEN_CLOSE' : isOpen ? 'OPEN' : isClose ? 'CLOSE' : 'MID',
                    dayNumber: daysBetweenIso(open, day) + 1,
                    totalDays,
                })
            }
        }
        // Listing day
        const listing = normalizeIso(ipo.listing_date)
        if (listing && listing >= rangeStart && listing <= rangeEnd) {
            push(listing, {
                ...base,
                key: `${ipo.id}:listing:${listing}`,
                type: EVENT_TYPE.LISTING,
                date: listing,
                phase: 'LISTING',
                dayNumber: 1,
                totalDays: 1,
            })
        }
    }
    for (const events of byDate.values()) {
        events.sort((a, b) => (a.type === b.type ? 0 : a.type === EVENT_TYPE.BIDDING ? -1 : 1) || a.name.localeCompare(b.name))
    }
    return byDate
}

/**
 * What is wrong with an IPO's open / close / listing dates ('YYYY-MM-DD' strings), or '' when they are fine.
 * The same rules are enforced in the database by admin_update_ipo_schedule.
 */
export function validateSchedule({ startDate, endDate, listingDate }) {
    if (!startDate || !endDate) return 'The open date and the close date are required.'
    if (endDate < startDate) return 'The close date must be on or after the open date.'
    if (listingDate && listingDate < endDate) return 'The listing date must be on or after the close date.'
    return ''
}

/** Short tag shown on a calendar entry. */
export function eventTag(event) {
    switch (event.phase) {
        case 'OPEN_CLOSE': return 'Open & close'
        case 'OPEN': return 'Opens'
        case 'CLOSE': return 'Closes'
        case 'LISTING': return 'Listing'
        default: return ''
    }
}

/** One-line description of an entry for the day details. */
export function describeEvent(event) {
    switch (event.phase) {
        case 'OPEN_CLOSE': return 'Bidding opens and closes today'
        case 'OPEN': return `Bidding opens (day 1 of ${event.totalDays})`
        case 'CLOSE': return `Bidding closes (day ${event.dayNumber} of ${event.totalDays})`
        case 'LISTING': return 'Listing day'
        default: return `Bidding open (day ${event.dayNumber} of ${event.totalDays})`
    }
}
