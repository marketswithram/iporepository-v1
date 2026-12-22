import { periodLabel, REPORT_PAGE_SIZE } from '../utils/reportPeriod'

const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]
const selectStyle =
  'rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-800 focus:ring-2 focus:ring-emerald-500'

export function ReportControls({ model }) {
  const { report, period, currentFY, selectPeriod, month, selectMonth, view } =
    model
  const years = (prefix, values) => {
    const options = new Set(values ?? [])
    if (prefix === 'FY') options.add(currentFY)
    if (period.startsWith(prefix)) options.add(Number(period.slice(2)))
    return [...options]
      .sort((a, b) => b - a)
      .map((year) => {
        const value = prefix + year
        return (
          <option key={value} value={value}>
            {periodLabel(value)}
          </option>
        )
      })
  }
  const firstMonth = period.startsWith('FY') ? 3 : 0
  return (
    <div className="flex flex-wrap items-center gap-3">
      <select
        aria-label="Reporting period"
        className={selectStyle}
        value={period}
        onChange={(e) => selectPeriod(e.target.value)}
      >
        <optgroup label="Financial year">
          {years('FY', report?.financialYears)}
        </optgroup>
        <optgroup label="Calendar year">
          {years('CY', report?.calendarYears)}
        </optgroup>
        <option value="ALL">All Time</option>
      </select>
      {view !== 'dashboard' && !model.missing && (
        <select
          aria-label="Month"
          className={selectStyle}
          value={month}
          onChange={(e) => selectMonth(e.target.value)}
        >
          <option value="">All months</option>
          {months.map((_, index) => {
            const offset = (index + firstMonth) % 12
            return (
              <option key={offset} value={offset + 1}>
                {months[offset]}
              </option>
            )
          })}
        </select>
      )}
      <span className="text-xs text-slate-500">
        {model.dateLabel ??
          (view === 'history'
            ? 'By application date'
            : 'By listing date, or application date if unavailable')}
      </span>
      {model.loading && (
        <span role="status" className="text-xs text-slate-500">
          Updating…
        </span>
      )}
    </div>
  )
}

export function ReportError({ model }) {
  return (
    <div role="alert" className="alert-error m-6">
      {model.error}{' '}
      <button className="underline" onClick={model.retry}>
        Try again
      </button>
    </div>
  )
}

export function ReportPagination({ model }) {
  const { view, report, page, setPage, loading } = model
  const total =
    model.total ??
    (view === 'profit' ? report.profit.count : report.summary.totalApplications)
  const pages = Math.ceil(total / REPORT_PAGE_SIZE)
  if (!total) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4 text-xs text-slate-600">
      <span>
        Showing {(page - 1) * REPORT_PAGE_SIZE + 1}–
        {Math.min(total, page * REPORT_PAGE_SIZE)} of {total}
      </span>
      {pages > 1 && (
        <div className="flex items-center gap-3">
          <button
            className="btn btn-sm btn-secondary"
            disabled={loading || page === 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>
          Page {page} of {pages}
          <button
            className="btn btn-sm btn-secondary"
            disabled={loading || page >= pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}
