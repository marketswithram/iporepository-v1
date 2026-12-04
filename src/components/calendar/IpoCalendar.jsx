import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { getIpoCalendar } from '../../services/ipoService'
import {
  getIpoStatusBadgeClass,
  getIpoStatusLabel,
} from '../../utils/formatters'
import {
  EVENT_TYPE,
  WEEKDAYS_MON_FIRST,
  describeEvent,
  eventTag,
  expandIpoEvents,
  formatLongDate,
  getMonthGrid,
  monthLabel,
  monthOf,
  shiftMonth,
  todayIso,
} from '../../utils/ipoCalendar'

const NO_ROWS = []

// Two colours tell the two kinds of day apart: blue = bidding (open to close), amber = listing day.
const STYLE_BLUE = {
  [EVENT_TYPE.BIDDING]: {
    pill: 'bg-blue-100 text-blue-800 border-l-4 border-blue-500',
    dot: 'bg-blue-500',
    label: 'Bidding open',
  },
  [EVENT_TYPE.LISTING]: {
    pill: 'bg-amber-100 text-amber-800 border-l-4 border-amber-500',
    dot: 'bg-amber-500',
    label: 'Listing day',
  },
}

// The Home page (compact) uses the emerald theme.
const STYLE_EMERALD = {
  [EVENT_TYPE.BIDDING]: {
    pill: 'bg-emerald-50 text-emerald-800 border border-emerald-100',
    dot: 'bg-emerald-500',
    label: 'Bidding open',
  },
  [EVENT_TYPE.LISTING]: {
    pill: 'bg-amber-100 text-amber-900 border border-amber-200',
    dot: 'bg-amber-500',
    label: 'Listing day',
  },
}

const ACCENT = {
  blue: {
    today: 'bg-blue-600 text-white',
    selected: 'ring-2 ring-inset ring-blue-500 bg-blue-50/60',
    hover: 'hover:bg-blue-50/50',
    focus: 'focus-visible:ring-blue-500',
    link: 'hover:text-blue-700 hover:underline',
    spinner: 'text-blue-600',
  },
  emerald: {
    today: 'bg-emerald-600 text-white shadow-sm',
    selected: 'ring-2 ring-inset ring-emerald-500 bg-emerald-50/60',
    hover: 'hover:bg-emerald-50/50',
    focus: 'focus-visible:ring-emerald-500',
    link: 'hover:text-emerald-700 hover:underline',
    spinner: 'text-emerald-600',
  },
}

function Legend({ STYLE }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-gray-600">
      <span className="inline-flex items-center gap-1.5">
        <span className={`w-3 h-3 rounded-sm ${STYLE.BIDDING.dot}`} />
        Bidding - shown on every day from open to close
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className={`w-3 h-3 rounded-sm ${STYLE.LISTING.dot}`} />
        Listing day
      </span>
    </div>
  )
}

