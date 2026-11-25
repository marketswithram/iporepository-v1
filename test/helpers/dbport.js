/**
 * test/helpers/dbPort.js
 * =======================
 * Line-by-line JS port of the profit-distribution loop of public.submit_ipo_results
 * (supabase/migrations/014_loss_borne_by_investor.sql, which is migration 005 plus the loss rule).
 *
 * It lets the tests prove that what the Incentive tab previews is what that function records for
 * each individual user. It is a port: it does not execute the SQL (that was verified separately
 * on a real PostgreSQL engine).
 */

/** PostgreSQL ROUND(x, 2): half away from zero. */
export const pgRound2 = x => Math.sign(x) * Math.round(Math.abs(x) * 100) / 100

/**
 * @param {Array<{participation_id: string, profit_amount: number}>} results
 * @param {Record<string, {user_id: string, investor_user_id: string|null}>} participationsById
 * @returns {Array<{user_id, investor_share, account_holder_share, total_profit}>} user_ipo_profits rows
 */
export function simulateSubmitIpoResults(results, participationsById) {
    const ledger = new Map()
    const upsert = (userId, investorShare, accountHolderShare) => {
        const cur = ledger.get(userId) ?? { user_id: userId, investor_share: 0, account_holder_share: 0, total_profit: 0 }
        cur.investor_share       += investorShare
        cur.account_holder_share += accountHolderShare
        cur.total_profit         += investorShare + accountHolderShare
        ledger.set(userId, cur)
    }

    for (const row of results) {
        const profit = Number(row.profit_amount ?? 0)
        const pp = participationsById[row.participation_id]
        const investorUid = pp.investor_user_id ?? pp.user_id
        const accountUid = pp.user_id
        if (!investorUid) continue

        let investorShare, accountShare
        if (investorUid === accountUid) {
            investorShare = profit                    // own account: the whole result is theirs
            accountShare  = 0
        } else if (profit < 0) {
            investorShare = profit                    // a loss is borne by the investor only
            accountShare  = 0
        } else {
            investorShare = pgRound2(profit * 0.8)    // a profit is split 80 / 20
            accountShare  = pgRound2(profit * 0.2)
        }
        upsert(investorUid, investorShare, 0)
        if (investorUid !== accountUid && accountShare > 0) upsert(accountUid, 0, accountShare)
    }
    return [...ledger.values()]
}

/** Payload the page sends to submit_ipo_results (see handlePublish) for the given All-tab rows. */
export const toResultsPayload = rows => rows.map(r => ({ participation_id: r.participationId, profit_amount: r.profitShare }))

/** participations table as the simulation reads it: id -> { user_id, investor_user_id } */
export const toParticipationTable = applicants => Object.fromEntries(applicants.map(a => [a.id, { user_id: a.account_holder_user_id, investor_user_id: a.investor_user_id }]))
