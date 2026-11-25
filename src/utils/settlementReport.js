/**
 * settlementReport.js
 * ====================
 * Builds the admin "Reports" view of ONE completed IPO from what the database stored when it was published:
 *
 *   participants  who applied, for whom, how much         getIpoParticipants()
 *   results       allotted / lots / refund / profit / ...  getIpoResultReport()   (one row per participation)
 *   run           the settlement calculation behind them  getLatestSettlementRun() (optional: legacy Excel
 *                                                          imports have none)
 *
 * What the Reports tab used to get wrong (and this fixes):
 *   - it named only the "applied from" person, so an investor who applied through somebody else's account never
 *     appeared, and the admin participant showed the admin's real profile name instead of "markets with ram";
 *   - "Total Profit" was the sum of the profit SHARES (= distributable profit), not the IPO's profit, so it never
 *     matched the settlement screen; "Total Settlement" added shares and tax and called it a settlement;
 *   - a participant who was NOT allotted showed "Lots 1" (the applied lot) next to "Allotted: no";
 *   - the investor / account-holder (80 / 20) split was nowhere.
 *
 * The admin participant is a participant only: it is a non-allotted row that shares the profit (see
 * adminParticipant.js).
 */
import { roundTo } from './settlementCalculator.js'
import { getParticipantDisplayNames } from './adminParticipant.js'
import { isSamePerson, splitProfit } from './incentiveSplit.js'

const num = v => { const n = Number(v); return Number.isFinite(n) ? n : 0 }
const money = v => roundTo(num(v), 2) || 0   // `|| 0` turns -0 into 0

/**
 * @param {object}   params
 * @param {Array}    params.participants - rows from getIpoParticipants() (joined `profiles` = applied from, `investor`)
 * @param {Array}    params.results      - rows from getIpoResultReport() (RPC get_ipo_result_report)
 * @param {object?}  params.run          - latest ipo_settlement_runs row, if any
 * @param {number?}  params.ipoPrice     - per-lot price, the fallback when a participation has no amount stored
 * @returns {{rows: Array, totals: object, summary: object, reconciliation: object, notes: string[]}}
 */
export function buildSettlementReport({ participants = [], results = [], run = null, ipoPrice = null } = {}) {
    const resultOf = new Map((results ?? []).filter(r => r?.participation_id).map(r => [r.participation_id, r]))

    const rows = (participants ?? []).map((p, index) => {
        const names = getParticipantDisplayNames(p)
        const isAdmin = names.isAdminDefault
        const r = resultOf.get(p.id)
        // the report function LEFT JOINs the result: a participation without a stored result comes back with nulls
        const hasResult = !!r && r.allotted !== null && r.allotted !== undefined
        const allotted = hasResult && r.allotted === true

        const profitShare = hasResult ? money(r.profit_amount) : 0
        const same = isSamePerson({
            account_holder_user_id: p.user_id ?? null,
            investor_user_id: p.investor_user_id ?? p.user_id ?? null,
            investor_name: names.investorName,
            applied_from: names.accountHolderName,
        })
        // same split as the Incentive tab and submit_ipo_results: a loss is borne by the investor only
        const split = same
            ? { investor: profitShare, holder: 0 }
            : (s => ({ investor: s.investorShare, holder: s.accountHolderShare }))(splitProfit(profitShare))

        return {
            participationId: p.id,
            serial: index + 1,
            investorName: names.investorName,
            investorUsername: isAdmin ? '' : (p.investor?.username || p.profiles?.username || ''),
            appliedFrom: names.accountHolderName,
            appliedFromUsername: isAdmin ? '' : (p.profiles?.username || ''),
            isAdmin,
            samePerson: same,
            kind: isAdmin ? 'ADMIN' : (same ? 'OWN' : 'THROUGH_HOLDER'),
            amountContributed: money(p.amount_contributed || ipoPrice || 0),
            hasResult,
            allotted,
            status: allotted ? 'ALLOTTED' : (hasResult ? 'NOT_ALLOTTED' : 'NO_RESULT'),
            // "Lots" here means lots ALLOTTED: a participant who was not allotted has none
            lots: allotted ? Math.max(0, Math.trunc(num(r.lots))) : 0,
            refund: hasResult ? money(r.refund_amount) : 0,
            profitShare,
            taxReserve: hasResult ? money(r.tax_amount) : 0,
            finalSettlement: hasResult ? money(r.final_settlement_amount) : 0,
            investorGets: money(split.investor),
            holderGets: money(split.holder),
        }
    })

    const sum = pick => money(rows.reduce((s, r) => s + pick(r), 0))
    const totals = {
        participants: rows.length,
        allotted: rows.filter(r => r.allotted).length,
        notAllotted: rows.filter(r => r.hasResult && !r.allotted).length,
        noResult: rows.filter(r => !r.hasResult).length,
        participantOnly: rows.filter(r => r.isAdmin).length,
        lots: rows.reduce((s, r) => s + r.lots, 0),
        contributed: sum(r => r.amountContributed),
        refund: sum(r => r.refund),
        profitShares: sum(r => r.profitShare),
        taxReserve: sum(r => r.taxReserve),
        finalSettlement: sum(r => r.finalSettlement),
        investorGets: sum(r => r.investorGets),
        holderGets: sum(r => r.holderGets),
    }

    const notes = []

    // The settlement calculation is only trusted when it agrees with the stored results (to the rupee).
    // Otherwise the IPO was published again some other way and the saved numbers would describe something else.
    const runMatches = !!run && Math.abs(num(run.sum_profit_shares) - totals.profitShares) <= 1
    const summary = runMatches
        ? {
            source: 'settlement',
            totalProfit: money(run.total_profit),
            sellingCharges: money(run.total_selling_charges),
            taxReserve: money(run.total_tax_reserve),
            distributableProfit: money(run.distributable_profit),
            effectiveSellingPrice: roundTo(num(run.effective_selling_price), 4),
            allottedLots: num(run.total_allotted_lots),
            taxRate: num(run.tax_rate),
            publishedAt: run.published_at ?? null,
        }
        : {
            source: 'results',
            totalProfit: null,
            sellingCharges: null,
            taxReserve: totals.taxReserve,
            distributableProfit: totals.profitShares,
            effectiveSellingPrice: null,
            allottedLots: totals.lots,
            taxRate: null,
            publishedAt: null,
        }

    if (run && !runMatches) {
        notes.push('The saved settlement calculation does not match the stored results (the IPO was published again another way), so only the stored results are shown.')
    } else if (!run) {
        notes.push('The settlement calculation was not saved for this IPO (for example it was published from an Excel import), so its total profit and selling charges are not available. Everything below comes from the stored results.')
    }
    if (totals.noResult > 0) {
        notes.push(`${totals.noResult} participant${totals.noResult === 1 ? ' has' : 's have'} no stored result, so their amounts show as 0.`)
    }

    const difference = roundTo(summary.distributableProfit - totals.profitShares, 2)
    const reconciliation = {
        sharesTotal: totals.profitShares,
        distributable: summary.distributableProfit,
        difference,
        ok: Math.abs(difference) <= 1,   // each share is rounded to 0.1, so the shares can differ from the pot by a rupee
    }
    if (!reconciliation.ok) {
        notes.push(`The profit shares add up to ${totals.profitShares} but the distributable profit is ${summary.distributableProfit}.`)
    }

    return { rows, totals, summary, reconciliation, notes }
}

