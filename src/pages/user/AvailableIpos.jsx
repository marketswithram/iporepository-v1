import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOpenIpos } from '../../services/ipoService'
import { formatCurrency, formatDate } from '../../utils/formatters'
import { isUpcomingIpo } from '../../utils/ipoPhase'
import { sortByGmpPercentDesc } from '../../utils/ipoDisplay'

export default function AvailableIpos() {
  const [ipos, setIpos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getOpenIpos()
      .then((data) => setIpos(sortByGmpPercentDesc(data)))
      .catch(() => setError('Failed to load IPOs. Please refresh.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] p-8">
        <div className="w-12 h-12 rounded-full border-4 border-emerald-200 border-t-emerald-600 animate-spin mb-4" />
        <p className="text-sm font-semibold text-slate-600">
          Loading available IPOs…
        </p>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1600px] mx-auto w-full animate-fade-in">
      <div className="mb-6" data-purpose="page-title-section">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Available IPOs
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Open IPOs you can apply for
        </p>
      </div>
      {error && (
        <div className="flex items-start gap-3 p-4 mb-6 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
          <span> </span>
          <span>{error}</span>
        </div>
      )}
      {!error && ipos.length === 0 && (
        <div className="text-center py-20 bg-white border border-slate-200 rounded-2xl shadow-card-subtle">
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl" />
          <p className="text-lg font-bold text-slate-800">
            No open IPOs right now
          </p>
          <p className="text-slate-500 mt-1 text-sm">
            Check back later when the admin opens new IPOs.
          </p>
        </div>
      )}
      <div
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
        data-purpose="ipo-cards-grid"
      >
        {ipos.map((ipo) => (
          <div
            key={ipo.id}
            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-card-subtle flex flex-col justify-between hover:shadow-md transition-shadow"
          >
            <div>
              <div className="flex items-start justify-between gap-2 mb-1">
                <h2 className="text-base font-bold text-slate-900 leading-snug">
                  {ipo.ipo_name}
                </h2>
                {isUpcomingIpo(ipo) ? (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 flex-shrink-0">
                    Upcoming
                  </span>
                ) : (
                  <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
                    Open
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 font-medium mb-5">
                {ipo.ipo_code}
              </p>
              <div className="space-y-3 py-1">
                <div className="flex items-baseline justify-between">
                  <span className="text-sm text-slate-500 font-medium">
                    Price
                  </span>
                  <span className="text-lg font-extrabold text-emerald-600">
                    {formatCurrency(ipo.ipo_price)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500 font-medium">
                    Opens
                  </span>
                  <span className="text-sm font-semibold text-slate-700">
                    {formatDate(ipo.start_date)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-500 font-medium">
                    Closes
                  </span>
                  <span className="text-sm font-semibold text-slate-700">
                    {formatDate(ipo.end_date)}
                  </span>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 mt-6 pt-4 border-t border-slate-100">
              <Link
                to={`/ipos/${ipo.id}`}
                className="w-full py-2.5 px-4 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 hover:border-slate-300 transition text-center"
              >
                Details
              </Link>
              {isUpcomingIpo(ipo) ? (
                <span className="w-full py-2.5 px-4 text-xs font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-xl text-center cursor-not-allowed">
                  Opens {formatDate(ipo.start_date)}
                </span>
              ) : (
                <Link
                  to={`/user/apply/${ipo.id}`}
                  className="w-full py-2.5 px-4 text-xs font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 shadow-sm transition text-center"
                >
                  Apply Now
                </Link>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
