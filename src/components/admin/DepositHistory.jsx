import { useEffect, useState } from 'react'
import { ReportControls, ReportPagination } from '../ReportControls'
import { depositHistory } from '../../services/depositService'
import { depositActions, depositCsv } from '../../utils/depositCsv'
import { ADMIN_INPUT, ADMIN_BTN_SECONDARY } from '../../utils/adminUi'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../utils/formatters'
import { todayIso } from '../../utils/ipoCalendar'
import { currentFinancialYear } from '../../utils/reportPeriod'

export default function DepositHistory({ report, member, clearMember }) {
  const currentFY = currentFinancialYear(todayIso())
  const [filters, setFilters] = useState({
    period: 'FY' + currentFY,
    page: 1,
    kind: '',
    search: '',
  })
  const [result, setResult] = useState(null)
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState('')
  const update = (change) => setFilters((f) => ({ ...f, page: 1, ...change }))
  const current =
    result?.filters === filters && result.member === member ? result : null

  useEffect(() => {
    let active = true
    const timer = setTimeout(
      () => {
        depositHistory({ ...filters, member })
          .then((response) => {
            if (active) setResult({ filters, member, ...response })
          })
          .catch((err) => {
            if (active)
              setResult({
                filters,
                member,
                error: err.message || 'Could not load history.',
              })
          })
      },
      filters.search ? 250 : 0,
    )
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [filters, member])

  async function download() {
    setExporting(true)
    setExportError('')
    try {
      const { rows } = await depositHistory({ ...filters, member }, true)
      const file = new Blob(['\uFEFF', depositCsv(rows)], {
        type: 'text/csv;charset=utf-8',
      })
      const link = document.createElement('a')
      link.href = URL.createObjectURL(file)
      link.download = 'deposit-history-' + filters.period + '.csv'
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 1000)
    } catch (err) {
      setExportError(err.message || 'Export failed.')
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 p-4">
        <ReportControls
          model={{
            report,
            currentFY,
            period: filters.period,
            view: 'dashboard',
            selectPeriod: (period) => update({ period }),
            dateLabel: 'By transaction date',
            loading: !current,
          }}
        />
        <select
          className={ADMIN_INPUT + ' sm:max-w-52'}
          aria-label="Action"
          value={filters.kind}
          onChange={(e) => update({ kind: e.target.value })}
        >
          <option value="">All actions</option>
          {Object.entries(depositActions).map(([key, label]) => (
            <option key={key} value={key}>
              {label}
            </option>
          ))}
        </select>
        {member ? (
          <button
            className="text-sm text-emerald-800 font-semibold"
            onClick={() => {
              clearMember()
              update({})
            }}
          >
            @{member.username} ×
          </button>
        ) : (
          <input
            type="search"
            className={ADMIN_INPUT + ' sm:max-w-52'}
            placeholder="Search members"
            aria-label="Search history"
            value={filters.search}
            onChange={(e) => update({ search: e.target.value })}
          />
        )}
        <button
          disabled={exporting || !current?.total}
          className={ADMIN_BTN_SECONDARY}
          onClick={download}
        >
          {exporting ? 'Exporting…' : 'Export CSV'}
        </button>
      </div>
      {exportError && (
        <p role="alert" className="alert-error">
          {exportError}
        </p>
      )}
      {current?.error && (
        <p role="alert" className="alert-error">
          {current.error} <button onClick={() => update({})}>Retry</button>
        </p>
      )}
      {current?.total === 0 && (
        <p className="p-8 text-center text-slate-500">
          No activity matches these filters.
        </p>
      )}
      {current?.total > 0 && (
        <>
          <div className="overflow-x-auto">
            <table className="w-full whitespace-nowrap text-left text-sm tabular-nums">
              <thead className="bg-slate-50 text-xs text-slate-600">
                <tr>
                  {[
                    'Date',
                    'Member',
                    'Action',
                    'Amount',
                    'Balance after entry',
                    'Details',
                    'Recorded by',
                  ].map((h) => (
                    <th key={h} className="p-3">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {current.rows.map((row) => (
                  <tr key={row.id}>
                    <td className="p-3">{formatDate(row.event_date)}</td>
                    <td className="p-3">
                      {row.full_name}
                      <div className="text-xs text-slate-500">
                        @{row.username}
                      </div>
                    </td>
                    <td className="p-3">
                      {depositActions[row.kind]}
                      {row.kind === 'REQUIRE' && (
                        <div className="text-xs text-slate-500">
                          Target {formatCurrency(row.required_amount)}
                        </div>
                      )}
                    </td>
                    <td className="p-3 font-medium">
                      {formatCurrency(row.amount)}
                    </td>
                    <td className="p-3">{formatCurrency(row.balance)}</td>
                    <td className="p-3 min-w-44 max-w-xs whitespace-normal break-words">
                      {[row.method, row.reference, row.remarks]
                        .filter(Boolean)
                        .join(' · ') || '—'}
                    </td>
                    <td className="p-3">
                      @{row.actor}
                      <div className="text-xs text-slate-500">
                        {formatDateTime(row.recorded_at)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ReportPagination
            model={{
              total: current.total,
              page: filters.page,
              setPage: (page) => update({ page }),
            }}
          />
        </>
      )}
    </>
  )
}