// ---------------------------------------------------------------------------
// CSV
// ---------------------------------------------------------------------------

export const REPORT_CSV_HEADERS = [
    'S.No', 'Investor', 'Applied From', 'Type', 'Amount Contributed', 'Allotted', 'Lots Allotted',
    'Refund', 'Profit Share', 'Tax Reserve', 'Final Settlement', 'Investor Gets', 'Account Holder Gets',
]

const KIND_LABEL = { ADMIN: 'Admin participant', OWN: 'Own account', THROUGH_HOLDER: 'Through account holder' }
const ALLOTTED_LABEL = { ALLOTTED: 'Yes', NOT_ALLOTTED: 'No', NO_RESULT: 'No result' }

/** A text cell: quoted, and neutralised when a spreadsheet could read it as a formula (names are typed by users). */
const textCell = v => {
    const s = String(v ?? '')
    return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`
}
const numberCell = v => String(num(v))

/**
 * One CSV text for the whole report: a header, one line per participant and a Total line.
 * UTF-8 BOM first so Excel reads the names correctly; CRLF line ends.
 */
export function buildReportCsv(report) {
    const lines = [REPORT_CSV_HEADERS.map(textCell).join(',')]
    for (const r of report.rows) {
        lines.push([
            numberCell(r.serial), textCell(r.investorName), textCell(r.appliedFrom), textCell(KIND_LABEL[r.kind]),
            numberCell(r.amountContributed), textCell(ALLOTTED_LABEL[r.status]), numberCell(r.lots),
            numberCell(r.refund), numberCell(r.profitShare), numberCell(r.taxReserve), numberCell(r.finalSettlement),
            numberCell(r.investorGets), numberCell(r.holderGets),
        ].join(','))
    }
    const t = report.totals
    lines.push([
        textCell(''), textCell(`Total (${t.participants} participants)`), textCell(''), textCell(''),
        numberCell(t.contributed), textCell(`${t.allotted} allotted`), numberCell(t.lots),
        numberCell(t.refund), numberCell(t.profitShares), numberCell(t.taxReserve), numberCell(t.finalSettlement),
        numberCell(t.investorGets), numberCell(t.holderGets),
    ].join(','))
    return '�' + lines.join('\r\n')
}


