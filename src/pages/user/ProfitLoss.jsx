<<<<<<< HEAD
import { useEffect, useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import {
  getUserProfitLossSummary,
  getUserIpoProfitDetail,
} from '../../services/ipoService'
import { formatCurrency } from '../../utils/formatters'

const KPI_CARD =
  'bg-white border border-slate-200/90 rounded-2xl p-5 shadow-sm hover:shadow transition-shadow flex flex-col justify-between min-w-0'
const KPI_VALUE =
  'text-2xl lg:text-[26px] font-bold tracking-tight leading-none truncate'
const SUMMARY_CARD =
  'bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm flex flex-col justify-between hover:shadow transition-shadow'

export default function ProfitLoss() {
  const { profile } = useAuth()
  const [summary, setSummary] = useState(null)
  const [ipoBreakdown, setIpoBreakdown] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
=======
import { useEffect, useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { getUserProfitLossSummary, getUserIpoProfitDetail } from '../../services/ipoService'
import { formatCurrency } from '../../utils/formatters'

function SummaryCard({ label, value, icon, color = 'text-gray-900' }) {
  return (
    <div className="stat-card">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-medium text-gray-500">{label}</span>
        <span className="text-2xl">{icon}</span>
      </div>
      <p className={`text-2xl font-bold ${color}`}>{value}</p>
    </div>
  )
}

export default function ProfitLoss() {
  const { profile } = useAuth()
  const [summary,  setSummary]  = useState(null)
  const [ipoBreakdown, setIpoBreakdown] = useState([])
  const [loading,  setLoading]  = useState(true)
  const [error,    setError]    = useState('')
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4

  useEffect(() => {
    const load = async () => {
      try {
        const [summaryData, breakdown] = await Promise.all([
          getUserProfitLossSummary(profile?.id),
          getUserIpoProfitDetail(profile?.id),
        ])
        setSummary(summaryData)
        setIpoBreakdown(breakdown ?? [])
      } catch (err) {
        console.error('ProfitLoss load error:', err)
        setError('Failed to load profit data.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [profile?.id])

<<<<<<< HEAD
  if (loading)
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-200 border-t-emerald-600 animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600">
          Loading your profit &amp; loss…
        </p>
      </div>
    )

  // Compute breakdown totals as a reference
  const breakdownNet = ipoBreakdown.reduce(
    (s, r) => s + Number(r.total_profit ?? 0),
    0,
  )
  const breakdownProfit = ipoBreakdown.reduce(
    (s, r) =>
      s + (Number(r.total_profit ?? 0) > 0 ? Number(r.total_profit) : 0),
    0,
  )
  const breakdownLoss = ipoBreakdown.reduce(
    (s, r) =>
      s +
      (Number(r.total_profit ?? 0) < 0 ? Math.abs(Number(r.total_profit)) : 0),
    0,
  )

  // Use the verified table totals if breakdown is available
  const displayTotalProfit =
    ipoBreakdown.length > 0
      ? breakdownProfit
      : Number(summary?.total_profit ?? 0)
  const displayTotalLoss =
    ipoBreakdown.length > 0 ? breakdownLoss : Number(summary?.total_loss ?? 0)
  const netProfit =
    ipoBreakdown.length > 0 ? breakdownNet : Number(summary?.net_profit ?? 0)

  // Distinct IPO counts
  const displayTotalIpos =
    summary?.total_ipos !== undefined
      ? Number(summary.total_ipos)
      : ipoBreakdown.length > 0
        ? ipoBreakdown.length
        : 0
  const displayAllotted =
    summary?.total_allotted !== undefined
      ? Math.min(Number(summary.total_allotted), displayTotalIpos)
      : Math.min(
          ipoBreakdown.filter((r) => Number(r.total_profit ?? 0) > 0).length,
          displayTotalIpos,
        )
  const displayNotAllotted =
    summary?.total_not_allotted !== undefined
      ? Math.min(Number(summary.total_not_allotted), displayTotalIpos)
      : Math.max(0, displayTotalIpos - displayAllotted)

  // Breakdown table helpers: "+₹x" for a profit, "-₹x" for a loss
  const signed = (n) => `${n > 0 ? '+' : ''}${formatCurrency(n)}`
  const sumOf = (field) =>
    ipoBreakdown.reduce((s, r) => s + Number(r[field] ?? 0), 0)

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto w-full space-y-6 animate-fade-in">
      <section data-purpose="page-title-section">
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
          Profit &amp; Loss
        </h1>
      </section>

      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
          <span> </span>
          <span>{error}</span>
        </div>
      )}

      {/* ── Row 1: KPI metric cards ── */}
      <section
        className="grid grid-cols-2 md:grid-cols-3 2xl:grid-cols-6 gap-4"
        data-purpose="kpi-metrics-grid"
      >
        <div className={KPI_CARD}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 truncate">
              Total IPOs
            </span>
            <span className="w-2 h-2 rounded-full bg-slate-300" />
          </div>
          <div className={`${KPI_VALUE} text-slate-900`}>
            {displayTotalIpos}
          </div>
        </div>

        <div className={KPI_CARD}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 truncate">
              Allotted
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
              Allot
            </span>
          </div>
          <div className={`${KPI_VALUE} text-emerald-600`}>
            {displayAllotted}
          </div>
        </div>

        <div className={KPI_CARD}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-slate-500 truncate">
              Not Allotted
            </span>
            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-rose-600/10 text-rose-600">
              Missed
            </span>
          </div>
          <div className={`${KPI_VALUE} text-rose-600`}>
            {displayNotAllotted}
          </div>
        </div>

        <div className={KPI_CARD}>
          <div className="text-xs font-semibold text-slate-500 mb-2 truncate">
            Total Profit
          </div>
          <div className={`${KPI_VALUE} text-emerald-600`}>
            {formatCurrency(displayTotalProfit)}
          </div>
        </div>

        <div className={KPI_CARD}>
          <div className="text-xs font-semibold text-slate-500 mb-2 truncate">
            Total Loss
          </div>
          <div
            className={`${KPI_VALUE} ${displayTotalLoss > 0 ? 'text-rose-600' : 'text-slate-400'}`}
          >
            {formatCurrency(displayTotalLoss)}
          </div>
        </div>

        {/* Net profit: the hero card */}
        <div
          className={`${netProfit >= 0 ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'} border-2 rounded-2xl p-5 shadow-sm hover:shadow transition-shadow flex flex-col justify-between min-w-0 relative`}
        >
          <div className="flex items-center justify-between gap-1 flex-wrap mb-2">
            <span
              className={`text-xs font-bold truncate uppercase tracking-wider ${netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}
            >
              Net {netProfit >= 0 ? 'Profit' : 'Loss'}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-extrabold px-1.5 py-0.5 rounded text-white leading-none ${netProfit >= 0 ? 'bg-emerald-600' : 'bg-rose-600'}`}
            >
              <svg
                className="w-2.5 h-2.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M5 13l4 4L19 7"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="3"
                />
              </svg>
              Net
            </span>
          </div>
          <div
            className={`text-2xl lg:text-[26px] font-extrabold tracking-tight leading-none truncate ${netProfit >= 0 ? 'text-emerald-700' : 'text-rose-700'}`}
          >
            {formatCurrency(netProfit)}
          </div>
        </div>
      </section>

      {/* ── Row 2: statement summary cards ── */}
      <section
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
        data-purpose="statement-summary-cards"
      >
        <div className={SUMMARY_CARD}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Refund
            </span>
            <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-600 border border-slate-200/60">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 mb-1.5 tracking-tight">
              {formatCurrency(summary?.total_refund ?? 0)}
            </div>
            <div className="text-xs text-slate-400 font-medium">
              Applications you invested in
            </div>
          </div>
        </div>

        <div className={SUMMARY_CARD}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Tax Paid
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-600/10 flex items-center justify-center text-amber-600 border border-amber-600/20">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M9 14l6-6m-5.5.5h.01m4.99 5h.01M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16l3.5-2 3.5 2 3.5-2 3.5 2z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-amber-600 mb-1.5 tracking-tight">
              {formatCurrency(summary?.total_tax ?? 0)}
            </div>
            <div className="text-xs text-slate-400 font-medium">
              Applications you invested in
            </div>
          </div>
        </div>

        <div className={SUMMARY_CARD}>
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Total Settlement
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-600 border border-emerald-500/20">
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
            </div>
          </div>
          <div>
            <div className="text-3xl font-extrabold text-slate-900 mb-1.5 tracking-tight">
              {formatCurrency(summary?.total_settlement ?? 0)}
            </div>
            <div className="text-xs text-slate-400 font-medium leading-relaxed">
              Your share only (as account holder: your 20% profit)
            </div>
          </div>
        </div>
      </section>

      {/* ── Per-IPO breakdown using user_ipo_profits (80/20 split applied) ── */}
      {ipoBreakdown.length > 0 ? (
        <section
          className="bg-white border border-slate-200/90 rounded-2xl shadow-sm overflow-hidden"
          data-purpose="breakdown-table-section"
        >
          <div className="p-6 border-b border-slate-100">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900 tracking-tight">
                  IPO-by-IPO Profit Breakdown
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Detailed settlement breakdown of allocated issues
                </p>
              </div>
              <div className="flex items-center gap-2.5 px-3.5 py-2 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs text-slate-600 max-w-2xl">
                <svg
                  className="w-4 h-4 text-emerald-600 shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                  aria-hidden="true"
                >
                  <path
                    clipRule="evenodd"
                    d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                    fillRule="evenodd"
                  />
                </svg>
                <span className="leading-relaxed">
                  Your share after profit distribution (100% if you invested
                  with your own account · 80% as investor / 20% as account
                  holder). A loss is borne by the investor only; an account
                  holder never bears a loss.
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-slate-50/50">
                  <th className="py-3.5 px-6" scope="col">
                    IPO
                  </th>
                  <th className="py-3.5 px-6 text-right" scope="col">
                    As Investor (80–100%)
                  </th>
                  <th className="py-3.5 px-6 text-center" scope="col">
                    As Acct. Holder (20%)
                  </th>
                  <th className="py-3.5 px-6 text-right" scope="col">
                    Your Total Profit
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {ipoBreakdown.map((row) => {
                  const total = Number(row.total_profit ?? 0)
                  const investor = Number(row.investor_share ?? 0)
                  const holder = Number(row.account_holder_share ?? 0)
                  return (
                    <tr
                      key={row.ipo_id}
                      className="hover:bg-slate-50/60 transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-semibold text-slate-900">
                            {row.ipo_name ?? '—'}
                          </span>
                          {row.ipo_code && (
                            <span className="text-[10px] font-mono font-medium px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200/60">
                              {row.ipo_code}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-6 text-right">
                        {investor > 0 ? (
                          <span className="text-emerald-600 font-semibold">
                            +{formatCurrency(investor)}
                          </span>
                        ) : investor < 0 ? (
                          <span className="text-rose-600 font-semibold">
                            {formatCurrency(investor)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-center">
                        {holder > 0 ? (
                          <span className="text-emerald-600 font-semibold">
                            +{formatCurrency(holder)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span
                          className={`font-bold ${total >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}
                        >
                          {total >= 0 ? '+' : ''}
                          {formatCurrency(total)}
=======
  if (loading) return (
    <div className="flex justify-center py-20">
      <div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )

  // Compute breakdown totals as a reference
  const breakdownNet = ipoBreakdown.reduce((s, r) => s + Number(r.total_profit ?? 0), 0)
  const breakdownProfit = ipoBreakdown.reduce((s, r) => s + (Number(r.total_profit ?? 0) > 0 ? Number(r.total_profit) : 0), 0)
  const breakdownLoss = ipoBreakdown.reduce((s, r) => s + (Number(r.total_profit ?? 0) < 0 ? Math.abs(Number(r.total_profit)) : 0), 0)

  // Use the verified table totals if breakdown is available
  const displayTotalProfit = ipoBreakdown.length > 0 ? breakdownProfit : Number(summary?.total_profit ?? 0)
  const displayTotalLoss = ipoBreakdown.length > 0 ? breakdownLoss : Number(summary?.total_loss ?? 0)
  const netProfit = ipoBreakdown.length > 0 ? breakdownNet : Number(summary?.net_profit ?? 0)
  // Distinct IPO counts
  const displayTotalIpos = summary?.total_ipos !== undefined
    ? Number(summary.total_ipos)
    : (ipoBreakdown.length > 0 ? ipoBreakdown.length : 0)

  const displayAllotted = summary?.total_allotted !== undefined
    ? Math.min(Number(summary.total_allotted), displayTotalIpos)
    : Math.min(ipoBreakdown.filter(r => Number(r.total_profit ?? 0) > 0).length, displayTotalIpos)

  const displayNotAllotted = summary?.total_not_allotted !== undefined
    ? Math.min(Number(summary.total_not_allotted), displayTotalIpos)
    : Math.max(0, displayTotalIpos - displayAllotted)

  return (
    <div className="space-y-8 animate-fade-in">
      <h1 className="page-title">Profit &amp; Loss</h1>

      {error && <div className="alert-error"><span>⚠</span><span>{error}</span></div>}

      {/* ── Summary stat cards ── */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <SummaryCard label="Total IPOs"   value={displayTotalIpos}                icon="📋" />
        <SummaryCard label="Allotted"     value={displayAllotted}                 icon="✅" color="text-green-700" />
        <SummaryCard label="Not Allotted" value={displayNotAllotted}              icon="❌" color="text-red-600" />
        <SummaryCard label="Total Profit" value={formatCurrency(displayTotalProfit)} icon="📈" color="text-green-600" />
        <SummaryCard label="Total Loss"   value={formatCurrency(displayTotalLoss)}   icon="📉" color="text-red-600" />
        <SummaryCard label="Net Profit"   value={formatCurrency(netProfit)} icon="💰"
          color={netProfit >= 0 ? 'text-green-700' : 'text-red-700'} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="card p-5 text-center">
          <p className="text-sm text-gray-500 mb-1">Total Refund</p>
          <p className="text-xl font-bold text-blue-700">{formatCurrency(summary?.total_refund ?? 0)}</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-sm text-gray-500 mb-1">Total Tax Paid</p>
          <p className="text-xl font-bold text-amber-600">{formatCurrency(summary?.total_tax ?? 0)}</p>
        </div>
        <div className="card p-5 text-center">
          <p className="text-sm text-gray-500 mb-1">Total Settlement</p>
          <p className="text-xl font-bold text-gray-900">{formatCurrency(summary?.total_settlement ?? 0)}</p>
        </div>
      </div>

      {/* ── Per-IPO breakdown using user_ipo_profits (80/20 split applied) ── */}
      {ipoBreakdown.length > 0 ? (
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="section-title">IPO-by-IPO Profit Breakdown</h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Your share after profit distribution (100% if you invested with your own account · 80% as investor / 20% as account holder)
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>IPO</th>
                  <th className="text-right">As Investor (80–100%)</th>
                  <th className="text-right">As Acct. Holder (20%)</th>
                  <th className="text-right">Your Total Profit</th>
                </tr>
              </thead>
              <tbody>
                {ipoBreakdown.map(row => {
                  const total    = Number(row.total_profit ?? 0)
                  const investor = Number(row.investor_share ?? 0)
                  const holder   = Number(row.account_holder_share ?? 0)
                  return (
                    <tr key={row.ipo_id}>
                      <td>
                        <p className="font-medium">{row.ipo_name ?? '—'}</p>
                        <p className="text-xs text-gray-400">{row.ipo_code ?? ''}</p>
                      </td>
                      <td className="text-right">
                        {investor > 0
                          ? <span className="text-green-600 font-semibold">+{formatCurrency(investor)}</span>
                          : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="text-right">
                        {holder > 0
                          ? <span className="text-indigo-600 font-semibold">+{formatCurrency(holder)}</span>
                          : <span className="text-gray-400">—</span>}
                      </td>
                      <td className="text-right">
                        <span className={`font-bold text-base ${total >= 0 ? 'text-green-700' : 'text-red-600'}`}>
                          {total >= 0 ? '+' : ''}{formatCurrency(total)}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                        </span>
                      </td>
                    </tr>
                  )
                })}
<<<<<<< HEAD
                <tr className="bg-slate-50/90 border-t-2 border-slate-200 font-bold text-slate-900">
                  <td className="py-4 px-6 font-extrabold text-slate-900 uppercase text-xs tracking-wider">
                    Total
                  </td>
                  <td
                    className={`py-4 px-6 text-right font-bold ${sumOf('investor_share') < 0 ? 'text-rose-600' : 'text-slate-900'}`}
                  >
                    {signed(sumOf('investor_share'))}
                  </td>
                  <td className="py-4 px-6 text-center font-bold text-slate-900">
                    {sumOf('account_holder_share') !== 0
                      ? signed(sumOf('account_holder_share'))
                      : formatCurrency(0)}
                  </td>
                  <td
                    className={`py-4 px-6 text-right font-extrabold text-base ${sumOf('total_profit') < 0 ? 'text-rose-600' : 'text-emerald-600'}`}
                  >
                    {signed(sumOf('total_profit'))}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          <div className="p-6 bg-slate-50/40 border-t border-slate-100 flex flex-wrap gap-x-8 gap-y-2 text-xs text-slate-500 font-medium">
            <p>
              <span className="font-bold text-slate-700">As Investor:</span>{' '}
              Your share when you are the actual investor (80% or 100% of a
              profit; all of a loss)
            </p>
            <p>
              <span className="font-bold text-slate-700">As Acct. Holder:</span>{' '}
              Your share when another person invested using your account (20%)
            </p>
          </div>
        </section>
      ) : (
        <div className="bg-white border border-slate-200/90 rounded-2xl shadow-sm py-16 text-center">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
            {' '}
          </div>
          <p className="font-bold text-slate-800">No completed results yet</p>
          <p className="text-slate-500 text-sm mt-1">
            Results will appear once the admin submits IPO result data.
          </p>
=======
              </tbody>
              <tfoot className="border-t-2 border-gray-200">
                <tr>
                  <td className="font-semibold text-gray-700">Total</td>
                  <td className="text-right font-semibold text-green-600">
                    +{formatCurrency(ipoBreakdown.reduce((s, r) => s + Number(r.investor_share ?? 0), 0))}
                  </td>
                  <td className="text-right font-semibold text-indigo-600">
                    +{formatCurrency(ipoBreakdown.reduce((s, r) => s + Number(r.account_holder_share ?? 0), 0))}
                  </td>
                  <td className="text-right font-bold text-green-700">
                    +{formatCurrency(ipoBreakdown.reduce((s, r) => s + Number(r.total_profit ?? 0), 0))}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Profit distribution legend */}
          <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 rounded-b-xl flex flex-wrap gap-4 text-xs text-gray-500">
            <span>📊 <strong>As Investor:</strong> Your share when you are the actual investor (80% or 100%)</span>
            <span>🏦 <strong>As Acct. Holder:</strong> Your share when another person invested using your account (20%)</span>
          </div>
        </div>
      ) : (
        <div className="card py-16 text-center">
          <p className="text-4xl mb-4">💰</p>
          <p className="font-semibold text-gray-700">No completed results yet</p>
          <p className="text-gray-400 text-sm mt-1">Results will appear once the admin submits IPO result data.</p>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        </div>
      )}
    </div>
  )
}
