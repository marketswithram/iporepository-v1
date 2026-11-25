/**
 * incentiveSplit.js
 * ==================
 * Incentive view of an automated-settlement preview.
 *
 * The "All" tab shows ONE row per participation with the full profit share. The "Incentive" tab
 * splits that share between the two people behind a participation:
 *
 *   PROFIT (profit share > 0)
 *     investor == account holder  ->  one row, 100% to the investor
 *     investor != account holder  ->  two rows: 80% to the investor, 20% to the account holder
 *                                     (the "Applied From" user)
 *   LOSS (profit share < 0)
 *     investor == account holder  ->  one row, that person bears their whole share
 *     investor != account holder  ->  the INVESTOR bears the whole share; the account holder
 *                                     bears none of it (their row shows 0)
 *
 * This module is a read-only layer on top of generateSettlementPreview(): it never changes the
 * numbers shown on the All tab, it only re-presents them.
 *
 * It mirrors the rule the database applies when the IPO is published
 * (public.submit_ipo_results, migration 014 on top of 005), so the preview is what ends up in
 * public.user_ipo_profits:
 *   - "same person" is decided by USER ID (COALESCE(investor_user_id, user_id) = user_id)
 *   - profit: investor share = ROUND(profit * 0.8, 2), account-holder share = ROUND(profit * 0.2, 2)
 *   - loss:   investor share = the whole (negative) share, account-holder share = 0
 *   - only the PROFIT SHARE is split; the refund and the tax reserve stay with the investor row
 */

import { roundTo } from './settlementCalculator.js'

export const INVESTOR_SHARE_RATE = 0.8
export const ACCOUNT_HOLDER_SHARE_RATE = 0.2
export const INVESTOR_SHARE_PCT = 80
export const ACCOUNT_HOLDER_SHARE_PCT = 20

// user_ipo_profits is NUMERIC(15,2): amounts are equal when they agree to the paisa.
const LEDGER_TOLERANCE = 0.005

const normName = (v) =>
  String(v ?? '')
    .trim()
    .toLowerCase()
const money = (v) => roundTo(Number(v) || 0, 2) || 0 // `|| 0` turns -0 into 0

// ---------------------------------------------------------------------------
// Who is the investor / who is the account holder
// ---------------------------------------------------------------------------

/**
 * True when the investor and the account holder (applied-from user) are the same person.
 * Compares user ids like the database does; falls back to comparing names only when the ids
 * are not available.
 *
 * @param {object} applicant - { account_holder_user_id, investor_user_id, investor_name, applied_from }
 * @returns {boolean}
 */
export function isSamePerson(applicant) {
  const holderId = applicant?.account_holder_user_id ?? null
  const investorId = applicant?.investor_user_id ?? holderId
  if (holderId && investorId) return holderId === investorId
  return (
    normName(applicant?.investor_name) === normName(applicant?.applied_from)
  )
}

// ---------------------------------------------------------------------------
// Split of one profit share between investor and a DIFFERENT account holder
// ---------------------------------------------------------------------------

/**
 * Split one profit share between an investor and a different account holder.
 *
 *   profit: 80% investor / 20% account holder
 *   loss:   100% investor / 0% account holder - an account holder who only lent the account
 *           never bears a loss
 *
 * @param {number} profit - the participation's profit share (negative for a loss)
 * @returns {{investorShare: number, accountHolderShare: number,
 *            investorPct: number, accountHolderPct: number, unallocated: number}}
 */
export function splitProfit(profit) {
  const total = Number(profit) || 0

  if (total < 0) {
    const investorShare = money(total)
    return {
      investorShare,
      accountHolderShare: 0,
      investorPct: 100,
      accountHolderPct: 0,
      unallocated: money(total - investorShare),
    }
  }

  const investorShare = money(total * INVESTOR_SHARE_RATE)
  const accountHolderShare = money(total * ACCOUNT_HOLDER_SHARE_RATE)
  return {
    investorShare,
    accountHolderShare,
    investorPct: INVESTOR_SHARE_PCT,
    accountHolderPct: ACCOUNT_HOLDER_SHARE_PCT,
    unallocated: money(total - investorShare - accountHolderShare),
  }
}

// ---------------------------------------------------------------------------
// Incentive rows
// ---------------------------------------------------------------------------

/**
 * Build the Incentive tab rows from the All-tab preview rows.
 *
 * @param {object} params
 * @param {Array}  params.previewRows   - preview.rows from generateSettlementPreview()
 * @param {Array}  params.allApplicants - normalised applicants (they carry the investor / holder user ids)
 * @returns {{rows: Array, summary: object}}
 */
