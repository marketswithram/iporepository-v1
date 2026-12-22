import { useEffect, useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { isUpcomingIpo } from '../../utils/ipoPhase'
import {
  hasNonAllotmentResult,
  notAllottedBadge,
} from '../../utils/resultBadge'
import { getOpenIpos } from '../../services/ipoService'
import { periodLabel } from '../../utils/reportPeriod'
import { useMemberReport } from '../../hooks/useMemberReport'
import {
  ReportControls,
  ReportError,
  ReportPagination,
} from '../../components/ReportControls'

const SCRIP_BADGE_STYLES = [
  'bg-emerald-50 border-emerald-100 text-emerald-700',
  'bg-amber-50 border-amber-200 text-amber-700',
  'bg-slate-100 border-slate-200 text-slate-700',
  'bg-teal-50 border-teal-200 text-teal-700',
  'bg-orange-50 border-orange-200 text-orange-700',
]

function formatINR(val) {
  const num = Number(val) || 0
  return num.toLocaleString('en-IN')
}

function formatDisplayDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  if (isNaN(d.getTime())) return dateStr
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    timeZone: 'Asia/Kolkata',
    month: 'short',
    year: 'numeric',
  })
}

export default function UserDashboard() {
  const { profile } = useAuth()
  const navigate = useNavigate()
  const model = useMemberReport('dashboard')
  const { report } = model
  const [openIpos, setOpenIpos] = useState([])
  const userName = profile?.full_name || profile?.username || 'Member'
  const firstName = userName.split(' ')[0]

  useEffect(() => {
    let active = true
    getOpenIpos()
      .then((items) => {
        if (active) setOpenIpos(items.filter((ipo) => !isUpcomingIpo(ipo)))
      })
      .catch((err) => console.error('Failed to load available IPOs', err))
    return () => {
      active = false
    }
  }, [])

  const participations = report?.rows
  const displayedItems = useMemo(() => {
    if (!participations) return []
    return participations.map((p, idx) => {
      const ipo = Array.isArray(p.ipos) ? p.ipos[0] : p.ipos || {}
      const r = Array.isArray(p.ipo_results) ? p.ipo_results[0] : p.ipo_results
      const ipoName = ipo.ipo_name || p.ipo_name || ipo.ipo_code || 'IPO'
      const initials =
        (ipo.ipo_code || ipoName)
          .replace(/[^A-Za-z0-9]/g, '')
          .slice(0, 3)
          .toUpperCase() || 'IPO'
      const lots = Number(r?.lots || 1)
      const price = Number(ipo.ipo_price || 0)
      const lotAmount = price * lots

      let status = 'APPLIED'
      let resultBadge = null
      let profitText = 'Pending'
      let profitSub = 'Awaiting Allotment'

      if (r) {
        if (r.allotted) {
          status = 'SELECTED'
        } else if (hasNonAllotmentResult(r)) {
          status = 'REJECTED'
        } else {
          status = 'PENDING'
        }

        const pAmount =
          p.user_profit !== undefined
            ? Number(p.user_profit)
            : Number(r.profit_amount ?? 0)
        if (status === 'REJECTED') resultBadge = notAllottedBadge(p, r, pAmount)
        if (pAmount > 0) {
          profitText = `+₹${formatINR(pAmount)}`
          profitSub =
            p.user_role === 'INVESTOR'
              ? '80% Investor Share'
              : p.user_role === 'ACCOUNT_HOLDER'
                ? '20% Acct. Holder Share'
                : '+ Listing Gain'
        } else if (pAmount < 0) {
          profitText = `-₹${formatINR(Math.abs(pAmount))}`
          profitSub = 'Loss Share'
        } else if (
          p.user_role === 'ACCOUNT_HOLDER' &&
          Number(r.profit_amount ?? 0) < 0
        ) {
          // a loss is borne by the investor; the account holder bears none of it
          profitText = '₹0'
          profitSub = 'Investor bears the loss'
        } else {
          profitText = r.refund_amount ? 'Refunded' : '₹0'
          profitSub = r.refund_amount
            ? `₹${formatINR(r.refund_amount)} unblocked`
            : 'Mandate revoked'
        }
      } else if (ipo.status === 'OPEN') {
        status = 'APPLIED'
        profitText = 'Mandate Active'
        profitSub = 'ASBA Verified'
      }

      const holderDisplay =
        p.user_role === 'INVESTOR' && p.profiles?.full_name
          ? `Via ${p.profiles.full_name}`
          : p.user_role === 'ACCOUNT_HOLDER' && p.investor?.full_name
            ? `For ${p.investor.full_name}`
            : userName

      return {
        id: p.id,
        initials,
        colorIndex: idx % SCRIP_BADGE_STYLES.length,
        name: ipoName,
        code: ipo.ipo_code || '',
        holder: holderDisplay,
        lots,
        amount: lotAmount,
        status,
        resultBadge,
        profitText,
        profitSub,
        date: formatDisplayDate(p.report_date),
        isDemo: false,
      }
    })
  }, [participations, userName]) // Latest available IPO

  const latestOpenIpo = openIpos.length > 0 ? openIpos[0] : null

  if (model.error) return <ReportError model={model} />
  if (!report) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
        {' '}
        <div className="w-12 h-12 rounded-full border-4 border-emerald-200 border-t-emerald-600 animate-spin mb-4"></div>{' '}
        <p className="text-sm font-semibold text-slate-600">
          Loading your portfolio analytics…{' '}
        </p>{' '}
      </div>
    )
  }
  const { summary, profit, current } = report

  return (
    <div className="p-6 lg:p-10 space-y-7 max-w-7xl mx-auto w-full animate-fade-in">
      {/* BEGIN: Hero Welcome & Quick Action */}{' '}
      <section
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-1"
        data-purpose="dashboard-header"
      >
        {' '}
        <div>
          {' '}
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            Welcome, {firstName}{' '}
            <span className="inline-block hover:rotate-12 transition-transform duration-200 cursor-default">
              {' '}
            </span>{' '}
          </h1>{' '}
          <p className="text-xs sm:text-sm text-slate-500 mt-1 font-medium">
            Portfolio &amp; IPO Participation Summary{' '}
          </p>{' '}
        </div>{' '}
        <Link
          to="/user/ipos"
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm transition active:scale-95 shrink-0"
          data-purpose="apply-ipo-action"
        >
          {' '}
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            viewBox="0 0 24 24"
          >
            <line x1="12" x2="12" y1="5" y2="19"></line>{' '}
            <line x1="5" x2="19" y1="12" y2="12"></line>{' '}
          </svg>
          <span>Apply for IPO</span>{' '}
        </Link>{' '}
      </section>
      {/* END: Hero Welcome & Quick Action */}
      <ReportControls model={model} />{' '}
      {/* BEGIN: 3 Premier Metric Summary Cards */}{' '}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        data-purpose="metric-overview-grid"
      >
        {/* Card 1: Total Applications */}{' '}
        <article className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card-subtle flex flex-col justify-between relative overflow-hidden group">
          {' '}
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-slate-100/60 pointer-events-none transition-transform group-hover:scale-110"></div>{' '}
          <div className="flex items-start justify-between relative z-10">
            {' '}
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Applications{' '}
            </span>{' '}
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
              {periodLabel(model.period)}{' '}
            </span>{' '}
          </div>{' '}
          <div className="mt-4 flex items-baseline justify-between relative z-10">
            {' '}
            <div>
              {' '}
              <p className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {summary.totalApplications}{' '}
              </p>{' '}
              <p className="text-xs font-medium text-slate-500 mt-1">
                Across {summary.companiesCount}{' '}
                {summary.companiesCount === 1 ? 'Company' : 'Companies'}{' '}
              </p>{' '}
            </div>
            {/* Sparkline */}{' '}
            <div className="w-16 h-8 text-emerald-500 shrink-0">
              {' '}
              <svg className="w-full h-full" fill="none" viewBox="0 0 64 32">
                {' '}
                <path
                  d="M2 26 C 14 24, 22 14, 34 18 C 46 22, 54 8, 62 6"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                ></path>{' '}
              </svg>{' '}
            </div>{' '}
          </div>{' '}
        </article>
        {/* Card 2: Allotment Win Rate */}{' '}
        <article className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card-subtle flex flex-col justify-between relative overflow-hidden group">
          {' '}
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-emerald-50/60 pointer-events-none transition-transform group-hover:scale-110"></div>{' '}
          <div className="flex items-start justify-between relative z-10">
            {' '}
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Allotment Win Rate{' '}
            </span>{' '}
            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              {summary.winRate}% Win{' '}
            </span>{' '}
          </div>{' '}
          <div className="mt-4 flex items-baseline justify-between relative z-10">
            {' '}
            <div>
              {' '}
              <p className="text-3xl font-extrabold text-slate-900 tracking-tight">
                {summary.allotted}{' '}
                <span className="text-sm font-semibold text-slate-400">
                  / {summary.totalApplications}{' '}
                </span>{' '}
              </p>{' '}
              <p className="text-xs font-semibold text-emerald-600 mt-1 flex items-center gap-1.5">
                {' '}
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0"></span>
                {summary.allotted} Allotted • {summary.missed} Missed{' '}
              </p>{' '}
            </div>
            {/* Sparkline */}{' '}
            <div className="w-16 h-8 text-emerald-500 shrink-0">
              {' '}
              <svg className="w-full h-full" fill="none" viewBox="0 0 64 32">
                {' '}
                <path
                  d="M2 28 C 16 28, 24 16, 38 18 C 48 20, 54 8, 62 4"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                ></path>{' '}
              </svg>{' '}
            </div>{' '}
          </div>{' '}
        </article>
        {/* Card 3: Realized Profit */}{' '}
        <article className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-card-subtle flex flex-col justify-between relative overflow-hidden group">
          {' '}
          <div className="absolute -right-6 -top-6 w-24 h-24 rounded-full bg-emerald-50/70 pointer-events-none transition-transform group-hover:scale-110"></div>{' '}
          <div className="flex items-start justify-between relative z-10">
            {' '}
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Net Profit{' '}
            </span>{' '}
          </div>{' '}
          <div className="mt-4 flex items-baseline justify-between relative z-10">
            {' '}
            <div>
              {' '}
              <p
                className={`text-3xl font-extrabold tracking-tight ${profit.net_profit < 0 ? 'text-rose-600' : 'text-emerald-600'}`}
              >
                ₹{formatINR(profit.net_profit)}{' '}
              </p>{' '}
              <p className="text-xs font-medium text-slate-500 mt-1">
                Profit ₹{formatINR(profit.total_profit)} · Loss ₹
                {formatINR(profit.total_loss)}{' '}
              </p>{' '}
            </div>
            {/* Sparkline */}{' '}
            <div className="w-16 h-8 text-emerald-500 shrink-0">
              {' '}
              <svg className="w-full h-full" fill="none" viewBox="0 0 64 32">
                {' '}
                <path
                  d="M2 24 C 14 26, 26 14, 40 12 C 50 10, 56 4, 62 2"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2.5"
                ></path>{' '}
              </svg>{' '}
            </div>{' '}
          </div>{' '}
        </article>{' '}
      </section>
      {/* END: Metric Summary Cards */}{' '}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4">
        {' '}
        <div>
          {' '}
          <h2 className="text-sm font-bold text-slate-900">
            Current investment status
          </h2>{' '}
          <p className="text-xs text-slate-500">
            Active mandates across all periods
          </p>{' '}
        </div>{' '}
        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm">
          {' '}
          <div>
            {' '}
            <dt className="text-xs text-slate-500">Active applications</dt>{' '}
            <dd className="text-lg font-bold text-slate-900">
              {current.activeBidsCount}
            </dd>{' '}
          </div>{' '}
          <div>
            {' '}
            <dt className="text-xs text-slate-500">Blocked capital</dt>{' '}
            <dd className="text-lg font-bold text-slate-900">
              ₹{formatINR(current.blockedCapital)}
            </dd>{' '}
          </div>{' '}
        </dl>{' '}
      </section>
      {/* BEGIN: Quick Action & Shortcut Row */}{' '}
      <section
        className="grid grid-cols-1 md:grid-cols-2 gap-5"
        data-purpose="quick-access-shortcuts"
      >
        {/* Card 1: Available IPOs */}{' '}
        <div
          onClick={() => navigate('/user/ipos')}
          className="cursor-pointer bg-white border border-slate-200/80 hover:border-emerald-300 shadow-card-subtle hover:shadow-md transition-all duration-200 rounded-2xl p-5 group flex flex-col justify-between relative overflow-hidden"
        >
          {' '}
          <div className="space-y-3.5 relative z-10">
            {' '}
            <div className="flex items-center justify-between">
              {' '}
              <div className="flex items-center gap-3">
                {' '}
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-200/60 text-emerald-600 flex items-center justify-center shadow-sm">
                  {' '}
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    {' '}
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>{' '}
                    <polyline points="14 2 14 8 20 8"></polyline>
                    <line x1="12" x2="12" y1="18" y2="12"></line>
                    <line x1="9" x2="15" y1="15" y2="15"></line>{' '}
                  </svg>{' '}
                </div>{' '}
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                  Available IPOs{' '}
                </h3>{' '}
              </div>{' '}
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-50 text-emerald-700 border border-emerald-200/70">
                {' '}
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                {openIpos.length} OPEN{' '}
              </span>{' '}
            </div>
            {/* Dynamic IPO Name / Details */}{' '}
            <div className="space-y-1.5 pt-1 min-h-[50px] flex flex-col justify-center">
              {' '}
              {latestOpenIpo ? (
                <>
                  {' '}
                  <p className="text-xs text-slate-500 font-medium">
                    Latest Available IPO{' '}
                  </p>{' '}
                  <div className="flex items-center gap-2">
                    {' '}
                    <span className="text-sm font-bold text-slate-900">
                      {latestOpenIpo.ipo_name}{' '}
                    </span>{' '}
                    {latestOpenIpo.ipo_price && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        ₹{formatINR(latestOpenIpo.ipo_price)}{' '}
                      </span>
                    )}{' '}
                  </div>{' '}
                </>
              ) : (
                <p className="text-xs text-slate-500">
                  No open IPOs currently available for bidding{' '}
                </p>
              )}{' '}
            </div>{' '}
          </div>{' '}
        </div>
        {/* Card 2: IPO History & Bids */}{' '}
        <div
          onClick={() => navigate('/user/history')}
          className="cursor-pointer bg-white border border-slate-200/80 hover:border-emerald-300 shadow-card-subtle hover:shadow-md transition-all duration-200 rounded-2xl p-5 group flex flex-col justify-between relative overflow-hidden"
        >
          {' '}
          <div className="space-y-3.5 relative z-10">
            {' '}
            <div className="flex items-center justify-between">
              {' '}
              <div className="flex items-center gap-3">
                {' '}
                <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-200/60 text-emerald-600 flex items-center justify-center shadow-sm">
                  {' '}
                  <svg
                    className="w-5 h-5"
                    fill="none"
                    stroke="currentColor"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <circle cx="12" cy="12" r="10"></circle>{' '}
                    <polyline points="12 6 12 12 16 14"></polyline>{' '}
                  </svg>{' '}
                </div>{' '}
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                  IPO History &amp; Bids{' '}
                </h3>{' '}
              </div>{' '}
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                {summary.totalApplications} Total Applications{' '}
              </span>{' '}
            </div>
            {/* Replaced with how much applied and how much allotted */}{' '}
            <div className="space-y-2 pt-1 min-h-[50px] flex flex-col justify-center">
              {' '}
              <div className="flex items-center justify-between text-xs">
                {' '}
                <span className="text-slate-500 font-medium">
                  Applied:
                </span>{' '}
                <span className="font-bold text-slate-900">
                  {summary.totalApplications}{' '}
                  {summary.totalApplications === 1
                    ? 'Application'
                    : 'Applications'}{' '}
                  • ₹{formatINR(summary.totalCapital)}{' '}
                </span>{' '}
              </div>{' '}
              <div className="flex items-center justify-between text-xs">
                {' '}
                <span className="text-slate-500 font-medium">
                  Allotted:
                </span>{' '}
                <span className="font-bold text-emerald-600">
                  {summary.allotted} Allotted ({summary.winRate}% Hit){' '}
                </span>{' '}
              </div>{' '}
            </div>{' '}
          </div>{' '}
        </div>{' '}
      </section>
      {/* END: Quick Action Cards */}
      {/* BEGIN: Recent Participations Table */}{' '}
      <section
        className="bg-white rounded-2xl border border-slate-200/90 shadow-card-subtle overflow-hidden"
        data-purpose="recent-participations-section"
      >
        {/* Table Header Title Bar */}{' '}
        <div className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100">
          {' '}
          <div>
            {' '}
            <div className="flex items-center gap-2">
              {' '}
              <h2 className="text-base font-bold text-slate-900 tracking-tight">
                Recent IPO Participations{' '}
              </h2>{' '}
            </div>{' '}
            <p className="text-xs text-slate-500 mt-0.5">
              Detailed log of bids, allotment states, and recorded gains across
              demat accounts{' '}
            </p>{' '}
          </div>{' '}
          <div className="flex items-center gap-3">
            {' '}
            <span className="hidden sm:inline-block text-xs text-slate-400">
              {periodLabel(model.period)}{' '}
            </span>{' '}
            <Link
              to="/user/history"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-600 hover:text-emerald-800 transition-colors px-3 py-1.5 rounded-lg bg-emerald-50/70 hover:bg-emerald-100/70"
            >
              <span>View All Records</span> <span>→</span>{' '}
            </Link>{' '}
          </div>{' '}
        </div>
        {/* Table Container */}{' '}
        <div className="overflow-x-auto custom-scrollbar">
          {' '}
          <table className="w-full text-left border-collapse">
            {' '}
            <thead>
              {' '}
              <tr className="border-b border-slate-200/70 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                {' '}
                <th className="py-3 px-6" scope="col">
                  IPO{' '}
                </th>{' '}
                <th className="py-3 px-6" scope="col">
                  Lots Applied{' '}
                </th>{' '}
                <th className="py-3 px-6" scope="col">
                  Amount{' '}
                </th>{' '}
                <th className="py-3 px-6" scope="col">
                  Status{' '}
                </th>{' '}
                <th className="py-3 px-6" scope="col">
                  P&amp;L Gain{' '}
                </th>{' '}
                <th className="py-3 px-6" scope="col">
                  Reporting date{' '}
                </th>{' '}
                <th className="py-3 px-6 text-right" scope="col">
                  Action{' '}
                </th>{' '}
              </tr>{' '}
            </thead>{' '}
            <tbody className="divide-y divide-slate-100 text-sm">
              {' '}
              {displayedItems.length === 0 ? (
                <tr>
                  {' '}
                  <td colSpan="7" className="py-16 text-center text-slate-400">
                    {' '}
                    <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-slate-400">
                      {' '}
                      <svg
                        className="w-6 h-6"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        {' '}
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth="1.5"
                          d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />{' '}
                      </svg>{' '}
                    </div>{' '}
                    <p className="text-sm font-bold text-slate-700">
                      No IPO records found{' '}
                    </p>{' '}
                    <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                      No applications fall in this reporting period.{' '}
                    </p>{' '}
                    <Link
                      to="/user/ipos"
                      className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm transition-all"
                    >
                      <span>Explore Open IPOs</span>
                      <span>→</span>{' '}
                    </Link>{' '}
                  </td>{' '}
                </tr>
              ) : (
                displayedItems.map((item) => {
                  const badgeStyle =
                    SCRIP_BADGE_STYLES[
                      item.colorIndex % SCRIP_BADGE_STYLES.length
                    ]
                  const targetDetailUrl = item.isDemo
                    ? '/user/history'
                    : `/user/ipos/${item.id}`
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      {' '}
                      {/* IPO: initials badge, original name, and code */}{' '}
                      <td className="py-4 px-6 font-medium text-slate-900">
                        {' '}
                        <div className="flex items-center gap-3">
                          {' '}
                          <div
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-xs shrink-0 ${badgeStyle}`}
                          >
                            {item.initials}{' '}
                          </div>{' '}
                          <div>
                            {' '}
                            <Link
                              to={targetDetailUrl}
                              className="font-bold text-slate-900 leading-tight hover:text-emerald-600 transition-colors block"
                            >
                              {item.name}{' '}
                            </Link>{' '}
                            {item.code && item.code !== item.name && (
                              <span className="text-[11px] text-slate-400">
                                {item.code}{' '}
                              </span>
                            )}{' '}
                          </div>{' '}
                        </div>{' '}
                      </td>
                      {/* Lots Applied: only lots (no 30 sh) */}{' '}
                      <td className="py-4 px-6 text-xs font-semibold text-slate-800 whitespace-nowrap">
                        {item.lots} Lot
                        {item.lots > 1 ? 's' : ''}{' '}
                      </td>
                      {/* Amount */}{' '}
                      <td className="py-4 px-6 text-xs text-slate-600 whitespace-nowrap">
                        ₹{formatINR(item.amount)}{' '}
                      </td>
                      {/* Status */}{' '}
                      <td className="py-4 px-6 whitespace-nowrap">
                        {' '}
                        {item.status === 'SELECTED' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {' '}
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                            Selected{' '}
                          </span>
                        )}{' '}
                        {item.status === 'PENDING' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                            {' '}
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                            Pending{' '}
                          </span>
                        )}{' '}
                        {item.status === 'REJECTED' && item.resultBadge && (
                          <span
                            className={`${item.resultBadge.pillClass} text-xs px-2.5 py-1`}
                          >
                            {' '}
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${item.resultBadge.dotClass}`}
                            ></span>
                            {item.resultBadge.label}{' '}
                          </span>
                        )}{' '}
                        {item.status === 'APPLIED' && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                            {' '}
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                            Applied{' '}
                          </span>
                        )}{' '}
                      </td>
                      {/* P&L Gain */}{' '}
                      <td className="py-4 px-6 whitespace-nowrap">
                        {' '}
                        {item.status === 'SELECTED' && (
                          <>
                            {' '}
                            <span className="font-bold text-emerald-600 text-xs">
                              {item.profitText}{' '}
                            </span>{' '}
                            <p className="text-[10px] font-semibold text-emerald-700/80">
                              {item.profitSub}{' '}
                            </p>{' '}
                          </>
                        )}{' '}
                        {item.status === 'PENDING' && (
                          <>
                            {' '}
                            <span className="font-semibold text-amber-600 text-xs">
                              {item.profitText}{' '}
                            </span>{' '}
                            <p className="text-[10px] text-slate-400 font-medium">
                              {item.profitSub}{' '}
                            </p>{' '}
                          </>
                        )}{' '}
                        {item.status === 'REJECTED' && (
                          <>
                            {' '}
                            <span className="font-medium text-slate-400 text-xs">
                              {item.profitText}{' '}
                            </span>{' '}
                            <p className="text-[10px] text-slate-400">
                              {item.profitSub}{' '}
                            </p>{' '}
                          </>
                        )}{' '}
                        {item.status === 'APPLIED' && (
                          <>
                            {' '}
                            <span className="font-bold text-emerald-600 text-xs">
                              {item.profitText}{' '}
                            </span>{' '}
                            <p className="text-[10px] text-emerald-700/80 font-medium">
                              {item.profitSub}{' '}
                            </p>{' '}
                          </>
                        )}{' '}
                      </td>
                      {/* Date */}{' '}
                      <td className="py-4 px-6 text-slate-500 font-normal whitespace-nowrap text-xs">
                        {item.date}{' '}
                      </td>{' '}
                      {/* Action: Only "View Details" without arrow */}{' '}
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        {' '}
                        <Link
                          to={targetDetailUrl}
                          className="inline-flex items-center text-xs font-semibold text-emerald-600 hover:text-emerald-800 hover:underline transition-colors"
                        >
                          View Details{' '}
                        </Link>{' '}
                      </td>{' '}
                    </tr>
                  )
                })
              )}{' '}
            </tbody>{' '}
          </table>{' '}
        </div>
        {/* END: Recent Participations Table */}
        <ReportPagination model={model} />{' '}
      </section>
      {/* END: Recent Participations Table */}{' '}
    </div>
  )
}
