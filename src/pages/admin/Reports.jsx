<<<<<<< HEAD
import { useEffect, useMemo, useRef, useState } from 'react'
import { getAdminIpos, getIpoSettlementReport } from '../../services/ipoService'
import { buildSettlementReport, buildReportCsv } from '../../utils/settlementReport'
import { formatCurrency, formatDate, formatDateTime } from '../../utils/formatters'
/** * Reports: one completed IPO at a time, exactly as it was published. *   - IPO numbers (profit, charges, tax, shared out) come from the saved settlement calculation, so they match the *     Automated Settlement screen. *   - Every participant shows the investor AND the applied-from person, whether they were allotted, and what each of *     the two people gets (80 / 20 through an account holder, 100% on an own account). *   - The admin participant ("markets with ram") is a participant only: never allotted, it just shares the profit. */
function Tile({ label, value, hint, color = 'text-gray-900', testId }) { return (<div className="bg-gray-50 rounded-lg p-3" data-testid={testId}>      <p className="text-[11px] text-gray-500 font-medium">{label}</p>      <p className={`font-bold text-base mt-0.5 ${color}`}>{value}</p>      {hint && <p className="text-[10px] text-gray-400 mt-0.5">{hint}</p>}    </div>) }
const money = v => (v === null || v === undefined ? '—' : formatCurrency(v))
function Person({ name, username }) { return (<>      <p className="font-medium text-gray-900">{name}</p>      {username && <p className="text-gray-400">@{username}</p>}    </>) }
export default function AdminReports() {
    const [completedIpos, setCompletedIpos] = useState([])
    const [selectedIpo, setSelectedIpo] = useState(null)
    const [raw, setRaw] = useState(null)   // { participants, results, run } of the selected IPO
    const [loading,       setLoading]       = useState(true)
    const [reportLoading, setReportLoading] = useState(false)
    const [listError,     setListError]     = useState('')
    const [error,         setError]         = useState('')
    const latestRequest = useRef(0)
    useEffect(() => { getAdminIpos({ status: 'COMPLETED', pageSize: 100 }).then(({ data }) => setCompletedIpos(data)).catch(() => setListError('Failed to load completed IPOs.')).finally(() => setLoading(false)) }, [])
    // Clicking IPO A and then IPO B quickly must never leave A's numbers under B's name
    const handleSelectIpo = async ipo => {
        const mine = ++latestRequest.current
        setSelectedIpo(ipo)
        setRaw(null)
        setError('')
        setReportLoading(true)
        try {
            const data = await getIpoSettlementReport(ipo.id)
            if (mine === latestRequest.current) setRaw(data)
        } catch {
            if (mine === latestRequest.current) setError(`Failed to load the report for ${ipo.ipo_name}.`)
        } finally {
            if (mine === latestRequest.current) setReportLoading(false)
        }
    }
    const report = useMemo(() => (raw ? buildSettlementReport({ ...raw, ipoPrice: selectedIpo?.ipo_price }) : null), [raw, selectedIpo],)
    const handleExportCSV = () => {
        if (!report?.rows.length) return
        const blob = new Blob([buildReportCsv(report)], { type: 'text/csv;charset=utf-8' })
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url; a.download = `${selectedIpo?.ipo_code ?? 'report'}_results.csv`
        a.click(); URL.revokeObjectURL(url)
    }
    const t = report?.totals
    const s = report?.summary
    return (<div className="space-y-6 animate-fade-in">      <h1 className="page-title">Reports</h1>
        {listError && <div className="alert-error">{listError}</div>}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">        {/* Completed IPOs list */}        <div className="bg-white rounded-xl border border-gray-200 shadow-sm self-start">          <div className="px-5 py-4 border-b border-gray-100">            <h2 className="section-title">Completed IPOs</h2>          </div>          <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">            {loading ? (<div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" /></div>) : completedIpos.length === 0 ? (<div className="py-10 text-center text-gray-400 text-sm">No completed IPOs yet</div>) : completedIpos.map(ipo => (<button key={ipo.id} onClick={() => handleSelectIpo(ipo)} className={`w-full text-left px-5 py-3.5 hover:bg-gray-50 transition-colors ${selectedIpo?.id === ipo.id ? 'bg-indigo-50 border-l-2 border-indigo-600' : ''}`}>                <p className="font-semibold text-sm text-gray-900">{ipo.ipo_name}</p>                <div className="flex items-center gap-2 mt-0.5">                  <code className="text-xs text-gray-400">{ipo.ipo_code}</code>                  {ipo.overall_profit != null && (<span className="text-xs text-green-600 font-medium" title="Profit shared out among the participants">                      shared {formatCurrency(ipo.overall_profit)}                    </span>)}                </div>              </button>))}          </div>        </div>
            {/* Report detail */}        <div className="md:col-span-2 space-y-4 min-w-0">          {!selectedIpo ? (<div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 text-center text-gray-400">              <p className="text-3xl mb-3"> </p>              <p>Select a completed IPO to view its report</p>            </div>) : (<>              <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-5" data-testid="report-header">                <div className="flex items-start justify-between gap-3 mb-4">                  <div>                    <h2 className="section-title">{selectedIpo.ipo_name}</h2>                    <p className="text-xs text-gray-400">                      {selectedIpo.ipo_code}                      {t && ` · ${t.participants} participant${t.participants === 1 ? '' : 's'}`}                      {selectedIpo.completed_at && ` · completed ${formatDate(selectedIpo.completed_at)}`}                      {s?.publishedAt && ` · published ${formatDateTime(s.publishedAt)}`}                    </p>                  </div>                  <button onClick={handleExportCSV} disabled={!report?.rows.length} className="btn btn-secondary btn-sm shrink-0">                    ⬇ Export CSV                  </button>                </div>
                {error && (<div className="alert-error flex items-center justify-between gap-3">                    <span>{error}</span>                    <button type="button" className="underline font-medium text-sm" onClick={() => handleSelectIpo(selectedIpo)}>Try again</button>                  </div>)}
                {reportLoading && (<div className="flex justify-center py-6"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" /></div>)}
                {report && (<div className="space-y-3">                    {/* the IPO's own numbers, as on the Automated Settlement screen */}                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">                      <Tile testId="tile-total-profit" label="Total IPO profit" value={money(s.totalProfit)} color="text-indigo-700" hint={s.totalProfit === null ? 'Not saved for this IPO' : `Sold at ${formatCurrency(s.effectiveSellingPrice)} on average · ${s.allottedLots} lot${s.allottedLots === 1 ? '' : 's'} allotted`} />                      <Tile testId="tile-charges" label="Selling charges" value={money(s.sellingCharges)} hint={s.sellingCharges === null ? 'Not saved for this IPO' : 'Taken off before sharing'} />                      <Tile testId="tile-tax" label="Tax reserve" value={money(s.taxReserve)} color="text-amber-700" hint={s.taxRate === null ? 'Added up from the rows' : `${Math.round(s.taxRate * 100)}% on the allotted sales`} />                      <Tile testId="tile-shared" label="Distributable profit" value={money(s.distributableProfit)} color="text-green-700" hint="Profit − tax reserve − charges" />                    </div>                    {/* the people */}                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">                      <Tile testId="tile-participants" label="Participants" value={t.participants} hint={`${t.allotted} allotted · ${t.notAllotted} not allotted${t.participantOnly ? ' (incl. admin, participant only)' : ''}`} />                      <Tile testId="tile-contributed" label="Total contributed" value={money(t.contributed)} hint="Money put in by everyone" />                      <Tile testId="tile-investors" label="Investors get" value={money(t.investorGets)} color="text-blue-700" hint="100% on own account, 80% through an account holder" />                      <Tile testId="tile-holders" label="Account holders get" value={money(t.holderGets)} color="text-purple-700" hint="20% when they applied for another investor" />                    </div>
                    <p className={`text-xs ${report.reconciliation.ok ? 'text-emerald-700' : 'text-amber-700 font-medium'}`} data-testid="reconciliation">                      {report.reconciliation.ok ? `✓ The profit shares below add up to ${formatCurrency(report.reconciliation.sharesTotal)}${report.reconciliation.difference ? ` (the distributable profit is ${formatCurrency(report.reconciliation.distributable)}; the ${formatCurrency(Math.abs(report.reconciliation.difference))} difference is rounding of each share).` : ', the distributable profit.'}` : ` The profit shares below add up to ${formatCurrency(report.reconciliation.sharesTotal)} but the distributable profit is ${formatCurrency(report.reconciliation.distributable)}.`}                    </p>                    {report.notes.map(n => (<p key={n} className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">{n}</p>))}                  </div>)}              </div>
                {report && (<div className="table-wrapper overflow-x-auto" data-testid="report-table">                  <table className="table text-xs">                    <thead>                      <tr>                        <th>#</th>                        <th>Investor</th>                        <th>Applied from</th>                        <th className="text-right">Amount</th>                        <th className="text-center">Allotted</th>                        <th className="text-center">Lots allotted</th>                        <th className="text-right">Refund</th>                        <th className="text-right">Profit share</th>                        <th className="text-right">Tax reserve</th>                        <th className="text-right">Final settlement</th>                        <th className="text-right">Investor gets</th>                        <th className="text-right">Acct. holder gets</th>                      </tr>                    </thead>                    <tbody>                      {report.rows.map(r => (<tr key={r.participationId} data-testid={r.isAdmin ? 'report-row-admin' : 'report-row'}>                          <td className="text-gray-400">{r.serial}</td>                          <td>                            <Person name={r.investorName} username={r.investorUsername} />                            {r.isAdmin && <span className="badge badge-green mt-0.5">Participant only</span>}                          </td>                          <td>                            {r.samePerson && !r.isAdmin ? <span className="text-gray-400">same person</span> : <Person name={r.appliedFrom} username={r.appliedFromUsername} />}                          </td>                          <td className="text-right font-mono">{formatCurrency(r.amountContributed)}</td>                          <td className="text-center">                            {r.status === 'ALLOTTED' && <span className="badge badge-green">Yes</span>}                            {r.status === 'NOT_ALLOTTED' && <span className="badge badge-gray">No</span>}                            {r.status === 'NO_RESULT' && <span className="badge badge-yellow">No result</span>}                          </td>                          <td className="text-center font-mono">{r.lots}</td>                          <td className="text-right font-mono">{formatCurrency(r.refund)}</td>                          <td className={`text-right font-mono ${r.profitShare > 0 ? 'text-green-600 font-semibold' : r.profitShare < 0 ? 'text-red-600 font-semibold' : ''}`}>{formatCurrency(r.profitShare)}</td>                          <td className="text-right font-mono">{formatCurrency(r.taxReserve)}</td>                          <td className="text-right font-mono font-semibold text-blue-700">{formatCurrency(r.finalSettlement)}</td>                          <td className="text-right font-mono">{formatCurrency(r.investorGets)}</td>                          <td className="text-right font-mono">{formatCurrency(r.holderGets)}</td>                        </tr>))}                    </tbody>                    <tfoot className="bg-gray-50 font-bold text-gray-900 border-t-2 border-gray-200">                      <tr data-testid="report-totals">                        <td colSpan={3}>Total ({t.participants})</td>                        <td className="text-right font-mono">{formatCurrency(t.contributed)}</td>                        <td className="text-center">{t.allotted} Yes</td>                        <td className="text-center font-mono">{t.lots}</td>                        <td className="text-right font-mono">{formatCurrency(t.refund)}</td>                        <td className="text-right font-mono text-green-700">{formatCurrency(t.profitShares)}</td>                        <td className="text-right font-mono">{formatCurrency(t.taxReserve)}</td>                        <td className="text-right font-mono text-blue-700">{formatCurrency(t.finalSettlement)}</td>                        <td className="text-right font-mono">{formatCurrency(t.investorGets)}</td>                        <td className="text-right font-mono">{formatCurrency(t.holderGets)}</td>                      </tr>                    </tfoot>                  </table>                </div>)}            </>)}        </div>      </div>    </div>)
=======
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminIpos, getIpoResultReport } from '../../services/ipoService'
import { formatCurrency, formatDate, getIpoStatusBadgeClass, getIpoStatusLabel } from '../../utils/formatters'

export default function AdminReports() {
  const [completedIpos, setCompletedIpos] = useState([])
  const [selectedIpo,   setSelectedIpo]   = useState(null)
  const [report,        setReport]        = useState([])
  const [loading,       setLoading]       = useState(true)
  const [reportLoading, setReportLoading] = useState(false)
  const [error,         setError]         = useState('')

  useEffect(() => {
    getAdminIpos({ status: 'COMPLETED', pageSize: 100 })
      .then(({ data }) => setCompletedIpos(data))
      .catch(() => setError('Failed to load completed IPOs.'))
      .finally(() => setLoading(false))
  }, [])

  const handleSelectIpo = async (ipo) => {
    setSelectedIpo(ipo)
    setReportLoading(true)
    try {
      const data = await getIpoResultReport(ipo.id)
      setReport(data)
    } catch {
      setError('Failed to load report for ' + ipo.ipo_name)
    } finally {
      setReportLoading(false)
    }
  }

  const handleExportCSV = () => {
    if (!report.length) return
    const headers = ['Username', 'Full Name', 'Applied', 'Allotted', 'Lots', 'Applied From', 'Refund', 'Profit', 'Tax', 'Settlement']
    const rows = report.map(r => [
      r.username, r.full_name,
      r.applied ? 'Yes' : 'No', r.allotted ? 'Yes' : 'No',
      r.lots ?? 0, r.applied_from ?? '',
      r.refund_amount ?? 0, r.profit_amount ?? 0,
      r.tax_amount ?? 0, r.final_settlement_amount ?? 0,
    ])
    const csv = [headers, ...rows].map(row => row.map(v => `"${v}"`).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const url  = URL.createObjectURL(blob)
    const a    = document.createElement('a')
    a.href = url; a.download = `${selectedIpo?.ipo_code ?? 'report'}_results.csv`
    a.click(); URL.revokeObjectURL(url)
  }

  const totals = report.reduce((acc, r) => ({
    profit:     acc.profit     + Number(r.profit_amount     ?? 0),
    tax:        acc.tax        + Number(r.tax_amount        ?? 0),
    settlement: acc.settlement + Number(r.final_settlement_amount ?? 0),
    refund:     acc.refund     + Number(r.refund_amount     ?? 0),
    allotted:   acc.allotted   + (r.allotted ? 1 : 0),
  }), { profit: 0, tax: 0, settlement: 0, refund: 0, allotted: 0 })

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="page-title">Reports</h1>

      {error && <div className="alert-error">{error}</div>}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Completed IPOs list */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm">
          <div className="px-5 py-4 border-b border-gray-100">
            <h2 className="section-title">Completed IPOs</h2>
          </div>
          <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" /></div>
            ) : completedIpos.length === 0 ? (
              <div className="py-10 text-center text-gray-400 text-sm">No completed IPOs yet</div>
            ) : completedIpos.map(ipo => (
              <button key={ipo.id} onClick={() => handleSelectIpo(ipo)}
                className={`w-full text-left px-5 py-3.5 hover:bg-gray-50 transition-colors ${selectedIpo?.id === ipo.id ? 'bg-indigo-50 border-l-2 border-indigo-600' : ''}`}>
                <p className="font-semibold text-sm text-gray-900">{ipo.ipo_name}</p>
                <div className="flex items-center gap-2 mt-0.5">
                  <code className="text-xs text-gray-400">{ipo.ipo_code}</code>
                  {ipo.overall_profit != null && <span className="text-xs text-green-600 font-medium">{formatCurrency(ipo.overall_profit)}</span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Report Detail */}
        <div className="md:col-span-2 space-y-4">
          {!selectedIpo ? (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm py-16 text-center text-gray-400">
              <p className="text-3xl mb-3">📈</p>
              <p>Select a completed IPO to view its report</p>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-6 py-5">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="section-title">{selectedIpo.ipo_name}</h2>
                    <p className="text-xs text-gray-400">{selectedIpo.ipo_code} · {report.length} participants</p>
                  </div>
                  <button onClick={handleExportCSV} disabled={!report.length} className="btn btn-secondary btn-sm">
                    ⬇ Export CSV
                  </button>
                </div>
                {/* Summary row */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
                  {[
                    { label: 'Allotted',    value: `${totals.allotted} / ${report.length}` },
                    { label: 'Total Profit', value: formatCurrency(totals.profit), color: 'text-green-700' },
                    { label: 'Total Tax',    value: formatCurrency(totals.tax), color: 'text-amber-700' },
                    { label: 'Total Settlement', value: formatCurrency(totals.settlement), color: 'text-blue-700' },
                  ].map(({ label, value, color }) => (
                    <div key={label} className="bg-gray-50 rounded-lg p-3 text-center">
                      <p className={`font-bold text-sm ${color ?? 'text-gray-900'}`}>{value}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>
              </div>

              {reportLoading ? (
                <div className="flex justify-center py-8"><div className="w-8 h-8 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin" /></div>
              ) : (
                <div className="table-wrapper">
                  <table className="table text-xs">
                    <thead><tr><th>#</th><th>Name</th><th>Applied</th><th>Allotted</th><th>Lots</th><th>Refund</th><th>Profit</th><th>Tax</th><th>Settlement</th></tr></thead>
                    <tbody>
                      {report.map((r, i) => (
                        <tr key={r.participation_id}>
                          <td className="text-gray-400">{i + 1}</td>
                          <td><p className="font-medium">{r.full_name}</p><p className="text-gray-400">@{r.username}</p></td>
                          <td>{r.applied ? '✅' : '❌'}</td>
                          <td>{r.allotted ? '✅' : '❌'}</td>
                          <td>{r.lots ?? 0}</td>
                          <td>{formatCurrency(r.refund_amount)}</td>
                          <td className={r.profit_amount > 0 ? 'text-green-600 font-semibold' : ''}>{formatCurrency(r.profit_amount)}</td>
                          <td>{formatCurrency(r.tax_amount)}</td>
                          <td className="font-semibold text-blue-700">{formatCurrency(r.final_settlement_amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
}
