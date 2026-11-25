import { Link, useLocation } from 'react-router-dom'
import { useEffect, useState, useMemo } from 'react'
import { getAllPublicIpos } from '../../services/ipoService'
import { useAuth } from '../../context/AuthContext'
<<<<<<< HEAD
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
=======
import { formatCurrency, formatDate, getIpoStatusBadgeClass, getIpoStatusLabel } from '../../utils/formatters'

const FEATURES = [
  { icon: '📋', title: 'Track IPO Participation', desc: "Record your group's participation seamlessly — as Investors or Account Holders." },
  { icon: '📊', title: 'Result Management', desc: 'Admin imports broker results from Excel. System parses, validates, and updates records atomically.' },
  { icon: '💰', title: 'Profit & Loss Analytics', desc: 'Each member sees their individual profit/loss and allotment. Admin gets comprehensive group-level summaries.' },
  { icon: '🔒', title: 'Secure & Private', desc: 'Row-level database security ensures complete financial privacy. No member sees another’s settlement numbers.' },
]

const WORKFLOW_STEPS = [
  { step: '01', title: 'Admin Creates IPO', desc: 'Admin opens a new IPO record with issue price, lot size, bidding start and end dates.' },
  { step: '02', title: 'Members Apply', desc: 'Group members log in and submit applications as Investors (with application numbers) or Account Holders.' },
  { step: '03', title: 'Admin Manages Participants', desc: 'Admin views all registered participants, monitors participation, and exports formatted lists.' },
  { step: '04', title: 'IPO Allotment Finalized', desc: 'External exchange/broker allotment completes. Admin receives official allotment & settlement Excel files.' },
  { step: '05', title: 'Admin Imports Excel Results', desc: 'Admin pastes Excel data. The system automatically matches rows to members with preview and validation.' },
  { step: '06', title: 'Atomic Result Settlement', desc: 'On admin confirmation, results are committed atomically with automated profit, tax, and refund calculation.' },
  { step: '07', title: 'Transparent P&L Settlement', desc: 'Automated 80/20 profit split between Investors and Account Holders, or 100% for direct applicants.' },
  { step: '08', title: 'Members View Results', desc: 'Each member views their personalized allotment status, refund amount, profit share, and final payout.' },
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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
<<<<<<< HEAD
      .then((data) => {
        if (!isMounted) return
        setIpos(data || [])
      })
      .catch((err) => {
=======
      .then(data => {
        if (!isMounted) return
        setIpos(data || [])
      })
      .catch(err => {
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        if (!isMounted) return
        console.error('Failed to fetch public IPOs:', err)
        setError('Failed to load IPO data. Please refresh or try again later.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })

<<<<<<< HEAD
    return () => {
      isMounted = false
    }
=======
    return () => { isMounted = false }
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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

<<<<<<< HEAD
    ipos.forEach((item) => {
=======
    ipos.forEach(item => {
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
      const status = (item.status || '').toUpperCase()
      const startDate = item.start_date ? item.start_date.slice(0, 10) : null
      const endDate = item.end_date ? item.end_date.slice(0, 10) : null

      if (status === 'OPEN') {
        open.push(item)
<<<<<<< HEAD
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
=======
      } else if (status === 'UPCOMING' || (startDate && startDate > todayStr && !['CLOSED', 'PROCESSING', 'COMPLETED'].includes(status))) {
        upcoming.push(item)
      } else if (['CLOSED', 'PROCESSING', 'COMPLETED'].includes(status) || (endDate && endDate < todayStr)) {
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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
<<<<<<< HEAD
      list = list.filter((item) => {
        const seg = (
          item.details?.market_segment ||
          item.details?.ipo_type ||
          ''
        ).toLowerCase()
=======
      list = list.filter(item => {
        const seg = (item.details?.market_segment || item.details?.ipo_type || '').toLowerCase()
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        return seg.includes(segmentFilter.toLowerCase())
      })
    }

    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim()
<<<<<<< HEAD
      list = list.filter(
        (item) =>
          (item.ipo_name && item.ipo_name.toLowerCase().includes(q)) ||
          (item.ipo_code && item.ipo_code.toLowerCase().includes(q)) ||
          (item.details?.company_name &&
            item.details.company_name.toLowerCase().includes(q)),
=======
      list = list.filter(item =>
        (item.ipo_name && item.ipo_name.toLowerCase().includes(q)) ||
        (item.ipo_code && item.ipo_code.toLowerCase().includes(q)) ||
        (item.details?.company_name && item.details.company_name.toLowerCase().includes(q))
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
      )
    }

    return list
  }, [categorized, activeTab, segmentFilter, searchTerm])

  const openCount = categorized.open.length
  const upcomingCount = categorized.upcoming.length
  const closedCount = categorized.closed.length
  const totalCount = categorized.all.length
<<<<<<< HEAD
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
=======

  return (
    <div className="animate-fade-in">
      {/* ── 1. Hero ────────────────────────────────────────── */}
      <section id="hero" className="bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-700 text-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 bg-blue-800/50 rounded-full px-4 py-1.5 text-sm font-medium mb-6 border border-blue-500/40">
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
              {!loading ? (openCount > 0 ? `${openCount} IPO${openCount > 1 ? 's' : ''} currently open for bidding` : 'No open IPOs right now') : 'Checking live IPOs…'}
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold leading-tight mb-6 text-balance tracking-tight">
              Group IPO Tracking<span className="text-blue-200"> Made Simple</span>
            </h1>
            <p className="text-lg md:text-xl text-blue-100 mb-8 leading-relaxed max-w-2xl">
              Track your investment group's IPO participation, manage allotment results seamlessly from Excel, and see transparent profit & loss — all in one secure platform.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/register" className="btn btn-lg bg-white text-blue-700 hover:bg-blue-50 shadow-lg font-semibold">
                Get Started Free
              </Link>
              <button
                type="button"
                onClick={() => scrollTo('ipos')}
                className="btn btn-lg border border-blue-400 text-white hover:bg-blue-600/50 cursor-pointer"
              >
                View Available IPOs ↓
              </button>
            </div>
            <p className="mt-4 text-blue-300 text-xs">
              ⚠ This platform tracks participation and internal settlement only. It does not submit applications directly to stock exchanges.
            </p>
          </div>
        </div>
      </section>

      {/* ── 2. Public IPOs Hub (Available, Upcoming, Recently Closed) ── */}
      <section id="ipos" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 scroll-mt-20">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full mb-2 uppercase tracking-wider">
              <span>●</span> Market Opportunities
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              Public IPO Directory
            </h2>
            <p className="text-gray-500 text-sm mt-1">
              Explore open IPOs available for participation, upcoming issues, and recently closed group investments.
            </p>
          </div>

          {/* Quick Metrics Badges */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 bg-green-50 border border-green-200 px-3 py-1 rounded-lg text-xs font-medium text-green-800">
              <span className="w-2 h-2 rounded-full bg-green-500" />
              {openCount} Available
            </span>
            <span className="inline-flex items-center gap-1.5 bg-blue-50 border border-blue-200 px-3 py-1 rounded-lg text-xs font-medium text-blue-800">
              <span className="w-2 h-2 rounded-full bg-blue-500" />
              {upcomingCount} Upcoming
            </span>
            <span className="inline-flex items-center gap-1.5 bg-purple-50 border border-purple-200 px-3 py-1 rounded-lg text-xs font-medium text-purple-800">
              <span className="w-2 h-2 rounded-full bg-purple-500" />
              {closedCount} Recently Closed
            </span>
          </div>
        </div>

        {/* Filters and Tabs */}
        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm mb-8 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            {/* Category Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              <button
                type="button"
                onClick={() => setActiveTab('open')}
                className={
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ' +
                  (activeTab === 'open'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200')
                }
              >
                <span>🟢 Available IPOs</span>
                <span className={activeTab === 'open' ? 'bg-blue-700 text-white px-2 py-0.5 rounded-full text-xs' : 'bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs'}>
                  {openCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('upcoming')}
                className={
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ' +
                  (activeTab === 'upcoming'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200')
                }
              >
                <span>📅 Upcoming IPOs</span>
                <span className={activeTab === 'upcoming' ? 'bg-blue-700 text-white px-2 py-0.5 rounded-full text-xs' : 'bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs'}>
                  {upcomingCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('closed')}
                className={
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ' +
                  (activeTab === 'closed'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200')
                }
              >
                <span>🏁 Recently Closed</span>
                <span className={activeTab === 'closed' ? 'bg-blue-700 text-white px-2 py-0.5 rounded-full text-xs' : 'bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs'}>
                  {closedCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('all')}
                className={
                  'flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ' +
                  (activeTab === 'all'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200')
                }
              >
                <span>All IPOs</span>
                <span className={activeTab === 'all' ? 'bg-blue-700 text-white px-2 py-0.5 rounded-full text-xs' : 'bg-gray-200 text-gray-700 px-2 py-0.5 rounded-full text-xs'}>
                  {totalCount}
                </span>
              </button>
            </div>

            {/* Market Segment Pill Filter */}
            <div className="flex items-center gap-1.5 self-start lg:self-auto">
              <span className="text-xs text-gray-500 font-medium mr-1 hidden sm:inline">Segment:</span>
              {['ALL', 'Mainboard', 'SME'].map(seg => (
                <button
                  key={seg}
                  type="button"
                  onClick={() => setSegmentFilter(seg)}
                  className={
                    'px-2.5 py-1 text-xs rounded-lg font-medium transition-colors cursor-pointer ' +
                    (segmentFilter === seg
                      ? 'bg-blue-100 text-blue-700 font-bold'
                      : 'text-gray-500 hover:bg-gray-100')
                  }
                >
                  {seg === 'ALL' ? 'All Segments' : seg}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                </button>
              ))}
            </div>
          </div>

<<<<<<< HEAD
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
=======
          {/* Search Box */}
          <div className="relative">
            <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
              🔍
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by company name, IPO name, or IPO code (e.g. IPO1010)…"
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-xs text-gray-400 hover:text-gray-600"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Loading Spinner */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
            <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mb-3" />
            <p className="text-sm text-gray-500">Fetching public IPO records…</p>
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div className="alert alert-error mb-6">
            <span>⚠</span>
            <p>{error}</p>
          </div>
        )}

        {/* Empty States */}
        {!loading && !error && displayedIpos.length === 0 && (
          <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300 px-6">
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
              {activeTab === 'upcoming' ? '📅' : activeTab === 'open' ? '📋' : '🔍'}
            </div>
            <h3 className="text-lg font-bold text-gray-800 mb-1">
              {activeTab === 'upcoming'
                ? 'No Upcoming IPOs Scheduled Right Now'
                : activeTab === 'open'
                ? 'No Open IPOs at This Exact Moment'
                : 'No Matching IPOs Found'}
            </h3>
            <p className="text-sm text-gray-500 max-w-md mx-auto mb-6">
              {activeTab === 'upcoming'
                ? 'New issue announcements and exchange draft filings will appear here as soon as dates are confirmed.'
                : activeTab === 'open'
                ? 'Check back soon for new IPO openings, or browse our recently closed issues to review historical performance.'
                : 'Try adjusting your search keywords or switching market segment filters.'}
            </p>
            {activeTab !== 'open' && openCount > 0 && (
              <button
                type="button"
                onClick={() => { setActiveTab('open'); setSearchTerm('') }}
                className="btn btn-secondary btn-sm"
              >
                View {openCount} Currently Open IPO{openCount > 1 ? 's' : ''} →
              </button>
            )}
          </div>
        )}

        {/* IPO Cards Grid */}
        {!loading && !error && displayedIpos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayedIpos.map(ipo => {
              const details = ipo.details || {}
              const gmp = details.gmp_data || {}
              const isOpen = (ipo.status || '').toUpperCase() === 'OPEN'
              const isProcessing = (ipo.status || '').toUpperCase() === 'PROCESSING'
              const isCompleted = (ipo.status || '').toUpperCase() === 'COMPLETED'
              const isUpcoming = (ipo.status || '').toUpperCase() === 'UPCOMING' || (ipo.start_date && new Date(ipo.start_date) > new Date())

              return (
                <div
                  key={ipo.id}
                  className="card p-6 flex flex-col justify-between hover:shadow-lg transition-all duration-200 border border-gray-200/90 group"
                >
                  <div>
                    {/* Header tags */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-200/60">
                          {details.ipo_type || details.market_segment || 'Mainboard'}
                        </span>
                        <span className="text-[11px] font-mono text-gray-500 bg-gray-100 px-1.5 py-0.5 rounded">
                          {ipo.ipo_code}
                        </span>
                      </div>

                      {/* Status badge */}
                      {isOpen ? (
                        <span className="badge badge-green flex items-center gap-1 font-semibold">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                          Open
                        </span>
                      ) : isProcessing ? (
                        <span className="badge badge-yellow font-semibold">Allotment Ongoing</span>
                      ) : isCompleted ? (
                        <span className="badge badge-purple font-semibold">Closed</span>
                      ) : (
                        <span className={getIpoStatusBadgeClass(ipo.status)}>
                          {getIpoStatusLabel(ipo.status)}
                        </span>
                      )}
                    </div>

                    {/* Company / IPO Name */}
                    <div className="mb-4">
                      <Link
                        to={`/ipos/${ipo.id}`}
                        className="text-lg font-bold text-gray-900 group-hover:text-blue-600 transition-colors line-clamp-1"
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                        title={ipo.ipo_name}
                      >
                        {ipo.ipo_name}
                      </Link>
<<<<<<< HEAD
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
                            isAuthenticated ? `/user/apply/${ipo.id}` : '/login'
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
=======
                      <p className="text-xs text-gray-500 line-clamp-1 mt-0.5" title={details.company_name || ipo.ipo_name}>
                        {details.company_name || ipo.ipo_name}
                      </p>
                    </div>

                    {/* GMP highlight if available */}
                    {gmp.premium !== undefined && gmp.premium !== null && (
                      <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-2.5 mb-4 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-1.5 text-emerald-800">
                          <span className="font-bold">📈 GMP</span>
                          <span className="font-extrabold text-emerald-900">
                            +₹{gmp.premium}
                          </span>
                          {gmp.premium_percentage && (
                            <span className="text-emerald-700 font-semibold">
                              (+{gmp.premium_percentage}%)
                            </span>
                          )}
                        </div>
                        {gmp.estimated_listing_price && (
                          <div className="text-[11px] text-emerald-700">
                            Est: <strong className="text-emerald-900">₹{gmp.estimated_listing_price}</strong>
                          </div>
                        )}
                      </div>
                    )}

                    {/* 2x2 Grid of Key Metrics */}
                    <div className="grid grid-cols-2 gap-2 bg-gray-50/70 rounded-xl p-3 mb-4 text-xs">
                      <div>
                        <span className="text-gray-400 block mb-0.5">Issue Price</span>
                        <span className="font-bold text-gray-900 text-sm">
                          {formatCurrency(ipo.ipo_price)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-0.5">Lot Size</span>
                        <span className="font-semibold text-gray-800">
                          {details.lot_size ? `${details.lot_size} Shares` : '—'}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-0.5">Min Investment</span>
                        <span className="font-semibold text-gray-800">
                          {formatCurrency(details.min_investment || ipo.ipo_price)}
                        </span>
                      </div>
                      <div>
                        <span className="text-gray-400 block mb-0.5">Issue Size</span>
                        <span className="font-semibold text-gray-800 truncate block">
                          {details.issue_size || '—'}
                        </span>
                      </div>
                    </div>

                    {/* Timeline dates */}
                    <div className="space-y-1 text-xs text-gray-500 mb-5">
                      <div className="flex justify-between">
                        <span>Bidding Period:</span>
                        <span className="font-medium text-gray-800">
                          {formatDate(ipo.start_date)} — {formatDate(ipo.end_date)}
                        </span>
                      </div>
                      {details.listing_date && (
                        <div className="flex justify-between">
                          <span>Listing Date:</span>
                          <span className="font-medium text-gray-800">{formatDate(details.listing_date)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                    <Link
                      to={`/ipos/${ipo.id}`}
                      className="btn btn-secondary flex-1 text-xs font-semibold py-2"
                    >
                      View Details
                    </Link>

                    {isOpen ? (
                      isAuthenticated ? (
                        <Link
                          to={`/user/apply/${ipo.id}`}
                          className="btn btn-primary flex-1 text-xs font-semibold py-2 shadow-sm"
                        >
                          Apply Now →
                        </Link>
                      ) : (
                        <Link
                          to="/login"
                          className="btn btn-primary flex-1 text-xs font-semibold py-2 shadow-sm"
                        >
                          Log In to Apply →
                        </Link>
                      )
                    ) : (
                      <Link
                        to={`/ipos/${ipo.id}`}
                        className="btn btn-ghost flex-1 text-xs text-gray-600 hover:text-gray-900 py-2 border border-gray-200"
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
      </section>

      {/* ── 3. Features Section ────────────────────────────── */}
      <section id="features" className="bg-gray-100/70 border-y border-gray-200/60 py-20 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-3 tracking-tight">
              Everything Your Investment Group Needs
            </h2>
            <p className="text-gray-500 max-w-xl mx-auto text-sm sm:text-base">
              A comprehensive platform engineered for tracking IPO participation, importing broker spreadsheets, and transparent profit distribution.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {FEATURES.map(f => (
              <div key={f.title} className="card p-6 hover:shadow-md transition-shadow duration-200 bg-white">
                <div className="text-3xl mb-4 p-2.5 bg-blue-50 rounded-xl w-fit">{f.icon}</div>
                <h3 className="font-bold text-gray-900 mb-2">{f.title}</h3>
                <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
              </div>
            ))}
          </div>
        </div>
      </section>

<<<<<<< HEAD
      {/* ── 4. IPO News ────────────────────────────────────── */}
      <HomeNewsSection />

      {/* ── 5. IPO Calendar ────────────────────────────────── */}
      <HomeCalendarSection />

      {/* ── 6. IPO Listing Performance ─────────────────────── */}
      <HomeListingPerformanceSection />
=======
      {/* ── 4. How It Works Section ────────────────────────── */}
      <section id="how-it-works" className="bg-gray-900 text-white py-20 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-400 bg-blue-900/50 px-3 py-1 rounded-full mb-3 uppercase tracking-wider border border-blue-700/50">
              Workflow & Operations
            </div>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-3 tracking-tight">
              How the Platform Works
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto text-sm sm:text-base">
              From IPO announcement to atomic result settlement — follow the step-by-step group investment lifecycle.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
            {WORKFLOW_STEPS.map(s => (
              <div
                key={s.step}
                className="bg-gray-800/90 rounded-2xl p-6 border border-gray-700/80 hover:border-blue-500/60 transition-colors flex flex-col justify-between"
              >
                <div>
                  <span className="text-blue-400 font-mono font-bold text-xl block mb-2">{s.step}</span>
                  <h3 className="text-white font-bold text-base mb-2">{s.title}</h3>
                  <p className="text-gray-400 text-xs sm:text-sm leading-relaxed">{s.desc}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Privacy & Security Callout */}
          <div className="bg-blue-950/60 border border-blue-800/60 rounded-2xl p-6 max-w-4xl mx-auto flex items-start gap-4">
            <div className="text-2xl mt-0.5">🔒</div>
            <div>
              <h4 className="text-white font-bold text-sm sm:text-base mb-1">
                Strict Financial Privacy & Row-Level Security
              </h4>
              <p className="text-gray-300 text-xs sm:text-sm leading-relaxed">
                All participant details, application numbers, allotments, and profit shares are protected by PostgreSQL Row-Level Security (RLS). Group members only see their own financial data and settlement records.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── 5. About Section ──────────────────────────────── */}
      <section id="about" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 scroll-mt-20">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 px-3 py-1 rounded-full mb-3 uppercase tracking-wider">
              About The Platform
            </div>
            <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
              About IPO Tracker
            </h2>
            <p className="text-gray-600 mt-2 leading-relaxed text-sm sm:text-base">
              IPO Tracker is a collaborative management and record-keeping tool created specifically for investment collectives, family offices, and informal groups participating in Initial Public Offerings together.
            </p>
          </div>

          {/* Regulatory Disclaimer Card */}
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-6 mb-8 flex items-start gap-4">
            <span className="text-2xl">⚠</span>
            <div>
              <h3 className="font-bold text-amber-900 text-sm sm:text-base mb-1">Important Regulatory Disclaimer</h3>
              <p className="text-amber-800 text-xs sm:text-sm leading-relaxed">
                This platform is an independent internal record-keeping and tracking system. It does <strong>NOT</strong> accept funds or execute bids on Indian stock exchanges (BSE/NSE) or through depository participants. All formal IPO applications must be submitted by individual account holders via ASBA or registered brokers as per SEBI regulations.
              </p>
            </div>
          </div>

          {/* Member vs Admin Capability Breakdown */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            <div className="card p-6 bg-white border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-sm">👤</span>
                <h3 className="font-bold text-gray-900 text-lg">For Group Members</h3>
              </div>
              <ul className="space-y-2.5">
                {[
                  'Browse open, upcoming, and past IPO details with GMP estimates',
                  'Register participation as Investor or Account Holder',
                  'View personal application status and allotment confirmation',
                  'Access transparent profit & loss calculations and refund details',
                  'Maintain historical participation and tax settlement records'
                ].map(item => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-gray-600">
                    <span className="text-green-500 font-bold mt-0.5">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="card p-6 bg-white border border-gray-200">
              <div className="flex items-center gap-2 mb-4">
                <span className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-sm">⚙</span>
                <h3 className="font-bold text-gray-900 text-lg">For Group Administrators</h3>
              </div>
              <ul className="space-y-2.5">
                {[
                  'Create new IPOs and publish comprehensive issue details',
                  'Export participant and application lists for broker submission',
                  'Import allotment Excel spreadsheets with visual row validation',
                  'Execute atomic settlements with automated 80/20 profit splitting',
                  'Generate group analytics, profit summaries, and audit histories'
                ].map(item => (
                  <li key={item} className="flex items-start gap-2.5 text-sm text-gray-600">
                    <span className="text-blue-500 font-bold mt-0.5">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Profit Sharing Model Note */}
          <div className="card p-6 bg-gray-50 border border-gray-200">
            <h4 className="font-bold text-gray-900 text-sm sm:text-base mb-2">
              🤝 Collaborative Investment & Profit Sharing Model
            </h4>
            <p className="text-gray-600 text-xs sm:text-sm leading-relaxed">
              When group members apply as a direct Investor (applying with their own funds and account), they retain 100% of the net profit. In joint participations, where one member acts as the capital Investor and another provides the Demat Account, the system automatically computes an 80% Investor and 20% Account Holder profit allocation upon allotment.
            </p>
          </div>
        </div>
      </section>

      {/* ── 6. Call to Action ─────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-3xl p-10 md:p-14 text-center text-white shadow-xl">
          <h2 className="text-3xl md:text-4xl font-extrabold mb-3 tracking-tight">
            Ready to Streamline Your Group's IPOs?
          </h2>
          <p className="text-blue-100 mb-8 max-w-xl mx-auto text-base">
            Join other investment groups who save hours managing participation lists and calculating allotment profits.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn btn-lg bg-white text-blue-700 hover:bg-blue-50 font-semibold shadow-md">
              Create Free Account
            </Link>
            <Link to="/login" className="btn btn-lg border border-blue-300 text-white hover:bg-blue-600/50 font-semibold">
              Sign In to Your Group
            </Link>
          </div>
        </div>
      </section>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    </div>
  )
}
