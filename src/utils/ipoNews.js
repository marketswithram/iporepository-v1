// Helpers for IPO news: the pick-lists, the admin form rules and the badge colours.
//
// The tags are fixed pick-lists. To add a tag later, add it to the list here - nothing in the database
// has to change.

export const NEWS_TAGS = [
  'IPO Update',
  'Listing',
  'Company News',
  'Market News',
  'Regulatory',
  'SME',
]
export const MARKET_TREND_TAGS = ['Bullish', 'Neutral', 'Bearish']

export const NEWS_LIMITS = {
  headlineMin: 5,
  headlineMax: 300,
  sourceMax: 120,
}

const NEWS_TAG_CLASS = {
  'IPO Update': 'badge-blue',
  Listing: 'badge-purple',
  'Company News': 'badge-gray',
  'Market News': 'badge-yellow',
  Regulatory: 'badge-gray',
  SME: 'badge-blue',
}

const TREND_CLASS = {
  Bullish: 'badge-green',
  Neutral: 'badge-gray',
  Bearish: 'badge-red',
}

const TREND_MARK = { Bullish: '▲', Neutral: '●', Bearish: '▼' }

export const newsTagClass = (tag) => NEWS_TAG_CLASS[tag] ?? 'badge-gray'
export const trendTagClass = (tag) => TREND_CLASS[tag] ?? 'badge-gray'
export const trendMark = (tag) => TREND_MARK[tag] ?? '●'

export function emptyNewsForm(today = '') {
  return {
    headline: '',
    sourceName: '',
    sourceUrl: '',
    newsDate: today,
    newsTags: [],
    marketTrendTags: [],
  }
}

export function newsToForm(row) {
  return {
    headline: row.headline ?? '',
    sourceName: row.source_name ?? '',
    sourceUrl: row.source_url ?? '',
    newsDate: (row.news_date ?? '').slice(0, 10),
    newsTags: Array.isArray(row.news_tags) ? row.news_tags : [],
    marketTrendTags: Array.isArray(row.market_trend_tags)
      ? row.market_trend_tags
      : [],
  }
}

/** Returns an object of field -> message. Empty object = valid. */
export function validateNewsForm(form) {
  const errors = {}
  const headline = (form.headline || '').trim()
  if (!headline) errors.headline = 'Headline is required.'
  else if (headline.length < NEWS_LIMITS.headlineMin)
    errors.headline = `Headline must be at least ${NEWS_LIMITS.headlineMin} characters.`
  else if (headline.length > NEWS_LIMITS.headlineMax)
    errors.headline = `Headline must be at most ${NEWS_LIMITS.headlineMax} characters.`

  const source = (form.sourceName || '').trim()
  if (!source) errors.sourceName = 'Source name is required.'
  else if (source.length > NEWS_LIMITS.sourceMax)
    errors.sourceName = `Source name must be at most ${NEWS_LIMITS.sourceMax} characters.`

  const url = (form.sourceUrl || '').trim()
  if (url && !/^https?:\/\/\S+$/i.test(url))
    errors.sourceUrl = 'The link must start with http:// or https://'

  if (!form.newsDate || !/^\d{4}-\d{2}-\d{2}$/.test(form.newsDate))
    errors.newsDate = 'Pick the news date.'
  if ((form.newsTags || []).some((t) => !NEWS_TAGS.includes(t)))
    errors.newsTags = 'Choose tags from the list.'
  if ((form.marketTrendTags || []).some((t) => !MARKET_TREND_TAGS.includes(t)))
    errors.marketTrendTags = 'Choose trends from the list.'
  return errors
}

/** Database row for a valid form (tags are kept in the order of the pick-lists, without duplicates). */
export function buildNewsPayload(form) {
  const ordered = (list, picked) =>
    list.filter((tag) => (picked || []).includes(tag))
  return {
    headline: form.headline.trim(),
    source_name: form.sourceName.trim(),
    source_url: (form.sourceUrl || '').trim() || null,
    news_date: form.newsDate,
    news_tags: ordered(NEWS_TAGS, form.newsTags),
    market_trend_tags: ordered(MARKET_TREND_TAGS, form.marketTrendTags),
  }
}

/** Search text that is safe to put inside a PostgREST or() filter (no commas, brackets, quotes or wildcards). */
export function sanitizeSearch(term) {
  return String(term || '')
    .replace(/[,()"'%*\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function toggleInList(list, value) {
  return list.includes(value)
    ? list.filter((v) => v !== value)
    : [...list, value]
}
