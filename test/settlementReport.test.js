import test from 'node:test'
import assert from 'node:assert/strict'

import { buildSettlementReport, buildReportCsv, REPORT_CSV_HEADERS } from '../src/utils/settlementReport.js'

const ram = { id: 'u-ram', username: 'ram', full_name: 'Ram' }
const sita = { id: 'u-sita', username: 'sita', full_name: 'Sita' }
const tina = { id: 'u-tina', username: 'tina', full_name: 'Tina' }
const admin = { id: 'u-adm', username: 'admin', full_name: 'Real Admin Name' }

const part = (id, holder, investor, extra = {}) => ({
    id, user_id: holder.id, investor_user_id: investor.id,
    participation_type: holder.id === investor.id ? 'INVESTOR' : 'ACCOUNT_HOLDER',
    amount_contributed: 15000, is_admin_default: false, profiles: holder, investor, ...extra,
})
const result = (participation_id, o = {}) => ({
    participation_id, applied: true, allotted: false, lots: 1, applied_from: '', refund_amount: 15000,
    profit_amount: 0, tax_amount: 0, final_settlement_amount: 0, result_status: 'NOT_ALLOTTED', ...o,
})

// Ram applied for himself and was allotted; Sita applied for Ram; Tina applied for herself; the admin took part.
const participants = [
    part('p1', ram, ram),
    part('p2', sita, ram),
    part('p3', tina, tina),
    part('p4', admin, admin, { is_admin_default: true }),
]
const results = [
    result('p1', { allotted: true, lots: 1, profit_amount: 290, tax_amount: 300, final_settlement_amount: 590, result_status: 'ALLOTTED' }),
    result('p2', { profit_amount: 290, final_settlement_amount: 290 }),
    result('p3', { profit_amount: 290, final_settlement_amount: 290 }),
    result('p4', { profit_amount: 290, final_settlement_amount: 290 }),
]
const run = {
    total_profit: 1500, total_selling_charges: 40, total_tax_reserve: 300, distributable_profit: 1160,
    sum_profit_shares: 1160, effective_selling_price: 330, total_allotted_lots: 1, tax_rate: 0.2, published_at: '2026-11-01T10:00:00Z',
}

test('R1: every row names the investor AND the applied-from person; the admin shows as "markets with ram"', () => {
    const { rows } = buildSettlementReport({ participants, results, run })
    const [own, through, tinaRow, adminRow] = rows
    assert.equal(own.investorName, 'Ram'); assert.equal(own.appliedFrom, 'Ram'); assert.equal(own.kind, 'OWN')
    assert.equal(through.investorName, 'Ram'); assert.equal(through.appliedFrom, 'Sita'); assert.equal(through.kind, 'THROUGH_HOLDER')
    assert.equal(through.investorUsername, 'ram'); assert.equal(through.appliedFromUsername, 'sita')
    assert.equal(tinaRow.kind, 'OWN')
    assert.equal(adminRow.investorName, 'markets with ram'); assert.equal(adminRow.appliedFrom, 'markets with ram')
    assert.equal(adminRow.kind, 'ADMIN'); assert.equal(adminRow.isAdmin, true)
    assert.equal(adminRow.investorUsername, ''); assert.equal(adminRow.appliedFromUsername, '')
})

test('R2: "Lots" means lots allotted: a participant who was not allotted has none, whatever lot was applied for', () => {
    const { rows } = buildSettlementReport({ participants, results, run })
    assert.deepEqual(rows.map(r => r.lots), [1, 0, 0, 0])
    assert.deepEqual(rows.map(r => r.allotted), [true, false, false, false])
    assert.deepEqual(rows.map(r => r.status), ['ALLOTTED', 'NOT_ALLOTTED', 'NOT_ALLOTTED', 'NOT_ALLOTTED'])
})

test('R3: the profit share is split like the Incentive tab: 80/20 through an account holder, 100% on an own account', () => {
    const { rows } = buildSettlementReport({ participants, results, run })
    assert.deepEqual([rows[0].investorGets, rows[0].holderGets], [290, 0])     // own account
    assert.deepEqual([rows[1].investorGets, rows[1].holderGets], [232, 58])    // Sita applied for Ram: 80 / 20
    assert.deepEqual([rows[3].investorGets, rows[3].holderGets], [290, 0])     // admin participant: own account
})

test('R4: a loss through an account holder is borne by the investor only', () => {
    const lossy = results.map(r => r.participation_id === 'p2' ? { ...r, profit_amount: -135, final_settlement_amount: -135 } : r)
    const row = buildSettlementReport({ participants, results: lossy, run: null }).rows[1]
    assert.deepEqual([row.profitShare, row.investorGets, row.holderGets], [-135, -135, 0])
})

test('R5: totals count the admin as a non-allotted participant and the two shares add up to the profit shares', () => {
    const { totals } = buildSettlementReport({ participants, results, run })
    assert.equal(totals.participants, 4)
    assert.equal(totals.allotted, 1)
    assert.equal(totals.notAllotted, 3)
    assert.equal(totals.participantOnly, 1)
    assert.equal(totals.noResult, 0)
    assert.equal(totals.lots, 1)
    assert.equal(totals.contributed, 60000)
    assert.equal(totals.profitShares, 1160)
    assert.equal(totals.taxReserve, 300)
    assert.equal(totals.finalSettlement, 1460)
    assert.equal(totals.investorGets + totals.holderGets, totals.profitShares)
})

