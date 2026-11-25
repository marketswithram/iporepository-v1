import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOpenIpos } from '../../services/ipoService'
import { formatCurrency, formatDate } from '../../utils/formatters'

export default function AvailableIpos() {
<<<<<<< HEAD
  const [ipos, setIpos] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
=======
  const [ipos,    setIpos]    = useState([])
  const [loading, setLoading] = useState(true)
  const [error,   setError]   = useState('')
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4

  useEffect(() => {
    getOpenIpos()
      .then(setIpos)
      .catch(() => setError('Failed to load IPOs. Please refresh.'))
      .finally(() => setLoading(false))
  }, [])

<<<<<<< HEAD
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
          <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl">
            {' '}
          </div>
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
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 flex-shrink-0">
                  Open
                </span>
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
              <Link
                to={`/user/apply/${ipo.id}`}
                className="w-full py-2.5 px-4 text-xs font-bold text-white bg-emerald-600 rounded-xl hover:bg-emerald-700 shadow-sm transition text-center"
              >
                Apply Now
              </Link>
=======
  if (loading) return <div className="flex justify-center py-20"><div className="w-10 h-10 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Available IPOs</h1>
        <p className="text-gray-500 text-sm mt-1">Open IPOs you can apply for</p>
      </div>
      {error && <div className="alert-error">{error}</div>}
      {!error && ipos.length === 0 && (
        <div className="text-center py-20 card">
          <p className="text-4xl mb-4">📋</p>
          <p className="text-xl font-semibold text-gray-700">No open IPOs right now</p>
          <p className="text-gray-400 mt-2 text-sm">Check back later when the admin opens new IPOs.</p>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {ipos.map(ipo => (
          <div key={ipo.id} className="card p-6 flex flex-col hover:shadow-md transition-shadow duration-200">
            <div className="flex items-start justify-between mb-3">
              <div>
                <h2 className="font-bold text-gray-900 text-lg">{ipo.ipo_name}</h2>
                <p className="text-xs text-gray-400">{ipo.ipo_code}</p>
              </div>
              <span className="badge badge-green">Open</span>
            </div>
            <div className="space-y-1.5 text-sm text-gray-600 flex-1 mb-4">
              <div className="flex justify-between items-center">
                <span>Price</span>
                <span className="font-bold text-blue-700 text-lg">{formatCurrency(ipo.ipo_price)}</span>
              </div>
              <div className="flex justify-between"><span>Opens</span><span>{formatDate(ipo.start_date)}</span></div>
              <div className="flex justify-between"><span>Closes</span><span>{formatDate(ipo.end_date)}</span></div>
            </div>
            <div className="flex gap-2">
              <Link to={`/ipos/${ipo.id}`} className="btn btn-secondary flex-1">Details</Link>
              <Link to={`/user/apply/${ipo.id}`} className="btn btn-primary flex-1">Apply Now</Link>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
