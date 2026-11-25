import { formatCurrency } from '../../utils/formatters'

/**
 * Shown on the "Settlement Published" screen. Confirms that the profit ledger the database wrote
 * on publish (public.user_ipo_profits) matches the 80/20 Incentive preview for every user.
 * `check` is the result of compareProfitLedger() (src/utils/incentiveSplit.js), or { error }
 * when the ledger could not be read back.
 */
export default function LedgerVerification({ check }) {
  if (!check) return null

  if (check.error) {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-left text-xs text-amber-900">
        <p className="font-semibold text-sm">
          Could not verify the profit ledger
        </p>
        <p className="mt-1">{check.error}</p>
        <p className="mt-1 text-amber-700">
          The settlement itself was saved. Open a user in Admin → Users to
          confirm their share.
        </p>
      </div>
    )
  }

  const tone = check.ok
    ? {
        box: 'border-emerald-200 bg-emerald-50',
        title: 'text-emerald-800',
      }
    : {
        box: 'border-red-200 bg-red-50',
        title: 'text-red-800',
      }

  return (
    <div className={`rounded-xl border p-4 text-left ${tone.box}`}>
      <p className={`text-sm font-bold ${tone.title}`}>
        {check.ok
          ? '✓ Investor / account holder split verified in the database'
          : ' Profit ledger does not match the Incentive preview'}
      </p>

      <p className="text-xs text-gray-600 mt-1">
        {check.matchedUsers} of {check.checkedUsers} users match · expected
        total {formatCurrency(check.expectedTotal)} · recorded total{' '}
        {formatCurrency(check.actualTotal)}
      </p>

      <div className="mt-3 max-h-64 overflow-auto rounded-lg border border-gray-200 bg-white">
        <table className="w-full text-xs">
          <thead className="bg-gray-50 text-[10px] uppercase tracking-wide text-gray-500">
            <tr>
              <th className="px-3 py-2 text-left">Person</th>
              <th className="px-3 py-2 text-right">As Investor</th>
              <th className="px-3 py-2 text-right">As Acct. Holder</th>
              <th className="px-3 py-2 text-right">Total</th>
              <th className="px-3 py-2 text-center">Match</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-100">
            {check.rows.map((r) => (
              <tr key={r.userId} className={r.ok ? '' : 'bg-red-50'}>
                <td className="px-3 py-2 font-medium text-gray-900">
                  {r.name ?? `User ${String(r.userId).slice(0, 8)}…`}
                  {r.username && (
                    <span className="ml-1 text-[10px] font-normal text-gray-400">
                      @{r.username}
                    </span>
                  )}
                  {r.unexpected && (
                    <span className="ml-1 text-[10px] font-normal text-red-600">
                      (not expected)
                    </span>
                  )}
                </td>

                <td className="px-3 py-2 text-right font-mono">
                  {formatCurrency(r.actual.investorShare)}
                </td>

                <td className="px-3 py-2 text-right font-mono">
                  {formatCurrency(r.actual.accountHolderShare)}
                </td>

                <td className="px-3 py-2 text-right font-mono font-semibold">
                  {formatCurrency(r.actual.totalProfit)}
                  {!r.ok && (
                    <div className="text-[10px] font-normal text-red-600">
                      expected {formatCurrency(r.expected.totalProfit)}
                    </div>
                  )}
                </td>

                <td className="px-3 py-2 text-center">{r.ok ? '✓' : '✗'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
