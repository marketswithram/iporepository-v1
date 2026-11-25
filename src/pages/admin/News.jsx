
import { useEffect, useState } from 'react'
import { createNews, deleteNews, getNews, updateNews } from '../../services/ipoService'
import { NewsTags } from '../../components/news/NewsItem'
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

const PAGE_SIZE = 10

function ChipToggle({ active, onClick, disabled, children }) {
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            aria-pressed={active}
            className={'px-3 py-1.5 rounded-full text-xs font-semibold border-2 transition-colors disabled:opacity-50 ' + (active ? 'border-indigo-500 bg-indigo-50 text-indigo-700' : 'border-gray-200 text-gray-500 hover:border-gray-300')}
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
    const [result, setResult] = useState({ key: null, items: [], total: 0, error: '' })

    const listKey = `${page}:${reloadTick}`

    useEffect(() => {
        let isMounted = true

        getNews({ page, pageSize: PAGE_SIZE })
            .then(({ data, count }) => {
                if (isMounted) setResult({ key: listKey, items: data, total: count, error: '' })
            })
            .catch(err => {
                if (isMounted) setResult({ key: listKey, items: [], total: 0, error: err?.message || 'Failed to load the news.' })
            })

        return () => {
            isMounted = false
        }
    }, [page, listKey])

    const { items, total, error: listError } = result
    const loading = result.key !== listKey
    const reloadList = () => setReloadTick(t => t + 1)

    const setField = (field) => (e) => {
        setForm(f => ({ ...f, [field]: e.target.value }))
        setErrors(prev => ({ ...prev, [field]: '' }))
        setApiError('')
    }

    const toggleTag = (field, value) => {
        setForm(f => ({ ...f, [field]: toggleInList(f[field], value) }))
        setErrors(prev => ({ ...prev, [field]: '' }))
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
                setNotice('Changes saved. The updated news is live on the Home page and the News page.')
            } else {
                await createNews(payload)
                setNotice('News published. It now shows on the Home page and the News page.')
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
        if (!window.confirm(`Delete this news item?\n\n"${row.headline}"\n\nIt will disappear from the Home page and the News page. This cannot be undone.`))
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
            <div>
                <h1 className="page-title">IPO News</h1>
                <p className="text-gray-500 text-sm mt-1">
                    Add one news item at a time. As soon as you save, it appears on the Home page (newest six) and on the public News page.
                </p>
            </div>

            {notice && <div className="alert-success"><span>✓</span><span>{notice}</span></div>}
            {apiError && <div className="alert-error"><span> </span><span>{apiError}</span></div>}

            {/* Add / edit form */}
            <div className="card">
                <div className="card-header flex items-center justify-between">
                    <h2 className="section-title text-base">{editingId ? 'Edit news' : 'Add news'}</h2>
                    {editingId && <span className="badge badge-yellow">Editing</span>}
                </div>

                <form onSubmit={handleSubmit} noValidate className="card-body space-y-5">
                    <div>
                        <label htmlFor="news-headline" className="label label-required">Headline</label>
                        <textarea
                            id="news-headline"
                            rows={2}
                            maxLength={NEWS_LIMITS.headlineMax}
                            value={form.headline}
                            onChange={setField('headline')}
                            disabled={saving}
                            placeholder="e.g. Alpha Ltd IPO opens for subscription on 29 October"
                            className={`input ${errors.headline ? 'input-error' : ''}`}
                        />
                        <div className="flex justify-between">
                            {errors.headline ? <p className="error-msg">{errors.headline}</p> : <span />}
                            <p className="helper-msg">{form.headline.length}/{NEWS_LIMITS.headlineMax}</p>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                            <label htmlFor="news-source" className="label label-required">Source name</label>
                            <input
                                id="news-source"
                                type="text"
                                maxLength={NEWS_LIMITS.sourceMax}
                                value={form.sourceName}
                                onChange={setField('sourceName')}
                                disabled={saving}
                                placeholder="e.g. Economic Times"
                                className={`input ${errors.sourceName ? 'input-error' : ''}`}
                            />
                            {errors.sourceName && <p className="error-msg">{errors.sourceName}</p>}
                        </div>

                        <div>
                            <label htmlFor="news-date" className="label label-required">Date</label>
                            <input
                                id="news-date"
                                type="date"
                                value={form.newsDate}
                                onChange={setField('newsDate')}
                                disabled={saving}
                                className={`input ${errors.newsDate ? 'input-error' : ''}`}
                            />
                            {errors.newsDate && <p className="error-msg">{errors.newsDate}</p>}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="news-url" className="label">Link to the article <span className="font-normal text-gray-400">(optional)</span></label>
                        <input
                            id="news-url"
                            type="url"
                            value={form.sourceUrl}
                            onChange={setField('sourceUrl')}
                            disabled={saving}
                            placeholder="https://…"
                            className={`input ${errors.sourceUrl ? 'input-error' : ''}`}
                        />
                        {errors.sourceUrl ? <p className="error-msg">{errors.sourceUrl}</p> : <p className="helper-msg">When filled, the headline opens this link in a new tab.</p>}
                    </div>

                    <div>
                        <p className="label">News tags</p>
                        <div className="flex flex-wrap gap-2">
                            {NEWS_TAGS.map(tag => (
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
                        {errors.newsTags && <p className="error-msg">{errors.newsTags}</p>}
                    </div>

                    <div>
                        <p className="label">Market trend tags</p>
                        <div className="flex flex-wrap gap-2">
                            {MARKET_TREND_TAGS.map(tag => (
                                <ChipToggle
                                    key={tag}
                                    disabled={saving}
                                    active={form.marketTrendTags.includes(tag)}
                                    onClick={() => toggleTag('marketTrendTags', tag)}
                                >
                                    <span aria-hidden="true" className="mr-1 text-[9px]">{trendMark(tag)}</span>{tag}
                                </ChipToggle>
                            ))}
                        </div>
                        {errors.marketTrendTags && <p className="error-msg">{errors.marketTrendTags}</p>}
                    </div>

                    <div className="flex gap-3">
                        <button
                            type="submit"
                            disabled={saving}
                            className="btn bg-indigo-600 text-white hover:bg-indigo-700 btn-lg flex-1 sm:flex-none"
                        >
                            {saving ? <><span className="spinner" />Saving…</> : editingId ? 'Save changes' : 'Publish news'}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                onClick={resetForm}
                                disabled={saving}
                                className="btn btn-secondary btn-lg"
                            >
                                Cancel edit
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {/* Published news */}
            <div className="card">
                <div className="card-header flex items-center justify-between">
                    <h2 className="section-title text-base">Published news</h2>
                    <span className="text-xs text-gray-500">{total} item{total === 1 ? '' : 's'}</span>
                </div>

                {listError && <div className="alert-error m-4"><span> </span><span>{listError}</span></div>}

                {loading && items.length === 0 ? (
                    <div className="flex justify-center py-12">
                        <span className="spinner w-8 h-8 text-indigo-600" />
                    </div>
                ) : items.length === 0 && !listError ? (
                    <p className="text-center text-sm text-gray-500 py-10">No news yet. Add the first item above.</p>
                ) : (
                    <ul className={`divide-y divide-gray-100 transition-opacity ${loading ? 'opacity-60' : ''}`}>
                        {items.map(row => (
                            <li
                                key={row.id}
                                className={`px-5 py-4 flex flex-col sm:flex-row sm:items-start gap-3 ${editingId === row.id ? 'bg-yellow-50/60' : ''}`}
                            >
                                <div className="flex-1 min-w-0 space-y-1.5">
                                    <p className="font-semibold text-gray-900 leading-snug">{row.headline}</p>
                                    <p className="text-xs text-gray-500">
                                        <span className="font-medium text-gray-700">{row.source_name}</span>
                                        <span className="mx-1.5 text-gray-300">•</span>{formatDate(row.news_date)}
                                        {row.source_url && <span className="ml-1.5 text-indigo-600">• has link</span>}
                                    </p>
                                    <NewsTags item={row} />
                                </div>

                                <div className="flex gap-2 flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => startEdit(row)}
                                        disabled={saving || deletingId === row.id}
                                        className="btn btn-secondary btn-sm"
                                    >
                                        Edit
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => handleDelete(row)}
                                        disabled={saving || deletingId === row.id}
                                        className="btn btn-secondary btn-sm text-red-600 hover:text-red-700"
                                    >
                                        {deletingId === row.id ? <span className="spinner w-4 h-4" /> : 'Delete'}
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}

                {total > PAGE_SIZE && (
                    <div className="card-footer flex items-center justify-between">
                        <p className="text-xs text-gray-500">Page {page} of {totalPages}</p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={page <= 1 || loading}
                                onClick={() => setPage(p => p - 1)}
                            >
                                ← Previous
                            </button>
                            <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                disabled={page >= totalPages || loading}
                                onClick={() => setPage(p => p + 1)}
                            >
                                Next →
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}
