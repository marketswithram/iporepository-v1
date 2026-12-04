import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  getAdminDashboardStats,
  getRecentIpos,
} from '../../services/ipoService'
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
function StatCard({ label, value, color = 'text-slate-900', sub }) {
  return (
    <div className={`${ADMIN_CARD} p-5 hover:shadow transition-shadow`}>
      <p className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
        {label}
      </p>
      <p
        className={`text-3xl md:text-4xl font-extrabold mt-3 tracking-tight ${color}`}
      >
        {value}
      </p>
      {sub && <p className="text-xs text-slate-400 mt-2 font-medium">{sub}</p>}
    </div>
  )
}
export default function AdminDashboard() {
  const [stats, setStats] = useState(null)
  const [recent, setRecent] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    Promise.all([getAdminDashboardStats(), getRecentIpos(8)])
      .then(([s, r]) => {
        setStats(s)
        setRecent(r)
      })
      .catch(() => setError('Failed to load dashboard stats.'))
      .finally(() => setLoading(false))
  }, [])
  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
      </div>
    )
  }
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
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        data-purpose="kpi-metrics-grid"
      >
        <StatCard label="Total Users" value={stats?.total_users ?? 0} />
        <StatCard
          label="Active IPOs"
          value={stats?.active_ipos ?? 0}
          color="text-emerald-600"
        />
        <StatCard
          label="Completed IPOs"
          value={stats?.completed_ipos ?? 0}
          color="text-purple-700"
        />
        <StatCard
          label="Total Group Profit"
          value={formatCurrency(stats?.total_group_profit ?? 0)}
          color="text-emerald-600"
          sub="From all completed IPOs"
        />
      </section>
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
          <h2 className="text-base font-bold text-slate-900">Recent IPOs</h2>
          <Link
            to="/admin/ipos"
            className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors"
          >
            View all <span aria-hidden="true">→</span>
          </Link>
        </div>
        {recent.length === 0 ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-xl">
              {' '}
            </div>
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
