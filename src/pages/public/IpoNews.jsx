import { useEffect, useState } from 'react'
import { getNews } from '../../services/ipoService'
import NewsItem from '../../components/news/NewsItem'
import { MARKET_TREND_TAGS, NEWS_TAGS, trendMark } from '../../utils/ipoNews'

const PAGE_SIZE = 10

function Chip({ active, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={
        'px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors ' +
        (active
          ? 'bg-blue-600 text-white border-blue-600'
          : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50')
      }
    >
      {children}
    </button>
  )
}

/** /news - all published IPO news with search, tag and market trend filters. */
export default function IpoNews() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('') // the search text actually used (after a short pause in typing)
  const [tag, setTag] = useState(null)
  const [trend, setTrend] = useState(null)
  const [page, setPage] = useState(1)

  // The last answer, tagged with the filters it belongs to. While the filters point to something else, we are loading.
  const [result, setResult] = useState({
    key: null,
    items: [],
    total: 0,
    error: '',
  })

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search)
      setPage(1)
    }, 300)

    return () => clearTimeout(timer)
  }, [search])

  const requestKey = `${page}|${tag ?? ''}|${trend ?? ''}|${query}`

  useEffect(() => {
    let isMounted = true

    getNews({ page, pageSize: PAGE_SIZE, tag, trend, search: query })
      .then(({ data, count }) => {
        if (isMounted) {
          setResult({
            key: requestKey,
            items: data,
            total: count,
            error: '',
          })
        }
      })
      .catch((err) => {
        if (!isMounted) return console.error('Failed to load IPO news:', err)

        setResult({
          key: requestKey,
          items: [],
          total: 0,
          error: err?.message || 'Failed to load IPO news.',
        })
      })

    return () => {
      isMounted = false
    }
  }, [page, tag, trend, query, requestKey])

  const { items, total, error } = result
  const loading = result.key !== requestKey

  const pickTag = (value) => {
    setTag(value)
    setPage(1)
  }

  const pickTrend = (value) => {
    setTrend(value)
    setPage(1)
  }

  const clearFilters = () => {
    setSearch('')
    setQuery('')
    setTag(null)
    setTrend(null)
    setPage(1)
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const filtered = Boolean(tag || trend || query)

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 animate-fade-in">
      <div className="mb-6">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 bg-blue-50 px-2.5 py-1 rounded-full mb-2 uppercase tracking-wider">
          <span>●</span> Market Updates
        </div>

        <h1 className="text-3xl font-extrabold text-gray-900 tracking-tight">
          IPO News
        </h1>

        <p className="text-gray-500 text-sm mt-1">
          IPO and market headlines, each tagged with the market trend.
        </p>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-4 mb-6">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search headlines or sources…"
          aria-label="Search news"
          className="input"
        />

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            Topic
          </p>

          <div className="flex flex-wrap gap-2">
            <Chip active={tag === null} onClick={() => pickTag(null)}>
              All
            </Chip>

            {NEWS_TAGS.map((t) => (
              <Chip
                key={t}
                active={tag === t}
                onClick={() => pickTag(tag === t ? null : t)}
              >
                {t}
              </Chip>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
            Market trend
          </p>

          <div className="flex flex-wrap gap-2">
            <Chip active={trend === null} onClick={() => pickTrend(null)}>
              Any
            </Chip>

            {MARKET_TREND_TAGS.map((t) => (
              <Chip
                key={t}
                active={trend === t}
                onClick={() => pickTrend(trend === t ? null : t)}
              >
                <span aria-hidden="true" className="mr-1 text-[9px]">
                  {trendMark(t)}
                </span>
                {t}
              </Chip>
            ))}
          </div>
        </div>
      </div>

      {error && (
        <div className="alert-error mb-4">
          <span> </span>
          <span>{error}</span>
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="flex justify-center py-16">
          <span className="spinner w-8 h-8 text-blue-600" />
        </div>
      ) : !error && items.length === 0 ? (
        <div className="card p-10 text-center text-gray-500 text-sm">
          <p className="text-3xl mb-2"> </p>

          {filtered
            ? 'No news matches these filters.'
            : 'No news has been published yet. Please check back soon.'}

          {filtered && (
            <div className="mt-4">
              <button
                type="button"
                onClick={clearFilters}
                className="btn btn-secondary btn-sm"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <div
          className={`card divide-y divide-gray-100 overflow-hidden transition-opacity ${
            loading ? 'opacity-60' : ''
          }`}
        >
          {items.map((item) => (
            <NewsItem key={item.id} item={item} variant="row" />
          ))}
        </div>
      )}

      {total > PAGE_SIZE && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-xs text-gray-500">
            Showing {(page - 1) * PAGE_SIZE + 1}–
            {Math.min(page * PAGE_SIZE, total)} of {total}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
            >
              ← Previous
            </button>

            <span className="text-xs text-gray-600">
              Page {page} of {totalPages}
            </span>

            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
