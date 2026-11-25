

import { formatCurrency } from '../../utils/formatters'

/**
 * Body of the "Incentive" tab of the automated-settlement preview.
 *
 * Same columns as the All tab plus a "Profit Split" column. When the investor and the account
 * holder are different people the participation is shown on two rows (80% investor / 20% account
 * holder); otherwise on one row with 100% to the investor. Props come from
 * generateIncentiveRows() (src/utils/incentiveSplit.js); `rows` may be a filtered subset while the
 * summary cards and the footer always cover every row.
 */

function splitBadge(row) {
    if (row.role === 'ACCOUNT_HOLDER') {
        return row.isLoss
            ? { label: 'Account Holder · 0%', cls: 'badge-gray' }
            : { label: `Account Holder · ${row.sharePct}%`, cls: 'badge-purple' }
    }
    if (row.isLoss) return { label: `Investor · ${row.sharePct}%`, cls: 'badge-red' }
    if (row.sharePct === 100) return { label: 'Investor · 100%', cls: 'badge-green' }
    return { label: `Investor · ${row.sharePct}%`, cls: 'badge-blue' }
}

/** "Paid to X" for a profit, "Borne by X" for a loss, and who bears nothing on the holder row of a loss. */
function payeeLabel(row) {
    if (row.role === 'ACCOUNT_HOLDER' && row.isLoss) return 'Bears no loss:'
    return row.isLoss ? 'Borne by' : 'Paid to'
}

function SummaryCard({ label, value, hint, valueClass = 'text-gray-900' }) {
    return (
        <div className="bg-gray-50/80 p-3 rounded-lg border border-gray-200/80">
            <span className="text-[11px] text-gray-500 font-medium">{label}</span>
            <p className={`text-base font-bold mt-0.5 ${valueClass}`}>{value}</p>
            <span className="text-[10px] text-gray-400">{hint}</span>
        </div>
    )
}

