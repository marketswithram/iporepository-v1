import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminIpos, updateIpoStatus } from '../../../services/ipoService'
import {
  formatCurrency,
  formatDate,
  getIpoStatusLabel,
} from '../../../utils/formatters'
import {
  ipoStatusPill,
  ADMIN_CARD,
  ADMIN_TH,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
} from '../../../utils/adminUi'

const STATUSES = [
  '',
  'DRAFT',
  'OPEN',
  'CLOSED',
  'PROCESSING',
  'COMPLETED',
  'CANCELLED',
]
const FILTER_CTRL =
  'text-sm text-slate-700 bg-white rounded-xl border border-slate-200/90 shadow-sm focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors'

export default function IpoList() {
  const [ipos, setIpos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(0)
  const [publishing, setPublishing] = useState(null) // ipo id being published
  const PAGE_SIZE = 15

  const reload = () => {
    setLoading(true)
    getAdminIpos({ page, pageSize: PAGE_SIZE, status: status || null, search })
      .then(({ data, count }) => {
        setIpos(data)
        setTotal(count)
      })
      .catch(() => setError('Failed to load IPOs.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    reload()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, status, search])

  const handleQuickPublish = async (ipoId, e) => {
    e.stopPropagation()
    e.preventDefault()
    if (
      !window.confirm('Publish this IPO? It will become visible to all users.')
    )
      return
    setPublishing(ipoId)
    try {
      await updateIpoStatus(ipoId, 'OPEN')
      reload()
    } catch (err) {
      setError(err?.message || 'Failed to publish IPO.')
    } finally {
      setPublishing(null)
    }
  }

  // Debounce search
  const handleSearch = (e) => {
    setSearch(e.target.value)
    setPage(1)
  }
  const handleStatus = (e) => {
    setStatus(e.target.value)
    setPage(1)
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <section
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
        data-purpose="page-header"
      >
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
          IPO Management
        </h1>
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

      {/* Filters */}
      <section
        className="flex flex-wrap items-center gap-3"
        data-purpose="filter-bar"
      >
        <input
          type="text"
          value={search}
          onChange={handleSearch}
          placeholder="Search by name or code…"
          className={`${FILTER_CTRL} w-full sm:w-80 pl-3.5 pr-4 py-2.5 placeholder-slate-400`}
        />
        <select
          value={status}
          onChange={handleStatus}
          className={`${FILTER_CTRL} py-2.5 pl-3 pr-8 font-medium cursor-pointer`}
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s ? getIpoStatusLabel(s) : 'All Statuses'}
            </option>
          ))}
        </select>
      </section>

      {error && (
        <div className="flex items-start gap-3 p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
          <span> </span>
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-16">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : ipos.length === 0 ? (
        <div className={`${ADMIN_CARD} py-14 text-center text-slate-400`}>
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-xl">
            {' '}
          </div>
          <p className="text-sm font-semibold text-slate-600">No IPOs found</p>
          <Link
            to="/admin/ipos/create"
            className="text-emerald-600 text-sm font-semibold hover:underline mt-1 inline-block"
          >
            Create your first IPO →
          </Link>
        </div>
      ) : (
        <>
          <div
            className={`${ADMIN_CARD} overflow-hidden flex flex-col`}
            data-purpose="table-card"
          >
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left border-collapse min-w-[960px]">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50">
                    <th className={ADMIN_TH} scope="col">
                      Code
                    </th>
                    <th className={ADMIN_TH} scope="col">
                      IPO Name
                    </th>
                    <th className={ADMIN_TH} scope="col">
                      Price
                    </th>
                    <th className={ADMIN_TH} scope="col">
                      Status
                    </th>
                    <th className={ADMIN_TH} scope="col">
                      Start
                    </th>
                    <th className={ADMIN_TH} scope="col">
                      End
                    </th>
                    <th className={ADMIN_TH} scope="col">
                      Profit
                    </th>
                    <th className={ADMIN_TH} scope="col">
                      Created By
                    </th>
                    <th className={`${ADMIN_TH} text-right`} scope="col">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm text-slate-700">
                  {ipos.map((ipo) => (
                    <tr
                      key={ipo.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <span className="inline-block px-2 py-0.5 font-mono text-[11px] text-slate-600 bg-slate-100 rounded border border-slate-200/60">
                          {ipo.ipo_code}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 font-semibold text-slate-900 whitespace-nowrap">
                        {ipo.ipo_name}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap font-medium text-slate-800">
                        {formatCurrency(ipo.ipo_price)}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        <span className={ipoStatusPill(ipo.status)}>
                          {getIpoStatusLabel(ipo.status)}
                        </span>
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap text-slate-600">
                        {formatDate(ipo.start_date)}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap text-slate-600">
                        {formatDate(ipo.end_date)}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        {ipo.overall_profit != null ? (
                          <span className="font-bold text-emerald-600">
                            {formatCurrency(ipo.overall_profit)}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap text-slate-600">
                        {ipo.profiles?.username ?? '—'}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap text-right">
                        <div className="flex items-center justify-end gap-2">
                          {ipo.status === 'DRAFT' && (
                            <button
                              onClick={(e) => handleQuickPublish(ipo.id, e)}
                              disabled={publishing === ipo.id}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 shadow-sm transition-all disabled:opacity-60 disabled:cursor-not-allowed"
                              title="Publish IPO (make visible to users)"
                            >
                              {publishing === ipo.id ? '…' : ' Publish'}
                            </button>
                          )}
                          <Link
                            to={`/admin/ipos/${ipo.id}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:text-emerald-800 border border-emerald-200/80 transition-all active:scale-95 whitespace-nowrap"
                          >
                            <span>Manage</span>
                            <svg
                              className="w-3.5 h-3.5"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth="2"
                                d="M9 5l7 7-7 7"
                              />
                            </svg>
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              className="px-5 py-3.5 bg-white border-t border-slate-100 flex justify-end"
              data-purpose="table-footer-status"
            >
              <span className="text-xs font-medium text-slate-400">
                {total} IPOs total
              </span>
            </div>
          </div>
          {total > PAGE_SIZE && (
            <div className="flex justify-center items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className={`${ADMIN_BTN_SECONDARY} !py-1.5 !px-3 text-xs`}
              >
                ← Prev
              </button>
              <span className="px-3 py-1.5 text-sm font-medium text-slate-600">
                {page} / {Math.ceil(total / PAGE_SIZE)}
              </span>
              <button
                onClick={() => setPage((p) => p + 1)}
                disabled={page * PAGE_SIZE >= total}
                className={`${ADMIN_BTN_SECONDARY} !py-1.5 !px-3 text-xs`}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