export function generateIncentiveRows({ previewRows, allApplicants }) {
  const baseRows = previewRows ?? []
  const applicantById = new Map((allApplicants ?? []).map((a) => [a.id, a]))
  const rows = []

  let splitParticipations = 0
  let lossRows = 0
  let unallocatedProfit = 0

  for (const base of baseRows) {
    const applicant = applicantById.get(base.participationId) ?? {}
    const holderUserId = applicant.account_holder_user_id ?? null
    const investorUserId = applicant.investor_user_id ?? holderUserId
    // usernames tell apart two different users who happen to share a display name; the default
    // admin participant stays masked as "markets with ram"
    const investorUsername = applicant.is_admin_default
      ? ''
      : (applicant.investor_username ?? '')
    const holderUsername = applicant.is_admin_default
      ? ''
      : (applicant.account_holder_username ?? '')
    const samePerson = isSamePerson({
      account_holder_user_id: holderUserId,
      investor_user_id: investorUserId,
      investor_name: base.investorName,
      applied_from: base.appliedFrom,
    })

    // Columns shared by every row of this participation (identical to the All tab)
    const identity = {
      participationId: base.participationId,
      serial: base.serial,
      investorName: base.investorName,
      appliedFrom: base.appliedFrom,
      lots: base.lots,
      allotted: base.allotted,
      isLoss: base.profitShare < 0,
    }

    if (samePerson) {
      // 100% to (or borne by) the investor: the single row is the All-tab row, number for number.
      rows.push({
        ...identity,
        key: `${base.participationId}:investor`,
        role: 'INVESTOR',
        sharePct: 100,
        isSplit: false,
        payeeName: base.investorName,
        payeeUsername: investorUsername,
        payeeUserId: investorUserId,
        amountContributed: base.amountContributed,
        appliedAmount: base.appliedAmount,
        refund: base.refund,
        profitShare: base.profitShare,
        taxReserve: base.taxReserve,
        finalSettlement: base.finalSettlement,
      })
      continue
    }

    const {
      investorShare,
      accountHolderShare,
      investorPct,
      accountHolderPct,
      unallocated,
    } = splitProfit(base.profitShare)
    splitParticipations += 1
    unallocatedProfit = money(unallocatedProfit + unallocated)
    if (base.profitShare < 0) lossRows += 1

    // Investor row: keeps the principal (contribution / refund) and the tax reserve.
    rows.push({
      ...identity,
      key: `${base.participationId}:investor`,
      role: 'INVESTOR',
      sharePct: investorPct,
      isSplit: true,
      payeeName: base.investorName,
      payeeUsername: investorUsername,
      payeeUserId: investorUserId,
      amountContributed: base.amountContributed,
      appliedAmount: base.appliedAmount,
      refund: base.refund,
      profitShare: investorShare,
      taxReserve: base.taxReserve,
      finalSettlement: money(investorShare + base.taxReserve),
    })

    // Account-holder row: incentive only, so the principal columns stay 0 and the column
    // totals still add up to the All tab. On a loss this row is 0 (the holder bears none).
    rows.push({
      ...identity,
      key: `${base.participationId}:holder`,
      role: 'ACCOUNT_HOLDER',
      sharePct: accountHolderPct,
      isSplit: true,
      payeeName: base.appliedFrom,
      payeeUsername: holderUsername,
      payeeUserId: holderUserId,
      amountContributed: 0,
      appliedAmount: 0,
      refund: 0,
      profitShare: accountHolderShare,
      taxReserve: 0,
      finalSettlement: accountHolderShare,
    })
  }

  const sum = (field) =>
    money(rows.reduce((s, r) => s + (Number(r[field]) || 0), 0))
  const roleSum = (role) =>
    money(
      rows
        .filter((r) => r.role === role)
        .reduce((s, r) => s + r.profitShare, 0),
    )

  return {
    rows,
    summary: {
      participations: baseRows.length,
      splitParticipations,
      singleParticipations: baseRows.length - splitParticipations,
      rowCount: rows.length,
      lossRows, // split participations that are a loss
      totalProfitShares: money(
        baseRows.reduce((s, r) => s + (Number(r.profitShare) || 0), 0),
      ), // All tab, before the split
      investorProfit: roleSum('INVESTOR'),
      accountHolderProfit: roleSum('ACCOUNT_HOLDER'),
      unallocatedProfit, // always 0: nothing is left over
      sumAmountContributed: sum('amountContributed'),
      sumAppliedAmount: sum('appliedAmount'),
      sumRefund: sum('refund'),
      sumTaxReserve: sum('taxReserve'),
      sumFinalSettlement: sum('finalSettlement'),
      allottedParticipations: baseRows.filter((r) => r.allotted).length,
    },
  }
}