test('R6: the IPO-level numbers come from the saved settlement calculation, not from the sum of the shares', () => {
    const { summary, reconciliation, notes } = buildSettlementReport({ participants, results, run })
    assert.equal(summary.source, 'settlement')
    assert.equal(summary.totalProfit, 1500)            // the IPO's profit, before tax and charges
    assert.equal(summary.sellingCharges, 40)
    assert.equal(summary.taxReserve, 300)
    assert.equal(summary.distributableProfit, 1160)    // what is shared out
    assert.equal(summary.effectiveSellingPrice, 330)
    assert.equal(summary.allottedLots, 1)
    assert.equal(reconciliation.ok, true)
    assert.deepEqual(notes, [])
})

test('R7: no saved calculation (e.g. an Excel import): only what the results show, and it says so', () => {
    const { summary, notes } = buildSettlementReport({ participants, results, run: null })
    assert.equal(summary.source, 'results')
    assert.equal(summary.totalProfit, null)
    assert.equal(summary.sellingCharges, null)
    assert.equal(summary.taxReserve, 300)
    assert.equal(summary.distributableProfit, 1160)
    assert.match(notes[0], /not saved/)
})

test('R8: a saved calculation that does not match the stored results is ignored', () => {
    const stale = { ...run, sum_profit_shares: 1110, distributable_profit: 1110 }
    const { summary, notes } = buildSettlementReport({ participants, results, run: stale })
    assert.equal(summary.source, 'results')
    assert.equal(summary.totalProfit, null)
    assert.match(notes[0], /does not match/)
})

test('R9: a participant without a stored result shows zeros and is counted as "no result"', () => {
    const { rows, totals, notes } = buildSettlementReport({ participants, results: results.slice(0, 3), run: null })
    const row = rows[3]
    assert.equal(row.hasResult, false)
    assert.equal(row.status, 'NO_RESULT')
    assert.deepEqual([row.profitShare, row.refund, row.taxReserve, row.finalSettlement, row.lots], [0, 0, 0, 0, 0])
    assert.equal(totals.noResult, 1)
    assert.equal(totals.notAllotted, 2)
    assert.ok(notes.some(n => /1 participant has no stored result/.test(n)))
})

test('R10: the report function returns nulls for a participation without a result; that is "no result", not "not allotted"', () => {
    const nullRow = { participation_id: 'p3', applied: null, allotted: null, lots: null, refund_amount: null, profit_amount: null, tax_amount: null, final_settlement_amount: null }
    const { rows } = buildSettlementReport({ participants, results: [...results.filter(r => r.participation_id !== 'p3'), nullRow], run: null })
    assert.equal(rows[2].hasResult, false)
    assert.equal(rows[2].status, 'NO_RESULT')
})

test('R11: an older participation without an amount falls back to the IPO price', () => {
    const old = [{ ...part('p1', ram, ram), amount_contributed: null }]
    const { rows } = buildSettlementReport({ participants: old, results: [result('p1')], ipoPrice: 14739 })
    assert.equal(rows[0].amountContributed, 14739)
})

test('R12: the shares must add up to the distributable profit to the rupee, otherwise it is flagged', () => {
    const ok = buildSettlementReport({ participants, results, run: { ...run, distributable_profit: 1160.6 } })
    assert.equal(ok.reconciliation.ok, true)
    const bad = buildSettlementReport({ participants, results, run: { ...run, distributable_profit: 1200 } })
    assert.equal(bad.reconciliation.ok, false)
    assert.ok(bad.notes.some(n => /add up to 1160 but the distributable profit is 1200/.test(n)))
})

test('R13: rows keep the order of the participants and are numbered from 1', () => {
    const { rows } = buildSettlementReport({ participants, results, run })
    assert.deepEqual(rows.map(r => r.participationId), ['p1', 'p2', 'p3', 'p4'])
    assert.deepEqual(rows.map(r => r.serial), [1, 2, 3, 4])
})

test('R14: nothing to report -> empty, no crash', () => {
    const r = buildSettlementReport()
    assert.deepEqual(r.rows, [])
    assert.equal(r.totals.participants, 0)
    assert.equal(r.totals.profitShares, 0)
})

test('R15: CSV has a header, one line per participant and a total; quotes are doubled; a name that looks like a formula is neutralised', () => {
    const evil = [part('p1', { id: 'u-x', username: 'x', full_name: '=HYPERLINK("http://bad","click")' }, { id: 'u-x', username: 'x', full_name: '=HYPERLINK("http://bad","click")' })]
    const report = buildSettlementReport({
        participants: [...evil, part('p2', sita, ram, { profiles: { ...sita, full_name: 'Sita "Didi" Devi' } })],
        results: [result('p1', { profit_amount: -4.5, final_settlement_amount: -4.5 }), result('p2', { profit_amount: 100, final_settlement_amount: 100 })], run: null
    })
    const csv = buildReportCsv(report)
    assert.ok(csv.startsWith('�'))
    const lines = csv.slice(1).split('\r\n')
    assert.equal(lines.length, 4)   // header + 2 participants + total
    assert.equal(lines[0], REPORT_CSV_HEADERS.map(h => `"${h}"`).join(','))
    assert.ok(lines[1].includes(`"'=HYPERLINK(""http://bad"",""click"")"`), lines[1])
    assert.ok(lines[1].includes(',-4.5,-4.5,'), 'negative numbers stay numbers')
    assert.ok(lines[2].includes('"Sita ""Didi"" Devi"'), lines[2])
    assert.match(lines[3], /^"","Total \(2 participants\)"/)
})


