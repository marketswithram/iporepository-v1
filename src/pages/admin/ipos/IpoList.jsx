import { useState } from 'react'
import { Link } from 'react-router-dom'
import NoOneAppliedButton from '../../../components/admin/NoOneAppliedButton'
import { updateIpoStatus } from '../../../services/ipoService'
import { useAdminReport } from '../../../hooks/useAdminReport'
import {
  AdminReportControls,
  ScheduleLink,
} from '../../../components/admin/AdminReportControls'
import { ReportPagination } from '../../../components/ReportControls'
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
  const model = useAdminReport('ipos')
  const { loading, status, search, retry: reload } = model
  const ipos = model.report?.rows ?? []
  const [error, setError] = useState('')
  const [publishing, setPublishing] = useState(null)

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
      <AdminReportControls model={model} />
      <section
        className="flex flex-wrap items-center gap-3"
        data-purpose="filter-bar"
      >
        <input
          type="text"
          value={search}
          onChange={(e) => model.selectSearch(e.target.value)}
          placeholder="Search by name or code…"
          className={`${FILTER_CTRL} w-full sm:w-80 pl-3.5 pr-4 py-2.5 placeholder-slate-400`}
        />
        <select
          value={status}
          onChange={(e) => model.selectStatus(e.target.value)}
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
          <div className="w-12 h-12 rounded-2xl bg-slate-100 flex items-center justify-center mx-auto mb-3 text-xl" />
          <p className="text-sm font-semibold text-slate-600">No IPOs found</p>
          <p className="text-sm text-slate-500">
            Try a different period or status.
          </p>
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
                      NSE Symbol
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
                        {ipo.status === 'COMPLETED' && (
                          <div className="mt-1 text-xs text-slate-500">
                            {ipo.listing_date ? (
                              formatDate(ipo.listing_date)
                            ) : (
                              <ScheduleLink ipo={ipo} />
                            )}
                            {ipo.completed_without_applications &&
                              ' · No one applied'}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-6 whitespace-nowrap">
                        {ipo.nse_symbol ? (
                          <span className="inline-block px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald-700 bg-emerald-50 rounded border border-emerald-200/80">
                            {ipo.nse_symbol}
                          </span>
                        ) : ipo.status === 'OPEN' ? (
                          <Link
                            to={`/admin/ipos/${ipo.id}`}
                            className="inline-block px-2 py-0.5 text-[11px] font-semibold text-amber-700 bg-amber-50 hover:bg-amber-100 rounded border border-amber-200/80 transition-colors"
                            title="Add NSE symbol in Edit IPO so live subscription sync picks up this IPO"
                          >
                            Missing
                          </Link>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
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
                        {ipo.creator ?? '—'}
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
                          <NoOneAppliedButton
                            ipo={ipo}
                            participantCount={ipo.participantCount}
                            onError={setError}
                            refresh={reload}
                          />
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
            <ReportPagination model={model} />
          </div>
        </>
      )}
    </div>
  )
}
