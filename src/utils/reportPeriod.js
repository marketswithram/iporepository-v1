export const REPORT_PERIOD_KEY = 'ipo.member.reportPeriod'
export const ADMIN_PERIOD_KEY = 'ipo.admin.reportPeriod'
export const REPORT_PAGE_SIZE = 20

export function currentFinancialYear(isoDate) {
  const year = Number(isoDate.slice(0, 4))
  return Number(isoDate.slice(5, 7)) < 4 ? year - 1 : year
}

export function periodLabel(period) {
  if (period === 'ALL') return 'All Time'
  const year = Number(period.slice(2))
  return period.startsWith('FY')
    ? `FY ${year}–${String(year + 1).slice(-2)}`
    : String(year)
}

export function periodBounds(period) {
  if (period === 'ALL') return { from: null, until: null }
  const year = Number(period.slice(2))
  const start = period.startsWith('FY') ? '04-01' : '01-01'
  return { from: `${year}-${start}`, until: `${year + 1}-${start}` }
}

export function readPeriod(userId, key = REPORT_PERIOD_KEY) {
  try {
    const saved = JSON.parse(sessionStorage.getItem(key))
    if (
      saved?.userId === userId &&
      /^(ALL|(FY|CY)\d{4})$/.test(saved?.period)
    ) {
      return saved.period
    }
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return null
}

export function savePeriod(userId, period, key = REPORT_PERIOD_KEY) {
  try {
    if (period) sessionStorage.setItem(key, JSON.stringify({ userId, period }))
    else sessionStorage.removeItem(key)
  } catch {
    // The current page can still use its in-memory selection.
  }
}
