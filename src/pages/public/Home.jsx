import { Link, useLocation } from 'react-router-dom'
import { useEffect, useState, useMemo } from 'react'
import { getHomeIpos } from '../../services/ipoService'
import { addDaysIso, todayIso } from '../../utils/ipoCalendar'
import { useAuth } from '../../context/AuthContext'
import {
  formatCurrency,
  formatDate,
  getIpoStatusBadgeClass,
  getIpoStatusLabel,
} from '../../utils/formatters'
import HomeNewsSection from '../../components/news/HomeNewsSection'
import HomeCalendarSection from '../../components/calendar/HomeCalendarSection'
import HomeListingPerformanceSection from '../../components/ipo/HomeListingPerformanceSection'
import { allotmentAction, ipoPhase, nowIst } from '../../utils/ipoPhase'
import {
  formatExchanges,
  formatPriceBand,
  sortByGmpPercentDesc,
} from '../../utils/ipoDisplay'

const FEATURES = [
  {
    title: 'Track IPO Participation',
    desc: "Record your group's participation seamlessly — as Investors or Account Holders.",
  },
  {
    title: 'Result Management',
    desc: 'Admin imports broker results from Excel. System parses, validates, and updates records atomically.',
  },
  {
    title: 'Profit & Loss Analytics',
    desc: 'Each member sees their individual profit/loss and allotment. Admin gets comprehensive group-level summaries.',
  },
  {
    title: 'Secure & Private',
    desc: 'Row-level database security ensures complete financial privacy. No member sees another’s settlement numbers.',
  },
]

const TABS = [
  {
    key: 'open',
    label: 'Available IPOs',
    tint: 'bg-emerald-50 text-emerald-700',
    icon: 'M3 17l6-6 4 4 8-9m-7 0h7v7',
  },
  {
    key: 'allotment',
    label: 'Allotment & Listing',
    tint: 'bg-amber-50 text-amber-700',
    icon: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM8.5 14l2.5 2.5 4.5-5',
  },
  {
    key: 'upcoming',
    label: 'Upcoming IPOs',
    tint: 'bg-blue-50 text-blue-700',
    icon: 'M7 3v4m10-4v4M4 10h16M4 5h16v16H4zM9 15h6m-3-3v6',
  },
  {
    key: 'closed',
    label: 'Recently Closed',
    tint: 'bg-violet-50 text-violet-700',
    icon: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6',
  },
]

const SEGMENTS = [
  { key: 'ALL', label: 'All Segments' },
  { key: 'Mainboard', label: 'Mainboard' },
  { key: 'SME', label: 'SME' },
]

