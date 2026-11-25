import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getLatestNews } from '../../services/ipoService'
import NewsItem from './NewsItem'

const HOME_NEWS_COUNT = 6

/** "IPO News" block of the Home page: the newest published news, with a link to the full page. */
export default function HomeNewsSection() {
  const [news, setNews] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let isMounted = true
    getLatestNews(HOME_NEWS_COUNT)
      .then((data) => {
        if (isMounted) setNews(data)
      })
      .catch((err) => {
        if (!isMounted) return
        console.error('Failed to load IPO news:', err)
        setError(err?.message || 'Failed to load IPO news.')
      })
      .finally(() => {
        if (isMounted) setLoading(false)
      })
    return () => {
      isMounted = false
    }
  }, [])

  return (
    <section
      id="news"
      className="bg-white border-t border-slate-100 py-20 scroll-mt-20"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-600 block mb-1">
              • Market Updates
            </span>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
              IPO News
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              The latest IPO and market headlines, with the market trend for
              each story.
            </p>
          </div>
          <Link
            to="/news"
            className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition whitespace-nowrap"
          >
            <span>View all news</span>
            <span>→</span>
          </Link>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <span className="spinner w-8 h-8 text-emerald-600" />
          </div>
        ) : error ? (
          <div className="flex items-start gap-3 p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
            <span> </span>
            <span>{error}</span>
          </div>
        ) : news.length === 0 ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl p-10 text-center text-slate-500 text-sm">
            <p className="text-3xl mb-2"> </p>
            No news has been published yet. Please check back soon.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {news.map((item) => (
              <NewsItem key={item.id} item={item} variant="card" />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