export default function IncentiveTable({ incentive, rows }) {
    const { summary } = incentive
    const reconciles = Math.abs(summary.unallocatedProfit) < 0.005

    return (
        <>
            <div className="px-6 py-4 border-b border-gray-100 space-y-3">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <SummaryCard
                        label="Participations"
                        value={summary.participations}
                        hint={`${summary.splitParticipations} with a separate account holder · ${summary.singleParticipations} own account`}
                    />
                    <SummaryCard
                        label="Investor Profit / Loss"
                        value={formatCurrency(summary.investorProfit)}
                        valueClass={summary.investorProfit < 0 ? 'text-red-700' : 'text-indigo-700'}
                        hint="Profit: 80% on split rows, 100% when investor = applied from. Loss: investor bears all"
                    />
                    <SummaryCard
                        label="Account Holder Incentive (20%)"
                        value={formatCurrency(summary.accountHolderProfit)}
                        valueClass="text-purple-700"
                        hint="Paid to the Applied From user"
                    />
                    <SummaryCard
                        label="Check vs All Tab"
                        value={reconciles ? `✓ ${formatCurrency(summary.totalProfitShares)}` : `⚠ ${formatCurrency(summary.unallocatedProfit)} unallocated`}
                        valueClass={reconciles ? 'text-emerald-700' : 'text-amber-700'}
                        hint="Investor + account holder = All-tab profit"
                    />
                </div>

                {summary.lossRows > 0 && (
                    <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800">
                        <strong>Loss on {summary.lossRows} split participation{summary.lossRows === 1 ? '' : 's'}.</strong>{' '}
                        The investor bears the whole loss share and the account holder bears none, so the account holder rows
                        (↳) show ₹0.
                    </div>
                )}

                <p className="text-[11px] text-gray-500">
                    Only the profit share is split. Contribution, refund and tax reserve stay on the investor row, so every column
                    total matches the All tab. Rows marked <span className="font-semibold">↳</span> are the account holder&apos;s 20%
                    of a profit; on a loss the investor bears it all.
                </p>
            </div>

            <div className="table-wrapper border-0 rounded-none overflow-x-auto">
                <table className="table text-xs">
                    <thead>
                        <tr className="bg-gray-100/80 text-gray-600">
                            <th className="w-10">S.No</th>
                            <th>Investor Name</th>
                            <th className="text-right">Amount Contributed (₹)</th>
                            <th>Applied From</th>
                            <th className="text-center w-14">Lots</th>
                            <th className="text-right">Applied Amount (₹)</th>
                            <th className="text-center w-20">Allotted?</th>
                            <th className="text-right">Refund (₹)</th>
                            <th>Profit Split</th>
                            <th className="text-right">Profit Share (₹)</th>
                            <th className="text-right">Tax Reserve (₹)</th>
                            <th className="text-right font-bold text-gray-900">Final Settlement (₹)</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {rows.length === 0 && (
                            <tr>
                                <td colSpan={12} className="text-center text-gray-400 py-6">No rows match the current filter.</td>
                            </tr>
                        )}
                        {rows.map(row => {
                            const isHolder = row.role === 'ACCOUNT_HOLDER'
                            const badge = splitBadge(row)
                            return (
                                <tr
                                    key={row.key}
                                    className={`hover:bg-gray-50/80 ${isHolder ? 'bg-amber-50/50' : row.allotted ? 'bg-indigo-50/20' : ''}`}
                                >
                                    <td className="text-gray-400 font-mono">{isHolder ? '↳' : row.serial}</td>
                                    <td className={isHolder ? 'text-gray-500' : 'font-semibold text-gray-900'}>{row.investorName}</td>
                                    <td className="text-right font-mono text-gray-700">{isHolder ? '—' : formatCurrency(row.amountContributed)}</td>
                                    <td className={isHolder ? 'font-semibold text-gray-900' : 'text-gray-600'}>{row.appliedFrom}</td>
                                    <td className="text-center font-mono">{row.lots}</td>
                                    <td className="text-right font-mono text-gray-700">{isHolder ? '—' : formatCurrency(row.appliedAmount)}</td>
                                    <td className="text-center">
                                        {row.allotted ? (
                                            <span className="badge badge-green font-semibold">Yes</span>
                                        ) : (
                                            <span className="badge badge-gray">No</span>
                                        )}
                                    </td>
                                    <td className="text-right font-mono text-gray-700">{isHolder ? '—' : formatCurrency(row.refund)}</td>
                                    <td>
                                        <span className={`badge ${badge.cls} whitespace-nowrap`}>{badge.label}</span>
                                        <div className="text-[10px] text-gray-500 mt-0.5">
                                            {payeeLabel(row)} {row.payeeName}{row.payeeUsername ? ` (@${row.payeeUsername})` : ''}
                                        </div>
                                    </td>
                                    <td className="text-right font-mono text-emerald-700 font-semibold">{formatCurrency(row.profitShare)}</td>
                                    <td className="text-right font-mono text-gray-700">{isHolder ? '—' : formatCurrency(row.taxReserve)}</td>
                                    <td className="text-right font-mono font-bold text-gray-900 bg-gray-50/50">{formatCurrency(row.finalSettlement)}</td>
                                </tr>
                            )
                        })}
                    </tbody>

                    <tfoot className="bg-gray-100/90 font-bold text-gray-900 border-t-2 border-gray-200">
                        <tr>
                            <td colSpan={2} className="py-2.5">
                                Totals ({summary.rowCount} rows · {summary.participations} applicants)
                            </td>
                            <td className="text-right font-mono">{formatCurrency(summary.sumAmountContributed)}</td>
                            <td colSpan={2}></td>
                            <td className="text-right font-mono">{formatCurrency(summary.sumAppliedAmount)}</td>
                            <td className="text-center">{summary.allottedParticipations} Yes</td>
                            <td className="text-right font-mono">{formatCurrency(summary.sumRefund)}</td>
                            <td></td>
                            <td className="text-right font-mono text-emerald-800">
                                {formatCurrency(summary.investorProfit + summary.accountHolderProfit)}
                            </td>
                            <td className="text-right font-mono">{formatCurrency(summary.sumTaxReserve)}</td>
                            <td className="text-right font-mono font-extrabold text-indigo-900 bg-indigo-50/50">
                                {formatCurrency(summary.sumFinalSettlement)}
                            </td>
                        </tr>
                    </tfoot>
                </table>
            </div>
        </>
    )
}