function DayDetails({ iso, events, STYLE, accent }) {
  if (!iso) {
    return (
      <p className="text-sm text-gray-500">
        Select a day to see which IPOs are open or listing.
      </p>
    )
  }
  return (
    <div>
      <h3 className="font-semibold text-gray-900 text-sm">
        {formatLongDate(iso)}
      </h3>
      {events.length === 0 ? (
        <p className="text-sm text-gray-500 mt-2">
          No IPO is open or listing on this day.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {events.map((ev) => (
            <li
              key={ev.key}
              className="flex items-start gap-3 rounded-lg border border-gray-200 bg-white p-3"
            >
              <span
                className={`mt-1.5 w-2.5 h-2.5 rounded-full flex-shrink-0 ${STYLE[ev.type].dot}`}
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <Link
                    to={`/ipos/${ev.ipoId}`}
                    className={`font-semibold text-gray-900 ${accent.link}`}
                  >
                    {ev.name}
                  </Link>
                  {ev.code && (
                    <span className="text-[11px] font-mono bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">
                      {ev.code}
                    </span>
                  )}
                  {ev.segment && (
                    <span className="text-[11px] text-gray-500">
                      {ev.segment}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-600 mt-0.5">
                  {describeEvent(ev)}
                </p>
              </div>
              <span className={getIpoStatusBadgeClass(ev.status)}>
                {getIpoStatusLabel(ev.status)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * Month calendar of IPO dates. Fetches the visible weeks from get_public_ipo_calendar.
 *  - an IPO appears on every day from its open date to its close date (blue)
 *  - and again on its listing date (amber)
 * `compact` is the smaller version used on the Home page.
 */
export default function IpoCalendar({ compact = false }) {
  const STYLE = compact ? STYLE_EMERALD : STYLE_BLUE
  const accent = compact ? ACCENT.emerald : ACCENT.blue
  const today = todayIso()
  const [view, setView] = useState(() => monthOf(today))
  const [selected, setSelected] = useState(today)
  // The last answer, tagged with the weeks it belongs to. While another month is shown, we are loading.
  const [result, setResult] = useState({ key: null, rows: [], error: '' })

  const grid = useMemo(() => getMonthGrid(view.year, view.month), [view])
  const rangeKey = `${grid.from}|${grid.to}`

  useEffect(() => {
    let isMounted = true
    getIpoCalendar({ from: grid.from, to: grid.to })
      .then((data) => {
        if (isMounted) setResult({ key: rangeKey, rows: data, error: '' })
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Failed to load the IPO calendar:', err)
        setResult({
          key: rangeKey,
          rows: [],
          error: err?.message || 'Failed to load the IPO calendar.',
        })
      })
    return () => {
      isMounted = false
    }
  }, [grid, rangeKey])

  const loading = result.key !== rangeKey
  // while the next month loads, show nothing from the previous one
  const rows = loading ? NO_ROWS : result.rows
  const error = loading ? '' : result.error

  const eventsByDate = useMemo(() => expandIpoEvents(rows, grid), [rows, grid])

  const goToMonth = (delta) => {
    const next = shiftMonth(view.year, view.month, delta)
    setView(next)
    // keep a day selected: today when it is visible, otherwise the 1st of the month
    const todayView = monthOf(today)
    setSelected(
      next.year === todayView.year && next.month === todayView.month
        ? today
        : `${next.year}-${String(next.month + 1).padStart(2, '0')}-01`,
    )
  }

  const goToToday = () => {
    setView(monthOf(today))
    setSelected(today)
  }

  const monthHasEvents = grid.weeks
    .flat()
    .some((c) => c.inMonth && eventsByDate.has(c.iso))
  const maxPills = compact ? 2 : 3
  const cellHeight = compact
    ? 'min-h-[64px] sm:min-h-[84px]'
    : 'min-h-[64px] sm:min-h-[112px]'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => goToMonth(-1)}
            aria-label="Previous month"
            className="btn btn-secondary btn-sm"
          >
            ←
          </button>
          <h3
            className="text-lg font-bold text-gray-900 min-w-[10rem] text-center"
            aria-live="polite"
          >
            {monthLabel(view.year, view.month)}
          </h3>
          <button
            type="button"
            onClick={() => goToMonth(1)}
            aria-label="Next month"
            className="btn btn-secondary btn-sm"
          >
            →
          </button>
          <button
            type="button"
            onClick={goToToday}
            className="btn btn-secondary btn-sm ml-1"
          >
            Today
          </button>
        </div>
        {loading && (
          <span className={`spinner ${accent.spinner}`} aria-label="Loading" />
        )}
      </div>

      <Legend STYLE={STYLE} />

      {error && (
        <div className="alert-error">
          <span>⚠</span>
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden shadow-sm">
        <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200">
          {WEEKDAYS_MON_FIRST.map((d) => (
            <div
              key={d}
              className="py-2 text-center text-[11px] font-semibold uppercase tracking-wide text-gray-500"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7">
          {grid.weeks.flat().map((cell, index) => {
            const events = eventsByDate.get(cell.iso) ?? []
            const isToday = cell.iso === today
            const isSelected = cell.iso === selected
            const shown = events.slice(0, maxPills)
            const extra = events.length - shown.length
            return (
              <button
                key={cell.iso}
                type="button"
                onClick={() => setSelected(cell.iso)}
                aria-pressed={isSelected}
                aria-label={`${formatLongDate(cell.iso)}${events.length ? `, ${events.length} IPO ${events.length === 1 ? 'entry' : 'entries'}` : ''}`}
                className={[
                  cellHeight,
                  `p-1 sm:p-1.5 text-left flex flex-col gap-1 border-gray-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset ${accent.focus}`,
                  index % 7 !== 6 ? 'border-r' : '',
                  index < grid.weeks.length * 7 - 7 ? 'border-b' : '',
                  cell.inMonth
                    ? `bg-white ${accent.hover}`
                    : 'bg-gray-50 text-gray-400 hover:bg-gray-100',
                  isSelected ? accent.selected : '',
                ].join(' ')}
              >
                <span
                  className={`text-xs font-semibold inline-flex items-center justify-center w-6 h-6 rounded-full ${
                    isToday
                      ? accent.today
                      : cell.inMonth
                        ? 'text-gray-700'
                        : 'text-gray-400'
                  }`}
                >
                  {cell.day}
                </span>

                {/* phones: coloured dots only */}
                {events.length > 0 && (
                  <span className="flex flex-wrap gap-1 sm:hidden">
                    {events.slice(0, 4).map((ev) => (
                      <span
                        key={ev.key}
                        className={`w-2 h-2 rounded-full ${STYLE[ev.type].dot}`}
                      />
                    ))}
                  </span>
                )}

                {/* tablets and desktops: one pill per IPO */}
                <span className="hidden sm:flex flex-col gap-1 min-w-0">
                  {shown.map((ev) => (
                    <span
                      key={ev.key}
                      title={`${ev.name} - ${describeEvent(ev)}`}
                      className={`truncate rounded px-1.5 py-0.5 text-[11px] leading-tight font-medium ${STYLE[ev.type].pill}`}
                    >
                      {eventTag(ev) && (
                        <span className="font-bold uppercase text-[9px] mr-1 opacity-80">
                          {eventTag(ev)}
                        </span>
                      )}
                      {ev.name}
                    </span>
                  ))}
                  {extra > 0 && (
                    <span className="text-[11px] font-medium text-gray-500 px-1">
                      +{extra} more
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {!loading && !error && !monthHasEvents && (
        <p className="text-sm text-gray-500 text-center">
          No IPOs are scheduled in {monthLabel(view.year, view.month)}.
        </p>
      )}

      <div className="rounded-xl border border-gray-200 bg-gray-50 p-4">
        <DayDetails
          iso={selected}
          events={selected ? (eventsByDate.get(selected) ?? []) : []}
          STYLE={STYLE}
          accent={accent}
        />
      </div>
    </div>
  )
}
