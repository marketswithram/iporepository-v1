import { useEffect, useState } from 'react'
import StatCard from '../../components/admin/StatCard'
import { Link } from 'react-router-dom'
import { getRecentIpos } from '../../services/ipoService'
import { useAdminReport } from '../../hooks/useAdminReport'
import { AdminReportControls } from '../../components/admin/AdminReportControls'
import {
  formatCurrency,
  formatDate,
  getIpoStatusLabel,
} from '../../utils/formatters'
import {
  ipoStatusPill,
  ADMIN_CARD,
  ADMIN_TH,
  ADMIN_BTN_PRIMARY,
} from '../../utils/adminUi'

function ProfitInfo() {
  const [visible, setVisible] = useState(false)
  return (
    <div
      className="relative -mr-1.5 ml-auto"
      onPointerEnter={(e) => {
        if (e.pointerType === 'mouse') setVisible(true)
      }}
      onPointerLeave={(e) => {
        if (e.pointerType === 'mouse') setVisible(false)
      }}
    >
      <button
        type="button"
        aria-label="How distributable profit is calculated"
        aria-describedby="profit-info"
        className="grid size-7 place-items-center rounded-full text-slate-500 hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-emerald-600"
        onFocus={(e) => {
          if (e.target.matches(':focus-visible')) setVisible(true)
        }}
        onClick={(e) => setVisible(e.detail === 0 || !visible)}
        onBlur={() => setVisible(false)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') setVisible(false)
        }}
      >
        <svg
          viewBox="0 0 24 24"
          className="size-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5m0-9v.25" />
        </svg>
      </button>
      <span
        id="profit-info"
        role="tooltip"
        hidden={!visible}
        className="absolute right-0 bottom-full z-20 w-60 max-w-[80vw] rounded-lg bg-slate-900 px-3 py-2 text-xs leading-5 text-white shadow-lg"
      >
        Profit available for distribution after deducting selling charges and
        the tax reserve.
      </span>
    </div>
  )
}

