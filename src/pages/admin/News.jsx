import { useEffect, useState } from 'react'
import {
  createNews,
  deleteNews,
  getNews,
  updateNews,
} from '../../services/ipoService'
import { formatDate } from '../../utils/formatters'
import { todayIso } from '../../utils/ipoCalendar'
import {
  MARKET_TREND_TAGS,
  NEWS_LIMITS,
  NEWS_TAGS,
  buildNewsPayload,
  emptyNewsForm,
  newsToForm,
  toggleInList,
  trendMark,
  validateNewsForm,
} from '../../utils/ipoNews'
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_CARD,
  ADMIN_INPUT,
} from '../../utils/adminUi'
const PAGE_SIZE = 10
const LABEL = 'block text-xs font-medium text-slate-700 mb-1.5'
const ERROR_MSG = 'mt-1.5 text-xs text-rose-600'
const HELPER_MSG = 'mt-1.5 text-[11px] text-slate-500'
const inputClass = (hasError) =>
  `${ADMIN_INPUT} ${hasError ? '!border-rose-400 focus:!ring-rose-500 focus:!border-rose-500' : ''}`
const TREND_PILL = {
  Bullish: 'bg-emerald-50 text-emerald-700 font-semibold',
  Neutral: 'bg-slate-100 text-slate-600 font-semibold',
  Bearish: 'bg-rose-50 text-rose-600 font-semibold',
}
const TAG_PILL = {
  'Market News': 'bg-amber-50 text-amber-700',
  Regulatory: 'bg-purple-50 text-purple-700',
}
/** Market trend and news tags of one published item (emerald admin theme). */
function NewsPills({ item }) {
  const trends = item.market_trend_tags ?? []
  const tags = item.news_tags ?? []
  if (!trends.length && !tags.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2 pt-0.5">
      {trends.map((t) => (
        <span
          key={`trend-${t}`}
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] ${TREND_PILL[t] ?? TREND_PILL.Neutral}`}
        >
          <span aria-hidden="true" className="mr-1 text-[9px]">
            {trendMark(t)}
          </span>
          {t}
        </span>
      ))}
      {tags.map((t) => (
        <span
          key={`tag-${t}`}
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${TAG_PILL[t] ?? 'bg-slate-100 text-slate-700'}`}
        >
          {t}
        </span>
      ))}
    </div>
  )
}
function ChipToggle({ active, onClick, disabled, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active}
      className={
        'px-3 py-1 rounded-full text-xs font-medium border transition-colors disabled:opacity-50 ' +
        (active
          ? 'border-emerald-600 bg-emerald-50 text-emerald-700'
          : 'border-slate-200 bg-white text-slate-700 hover:border-emerald-600 hover:text-emerald-600')
      }
    >
      {children}
    </button>
  )
}
/** /admin/news - publish, edit and delete IPO news. Published news shows on the Home page and the News page at once. */
export default function AdminNews() {
  const [form, setForm] = useState(() => emptyNewsForm(todayIso()))
  const [editingId, setEditingId] = useState(null)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(1)
  const [reloadTick, setReloadTick] = useState(0) // bumped after every change so the list is read again
  const [deletingId, setDeletingId] = useState(null)
  // The last answer, tagged with the page it belongs to. While another page / a fresh read is pending, we are loading.
  const [result, setResult] = useState({
    key: null,
    items: [],
    total: 0,
    error: '',
  })
  const listKey = `${page}:${reloadTick}`
  useEffect(() => {
    let isMounted = true
    getNews({ page, pageSize: PAGE_SIZE })
      .then(({ data, count }) => {
        if (isMounted)
          setResult({ key: listKey, items: data, total: count, error: '' })
      })
      .catch((err) => {
        if (isMounted)
          setResult({
            key: listKey,
            items: [],
            total: 0,
            error: err?.message || 'Failed to load the news.',
          })
      })
    return () => {
      isMounted = false
    }
  }, [page, listKey])
  const { items, total, error: listError } = result
  const loading = result.key !== listKey
  const reloadList = () => setReloadTick((t) => t + 1)
  const setField = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
    setApiError('')
  }
  const toggleTag = (field, value) => {
    setForm((f) => ({ ...f, [field]: toggleInList(f[field], value) }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }
  const resetForm = () => {
    setForm(emptyNewsForm(todayIso()))
    setEditingId(null)
    setErrors({})
    setApiError('')
  }
  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    setNotice('')
    const found = validateNewsForm(form)
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }
    setSaving(true)
    try {
      const payload = buildNewsPayload(form)
      if (editingId) {
        await updateNews(editingId, payload)
        setNotice(
          'Changes saved. The updated news is live on the Home page and the News page.',
        )
      } else {
        await createNews(payload)
        setNotice(
          'News published. It now shows on the Home page and the News page.',
        )
        setPage(1) // the new item is the newest: show it
      }
      resetForm()
      reloadList()
    } catch (err) {
      setApiError(err?.message || 'Failed to save the news.')
    } finally {
      setSaving(false)
    }
  }
  const startEdit = (row) => {
    setForm(newsToForm(row))
    setEditingId(row.id)
    setErrors({})
    setApiError('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  const handleDelete = async (row) => {
    if (
      !window.confirm(
        `Delete this news item?\n\n"${row.headline}"\n\nIt will disappear from the Home page and the News page. This cannot be undone.`,
      )
    )
      return
    setDeletingId(row.id)
    setApiError('')
    setNotice('')
    try {
      await deleteNews(row.id)
      if (editingId === row.id) resetForm()
      setNotice('News deleted.')
      // when the last row of a later page was removed, go back one page
      const lastPage = Math.max(1, Math.ceil((total - 1) / PAGE_SIZE))
      if (page > lastPage) setPage(lastPage)
      reloadList()
    } catch (err) {
      setApiError(err?.message || 'Failed to delete the news.')
    } finally {
      setDeletingId(null)
    }
  }
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <header>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          IPO News
        </h1>
        <p className="mt-1 text-xs text-slate-500">
          Add one news item at a time. As soon as you save, it appears on the
          Home page (newest six) and on the public News page.
        </p>
      </header>
      {notice && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>✓</span>
          <span>{notice}</span>
        </div>
      )}
      {apiError && (
        <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <span> </span>
          <span>{apiError}</span>
        </div>
      )}
      {/* Add / edit form */}
      <section className={`${ADMIN_CARD} overflow-hidden`}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            {editingId ? 'Edit news' : 'Add news'}
          </h2>
          {editingId && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200/70">
              Editing
            </span>
          )}
        </div>
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          <div>
            <label htmlFor="news-headline" className={LABEL}>
              Headline <span className="text-rose-500">*</span>
            </label>
            <textarea
              id="news-headline"
              rows={2}
              maxLength={NEWS_LIMITS.headlineMax}
              value={form.headline}
              onChange={setField('headline')}
              disabled={saving}
              placeholder="e.g. Alpha Ltd IPO opens for subscription on 29 October"
              className={`${inputClass(errors.headline)} resize-y`}
            />
            <div className="mt-1 flex justify-between">
              {errors.headline ? (
                <p className="text-xs text-rose-600">{errors.headline}</p>
              ) : (
                <span />
              )}
              <p className="text-[11px] text-slate-400">
                {form.headline.length}/{NEWS_LIMITS.headlineMax}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="news-source" className={LABEL}>
                Source name <span className="text-rose-500">*</span>
              </label>
              <input
                id="news-source"
                type="text"
                maxLength={NEWS_LIMITS.sourceMax}
                value={form.sourceName}
                onChange={setField('sourceName')}
                disabled={saving}
                placeholder="e.g. Economic Times"
                className={inputClass(errors.sourceName)}
              />
              {errors.sourceName && (
                <p className={ERROR_MSG}>{errors.sourceName}</p>
              )}
            </div>
            <div>
              <label htmlFor="news-date" className={LABEL}>
                Date <span className="text-rose-500">*</span>
              </label>
              <input
                id="news-date"
                type="date"
                value={form.newsDate}
                onChange={setField('newsDate')}
                disabled={saving}
                className={inputClass(errors.newsDate)}
              />
              {errors.newsDate && (
                <p className={ERROR_MSG}>{errors.newsDate}</p>
              )}
            </div>
          </div>
          <div>
            <label htmlFor="news-url" className={LABEL}>
              Link to the article{' '}
              <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <input
              id="news-url"
              type="url"
              value={form.sourceUrl}
              onChange={setField('sourceUrl')}
              disabled={saving}
              placeholder="https://…"
              className={inputClass(errors.sourceUrl)}
            />
            {errors.sourceUrl ? (
              <p className={ERROR_MSG}>{errors.sourceUrl}</p>
            ) : (
              <p className={HELPER_MSG}>
                When filled, the headline opens this link in a new tab.
              </p>
            )}
          </div>
          <div>
            <p className="block text-xs font-medium text-slate-700 mb-2">
              News tags
            </p>
            <div className="flex flex-wrap gap-2">
              {NEWS_TAGS.map((tag) => (
                <ChipToggle
                  key={tag}
                  disabled={saving}
                  active={form.newsTags.includes(tag)}
                  onClick={() => toggleTag('newsTags', tag)}
                >
                  {tag}
                </ChipToggle>
              ))}
            </div>
            {errors.newsTags && <p className={ERROR_MSG}>{errors.newsTags}</p>}
          </div>
          <div>
            <p className="block text-xs font-medium text-slate-700 mb-2">
              Market trend tags
            </p>
            <div className="flex flex-wrap gap-2">
              {MARKET_TREND_TAGS.map((tag) => (
                <ChipToggle
                  key={tag}
                  disabled={saving}
                  active={form.marketTrendTags.includes(tag)}
                  onClick={() => toggleTag('marketTrendTags', tag)}
                >
                  <span aria-hidden="true" className="mr-1 text-[9px]">
                    {trendMark(tag)}
                  </span>
                  {tag}
                </ChipToggle>
              ))}
            </div>
            {errors.marketTrendTags && (
              <p className={ERROR_MSG}>{errors.marketTrendTags}</p>
            )}
          </div>
          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={saving}
              className={`${ADMIN_BTN_PRIMARY} flex-1 sm:flex-none`}
            >
              {saving ? (
                <>
                  <span className="spinner" />
                  Saving…
                </>
              ) : editingId ? (
                'Save changes'
              ) : (
                'Publish news'
              )}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className={ADMIN_BTN_SECONDARY}
              >
                Cancel edit
              </button>
            )}
          </div>
        </form>
      </section>
      {/* Published news */}
      <section className={`${ADMIN_CARD} overflow-hidden`}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Published news
          </h2>
          <span className="text-xs font-medium text-slate-500">
            {total} item{total === 1 ? '' : 's'}
          </span>
        </div>
        {listError && (
          <div className="m-4 flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            <span> </span>
            <span>{listError}</span>
          </div>
        )}
        {loading && items.length === 0 ? (
          <div className="flex justify-center py-12">
            <span className="spinner w-8 h-8 text-emerald-600" />
          </div>
        ) : items.length === 0 && !listError ? (
          <p className="text-center text-sm text-slate-500 py-10">
            No news yet. Add the first item above.
          </p>
        ) : (
          <div
            className={`divide-y divide-slate-100 transition-opacity ${loading ? 'opacity-60' : ''}`}
          >
            {items.map((row) => (
              <article
                key={row.id}
                className={`px-6 py-4 flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 transition-colors ${editingId === row.id ? 'bg-amber-50/60' : 'hover:bg-slate-50/60'}`}
              >
                <div className="space-y-2 min-w-0">
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug">
                    {row.headline}
                  </h3>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5">
                    <span>{row.source_name}</span>
                    <span>•</span>
                    <span>{formatDate(row.news_date)}</span>
                    {row.source_url && (
                      <>
                        <span>•</span>
                        <span className="text-emerald-600 font-medium">
                          has link
                        </span>
                      </>
                    )}
                  </div>
                  <NewsPills item={row} />
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => startEdit(row)}
                    disabled={saving || deletingId === row.id}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(row)}
                    disabled={saving || deletingId === row.id}
                    className="px-3 py-1.5 rounded-lg border border-rose-200 bg-white text-xs font-medium text-rose-600 hover:bg-rose-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {deletingId === row.id ? (
                      <span className="spinner w-4 h-4" />
                    ) : (
                      'Delete'
                    )}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
        {total > PAGE_SIZE && (
          <div className="px-6 py-3 border-t border-slate-100 bg-slate-50/50 flex items-center justify-between">
            <p className="text-xs text-slate-500">
              Page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={page <= 1 || loading}
                onClick={() => setPage((p) => p - 1)}
              >
                ← Previous
              </button>
              <button
                type="button"
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((p) => p + 1)}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
