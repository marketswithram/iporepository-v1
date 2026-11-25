import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getPublicListingPerformance } from '../../services/ipoService'
import { formatDate } from '../../utils/formatters'
import {
  changeClass,
  formatPrice,
  formatSignedPercent,
  formatTimes,
  resolveListingGain,
} from '../../utils/listingPerformance'

const PAGE_STEP = 10

/**
 * "IPO Listing Performance" block of the Home page.
 * List date and issue price come from the IPO record; list price, listing gain, subscription and day 3
 * performance are entered by an admin (Admin > Listing Performance).
 */
export default function HomeListingPerformanceSection() {
  const [result, setResult] = useState({ done: false, rows: [], error: '' })
  const [visible, setVisible] = useState(PAGE_STEP)

  useEffect(() => {
    let isMounted = true
    getPublicListingPerformance({ limit: 50 })
      .then((rows) => {
        if (isMounted) setResult({ done: true, rows, error: '' })
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Failed to load IPO listing performance:', err)
        setResult({
          done: true,
          rows: [],
          error: err?.message || 'Failed to load IPO listing performance.',
        })
      })
    return () => {
      isMounted = false
    }
  }, [])

  const { done, rows, error } = result
  const shown = rows.slice(0, visible)

  return (
    <section
      id="listing-performance"
      className="bg-white border-t border-slate-100 py-20 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
            • After The Listing
          </span>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            IPO Listing Performance
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            How recent IPOs did on listing day and in their first days of
            trading.
          </p>
        </div>

        {!done ? (
          <div className="flex justify-center py-12">
            <span className="spinner w-8 h-8 text-emerald-600" />
          </div>
        ) : error ? (
          <div className="flex items-start gap-3 p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
            <span> </span>
            <span>{error}</span>
          </div>
        ) : rows.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-slate-500 text-sm">
            <p className="text-3xl mb-2"> </p>
            No listing performance to show yet. It appears here once IPOs have
            listed.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto rounded-2xl border border-slate-200 shadow-sm">
              <table className="min-w-[760px] w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-slate-50/80 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3.5 text-left font-bold">IPO</th>
                    <th className="px-4 py-3.5 text-left font-bold">
                      List Date
                    </th>
                    <th className="px-4 py-3.5 text-right font-bold">
                      Issue Price
                    </th>
                    <th className="px-4 py-3.5 text-right font-bold">
                      List Price
                    </th>
                    <th className="px-4 py-3.5 text-right font-bold">
                      Listing Gain
                    </th>
                    <th className="px-4 py-3.5 text-right font-bold">
                      Subscription
                    </th>
                    <th className="px-4 py-3.5 text-right font-bold">
                      Day 3 Performance
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                  {shown.map((row) => {
                    const gain = resolveListingGain(row)
                    return (
                      <tr
                        key={row.ipo_id}
                        className="hover:bg-slate-50/70 transition"
                      >
                        <td className="px-4 py-3.5">
                          <Link
                            to={`/ipos/${row.ipo_id}`}
                            className="font-semibold text-slate-900 hover:text-emerald-600 transition"
                          >
                            {row.ipo_name}
                          </Link>
                          {row.ipo_code && (
                            <span className="ml-2 text-[10px] font-mono text-slate-400">
                              {row.ipo_code}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700 whitespace-nowrap">
                          {formatDate(row.listing_date)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-700">
                          {formatPrice(row.issue_price)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-700">
                          {formatPrice(row.list_price)}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right ${changeClass(gain.value)}`}
                        >
                          {formatSignedPercent(gain.value)}
                        </td>
                        <td className="px-4 py-3.5 text-right text-slate-700">
                          {formatTimes(row.subscription_times)}
                        </td>
                        <td
                          className={`px-4 py-3.5 text-right ${changeClass(row.day3_performance_percent)}`}
                        >
                          {formatSignedPercent(row.day3_performance_percent)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            <div className="mt-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <p className="text-[11px] text-slate-400 leading-normal">
                Issue and list prices are per share. Listing gain is the change
                from the issue price to the list price. Figures are for
                information only, not investment advice.
              </p>
              {rows.length > visible && (
                <button
                  type="button"
                  onClick={() => setVisible((v) => v + PAGE_STEP)}
                  className="px-4 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition self-start sm:self-auto cursor-pointer"
                >
                  Show more ({rows.length - visible} more)
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