export default function AdminDashboard() {
  const model = useAdminReport('dashboard')
  const stats = model.report?.current
  const summary = model.report?.summary
  const [recent, setRecent] = useState([])
  const [error, setError] = useState('')
  useEffect(() => {
    getRecentIpos(8)
      .then(setRecent)
      .catch(() => setError('Failed to load recent IPOs.'))
  }, [])
  return (
    <div className="space-y-6 animate-fade-in">
      <section
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        data-purpose="page-header"
      >
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
            Admin Dashboard
          </h1>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Group IPO performance overview
          </p>
        </div>
        <Link to="/admin/ipos/create" className={ADMIN_BTN_PRIMARY}>
          <svg
            className="w-4 h-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              d="M12 4v16m8-8H4"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2.5"
            />
          </svg>
          Create IPO
        </Link>
      </section>
      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
          <span> </span>
          <span>{error}</span>
        </div>
      )}
      <AdminReportControls model={model} />
      {summary && (
        <section
          aria-label="IPO summary"
          className="grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          data-purpose="kpi-metrics-grid"
        >
          <StatCard
            label="Total users"
            value={stats.users}
            sub="All periods"
            tint="bg-blue-50 text-blue-600"
            icon="M15 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm8-7.5a4 4 0 0 1 0 7.5m4 10v-2a4 4 0 0 0-3-3.87"
          />
          <StatCard
            to="/admin/ipos"
            label="Open IPOs"
            value={stats.active}
            sub={`${stats.pending} closed or processing`}
            tint="bg-teal-50 text-teal-700"
            icon="M3 7h18v13H3zM8 7V4h8v3M3 12a23 23 0 0 0 18 0M12 12v3"
          />
          <StatCard
            to={model.missing ? '/admin/reports?missing=1' : '/admin/reports'}
            label="Completed IPOs"
            value={model.total}
            sub={
              summary.incomplete
                ? `${summary.settled} settled · ${summary.incomplete} to review`
                : `${summary.settled} settled · ${summary.empty} with no bids`
            }
            tint="bg-violet-50 text-violet-600"
            icon="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM8 12l3 3 5-6"
          />
          <StatCard
            label="Distributable profit"
            value={formatCurrency(summary.distributable)}
            sub={`${summary.settled} of ${model.total} ${model.total === 1 ? 'IPO' : 'IPOs'} settled`}
            color={
              summary.distributable < 0 ? 'text-rose-700' : 'text-emerald-700'
            }
            tint={
              summary.distributable < 0
                ? 'bg-rose-50 text-rose-700'
                : 'bg-emerald-50 text-emerald-700'
            }
            icon="M6 4h12M6 9h12M7 4h3a5 5 0 1 1 0 10H7l8 7"
          >
            <ProfitInfo />
          </StatCard>
        </section>
      )}
      <section
        className="grid grid-cols-1 md:grid-cols-3 gap-5"
        data-purpose="quick-action-shortcuts"
      >
        {[
          {
            to: '/admin/ipos/create',
            label: 'Create IPO',
            desc: 'Open a new IPO for participation',
          },
          {
            to: '/admin/ipos',
            label: 'Manage IPOs',
            desc: 'View and manage all IPOs',
          },
          {
            to: '/admin/reports',
            label: 'Reports',
            desc: 'View group analytics',
          },
        ].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`group ${ADMIN_CARD} p-6 hover:border-emerald-500/40 hover:shadow-md transition-all`}
          >
            <h3 className="text-base font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
              {item.label}
            </h3>
            <p className="text-xs text-slate-500 mt-1.5 font-medium">
              {item.desc}
            </p>
          </Link>
        ))}
      </section>
      <section
        className={`${ADMIN_CARD} overflow-hidden`}
        data-purpose="recent-ipos-container"
      >
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Recent IPOs · All periods
          </h2>
          <Link
            to="/admin/ipos"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors"
          >
            View all <span aria-hidden="true">→</span>
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-xl" />
            <p className="text-sm font-semibold text-slate-600">
              No IPOs created yet
            </p>
            <Link
              to="/admin/ipos/create"
              className="text-emerald-600 text-sm font-semibold hover:underline mt-1 inline-block"
            >
              Create your first IPO →
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className={ADMIN_TH} scope="col">
                    IPO
                  </th>
                  <th className={ADMIN_TH} scope="col">
                    Status
                  </th>
                  <th className={ADMIN_TH} scope="col">
                    Overall Profit
                  </th>
                  <th className={ADMIN_TH} scope="col">
                    Created
                  </th>
                  <th className={`${ADMIN_TH} text-right`} scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {recent.map((ipo) => (
                  <tr
                    key={ipo.id}
                    className="hover:bg-slate-50/70 transition-colors"
                  >
                    <td className="py-4 px-6">
                      <div className="font-semibold text-slate-900">
                        {ipo.ipo_name}
                      </div>
                      <div className="text-xs text-slate-400 mt-0.5">
                        {ipo.ipo_code}
                      </div>
                    </td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      <span className={ipoStatusPill(ipo.status)}>
                        {getIpoStatusLabel(ipo.status)}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      {ipo.overall_profit != null ? (
                        <span className="font-bold text-emerald-600">
                          {formatCurrency(ipo.overall_profit)}
                        </span>
                      ) : (
                        <span className="text-slate-400 font-medium">—</span>
                      )}
                    </td>
                    <td className="py-4 px-6 text-slate-600 font-medium whitespace-nowrap">
                      {formatDate(ipo.created_at)}
                    </td>
                    <td className="py-4 px-6 text-right whitespace-nowrap">
                      <Link
                        to={`/admin/ipos/${ipo.id}`}
                        className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 inline-flex items-center gap-1 transition-colors"
                      >
                        Manage <span aria-hidden="true">→</span>
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
