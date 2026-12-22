import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getIpoSettlementReport } from '../../services/ipoService'
import { useAdminReport } from '../../hooks/useAdminReport'
import {
  AdminReportControls,
  ScheduleLink,
  SettlementTotals,
} from '../../components/admin/AdminReportControls'
import { ReportPagination } from '../../components/ReportControls'
import {
  buildSettlementReport,
  buildReportCsv,
} from '../../utils/settlementReport'
import {
  formatCurrency,
  formatDate,
  formatDateTime,
} from '../../utils/formatters'
import { ADMIN_CARD, ADMIN_BTN_SECONDARY } from '../../utils/adminUi'

/**
 * Reports: one completed IPO at a time, exactly as it was published.
 * - IPO numbers (profit, charges, tax, shared out) come from the saved settlement calculation.
 * - Every participant shows the investor and the applied-from person.
 * - The admin participant is never allotted; it only shares the profit.
 */
const TILE_TONES = {
  default: {
    box: 'bg-slate-50 border-slate-100',
    label: 'text-slate-500',
    value: 'text-slate-800',
    hint: 'text-slate-400',
  },
  emerald: {
    box: 'bg-emerald-50/70 border-emerald-100',
    label: 'text-emerald-800',
    value: 'text-emerald-700',
    hint: 'text-emerald-600/80',
  },
  amber: {
    box: 'bg-slate-50 border-slate-100',
    label: 'text-slate-500',
    value: 'text-amber-700',
    hint: 'text-slate-400',
  },
  blue: {
    box: 'bg-blue-50/50 border-blue-100',
    label: 'text-blue-800',
    value: 'text-blue-600',
    hint: 'text-blue-500',
  },
  purple: {
    box: 'bg-purple-50/50 border-purple-100',
    label: 'text-purple-800',
    value: 'text-purple-600',
    hint: 'text-purple-500',
  },
}

function Tile({ label, value, hint, tone = 'default', testId }) {
  const c = TILE_TONES[tone] ?? TILE_TONES.default

  return (
    <div className={`p-3.5 rounded-lg border ${c.box}`} data-testid={testId}>
      <p className={`text-[11px] font-medium ${c.label}`}>{label}</p>
      <p className={`text-lg font-bold mt-0.5 ${c.value}`}>{value}</p>
      {hint && (
        <p className={`text-[10px] mt-1 leading-snug ${c.hint}`}>{hint}</p>
      )}
    </div>
  )
}

const money = (v) => (v === null || v === undefined ? '—' : formatCurrency(v))

const TH =
  'py-3 px-4 text-[11px] font-bold text-slate-400 uppercase tracking-wider'

const PILL =
  'inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border'

function Person({ name, username }) {
  return (
    <>
      <p className="font-bold text-slate-900 leading-tight">{name}</p>
      {username && <p className="text-[11px] text-slate-400">@{username}</p>}
    </>
  )
}

function Spinner() {
  return (
    <div className="flex justify-center py-6">
      <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
    </div>
  )
}

