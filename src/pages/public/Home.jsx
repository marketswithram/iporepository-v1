import { Link, useLocation } from 'react-router-dom'
import { useEffect, useState, useMemo } from 'react'
import { getAllPublicIpos } from '../../services/ipoService'
import { useAuth } from '../../context/AuthContext'
import { buildLoginRedirectPath } from '../../utils/authRedirect'
import {
  formatCurrency,
  formatDate,
  getIpoStatusBadgeClass,
  getIpoStatusLabel,
} from '../../utils/formatters'
import HomeNewsSection from '../../components/news/HomeNewsSection'
import HomeCalendarSection from '../../components/calendar/HomeCalendarSection'
import HomeListingPerformanceSection from '../../components/ipo/HomeListingPerformanceSection'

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
  { key: 'open', label: 'Available IPOs' },
  { key: 'upcoming', label: 'Upcoming IPOs' },
  { key: 'closed', label: 'Recently Closed' },
  { key: 'all', label: 'All IPOs' },
]

const SEGMENTS = [
  { key: 'ALL', label: 'All Segments' },
  { key: 'Mainboard', label: 'Mainboard' },
  { key: 'SME', label: 'SME' },
]

export default function Home() {
  const location = useLocation()
  const { isAuthenticated } = useAuth()

  const [ipos, setIpos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [activeTab, setActiveTab] = useState('open') // 'open' | 'upcoming' | 'closed' | 'all'
  const [searchTerm, setSearchTerm] = useState('')
  const [segmentFilter, setSegmentFilter] = useState('ALL') // 'ALL' | 'Mainboard' | 'SME'

  // Fetch all public IPOs on mount
  useEffect(() => {
    let isMounted = true
    setLoading(true)

    getAllPublicIpos()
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
  }, [])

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

  // Categorize IPOs into Open, Upcoming, and Recently Closed
  const categorized = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10)
    const open = []
    const upcoming = []
    const closed = []

    ipos.forEach((item) => {
      const status = (item.status || '').toUpperCase()
      const startDate = item.start_date ? item.start_date.slice(0, 10) : null
      const endDate = item.end_date ? item.end_date.slice(0, 10) : null

      if (status === 'OPEN') {
        open.push(item)
      } else if (
        status === 'UPCOMING' ||
        (startDate &&
          startDate > todayStr &&
          !['CLOSED', 'PROCESSING', 'COMPLETED'].includes(status))
      ) {
        upcoming.push(item)
      } else if (
        ['CLOSED', 'PROCESSING', 'COMPLETED'].includes(status) ||
        (endDate && endDate < todayStr)
      ) {
        closed.push(item)
      } else {
        closed.push(item)
      }
    })

    return {
      open,
      upcoming,
      closed,
      all: ipos,
    }
  }, [ipos])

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

    return list
  }, [categorized, activeTab, segmentFilter, searchTerm])

  const openCount = categorized.open.length
  const upcomingCount = categorized.upcoming.length
  const closedCount = categorized.closed.length
  const totalCount = categorized.all.length
  const counts = {
    open: openCount,
    upcoming: upcomingCount,
    closed: closedCount,
    all: totalCount,
  }

  return (
    <div className="animate-fade-in bg-[#f8fafc]">
      {/* ── 1. Hero ────────────────────────────────────────── */}
      <section
        id="hero"
        className="relative overflow-hidden bg-gradient-to-br from-emerald-700 via-emerald-600 to-emerald-900 text-white pt-20 pb-28 px-4 sm:px-6 lg:px-8 text-center scroll-mt-20"
      >
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-emerald-300/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-4xl mx-auto relative z-10">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/20 text-emerald-100 border border-emerald-400/30 text-xs font-semibold uppercase tracking-wider mb-8 backdrop-blur-sm">
            <span className="w-2 h-2 rounded-full bg-emerald-300 animate-pulse" />
            {!loading
              ? openCount > 0
                ? `${openCount} IPO${openCount > 1 ? 's' : ''} currently open for bidding`
                : 'No open IPOs right now'
              : 'Checking live IPOs…'}
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-white mb-6">
            Group IPO Tracking
            <br />
            Made Simple
          </h1>

          <p className="text-lg sm:text-xl text-emerald-50/90 max-w-2xl mx-auto font-normal leading-relaxed mb-10">
            Track your investment group's IPO participation, manage allotment
            results seamlessly from Excel, and see transparent profit &amp; loss
            — all in one secure platform.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-10">
            <Link
              to="/register"
              className="w-full sm:w-auto px-7 py-3 text-sm font-semibold rounded-lg bg-white text-emerald-800 hover:bg-emerald-50 shadow-md transition"
            >
              Get Started Free
            </Link>
            <button
              type="button"
              onClick={() => scrollTo('ipos')}
              className="w-full sm:w-auto px-7 py-3 text-sm font-semibold rounded-lg text-white border border-emerald-400/50 hover:bg-emerald-700/40 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>View Available IPOs</span>
              <span>↓</span>
            </button>
          </div>

          <p className="text-xs text-emerald-100/70 max-w-xl mx-auto font-light leading-normal">
            This platform tracks participation and internal settlement only. It
            does not submit applications directly to stock exchanges.
          </p>
        </div>
      </section>

      {/* ── 2. Public IPO Directory (Available, Upcoming, Recently Closed) ── */}
      <section
        id="ipos"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-12 relative z-20 pb-20 scroll-mt-20"
      >
        <div className="bg-white rounded-2xl shadow-xl shadow-slate-200/50 border border-slate-100 p-6 sm:p-8">
          {/* Section header */}
          <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-slate-100 pb-6 mb-6 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
                • Market Opportunities
              </span>
              <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                Public IPO Directory
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Explore open IPOs available for participation, upcoming issues,
                and recently closed group investments.
              </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap text-xs font-semibold">
              <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-100">
                • {openCount} Available
              </span>
              <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200">
                • {upcomingCount} Upcoming
              </span>
              <span className="inline-flex items-center px-3 py-1.5 rounded-full bg-purple-50 text-purple-700 border border-purple-100">
                • {closedCount} Recently Closed
              </span>
            </div>
          </div>

          {/* Tabs + segment filter */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6">
            <div className="flex items-center gap-1.5 bg-slate-100/80 p-1.5 rounded-xl text-xs font-semibold text-slate-600 self-start overflow-x-auto max-w-full">
              {TABS.map((tab) => {
                const active = activeTab === tab.key
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={
                      'px-3.5 py-1.5 rounded-lg transition flex items-center gap-1.5 whitespace-nowrap cursor-pointer ' +
                      (active
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'hover:text-slate-900')
                    }
                  >
                    <span>{tab.label}</span>
                    <span
                      className={
                        'rounded-full px-1.5 text-[10px] leading-4 ' +
                        (active
                          ? 'bg-emerald-700/60 text-white'
                          : 'bg-slate-200 text-slate-600')
                      }
                    >
                      {counts[tab.key]}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-slate-500 flex-wrap">
              <span className="text-slate-400">Segment:</span>
              {SEGMENTS.map((seg) => (
                <button
                  key={seg.key}
                  type="button"
                  onClick={() => setSegmentFilter(seg.key)}
                  className={
                    'px-2 py-0.5 rounded cursor-pointer transition ' +
                    (segmentFilter === seg.key
                      ? 'font-semibold text-emerald-600 bg-emerald-50'
                      : 'hover:text-slate-700')
                  }
                >
                  {seg.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search */}
          <div className="mb-8">
            <div className="relative w-full">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <svg
                  className="w-4 h-4"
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
              </div>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by company name, IPO name, or IPO code (e.g. IPO1010)…"
                className="block w-full pl-10 pr-16 py-2.5 text-sm bg-slate-50/70 border border-slate-200 rounded-xl focus:outline-none focus:bg-white focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition placeholder:text-slate-400"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-xs font-semibold text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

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
                  : activeTab === 'open'
                    ? '📋'
                    : '🔍'}
              </div>
              <h3 className="text-lg font-bold text-slate-800 mb-1">
                {activeTab === 'upcoming'
                  ? 'No Upcoming IPOs Scheduled Right Now'
                  : activeTab === 'open'
                    ? 'No Open IPOs at This Exact Moment'
                    : 'No Matching IPOs Found'}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto mb-6">
                {activeTab === 'upcoming'
                  ? 'New issue announcements and exchange draft filings will appear here as soon as dates are confirmed.'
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
                const isOpen = (ipo.status || '').toUpperCase() === 'OPEN'
                const isProcessing =
                  (ipo.status || '').toUpperCase() === 'PROCESSING'
                const isCompleted =
                  (ipo.status || '').toUpperCase() === 'COMPLETED'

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
                          <span className="text-slate-400 font-mono truncate">
                            {ipo.ipo_code}
                          </span>
                        </div>

                        {isOpen ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-100 shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />{' '}
                            Open
                          </span>
                        ) : isProcessing ? (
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
                              getIpoStatusBadgeClass(ipo.status) + ' shrink-0'
                            }
                          >
                            {getIpoStatusLabel(ipo.status)}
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
                            Issue Price
                          </p>
                          <p className="font-bold text-slate-900 mt-0.5">
                            {formatCurrency(ipo.ipo_price)}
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
                    <div className="grid grid-cols-2 gap-2.5">
                      <Link
                        to={`/ipos/${ipo.id}`}
                        className="w-full py-2 px-3 text-xs font-semibold text-center text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition"
                      >
                        View Details
                      </Link>

                      {isOpen ? (
                        <Link
                          to={
                            isAuthenticated
                              ? `/user/apply/${ipo.id}`
                              : buildLoginRedirectPath(`/user/apply/${ipo.id}`)
                          }
                          className="w-full py-2 px-3 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition flex items-center justify-center gap-1 shadow-sm"
                        >
                          <span>
                            {isAuthenticated ? 'Apply Now' : 'Log In to Apply'}
                          </span>
                          <span>→</span>
                        </Link>
                      ) : (
                        <Link
                          to={`/ipos/${ipo.id}`}
                          className="w-full py-2 px-3 text-xs font-semibold text-center text-slate-600 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg transition"
                        >
                          {isCompleted ? 'View Result' : 'View Timetable'}
                        </Link>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </section>

      {/* ── 3. Features ────────────────────────────────────── */}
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

      {/* ── 4. IPO News ────────────────────────────────────── */}
      <HomeNewsSection />

      {/* ── 5. IPO Calendar ────────────────────────────────── */}
      <HomeCalendarSection />

      {/* ── 6. IPO Listing Performance ─────────────────────── */}
      <HomeListingPerformanceSection />
    </div>
  )
}