function CheckAllotment({ action }) {
  if (action.url) {
    return (
      <a
        href={action.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center justify-center gap-1 rounded-lg bg-emerald-600 px-2 py-2 text-center text-xs font-semibold text-white shadow-sm transition hover:bg-emerald-700"
      >
        Check Allotment <span aria-hidden="true">↗</span>
      </a>
    )
  }
  return (
    <>
      <button
        type="button"
        disabled
        className="rounded-lg bg-slate-100 px-2 py-2 text-xs font-semibold text-slate-500 cursor-not-allowed"
      >
        Check Allotment
      </button>
      <p className="col-span-2 text-right text-xs text-slate-500">
        {action.opensOn
          ? `Check from 8:00 PM IST on ${formatDate(action.opensOn)}`
          : action.message}
      </p>
    </>
  )
}

export default function Home() {
  const location = useLocation()
  const { isAuthenticated, isAdmin } = useAuth()

  const [ipos, setIpos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('open')
  // Refresh at minute boundaries and when returning to a background tab.
  const [now, setNow] = useState(() => nowIst())
  useEffect(() => {
    let timer
    function updateClock() {
      clearTimeout(timer)
      const next = nowIst()
      setNow((prev) =>
        prev.date === next.date && prev.time === next.time ? prev : next,
      )
      timer = setTimeout(updateClock, 60000 - (Date.now() % 60000))
    }
    updateClock()
    document.addEventListener('visibilitychange', updateClock)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', updateClock)
    }
  }, [])
  const [searchTerm, setSearchTerm] = useState('')
  const [segmentFilter, setSegmentFilter] = useState('Mainboard') // 'ALL' | 'Mainboard' | 'SME'

  // Refresh the rolling window when the date changes in India.
  useEffect(() => {
    let isMounted = true
    setLoading(true)

    getHomeIpos()
      .then((data) => {
        if (!isMounted) return
        setIpos(data || [])
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Failed to fetch public IPOs:', err)
        setError('Failed to load IPO data. Please refresh or try again later.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

    return () => {
      isMounted = false
    }
  }, [now.date])

  // Smooth scroll handler when hash changes or on route arrival
  useEffect(() => {
    if (location.hash) {
      const id = location.hash.replace('#', '')
      const timer = setTimeout(() => {
        const el = document.getElementById(id)
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      }, 120)
      return () => clearTimeout(timer)
    }
  }, [location.hash])

  const scrollTo = (id) => {
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      window.history.pushState(null, '', `#${id}`)
    }
  }

  // Categorize IPOs into Open, Allotment & Listing, Upcoming, and Recently Closed
  const categorized = useMemo(() => {
    const open = []
    const allotment = []
    const upcoming = []
    const closed = []
    const oldest = addDaysIso(now.date, -29)

    ipos.forEach((item) => {
      const phase = ipoPhase(item, now)
      if (phase === 'OPEN') open.push(item)
      else if (phase === 'ALLOTMENT') allotment.push(item)
      else if (phase === 'UPCOMING') upcoming.push(item)
      else {
        const listed = item.details?.listing_date
        const completed =
          item.completed_at && todayIso(new Date(item.completed_at))
        const closedOn =
          item.closed_on ||
          (listed && addDaysIso(listed, 1)) ||
          completed ||
          item.end_date
        if (closedOn >= oldest) closed.push(item)
      }
    })

    return {
      open,
      allotment,
      upcoming,
      closed,
    }
  }, [ipos, now])

  // Filter based on active tab, search term, and segment
  const displayedIpos = useMemo(() => {
    let list = categorized[activeTab] || []

    if (segmentFilter !== 'ALL') {
      list = list.filter((item) => {
        const seg = (
          item.details?.market_segment ||
          item.details?.ipo_type ||
          ''
        ).toLowerCase()
        return seg.includes(segmentFilter.toLowerCase())
      })
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim()
      list = list.filter(
        (item) =>
          (item.ipo_name && item.ipo_name.toLowerCase().includes(q)) ||
          (item.ipo_code && item.ipo_code.toLowerCase().includes(q)) ||
          (item.details?.company_name &&
            item.details.company_name.toLowerCase().includes(q)),
      )
    }

    if (activeTab === 'open') {
      return sortByGmpPercentDesc(list)
    }

    return list
  }, [categorized, activeTab, segmentFilter, searchTerm])

  const openCount = categorized.open.length

  return (
    <div className="animate-fade-in bg-[#f8fafc]">
      {/* ── 1. Hero ────────────────────────────────────────── */}
      <section
        id="hero"
        className="relative overflow-hidden bg-gradient-to-br from-emerald-700 via-emerald-600 to-emerald-900 text-white pt-20 pb-28 px-4 sm:px-6 lg:px-8 text-center scroll-mt-20"
      >
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-emerald-300/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-5xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-100 border border-emerald-400/30 text-xs font-semibold uppercase tracking-wider mb-8 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            {!loading
              ? openCount > 0
                ? `${openCount} IPO${openCount > 1 ? 's' : ''} currently open for bidding`
                : 'No open IPOs right now'
              : 'Checking live IPOs…'}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight leading-[1.15] text-white mb-6">
            {isAuthenticated ? (
              <>
                Group IPO Tracking
                <br />
                Made Simple
              </>
            ) : (
              <>
                <span className="md:whitespace-nowrap">
                  Trace Every IPO. Every Investment.
                </span>
                <br />
                <span className="text-emerald-200">One Clear View.</span>
              </>
            )}
          </h1>

          <p className="text-base sm:text-lg text-emerald-50/90 max-w-2xl mx-auto font-normal leading-relaxed mb-9">
            {isAuthenticated
              ? "Track your investment group's IPO participation, manage allotment results seamlessly from Excel, and see transparent profit & loss — all in one secure platform."
              : 'Discover upcoming IPOs, follow subscription updates, analyse listing performance and manage your IPO portfolio — all in one place.'}
          </p>

          <div
            className={`flex flex-col sm:flex-row items-center justify-center gap-4 ${isAuthenticated ? 'mb-9' : 'mb-6'}`}
          >
            <Link
              to={
                isAuthenticated
                  ? isAdmin
                    ? '/admin/dashboard'
                    : '/user/dashboard'
                  : '/register'
              }
              className="w-full sm:w-auto px-7 py-3 text-sm font-semibold rounded-lg bg-white text-emerald-800 hover:bg-emerald-50 shadow-md transition inline-flex items-center justify-center gap-1.5"
            >
              <span>
                {isAuthenticated ? 'Go to Dashboard' : 'Get Started Free'}
              </span>
              {!isAuthenticated && <span aria-hidden="true">→</span>}
            </Link>
            <button
              type="button"
              onClick={() => scrollTo('ipos')}
              className="w-full sm:w-auto px-7 py-3 text-sm font-semibold rounded-lg text-white bg-white/10 border border-white/60 hover:bg-white/20 hover:border-white shadow-sm backdrop-blur-sm transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>View Available IPOs</span>
              <span>↓</span>
            </button>
          </div>

          {!isAuthenticated && (
            <ul
              aria-label="Platform highlights"
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 mb-7 text-xs sm:text-sm font-medium text-emerald-50/90"
            >
              {[
                'IPO Research & Insights',
                'Mainboard & SME Tracking',
                '100% Free',
              ].map((label) => (
                <li key={label} className="inline-flex items-center gap-1.5">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className="h-4 w-4 text-emerald-300 shrink-0"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0l-3.75-3.77a1 1 0 1 1 1.418-1.41L8.75 11.88l6.54-6.584a1 1 0 0 1 1.414-.006Z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <span>{label}</span>
                </li>
              ))}
            </ul>
          )}

          <p className="text-xs text-emerald-100/70 max-w-2xl mx-auto font-light leading-normal">
            This platform tracks participation and internal settlement only. It
            does not submit applications directly to stock exchanges.
          </p>
        </div>
      </section>

      {/* IPO directory */}
      <section
        id="ipos"
        aria-labelledby="directory-heading"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20 pb-20 scroll-mt-20"
      >
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-4 sm:p-6 lg:p-8">
          <header className="mb-5 sm:mb-6">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="directory-heading"
                className="text-xl sm:text-3xl font-extrabold tracking-tight text-slate-900"
              >
                IPO Directory
              </h2>
              <Link
                to="/calendar"
                aria-label="View IPO calendar"
                className="inline-flex shrink-0 items-center gap-2 rounded-lg px-2 py-2 text-xs sm:text-sm font-semibold text-emerald-700 transition hover:bg-emerald-50 focus-visible:outline-emerald-600"
              >
                <svg
                  className="size-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="5" width="18" height="16" rx="3" />
                  <path d="M8 3v4m8-4v4M3 10h18M8 15h.01M12 15h.01M16 15h.01" />
                </svg>
                <span>
                  <span className="hidden sm:inline">IPO </span>Calendar
                </span>
              </Link>
            </div>
            <p className="mt-1 text-sm leading-6 text-slate-500">
              Check bidding dates, track allotments and explore upcoming and
              recently closed IPOs.
            </p>
          </header>

          <div
            role="group"
            aria-label="IPO status"
            className="grid auto-rows-fr grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3"
          >
            {TABS.map(({ key, label, icon, tint }) => {
              const active = activeTab === key
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTab(key)}
                  className={`grid grid-cols-[auto_1fr] items-center gap-x-2 gap-y-1 rounded-xl border p-3 text-left transition-colors sm:grid-cols-[auto_1fr_auto] sm:gap-x-3 sm:p-4 lg:gap-x-2 lg:p-3 xl:gap-x-3 xl:p-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
                    active
                      ? 'bg-emerald-700 border-emerald-700 text-white shadow-sm'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-emerald-400 hover:bg-emerald-50/50'
                  }`}
                >
                  <span
                    className={`grid size-8 place-items-center rounded-lg sm:size-9 ${active ? 'bg-white/15 text-white' : tint}`}
                  >
                    <svg
                      className="size-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d={icon} />
                    </svg>
                  </span>
                  <span className="col-span-2 row-start-2 self-start text-xs font-semibold leading-5 sm:col-span-1 sm:row-start-auto sm:self-center sm:text-sm">
                    {label}
                  </span>
                  <span className="col-start-2 row-start-1 justify-self-end text-2xl font-bold tracking-tight tabular-nums sm:col-start-3">
                    {loading || error ? '—' : categorized[key].length}
                  </span>
                </button>
              )
            })}
          </div>

          <div className="my-5 flex flex-col gap-3 sm:my-6 md:flex-row md:items-center md:gap-5">
            <div className="relative flex-1">
              <svg
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
              <input
                type="text"
                aria-label="Search by company, IPO name or code"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name or code"
                className="block w-full h-11 pl-10 pr-14 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition placeholder:text-slate-500"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 px-3 text-xs font-semibold text-slate-600 hover:text-slate-900"
                >
                  Clear
                </button>
              )}
            </div>
            <div
              role="group"
              aria-label="Market segment"
              className="flex shrink-0 rounded-xl bg-slate-100 p-1 text-xs font-semibold"
            >
              {SEGMENTS.map(({ key, label }) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={segmentFilter === key}
                  onClick={() => setSegmentFilter(key)}
                  className={`flex-auto rounded-lg px-2 py-2.5 sm:px-4 transition-colors focus-visible:outline-emerald-600 ${
                    segmentFilter === key
                      ? 'bg-white text-emerald-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {activeTab === 'closed' && (
            <p className="mb-4 text-sm text-slate-500">
              IPOs closed in the last 30 days
            </p>
          )}

          {/* Loading */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-20 bg-slate-50/60 rounded-2xl border border-slate-100">
              <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mb-3" />
              <p className="text-sm text-slate-500">
                Fetching public IPO records…
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="flex items-start gap-3 p-4 mb-6 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
              <span>⚠</span>
              <p>{error}</p>
            </div>
          )}

          {/* Empty state */}
          {!loading && !error && displayedIpos.length === 0 && (
            <div className="text-center py-16 bg-slate-50/60 rounded-2xl border border-dashed border-slate-300 px-6">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
                {activeTab === 'upcoming'
                  ? '📅'
                  : activeTab === 'allotment'
                    ? '⏳'
                    : activeTab === 'open'
                      ? '📋'
                      : '🔍'}
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">
                {activeTab === 'upcoming'
                  ? 'No Upcoming IPOs Scheduled Right Now'
                  : activeTab === 'allotment'
                    ? 'No IPOs Awaiting Allotment or Listing'
                    : activeTab === 'open'
                      ? 'No Open IPOs at This Exact Moment'
                      : 'No Matching IPOs Found'}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                {activeTab === 'upcoming'
                  ? 'New issue announcements and exchange draft filings will appear here as soon as dates are confirmed.'
                  : activeTab === 'allotment'
                    ? 'IPOs move here once bidding closes at 5:00 PM IST on the last day, and stay until their listing day.'
                    : activeTab === 'open'
                      ? 'Check back soon for new IPO openings, or browse our recently closed issues to review historical performance.'
                      : 'Try adjusting your search keywords or switching market segment filters.'}
              </p>
              {activeTab !== 'open' && openCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('open')
                    setSearchTerm('')
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition cursor-pointer"
                >
                  View {openCount} Currently Open IPO{openCount > 1 ? 's' : ''}{' '}
                  →
                </button>
              )}
            </div>
          )}

          {/* IPO cards */}
          {!loading && !error && displayedIpos.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedIpos.map((ipo) => {
                const details = ipo.details || {}
                const gmp = details.gmp_data || {}
                const status = (ipo.status || '').toUpperCase()
                const phase = ipoPhase(ipo, now)
                const isOpen = phase === 'OPEN'
                const isUpcoming = phase === 'UPCOMING'
                const isProcessing = status === 'PROCESSING'
                const isCompleted = status === 'COMPLETED'
                // bidding is over but the group still takes applications until the admin closes the IPO
                const isBiddingClosed = phase === 'ALLOTMENT' && !isProcessing
                const allotment =
                  isAuthenticated && allotmentAction(ipo, activeTab, now)
                const canApply =
                  status === 'OPEN' && (isOpen || phase === 'ALLOTMENT')
                // an IPO whose listing day has passed reads Closed even before the admin completes it
                const badgeStatus = isUpcoming
                  ? 'UPCOMING'
                  : phase === 'CLOSED'
                    ? 'CLOSED'
                    : ipo.status

                return (
                  <div
                    key={ipo.id}
                    className="border border-slate-200/80 rounded-2xl p-5 hover:border-emerald-300 hover:shadow-lg transition bg-white flex flex-col justify-between"
                  >
                    <div>
                      {/* Header badges */}
                      <div className="flex items-center justify-between gap-2 mb-3 text-xs font-semibold">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-slate-700 bg-slate-100 px-2 py-0.5 rounded">
                            {details.ipo_type ||
                              details.market_segment ||
                              'Mainboard'}
                          </span>
                          {(formatExchanges(details) ||
                            details.company_details?.industry) && (
                            <span className="text-slate-500 bg-slate-50 border border-slate-200/70 px-2 py-0.5 rounded truncate">
                              {formatExchanges(details) ||
                                details.company_details?.industry}
                            </span>
                          )}
                        </div>

                        {isOpen ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />{' '}
                            Open
                          </span>
                        ) : isBiddingClosed ? (
                          <span className="text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100 shrink-0">
                            Bidding Closed
                          </span>
                        ) : isProcessing && phase === 'ALLOTMENT' ? (
                          <span className="text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100 shrink-0">
                            Allotment Ongoing
                          </span>
                        ) : isCompleted ? (
                          <span className="text-purple-700 bg-purple-50 px-2.5 py-0.5 rounded-full border border-purple-100 shrink-0">
                            Closed
                          </span>
                        ) : (
                          <span
                            className={
                              getIpoStatusBadgeClass(badgeStatus) + ' shrink-0'
                            }
                          >
                            {getIpoStatusLabel(badgeStatus)}
                          </span>
                        )}
                      </div>

                      {/* Title & company */}
                      <Link
                        to={`/ipos/${ipo.id}`}
                        className="block text-base font-bold text-slate-900 leading-snug hover:text-emerald-600 transition-colors line-clamp-2"
                        title={ipo.ipo_name}
                      >
                        {ipo.ipo_name}
                      </Link>
                      <p
                        className="text-xs text-slate-500 mb-4 mt-0.5 line-clamp-1"
                        title={details.company_name || ipo.ipo_name}
                      >
                        {details.company_name || ipo.ipo_name}
                      </p>

                      {/* GMP callout */}
                      {gmp.premium !== undefined && gmp.premium !== null && (
                        <div className="bg-emerald-50/60 border border-emerald-100/80 rounded-xl p-3 mb-5 flex items-center justify-between text-xs">
                          <div>
                            <span className="text-slate-500 font-medium">
                              GMP
                            </span>
                            <span className="font-bold text-emerald-700 ml-1">
                              +₹{gmp.premium}
                              {gmp.premium_percentage
                                ? ` (+${gmp.premium_percentage}%)`
                                : ''}
                            </span>
                          </div>
                          {gmp.estimated_listing_price && (
                            <div className="text-right">
                              <span className="text-slate-400">Est:</span>
                              <span className="font-bold text-slate-800 ml-1">
                                ₹{gmp.estimated_listing_price}
                              </span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Financial metrics */}
                      <div className="grid grid-cols-2 gap-y-3.5 gap-x-2 text-xs border-b border-slate-100 pb-4 mb-4">
                        <div>
                          <p className="text-slate-400 text-[11px]">
                            Issue Price Band
                          </p>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {formatPriceBand(details, ipo.ipo_price)}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-[11px]">Lot Size</p>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {details.lot_size
                              ? `${details.lot_size} Shares`
                              : '—'}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-[11px]">
                            Min Investment
                          </p>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {formatCurrency(
                              details.min_investment || ipo.ipo_price,
                            )}
                          </p>
                        </div>
                        <div>
                          <p className="text-slate-400 text-[11px]">
                            Issue Size
                          </p>
                          <p className="font-bold text-slate-900 mt-0.5 truncate">
                            {details.issue_size || '—'}
                          </p>
                        </div>
                      </div>

                      {/* Dates */}
                      <div className="space-y-1.5 text-xs text-slate-600 mb-6">
                        <div className="flex justify-between gap-2">
                          <span className="text-slate-400">
                            Bidding Period:
                          </span>
                          <span className="font-semibold text-slate-800 text-right">
                            {formatDate(ipo.start_date)} —{' '}
                            {formatDate(ipo.end_date)}
                          </span>
                        </div>
                        {details.listing_date && (
                          <div className="flex justify-between gap-2">
                            <span className="text-slate-400">
                              Listing Date:
                            </span>
                            <span className="font-semibold text-slate-800">
                              {formatDate(details.listing_date)}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Actions */}
                    <div
                      className={
                        isAuthenticated ? 'grid grid-cols-2 gap-2.5' : 'w-full'
                      }
                    >
                      <Link
                        to={`/ipos/${ipo.id}`}
                        className={
                          isAuthenticated
                            ? 'w-full py-2 px-3 text-xs font-semibold text-center text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition'
                            : 'flex min-h-11 w-full items-center justify-center rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus-visible:outline-emerald-700'
                        }
                      >
                        View Details
                      </Link>

                      {isAuthenticated &&
                        (allotment ? (
                          <CheckAllotment action={allotment} />
                        ) : canApply ? (
                          <Link
                            to={`/user/apply/${ipo.id}`}
                            className="w-full py-2 px-3 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition flex items-center justify-center gap-1 shadow-sm"
                          >
                            <span>Apply Now</span>
                            <span>→</span>
                          </Link>
                        ) : (
                          <Link
                            to={`/ipos/${ipo.id}`}
                            className="w-full py-2 px-3 text-xs font-semibold text-center text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition"
                          >
                            {isCompleted
                              ? 'View Result'
                              : isUpcoming
                                ? `Opens ${formatDate(ipo.start_date)}`
                                : 'View Timetable'}
                          </Link>
                        ))}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
          {activeTab === 'closed' && (
            <div className="mt-6 text-center">
              <Link
                to="/completed-ipos"
                className="text-sm font-semibold text-emerald-700 hover:underline"
              >
                View All Completed IPOs →
              </Link>
            </div>
          )}

          {/* GMP Disclaimer */}
          <div
            role="note"
            className="mt-8 flex flex-col sm:flex-row sm:items-start gap-3 rounded-xl border border-amber-200/80 bg-amber-50/70 px-4 py-3.5 text-xs leading-relaxed text-slate-700"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-600"
            >
              <path d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
            </svg>
            <div className="space-y-1.5">
              <p>
                <strong className="font-semibold text-slate-900">
                  GMP Disclaimer:
                </strong>{' '}
                Grey Market Premium (GMP) figures are unofficial, unverified,
                and for informational purposes only. Do not make investment
                decisions solely based on GMP.
              </p>
              <p>
                IPO Tracer only shares IPO details for tracking and reference—we
                are not registered with SEBI and do not offer investment advice.
              </p>
              <p>
                Read the SEBI Advisory on Grey Market Premium (dated 16 December
                2026) and Press Release No. 75/2026 (dated 23 November 2026){' '}
                <a
                  href="https://www.sebi.gov.in/legal/advisory-guidance/dec-2026/advisory-on-publication-and-dissemination-of-information-relating-to-grey-market-premium_106308.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-amber-900 underline decoration-amber-400 underline-offset-2 hover:text-amber-950"
                >
                  SEBI Advisory on Grey Market Premium
                </a>
                .
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 3. Features ────────────────────────────────────── */}
      {isAuthenticated && (
        <section
          id="features"
          className="py-20 bg-slate-50/60 border-t border-slate-100 scroll-mt-20"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-3xl mx-auto mb-16">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                Everything Your Investment Group Needs
              </h2>
              <p className="text-sm sm:text-base text-slate-500 mt-3">
                A comprehensive platform engineered for tracking IPO
                participation, importing broker spreadsheets, and transparent
                profit distribution.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {FEATURES.map((f) => (
                <div
                  key={f.title}
                  className="bg-white p-6 rounded-2xl border border-slate-200/70 shadow-sm hover:shadow transition"
                >
                  <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-5">
                    <div className="w-3 h-3 rounded-full bg-emerald-500" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mb-2">
                    {f.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {f.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── 4. IPO News ────────────────────────────────────── */}
      <HomeNewsSection />

      {/* ── 5. IPO Calendar ────────────────────────────────── */}
      <HomeCalendarSection />

      {/* ── 6. IPO Listing Performance ─────────────────────── */}
      <HomeListingPerformanceSection />
    </div>
  )
}