export default function AdminReports() {
  const [params] = useSearchParams()

  const model = useAdminReport('reports', {
    initialMissing: params.get('missing') === '1',
  })

  const completedIpos = model.report?.rows ?? []
  const [selection, setSelection] = useState(null)
  const selectedIpo = selection?.source === model.report ? selection?.ipo : null

  const [raw, setRaw] = useState(null)
  const loading = model.loading
  const [reportLoading, setReportLoading] = useState(false)
  const [error, setError] = useState('')

  const latestRequest = useRef(0)

  const handleSelectIpo = async (ipo) => {
    const mine = ++latestRequest.current

    setSelection({ ipo, source: model.report })
    setRaw(null)
    setError('')

    if (ipo.completed_without_applications || !ipo.results) {
      setReportLoading(false)
      return
    }

    setReportLoading(true)

    try {
      const data = await getIpoSettlementReport(ipo.id)

      if (mine === latestRequest.current) {
        setRaw(data)
      }
    } catch {
      if (mine === latestRequest.current) {
        setError(`Failed to load the report for ${ipo.ipo_name}.`)
      }
    } finally {
      if (mine === latestRequest.current) {
        setReportLoading(false)
      }
    }
  }

  const report = useMemo(
    () =>
      raw && selectedIpo
        ? buildSettlementReport({
            ...raw,
            ipoPrice: selectedIpo?.ipo_price,
          })
        : null,
    [raw, selectedIpo],
  )

  const handleExportCSV = () => {
    if (!report?.rows.length) return

    const blob = new Blob([buildReportCsv(report)], {
      type: 'text/csv;charset=utf-8',
    })

    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = `${selectedIpo?.ipo_code ?? 'report'}_results.csv`
    a.click()

    URL.revokeObjectURL(url)
  }

  const t = report?.totals
  const s = report?.summary

  return (
    <div className="space-y-6 animate-fade-in">
      <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
        Reports
      </h1>

      <AdminReportControls model={model} />

      {model.report && <SettlementTotals report={model.report} />}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Completed IPOs list */}
        <section
          className={`${ADMIN_CARD} w-full lg:w-72 flex-shrink-0 overflow-hidden`}
        >
          <div className="px-4 py-3.5 border-b border-slate-100">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Completed IPOs
            </h2>
          </div>

          <div className="divide-y divide-slate-100 max-h-[600px] overflow-y-auto">
            {loading ? (
              <div className="flex justify-center py-8">
                <div className="w-8 h-8 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : completedIpos.length === 0 ? (
              <div className="py-10 text-center text-slate-400 text-sm">
                No completed IPOs match these filters.
              </div>
            ) : (
              completedIpos.map((ipo) => {
                const active = selectedIpo?.id === ipo.id

                return (
                  <button
                    key={ipo.id}
                    onClick={() => handleSelectIpo(ipo)}
                    className={`w-full text-left p-3.5 border-l-4 transition-colors ${
                      active
                        ? 'bg-emerald-50/60 border-emerald-600'
                        : 'border-transparent hover:bg-slate-50'
                    }`}
                  >
                    <p
                      className={`text-xs text-slate-900 ${
                        active ? 'font-bold' : 'font-semibold'
                      }`}
                    >
                      {ipo.ipo_name}
                    </p>

                    <div className="text-xs text-slate-500 mt-1">
                      {ipo.ipo_code} ·{' '}
                      {ipo.listing_date
                        ? formatDate(ipo.listing_date)
                        : 'Date Missing'}
                    </div>

                    <div className="text-xs font-semibold text-slate-700 mt-1">
                      {ipo.completed_without_applications
                        ? 'No one applied'
                        : !ipo.results
                          ? 'Settlement missing'
                          : ipo.results < ipo.applications
                            ? 'Incomplete settlement'
                            : formatCurrency(ipo.distributable)}
                    </div>
                  </button>
                )
              })
            )}
          </div>

          <ReportPagination model={model} />
        </section>

        {/* Report detail */}
        <section className="flex-1 w-full min-w-0 space-y-6">
          {!selectedIpo ? (
            <div className={`${ADMIN_CARD} py-16 text-center text-slate-400`}>
              <svg
                className="w-10 h-10 mx-auto mb-3 text-slate-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="1.5"
                  d="M3 17l6-6 4 4 8-8M14 7h7v7"
                />
              </svg>

              <p className="text-sm">
                Select a completed IPO to view its report
              </p>
            </div>
          ) : selectedIpo.completed_without_applications ||
            !selectedIpo.results ? (
            <div className={ADMIN_CARD + ' p-6 space-y-3'}>
              <h2 className="font-bold">{selectedIpo.ipo_name}</h2>

              <p>
                {selectedIpo.completed_without_applications
                  ? 'No one applied'
                  : 'Settlement results are missing.'}
              </p>

              {!selectedIpo.listing_date && <ScheduleLink ipo={selectedIpo} />}
            </div>
          ) : (
            <>
              <div
                className={`${ADMIN_CARD} p-6 space-y-6`}
                data-testid="report-header"
              >
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                      {selectedIpo.ipo_name}
                    </h2>

                    {selectedIpo.results < selectedIpo.applications && (
                      <p className="text-amber-700 text-sm">
                        Incomplete settlement. These figures are excluded from
                        period totals.
                      </p>
                    )}

                    <p className="text-xs text-slate-500 mt-1">
                      {selectedIpo.ipo_code}
                      {t &&
                        ` · ${t.participants} participant${
                          t.participants === 1 ? '' : 's'
                        }`}
                      {selectedIpo.listing_date ? (
                        ' · Listed ' + formatDate(selectedIpo.listing_date)
                      ) : (
                        <>
                          {' '}
                          · <ScheduleLink ipo={selectedIpo} />
                        </>
                      )}
                      {s?.publishedAt &&
                        ` · published ${formatDateTime(s.publishedAt)}`}
                    </p>
                  </div>

                  <button
                    onClick={handleExportCSV}
                    disabled={!report?.rows.length}
                    className={`${ADMIN_BTN_SECONDARY} !px-3 !py-1.5 !text-xs shrink-0`}
                  >
                    <svg
                      className="w-3.5 h-3.5 text-slate-500"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                        d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                      />
                    </svg>
                    Export CSV
                  </button>
                </div>

                {error && (
                  <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-sm flex items-center justify-between gap-3">
                    <span>{error}</span>

                    <button
                      type="button"
                      className="underline font-medium text-sm"
                      onClick={() => handleSelectIpo(selectedIpo)}
                    >
                      Try again
                    </button>
                  </div>
                )}

                {reportLoading && <Spinner />}

                {report && (
                  <div className="space-y-4">
                    {/* the IPO's own numbers, as on the Automated Settlement screen */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <Tile
                        testId="tile-total-profit"
                        label="Total IPO profit"
                        value={money(s.totalProfit)}
                        hint={
                          s.totalProfit === null
                            ? 'Not saved for this IPO'
                            : `Sold at ${formatCurrency(
                                s.effectiveSellingPrice,
                              )} on average · ${s.allottedLots} lot${
                                s.allottedLots === 1 ? '' : 's'
                              } allotted`
                        }
                      />

                      <Tile
                        testId="tile-charges"
                        label="Selling charges"
                        value={money(s.sellingCharges)}
                        hint={
                          s.sellingCharges === null
                            ? 'Not saved for this IPO'
                            : 'Taken off before sharing'
                        }
                      />

                      <Tile
                        testId="tile-tax"
                        label="Tax reserve"
                        value={money(s.taxReserve)}
                        tone="amber"
                        hint={
                          s.taxRate === null
                            ? 'Added up from the rows'
                            : `${Math.round(s.taxRate * 100)}% on the allotted sales`
                        }
                      />

                      <Tile
                        testId="tile-shared"
                        label="Distributable profit"
                        value={money(s.distributableProfit)}
                        tone="emerald"
                        hint="Profit − tax reserve − charges"
                      />
                    </div>

                    {/* the people */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                      <Tile
                        testId="tile-participants"
                        label="Participants"
                        value={t.participants}
                        hint={`${t.allotted} allotted · ${t.notAllotted} not allotted${
                          t.participantOnly
                            ? ' (incl. admin, participant only)'
                            : ''
                        }`}
                      />

                      <Tile
                        testId="tile-contributed"
                        label="Total contributed"
                        value={money(t.contributed)}
                        hint="Money put in by everyone"
                      />

                      <Tile
                        testId="tile-investors"
                        label="Investors get"
                        value={money(t.investorGets)}
                        tone="blue"
                        hint="100% on own account, 80% through an account holder"
                      />

                      <Tile
                        testId="tile-holders"
                        label="Account holders get"
                        value={money(t.holderGets)}
                        tone="purple"
                        hint="20% when they applied for another investor"
                      />
                    </div>

                    <div className="space-y-2 pt-1">
                      <p
                        className={`text-xs ${
                          report.reconciliation.ok
                            ? 'text-emerald-700'
                            : 'text-amber-700 font-medium'
                        }`}
                        data-testid="reconciliation"
                      >
                        {report.reconciliation.ok
                          ? `✓ The profit shares below add up to ${formatCurrency(
                              report.reconciliation.sharesTotal,
                            )}${
                              report.reconciliation.difference
                                ? ` (the distributable profit is ${formatCurrency(
                                    report.reconciliation.distributable,
                                  )}; the ${formatCurrency(
                                    Math.abs(report.reconciliation.difference),
                                  )} difference is rounding of each share).`
                                : ', the distributable profit.'
                            }`
                          : ` The profit shares below add up to ${formatCurrency(
                              report.reconciliation.sharesTotal,
                            )} but the distributable profit is ${formatCurrency(
                              report.reconciliation.distributable,
                            )}.`}
                      </p>

                      {report.notes.map((n) => (
                        <p
                          key={n}
                          className="p-3 rounded-lg bg-amber-50 border border-amber-200/80 text-amber-800 text-xs"
                        >
                          {n}
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {report && (
                <div
                  className={`${ADMIN_CARD} overflow-hidden`}
                  data-testid="report-table"
                >
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs whitespace-nowrap">
                      <thead>
                        <tr className="bg-slate-50/50 border-b border-slate-200">
                          <th className={`${TH} text-center w-12`}>#</th>
                          <th className={TH}>Investor</th>
                          <th className={TH}>Applied from</th>
                          <th className={`${TH} text-right`}>Amount</th>
                          <th className={`${TH} text-center`}>Allotted</th>
                          <th className={`${TH} text-center`}>Lots allotted</th>
                          <th className={`${TH} text-right`}>Refund</th>
                          <th className={`${TH} text-right`}>Profit share</th>
                          <th className={`${TH} text-right`}>Tax reserve</th>
                          <th className={`${TH} text-right`}>
                            Final settlement
                          </th>
                          <th className={`${TH} text-right`}>Investor gets</th>
                          <th className={`${TH} text-right`}>
                            Acct. holder gets
                          </th>
                        </tr>
                      </thead>

                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {report.rows.map((r) => (
                          <tr
                            key={r.participationId}
                            className="hover:bg-slate-50/70"
                            data-testid={
                              r.isAdmin ? 'report-row-admin' : 'report-row'
                            }
                          >
                            <td className="py-3 px-4 text-center text-slate-400">
                              {r.serial}
                            </td>

                            <td className="py-3 px-4">
                              <Person
                                name={r.investorName}
                                username={r.investorUsername}
                              />

                              {r.isAdmin && (
                                <span className="inline-flex items-center mt-0.5 px-1.5 py-0.5 text-[10px] font-semibold bg-emerald-100 text-emerald-800 rounded">
                                  Participant only
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4">
                              {r.samePerson && !r.isAdmin ? (
                                <span className="text-slate-400 italic">
                                  same person
                                </span>
                              ) : (
                                <Person
                                  name={r.appliedFrom}
                                  username={r.appliedFromUsername}
                                />
                              )}
                            </td>

                            <td className="py-3 px-4 text-right font-medium">
                              {formatCurrency(r.amountContributed)}
                            </td>

                            <td className="py-3 px-4 text-center">
                              {r.status === 'ALLOTTED' && (
                                <span
                                  className={`${PILL} bg-emerald-50 text-emerald-700 border-emerald-200`}
                                >
                                  Yes
                                </span>
                              )}

                              {r.status === 'NOT_ALLOTTED' && (
                                <span
                                  className={`${PILL} bg-slate-100 text-slate-600 border-slate-200`}
                                >
                                  No
                                </span>
                              )}

                              {r.status === 'NO_RESULT' && (
                                <span
                                  className={`${PILL} bg-amber-50 text-amber-700 border-amber-200/70`}
                                >
                                  No result
                                </span>
                              )}
                            </td>

                            <td className="py-3 px-4 text-center font-medium">
                              {r.lots}
                            </td>

                            <td className="py-3 px-4 text-right font-medium">
                              {formatCurrency(r.refund)}
                            </td>

                            <td
                              className={`py-3 px-4 text-right font-bold ${
                                r.profitShare > 0
                                  ? 'text-emerald-600'
                                  : r.profitShare < 0
                                    ? 'text-rose-600'
                                    : 'text-slate-900'
                              }`}
                            >
                              {formatCurrency(r.profitShare)}
                            </td>

                            <td className="py-3 px-4 text-right font-medium">
                              {formatCurrency(r.taxReserve)}
                            </td>

                            <td className="py-3 px-4 text-right font-bold text-slate-900">
                              {formatCurrency(r.finalSettlement)}
                            </td>

                            <td className="py-3 px-4 text-right font-medium">
                              {formatCurrency(r.investorGets)}
                            </td>

                            <td className="py-3 px-4 text-right font-medium">
                              {formatCurrency(r.holderGets)}
                            </td>
                          </tr>
                        ))}
                      </tbody>

                      <tfoot className="bg-slate-50/80 border-t-2 border-slate-200 font-bold text-slate-900">
                        <tr data-testid="report-totals">
                          <td className="py-3.5 px-4" colSpan={3}>
                            Total ({t.participants})
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            {formatCurrency(t.contributed)}
                          </td>

                          <td className="py-3.5 px-4 text-center">
                            {t.allotted} Yes
                          </td>

                          <td className="py-3.5 px-4 text-center">{t.lots}</td>

                          <td className="py-3.5 px-4 text-right">
                            {formatCurrency(t.refund)}
                          </td>

                          <td className="py-3.5 px-4 text-right text-emerald-600">
                            {formatCurrency(t.profitShares)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            {formatCurrency(t.taxReserve)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            {formatCurrency(t.finalSettlement)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            {formatCurrency(t.investorGets)}
                          </td>

                          <td className="py-3.5 px-4 text-right">
                            {formatCurrency(t.holderGets)}
                          </td>
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  )
}