// ---------------------------------------------------------------------------
// Per-user ledger (what user_ipo_profits should contain after publishing)
// ---------------------------------------------------------------------------

/**
 * Aggregate the incentive rows per user, the same way submit_ipo_results accumulates
 * user_ipo_profits (one row per user per IPO, investor_share and account_holder_share added up).
 *
 * @param {Array} incentiveRows - rows from generateIncentiveRows()
 * @returns {Array<{userId, name, username, investorShare, accountHolderShare, totalProfit}>}
 */
export function buildExpectedLedger(incentiveRows) {
  const byUser = new Map()
  for (const row of incentiveRows ?? []) {
    if (!row.payeeUserId) continue
    if (!byUser.has(row.payeeUserId)) {
      byUser.set(row.payeeUserId, {
        userId: row.payeeUserId,
        name: row.payeeName,
        username: row.payeeUsername ?? '',
        investorShare: 0,
        accountHolderShare: 0,
        totalProfit: 0,
      })
    }
    const entry = byUser.get(row.payeeUserId)
    if (row.role === 'INVESTOR')
      entry.investorShare = money(entry.investorShare + row.profitShare)
    else
      entry.accountHolderShare = money(
        entry.accountHolderShare + row.profitShare,
      )
    entry.totalProfit = money(entry.investorShare + entry.accountHolderShare)
  }
  return [...byUser.values()]
}

/**
 * Compare the expected per-user ledger with the rows actually stored in user_ipo_profits.
 * A user missing from the database counts as 0 everywhere; a database row for a user that was
 * not expected is reported too (a stale or mis-attributed credit).
 *
 * @param {Array} expected - from buildExpectedLedger()
 * @param {Array} actual   - user_ipo_profits rows { user_id, investor_share, account_holder_share, total_profit }
 * @returns {{ok: boolean, checkedUsers: number, matchedUsers: number, mismatchedUsers: number,
 *            expectedTotal: number, actualTotal: number, rows: Array}}
 */
export function compareProfitLedger(expected, actual) {
  const near = (a, b) => Math.abs(a - b) < LEDGER_TOLERANCE
  const actualByUser = new Map((actual ?? []).map((r) => [r.user_id, r]))
  const expectedIds = new Set((expected ?? []).map((e) => e.userId))
  const rows = []

  const read = (r) => ({
    investorShare: money(r?.investor_share),
    accountHolderShare: money(r?.account_holder_share),
    totalProfit: money(r?.total_profit),
  })

  for (const e of expected ?? []) {
    const got = read(actualByUser.get(e.userId))
    const ok =
      near(e.investorShare, got.investorShare) &&
      near(e.accountHolderShare, got.accountHolderShare) &&
      near(e.totalProfit, got.totalProfit)
    rows.push({
      userId: e.userId,
      name: e.name,
      username: e.username ?? '',
      ok,
      unexpected: false,
      expected: {
        investorShare: e.investorShare,
        accountHolderShare: e.accountHolderShare,
        totalProfit: e.totalProfit,
      },
      actual: got,
    })
  }

  for (const a of actual ?? []) {
    if (expectedIds.has(a.user_id)) continue
    const got = read(a)
    // A stored zero row for someone we did not expect is harmless; any amount is not.
    const ok =
      near(got.investorShare, 0) &&
      near(got.accountHolderShare, 0) &&
      near(got.totalProfit, 0)
    rows.push({
      userId: a.user_id,
      name: null,
      ok,
      unexpected: true,
      expected: { investorShare: 0, accountHolderShare: 0, totalProfit: 0 },
      actual: got,
    })
  }

  const matchedUsers = rows.filter((r) => r.ok).length
  return {
    ok: rows.every((r) => r.ok),
    checkedUsers: rows.length,
    matchedUsers,
    mismatchedUsers: rows.length - matchedUsers,
    expectedTotal: money(rows.reduce((s, r) => s + r.expected.totalProfit, 0)),
    actualTotal: money(rows.reduce((s, r) => s + r.actual.totalProfit, 0)),
    rows,
  }
}
