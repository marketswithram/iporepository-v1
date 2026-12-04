import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
import { createIpoWithDetails } from '../../../services/ipoService'
import { formatCurrency } from '../../../utils/formatters'
import { safeParseIpoJson } from '../../../utils/ipoJsonParser'
import { validateIpoJson } from '../../../utils/ipoJsonValidator'
import {
  findMissingFields,
  findBlockingIssues,
  getUnresolved,
  applyFieldValue,
} from '../../../utils/ipoMissingFields'
import IpoPreview from '../../../components/ipo/IpoPreview'
import MissingFieldsPanel from '../../../components/ipo/MissingFieldsPanel'
import IpoPromptHelper from '../../../components/ipo/IpoPromptHelper'
import {
  ADMIN_CARD,
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
} from '../../../utils/adminUi'

const LABEL = 'block text-xs font-semibold text-slate-700 mb-1.5'
const ERR_INPUT = '!border-red-400 focus:!ring-red-500 focus:!border-red-500'
const ERR_MSG = 'text-xs text-red-600 mt-1.5'
const HELP_MSG = 'text-[11px] text-slate-500 mt-1.5'
const SPINNER =
  'inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin'

export default function CreateIpo() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  // Mode: 'manual' | 'import'
  const [mode, setMode] = useState('manual')

  const [form, setForm] = useState({
    ipoName: '',
    ipoPrice: '',
    startDate: '',
    endDate: '',
    listingDate: '',
    status: 'OPEN',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState('')

  // JSON Import State
  const [jsonInput, setJsonInput] = useState('')
  const [parseError, setParseError] = useState('')
  const [parseWarnings, setParseWarnings] = useState([])
  const [isValidating, setIsValidating] = useState(false)
  const [previewData, setPreviewData] = useState(null)
  const [pasteSuccess, setPasteSuccess] = useState('')

  // Missing-fields review: the fields the JSON did not contain (found when Preview is clicked), and the ones the admin ignored
  const [reviewItems, setReviewItems] = useState([])
  const [ignored, setIgnored] = useState(() => new Set())

  const today = new Date().toISOString().split('T')[0]

  // Validate Manual Form
  const validateManual = () => {
    const e = {}
    if (!form.ipoName.trim()) e.ipoName = 'IPO name is required'
    if (!form.ipoPrice) e.ipoPrice = 'IPO price is required'
    else if (isNaN(Number(form.ipoPrice)) || Number(form.ipoPrice) <= 0)
      e.ipoPrice = 'Price must be a positive number'
    if (!form.startDate) e.startDate = 'Start date is required'
    if (!form.endDate) e.endDate = 'End date is required'
    else if (form.startDate && form.endDate < form.startDate)
      e.endDate = 'End date must be on or after start date'
    if (form.listingDate && form.endDate && form.listingDate < form.endDate)
      e.listingDate = 'Listing date must be on or after the end date'
    return e
  }

  // Submit Manual Form
  const handleManualSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    const errs = validateManual()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setLoading(true)
    try {
      const ipo = await createIpoWithDetails({
        ipoName: form.ipoName.trim(),
        ipoPrice: Number(form.ipoPrice),
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
        createdBy: profile.id,
        // the listing date is what puts the IPO on the calendar a second time (on its listing day)
        details: form.listingDate
          ? { listing_date: form.listingDate, source: 'Manual entry' }
          : null,
      })
      navigate(`/admin/ipos/${ipo.id}`)
    } catch (err) {
      setApiError(err?.message ?? 'Failed to create IPO.')
    } finally {
      setLoading(false)
    }
  }

  // Handle JSON Paste Action
  const handlePasteClipboard = async () => {
    setParseError('')
    setPasteSuccess('')
    try {
      if (navigator?.clipboard?.readText) {
        const text = await navigator.clipboard.readText()
        if (text) {
          setJsonInput(text)
          setPasteSuccess('Pasted from clipboard!')
          setTimeout(() => setPasteSuccess(''), 3000)
          return
        }
      }
    } catch {
      // Permission denied or not supported; gracefully notify user
    }
    setPasteSuccess(
      'Please use Ctrl+V or Cmd+V to paste directly into the box.',
    )
    setTimeout(() => setPasteSuccess(''), 4000)
  }

  // Handle JSON Clear Action
  const handleClearJson = () => {
    if (jsonInput.trim() && !window.confirm('Clear all entered JSON text?'))
      return
    setJsonInput('')
    setParseError('')
    setParseWarnings([])
    setPreviewData(null)
    setReviewItems([])
    setIgnored(new Set())
  }

  // Back to the JSON box (the text stays there so it can be corrected or replaced)
  const handleBackToEditor = () => {
    setPreviewData(null)
    setReviewItems([])
    setIgnored(new Set())
  }

  // Parse & Preview JSON (Does NOT write to Supabase)
  const handlePreviewJson = () => {
    setParseError('')
    setParseWarnings([])
    setApiError('')

    if (!jsonInput.trim()) {
      setParseError('Please paste an IPO JSON payload first.')
      return
    }

    setIsValidating(true)
    try {
      const parseRes = safeParseIpoJson(jsonInput)
      if (!parseRes.success) {
        setParseError(parseRes.error)
        setIsValidating(false)
        return
      }

      const valRes = validateIpoJson(parseRes.data)
      setParseWarnings([...(parseRes.notes || []), ...(valRes.warnings || [])])

      // Only an unusable input stops here. A missing name / date / price is shown in the review below
      // so that it can be filled in, instead of sending the admin back to the JSON.
      if (valRes.fatal) {
        setParseError(valRes.errors.join(' | '))
        setIsValidating(false)
        return
      }

      // Store normalized canonical representation in React state, and list what the JSON did not contain
      setReviewItems(findMissingFields(valRes.canonicalData))
      setIgnored(new Set())
      setPreviewData(valRes.canonicalData)
    } catch (err) {
      setParseError(
        err?.message ||
          'An unexpected error occurred while analyzing the JSON.',
      )
    } finally {
      setIsValidating(false)
    }
  }

  // What still stops the IPO from being created: a date conflict, or missing fields that are neither filled in nor ignored
  const blockingIssues = previewData ? findBlockingIssues(previewData) : []
  const unresolved = previewData
    ? getUnresolved(reviewItems, previewData, ignored)
    : []
  const createBlockedReason =
    blockingIssues[0] ??
    (unresolved.length > 0
      ? `${unresolved.length} missing field${unresolved.length === 1 ? '' : 's'} still need${unresolved.length === 1 ? 's' : ''} to be filled in or ignored (see the list above).`
      : '')

  // Final confirmation to save the imported IPO to Supabase
  const handleConfirmImportCreate = async () => {
    if (!previewData || createBlockedReason) return
    setApiError('')
    setLoading(true)

    try {
      const created = await createIpoWithDetails({
        ipoName: previewData.ipo_name,
        ipoPrice: Number(previewData.ipo_price),
        startDate: previewData.start_date,
        endDate: previewData.end_date,
        status: 'OPEN',
        createdBy: profile.id,
        details: previewData.details,
      })

      if (created?.id) {
        navigate(`/admin/ipos/${created.id}`)
      } else {
        navigate('/admin/ipos')
      }
    } catch (err) {
      console.error('Failed to create IPO from JSON:', err)
      setApiError(err?.message || 'Failed to save IPO to database.')
    } finally {
      setLoading(false)
    }
  }

  const setManualField = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }))
    setErrors((p) => ({ ...p, [field]: '' }))
    setApiError('')
  }

  return (
    <div className="max-w-4xl mx-auto animate-fade-in space-y-6">
      {/* Header */}
      <div>
        <Link
          to="/admin/ipos"
          className="group inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 hover:text-emerald-700 transition mb-3"
        >
          <span
            className="group-hover:-translate-x-0.5 transition-transform duration-150"
            aria-hidden="true"
          >
            ←
          </span>
          <span>Back to IPOs</span>
        </Link>
        <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900 tracking-tight">
          Create New IPO
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Choose between manual 4-field entry or importing the complete IPO
          details from JSON (made with ChatGPT, using the ready-made prompt).
        </p>
      </div>

      {apiError && (
        <div className="flex items-start gap-3 p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
          <span> </span>
          <span>{apiError}</span>
        </div>
      )}

      {/* Mode Selection Tabs (Only show if not in preview mode) */}
      {!previewData && (
        <div className="flex items-center gap-8 border-b border-slate-200 text-sm">
          <button
            type="button"
            onClick={() => {
              setMode('manual')
              setApiError('')
            }}
            className={`pb-2.5 -mb-px tracking-tight transition-all border-b-2 ${
              mode === 'manual'
                ? 'font-semibold text-emerald-600 border-emerald-600'
                : 'font-medium text-slate-500 hover:text-slate-800 border-transparent'
            }`}
          >
            Manual Entry
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('import')
              setApiError('')
            }}
            className={`pb-2.5 -mb-px tracking-tight transition-all border-b-2 flex items-center gap-2 ${
              mode === 'import'
                ? 'font-semibold text-emerald-600 border-emerald-600'
                : 'font-medium text-slate-500 hover:text-slate-800 border-transparent'
            }`}
          >
            <span>Import IPO JSON</span>
            <span className="text-[10px] font-semibold bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-full uppercase tracking-wider">
              New
            </span>
          </button>
        </div>
      )}

      {/* 1. MANUAL ENTRY TAB */}
      {mode === 'manual' && !previewData && (
        <section>
          <div className={`${ADMIN_CARD} p-6 sm:p-7`}>
            <form
              onSubmit={handleManualSubmit}
              noValidate
              className="space-y-5"
            >
              <div>
                <label htmlFor="ipo-name" className={LABEL}>
                  IPO Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="ipo-name"
                  type="text"
                  value={form.ipoName}
                  onChange={setManualField('ipoName')}
                  className={`${ADMIN_INPUT} ${errors.ipoName ? ERR_INPUT : ''}`}
                  placeholder="e.g. BTA, ABC Corp"
                  disabled={loading}
                />
                {errors.ipoName && <p className={ERR_MSG}>{errors.ipoName}</p>}
              </div>

              <div>
                <label htmlFor="ipo-price" className={LABEL}>
                  IPO Price (₹) <span className="text-red-500">*</span>
                </label>
                <input
                  id="ipo-price"
                  type="number"
                  min="1"
                  step="0.01"
                  value={form.ipoPrice}
                  onChange={setManualField('ipoPrice')}
                  className={`${ADMIN_INPUT} ${errors.ipoPrice ? ERR_INPUT : ''}`}
                  placeholder="e.g. 14919"
                  disabled={loading}
                />
                {errors.ipoPrice ? (
                  <p className={ERR_MSG}>{errors.ipoPrice}</p>
                ) : (
                  form.ipoPrice &&
                  Number(form.ipoPrice) > 0 && (
                    <p className={HELP_MSG}>
                      = {formatCurrency(Number(form.ipoPrice))}
                    </p>
                  )
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ipo-start" className={LABEL}>
                    Start Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ipo-start"
                    type="date"
                    min={today}
                    value={form.startDate}
                    onChange={setManualField('startDate')}
                    className={`${ADMIN_INPUT} ${errors.startDate ? ERR_INPUT : ''}`}
                    disabled={loading}
                  />
                  {errors.startDate && (
                    <p className={ERR_MSG}>{errors.startDate}</p>
                  )}
                </div>
                <div>
                  <label htmlFor="ipo-end" className={LABEL}>
                    End Date <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="ipo-end"
                    type="date"
                    min={form.startDate || today}
                    value={form.endDate}
                    onChange={setManualField('endDate')}
                    className={`${ADMIN_INPUT} ${errors.endDate ? ERR_INPUT : ''}`}
                    disabled={loading}
                  />
                  {errors.endDate && (
                    <p className={ERR_MSG}>{errors.endDate}</p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="ipo-listing" className={LABEL}>
                  Listing Date{' '}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="ipo-listing"
                  type="date"
                  min={form.endDate || form.startDate || today}
                  value={form.listingDate}
                  onChange={setManualField('listingDate')}
                  className={`${ADMIN_INPUT} ${errors.listingDate ? ERR_INPUT : ''}`}
                  disabled={loading}
                />
                {errors.listingDate ? (
                  <p className={ERR_MSG}>{errors.listingDate}</p>
                ) : (
                  <p className={HELP_MSG}>
                    Shown on the IPO Calendar on this day, in a different colour
                    from the bidding days.
                  </p>
                )}
              </div>

              <div className="pt-1">
                <label className={`${LABEL} !mb-2`}>Initial Status</label>
                <div
                  className="grid grid-cols-2 gap-3"
                  data-purpose="status-selector"
                >
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, status: 'OPEN' }))}
                    className={`px-4 py-2.5 text-sm rounded-lg border-2 flex items-center justify-center gap-1.5 transition-all ${
                      form.status === 'OPEN'
                        ? 'border-emerald-600 bg-emerald-50/60 text-emerald-700 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    Publish Now (OPEN)
                  </button>
                  <button
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, status: 'DRAFT' }))}
                    className={`px-4 py-2.5 text-sm rounded-lg border-2 flex items-center justify-center gap-1.5 transition-all ${
                      form.status === 'DRAFT'
                        ? 'border-emerald-600 bg-emerald-50/60 text-emerald-700 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium'
                    }`}
                  >
                    Save as Draft
                  </button>
                </div>
                <p className={HELP_MSG}>
                  {form.status === 'OPEN'
                    ? 'IPO will be immediately visible to users.'
                    : 'IPO will be hidden from users until published.'}
                </p>
              </div>

              <div className="pt-4 flex items-center gap-3">
                <button
                  id="create-ipo-submit"
                  type="submit"
                  disabled={loading}
                  className={`${ADMIN_BTN_PRIMARY} flex-1`}
                >
                  {loading ? (
                    <>
                      <span className={SPINNER} />
                      Creating…
                    </>
                  ) : (
                    'Create IPO'
                  )}
                </button>
                <Link to="/admin/ipos" className={ADMIN_BTN_SECONDARY}>
                  Cancel
                </Link>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* 2. IMPORT JSON TAB (INPUT STAGE) */}
      {mode === 'import' && !previewData && (
        <section className={`${ADMIN_CARD} p-6 sm:p-7 space-y-6`}>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Import IPO JSON
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Get the JSON from ChatGPT with the ready-made prompt (Step 1),
                then paste it (Step 2).
              </p>
            </div>
            <div className="flex gap-2 items-center">
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
              >
                Paste JSON
              </button>
              <button
                type="button"
                onClick={handleClearJson}
                disabled={!jsonInput}
                className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear
              </button>
            </div>
          </div>

          <div className="space-y-5">
            <IpoPromptHelper />

            {pasteSuccess && (
              <div className="flex items-start gap-3 px-4 py-2 rounded-xl text-xs bg-emerald-50/60 text-emerald-900 border border-emerald-200/80">
                <span> </span>
                <span>{pasteSuccess}</span>
              </div>
            )}

            {parseError && (
              <div className="flex items-start gap-3 p-4 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
                <span> </span>
                <span className="text-xs font-mono">{parseError}</span>
              </div>
            )}

            <div className="space-y-2">
              <label
                htmlFor="json-textarea"
                className="flex flex-wrap justify-between items-center gap-1 text-xs font-semibold text-slate-800"
              >
                <span>
                  Step 2 — Paste the JSON here{' '}
                  <span className="font-normal text-slate-500">
                    (the whole ChatGPT answer is fine, including the ``` marks)
                  </span>
                </span>
                <span className="text-[11px] text-slate-400 font-mono font-normal">
                  {jsonInput.length
                    ? `${jsonInput.length} characters`
                    : 'Double-quotes required'}
                </span>
              </label>
              <textarea
                id="json-textarea"
                rows={16}
                value={jsonInput}
                onChange={(e) => {
                  setJsonInput(e.target.value)
                  setParseError('')
                }}
                placeholder='{
  "ipo_details": {
    "ipo_name": "Sample IPO",
    "price_band": { "minimum": 140, "maximum": 150 },
    "lot_size": 100
  },
  "ipo_dates": {
    "open_date": "2026-10-20",
    "close_date": "2026-10-24"
  }
}'
                className="w-full font-mono text-xs p-4 bg-[#0d1321] text-emerald-400 leading-relaxed rounded-xl border border-slate-800 shadow-inner resize-y focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder-slate-500"
                spellCheck="false"
              />
            </div>

            <div className="flex items-start gap-3 p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/80">
              <svg
                className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                />
              </svg>
              <p className="text-xs text-emerald-900 leading-relaxed">
                Clicking <strong>Preview IPO</strong> will parse and validate
                the JSON in your browser without saving anything to the
                database. You will see the page exactly as it will look, plus a
                list of every field the JSON did not contain, which you can fill
                in, ignore, or fix by pasting a better JSON.
              </p>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePreviewJson}
                disabled={isValidating || !jsonInput.trim()}
                className={`${ADMIN_BTN_PRIMARY} flex-1`}
              >
                {isValidating ? (
                  <>
                    <span className={SPINNER} />
                    Validating…
                  </>
                ) : (
                  <>
                    <svg
                      className="w-4 h-4"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                      <path
                        d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth="2"
                      />
                    </svg>
                    Preview IPO
                  </>
                )}
              </button>
              <Link to="/admin/ipos" className={ADMIN_BTN_SECONDARY}>
                Cancel
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* 3. IMPORT JSON PREVIEW STAGE */}
      {previewData && (
        <div className="space-y-4">
          {parseWarnings.length > 0 && (
            <div className="p-4 rounded-xl text-xs space-y-1 bg-amber-50 text-amber-800 border border-amber-200">
              <p className="font-semibold">Import Warnings & Notes:</p>
              <ul className="list-disc list-inside space-y-0.5">
                {parseWarnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <MissingFieldsPanel
            items={reviewItems}
            canonical={previewData}
            ignored={ignored}
            blockingIssues={blockingIssues}
            disabled={loading}
            onFill={(id, value) =>
              setPreviewData((prev) => applyFieldValue(prev, id, value))
            }
            onToggleIgnore={(id, on) =>
              setIgnored((prev) => {
                const next = new Set(prev)
                if (on) next.add(id)
                else next.delete(id)
                return next
              })
            }
            onIgnoreAllOptional={() =>
              setIgnored(
                new Set(
                  reviewItems.filter((i) => !i.required).map((i) => i.id),
                ),
              )
            }
            onBack={handleBackToEditor}
          />

          <IpoPreview
            canonicalData={previewData}
            onUpdateCanonical={setPreviewData}
            onConfirmCreate={handleConfirmImportCreate}
            onBackToEditor={handleBackToEditor}
            creating={loading}
            apiError={apiError}
            createBlockedReason={createBlockedReason}
          />
        </div>
      )}
    </div>
  )
}
