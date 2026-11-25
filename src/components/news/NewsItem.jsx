import { formatDate } from '../../utils/formatters'
import { safeHref } from '../../utils/ipoDisplay'
import { newsTagClass, trendTagClass, trendMark } from '../../utils/ipoNews'

const CARD_TREND = {
  Bullish: {
    cls: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    mark: '▴',
  },
  Neutral: { cls: 'bg-slate-50 text-slate-600 border-slate-200', mark: '●' },
  Bearish: { cls: 'bg-rose-50 text-rose-700 border-rose-100', mark: '▾' },
}
const CARD_TAG = {
  'Market News': 'text-amber-700 bg-amber-50 border border-amber-100',
}

/** Tags of a Home-page news card (emerald theme). */
function CardTags({ item }) {
  const trends = item.market_trend_tags ?? []
  const tags = item.news_tags ?? []
  if (!trends.length && !tags.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2">
      {trends.map((t) => {
        const style = CARD_TREND[t] ?? CARD_TREND.Neutral
        return (
          <span
            key={`trend-${t}`}
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${style.cls}`}
          >
            {style.mark} {t}
          </span>
        )
      })}
      {tags.map((t) => (
        <span
          key={`tag-${t}`}
          className={`text-[11px] px-2 py-0.5 rounded font-medium ${CARD_TAG[t] ?? 'text-slate-500 bg-slate-100'}`}
        >
          {t}
        </span>
      ))}
    </div>
  )
}

/** Market trend (Bullish / Neutral / Bearish) and news tags of one item. */
export function NewsTags({ item }) {
  const trends = item.market_trend_tags ?? []
  const tags = item.news_tags ?? []
  if (!trends.length && !tags.length) return null
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {trends.map((t) => (
        <span key={`trend-${t}`} className={trendTagClass(t)}>
          <span aria-hidden="true" className="mr-1 text-[9px]">
            {trendMark(t)}
          </span>
          {t}
        </span>
      ))}
      {tags.map((t) => (
        <span key={`tag-${t}`} className={newsTagClass(t)}>
          {t}
        </span>
      ))}
    </div>
  )
}

function Headline({
  item,
  className,
  hoverClass = 'hover:text-blue-700 hover:underline',
}) {
  const href = safeHref(item.source_url)
  if (!href) return <h3 className={className}>{item.headline}</h3>
  return (
    <h3 className={className}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={hoverClass}
      >
        {item.headline}
      </a>
    </h3>
  )
}

/**
 * One news item.
 *  variant "card" - a boxed card (Home page grid)
 *  variant "row"  - a full-width row (News page list)
 */
export default function NewsItem({ item, variant = 'row' }) {
  if (variant === 'card') {
    return (
      <article className="bg-white border border-slate-200/80 rounded-2xl p-5 flex flex-col gap-3 h-full hover:border-emerald-300 hover:shadow-md transition">
        <CardTags item={item} />
        <Headline
          item={item}
          className="text-sm font-bold text-slate-900 leading-snug flex-1 mb-1"
          hoverClass="hover:text-emerald-600 transition"
        />
        <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-3">
          {item.source_name}
          <span className="mx-1.5">•</span>
          <time dateTime={item.news_date}>{formatDate(item.news_date)}</time>
        </p>
      </article>
    )
  }

  return (
    <article className="px-5 py-4 flex flex-col gap-2">
      <Headline
        item={item}
        className="font-semibold text-gray-900 leading-snug"
      />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 justify-between">
        <p className="text-xs text-gray-500">
          <span className="font-medium text-gray-700">{item.source_name}</span>
          <span className="mx-1.5 text-gray-300">•</span>
          <time dateTime={item.news_date}>{formatDate(item.news_date)}</time>
        </p>
        <NewsTags item={item} />
      </div>
    </article>
  )
}
