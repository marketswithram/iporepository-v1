import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useAuth } from '../../../context/AuthContext'
<<<<<<< HEAD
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
=======
import { createIpo, createIpoWithDetails } from '../../../services/ipoService'
import { formatCurrency } from '../../../utils/formatters'
import { safeParseIpoJson } from '../../../utils/ipoJsonParser'
import { validateIpoJson } from '../../../utils/ipoJsonValidator'
import IpoPreview from '../../../components/ipo/IpoPreview'
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4

export default function CreateIpo() {
  const { profile } = useAuth()
  const navigate = useNavigate()

  // Mode: 'manual' | 'import'
  const [mode, setMode] = useState('manual')

<<<<<<< HEAD
  const [form, setForm] = useState({
    ipoName: '',
    ipoPrice: '',
    startDate: '',
    endDate: '',
    listingDate: '',
    status: 'OPEN',
  })
=======
  const [form, setForm] = useState({ ipoName: '', ipoPrice: '', startDate: '', endDate: '', status: 'OPEN' })
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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

<<<<<<< HEAD
  // Missing-fields review: the fields the JSON did not contain (found when Preview is clicked), and the ones the admin ignored
  const [reviewItems, setReviewItems] = useState([])
  const [ignored, setIgnored] = useState(() => new Set())

=======
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
  const today = new Date().toISOString().split('T')[0]

  // Validate Manual Form
  const validateManual = () => {
    const e = {}
<<<<<<< HEAD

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

=======
    if (!form.ipoName.trim()) e.ipoName = 'IPO name is required'
    if (!form.ipoPrice) e.ipoPrice = 'IPO price is required'
    else if (isNaN(Number(form.ipoPrice)) || Number(form.ipoPrice) <= 0) e.ipoPrice = 'Price must be a positive number'
    if (!form.startDate) e.startDate = 'Start date is required'
    if (!form.endDate) e.endDate = 'End date is required'
    else if (form.startDate && form.endDate < form.startDate) e.endDate = 'End date must be on or after start date'
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    return e
  }

  // Submit Manual Form
  const handleManualSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
<<<<<<< HEAD

    const errs = validateManual()

    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }

    setLoading(true)

    try {
      const ipo = await createIpoWithDetails({
=======
    const errs = validateManual()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const ipo = await createIpo({
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        ipoName: form.ipoName.trim(),
        ipoPrice: Number(form.ipoPrice),
        startDate: form.startDate,
        endDate: form.endDate,
        status: form.status,
        createdBy: profile.id,
<<<<<<< HEAD
        // the listing date is what puts the IPO on the calendar a second time (on its listing day)
        details: form.listingDate
          ? { listing_date: form.listingDate, source: 'Manual entry' }
          : null,
      })

=======
      })
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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
<<<<<<< HEAD

    try {
      if (navigator?.clipboard?.readText) {
        const text = await navigator.clipboard.readText()

=======
    try {
      if (navigator?.clipboard?.readText) {
        const text = await navigator.clipboard.readText()
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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
<<<<<<< HEAD

    setPasteSuccess(
      'Please use Ctrl+V or Cmd+V to paste directly into the box.',
    )
=======
    setPasteSuccess('Please use Ctrl+V or Cmd+V to paste directly into the box.')
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    setTimeout(() => setPasteSuccess(''), 4000)
  }

  // Handle JSON Clear Action
  const handleClearJson = () => {
<<<<<<< HEAD
    if (jsonInput.trim() && !window.confirm('Clear all entered JSON text?'))
      return

=======
    if (jsonInput.trim() && !window.confirm('Clear all entered JSON text?')) return
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    setJsonInput('')
    setParseError('')
    setParseWarnings([])
    setPreviewData(null)
<<<<<<< HEAD
    setReviewItems([])
    setIgnored(new Set())
  }

  // Back to the JSON box (the text stays there so it can be corrected or replaced)
  const handleBackToEditor = () => {
    setPreviewData(null)
    setReviewItems([])
    setIgnored(new Set())
=======
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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
<<<<<<< HEAD

    try {
      const parseRes = safeParseIpoJson(jsonInput)

=======
    try {
      const parseRes = safeParseIpoJson(jsonInput)
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
      if (!parseRes.success) {
        setParseError(parseRes.error)
        setIsValidating(false)
        return
      }

      const valRes = validateIpoJson(parseRes.data)
<<<<<<< HEAD
      setParseWarnings([...(parseRes.notes || []), ...(valRes.warnings || [])])

      // Only an unusable input stops here. A missing name / date / price is shown in the review below
      // so that it can be filled in, instead of sending the admin back to the JSON.
      if (valRes.fatal) {
=======
      setParseWarnings(valRes.warnings || [])

      if (!valRes.isValid) {
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        setParseError(valRes.errors.join(' | '))
        setIsValidating(false)
        return
      }

<<<<<<< HEAD
      // Store normalized canonical representation in React state, and list what the JSON did not contain
      setReviewItems(findMissingFields(valRes.canonicalData))
      setIgnored(new Set())
      setPreviewData(valRes.canonicalData)
    } catch (err) {
      setParseError(
        err?.message ||
          'An unexpected error occurred while analyzing the JSON.',
      )
=======
      // Store normalized canonical representation in React state
      setPreviewData(valRes.canonicalData)
    } catch (err) {
      setParseError(err?.message || 'An unexpected error occurred while analyzing the JSON.')
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    } finally {
      setIsValidating(false)
    }
  }

<<<<<<< HEAD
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

=======
  // Final confirmation to save the imported IPO to Supabase
  const handleConfirmImportCreate = async () => {
    if (!previewData) return
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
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
<<<<<<< HEAD
    setForm((p) => ({ ...p, [field]: e.target.value }))
    setErrors((p) => ({ ...p, [field]: '' }))
=======
    setForm(p => ({ ...p, [field]: e.target.value }))
    setErrors(p => ({ ...p, [field]: '' }))
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    setApiError('')
  }

  return (
    <div className="max-w-5xl mx-auto animate-fade-in space-y-6">
      {/* Header */}
      <div>
<<<<<<< HEAD
        <Link
          to="/admin/ipos"
          className="text-sm text-indigo-600 hover:underline"
        >
          ← Back to IPOs
        </Link>
        <h1 className="page-title mt-2">Create New IPO</h1>
        <p className="text-gray-500 text-sm mt-1">
          Choose between manual 4-field entry or importing the complete IPO
          details from JSON (made with ChatGPT, using the ready-made prompt).
=======
        <Link to="/admin/ipos" className="text-sm text-indigo-600 hover:underline">← Back to IPOs</Link>
        <h1 className="page-title mt-2">Create New IPO</h1>
        <p className="text-gray-500 text-sm mt-1">
          Choose between manual 4-field entry or importing a complete JSON prospectus from IPO Gyani.
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        </p>
      </div>

      {apiError && (
        <div className="alert-error">
<<<<<<< HEAD
          <span> </span>
=======
          <span>⚠</span>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
          <span>{apiError}</span>
        </div>
      )}

      {/* Mode Selection Tabs (Only show if not in preview mode) */}
      {!previewData && (
        <div className="flex border-b border-gray-200 gap-4">
          <button
            type="button"
<<<<<<< HEAD
            onClick={() => {
              setMode('manual')
              setApiError('')
            }}
            className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${mode === 'manual' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            Manual Entry
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('import')
              setApiError('')
            }}
            className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${mode === 'import' ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-gray-500 hover:text-gray-700'}`}
          >
            <span> Import IPO JSON</span>
            <span className="badge badge-purple text-[10px] px-1.5 py-0.2">
              New
            </span>
=======
            onClick={() => { setMode('manual'); setApiError('') }}
            className={`pb-3 font-semibold text-sm transition-colors border-b-2 ${
              mode === 'manual'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            ✍ Manual Entry
          </button>
          <button
            type="button"
            onClick={() => { setMode('import'); setApiError('') }}
            className={`pb-3 font-semibold text-sm transition-colors border-b-2 flex items-center gap-1.5 ${
              mode === 'import'
                ? 'border-indigo-600 text-indigo-700'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            <span>📄 Import IPO JSON</span>
            <span className="badge badge-purple text-[10px] px-1.5 py-0.2">New</span>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
          </button>
        </div>
      )}

      {/* 1. MANUAL ENTRY TAB */}
      {mode === 'manual' && !previewData && (
        <div className="max-w-xl mx-auto">
          <div className="card">
            <div className="card-body">
<<<<<<< HEAD
              <form
                onSubmit={handleManualSubmit}
                noValidate
                className="space-y-5"
              >
                <div>
                  <label htmlFor="ipo-name" className="label label-required">
                    IPO Name
                  </label>
=======
              <form onSubmit={handleManualSubmit} noValidate className="space-y-5">
                <div>
                  <label htmlFor="ipo-name" className="label label-required">IPO Name</label>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                  <input
                    id="ipo-name"
                    type="text"
                    value={form.ipoName}
                    onChange={setManualField('ipoName')}
                    className={`input ${errors.ipoName ? 'input-error' : ''}`}
                    placeholder="e.g. BTA, ABC Corp"
                    disabled={loading}
                  />
<<<<<<< HEAD
                  {errors.ipoName && (
                    <p className="error-msg">{errors.ipoName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="ipo-price" className="label label-required">
                    IPO Price (₹)
                  </label>
=======
                  {errors.ipoName && <p className="error-msg">{errors.ipoName}</p>}
                </div>

                <div>
                  <label htmlFor="ipo-price" className="label label-required">IPO Price (₹)</label>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                  <input
                    id="ipo-price"
                    type="number"
                    min="1"
                    step="0.01"
                    value={form.ipoPrice}
                    onChange={setManualField('ipoPrice')}
                    className={`input ${errors.ipoPrice ? 'input-error' : ''}`}
                    placeholder="e.g. 14919"
                    disabled={loading}
                  />
                  {errors.ipoPrice ? (
                    <p className="error-msg">{errors.ipoPrice}</p>
                  ) : (
<<<<<<< HEAD
                    form.ipoPrice &&
                    Number(form.ipoPrice) > 0 && (
                      <p className="helper-msg">
                        = {formatCurrency(Number(form.ipoPrice))}
                      </p>
=======
                    form.ipoPrice && Number(form.ipoPrice) > 0 && (
                      <p className="helper-msg">= {formatCurrency(Number(form.ipoPrice))}</p>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                    )
                  )}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
<<<<<<< HEAD
                    <label htmlFor="ipo-start" className="label label-required">
                      Start Date
                    </label>
=======
                    <label htmlFor="ipo-start" className="label label-required">Start Date</label>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                    <input
                      id="ipo-start"
                      type="date"
                      min={today}
                      value={form.startDate}
                      onChange={setManualField('startDate')}
                      className={`input ${errors.startDate ? 'input-error' : ''}`}
                      disabled={loading}
                    />
<<<<<<< HEAD
                    {errors.startDate && (
                      <p className="error-msg">{errors.startDate}</p>
                    )}
                  </div>

                  <div>
                    <label htmlFor="ipo-end" className="label label-required">
                      End Date
                    </label>
=======
                    {errors.startDate && <p className="error-msg">{errors.startDate}</p>}
                  </div>
                  <div>
                    <label htmlFor="ipo-end" className="label label-required">End Date</label>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                    <input
                      id="ipo-end"
                      type="date"
                      min={form.startDate || today}
                      value={form.endDate}
                      onChange={setManualField('endDate')}
                      className={`input ${errors.endDate ? 'input-error' : ''}`}
                      disabled={loading}
                    />
<<<<<<< HEAD
                    {errors.endDate && (
                      <p className="error-msg">{errors.endDate}</p>
                    )}
=======
                    {errors.endDate && <p className="error-msg">{errors.endDate}</p>}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                  </div>
                </div>

                <div>
<<<<<<< HEAD
                  <label htmlFor="ipo-listing" className="label">
                    Listing Date{' '}
                    <span className="font-normal text-gray-400">
                      (optional)
                    </span>
                  </label>
                  <input
                    id="ipo-listing"
                    type="date"
                    min={form.endDate || form.startDate || today}
                    value={form.listingDate}
                    onChange={setManualField('listingDate')}
                    className={`input ${errors.listingDate ? 'input-error' : ''}`}
                    disabled={loading}
                  />
                  {errors.listingDate ? (
                    <p className="error-msg">{errors.listingDate}</p>
                  ) : (
                    <p className="helper-msg">
                      Shown on the IPO Calendar on this day, in a different
                      colour from the bidding days.
                    </p>
                  )}
                </div>

                <div>
=======
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                  <label className="label">Initial Status</label>
                  <div className="flex gap-2 mt-1">
                    <button
                      type="button"
<<<<<<< HEAD
                      onClick={() => setForm((f) => ({ ...f, status: 'OPEN' }))}
                      className={`flex-1 py-2 px-3 rounded-lg border-2 text-sm font-semibold transition-all ${form.status === 'OPEN' ? 'border-green-500 bg-green-50 text-green-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}
                    >
                      Publish Now (OPEN)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((f) => ({ ...f, status: 'DRAFT' }))
                      }
                      className={`flex-1 py-2 px-3 rounded-lg border-2 text-sm font-semibold transition-all ${form.status === 'DRAFT' ? 'border-yellow-400 bg-yellow-50 text-yellow-700' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}
                    >
                      Save as Draft
                    </button>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {form.status === 'OPEN'
                      ? 'IPO will be immediately visible to users.'
                      : 'IPO will be hidden from users until published.'}
=======
                      onClick={() => setForm(f => ({ ...f, status: 'OPEN' }))}
                      className={`flex-1 py-2 px-3 rounded-lg border-2 text-sm font-semibold transition-all ${
                        form.status === 'OPEN'
                          ? 'border-green-500 bg-green-50 text-green-700'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      ✅ Publish Now (OPEN)
                    </button>
                    <button
                      type="button"
                      onClick={() => setForm(f => ({ ...f, status: 'DRAFT' }))}
                      className={`flex-1 py-2 px-3 rounded-lg border-2 text-sm font-semibold transition-all ${
                        form.status === 'DRAFT'
                          ? 'border-yellow-400 bg-yellow-50 text-yellow-700'
                          : 'border-gray-200 text-gray-500 hover:border-gray-300'
                      }`}
                    >
                      📋 Save as Draft
                    </button>
                  </div>
                  <p className="text-xs text-gray-400 mt-1">
                    {form.status === 'OPEN' ? 'IPO will be immediately visible to users.' : 'IPO will be hidden from users until published.'}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    id="create-ipo-submit"
                    type="submit"
                    disabled={loading}
                    className="btn bg-indigo-600 text-white hover:bg-indigo-700 flex-1 btn-lg"
                  >
<<<<<<< HEAD
                    {loading ? (
                      <>
                        <span className="spinner" />
                        Creating…
                      </>
                    ) : (
                      'Create IPO'
                    )}
                  </button>
                  <Link to="/admin/ipos" className="btn btn-secondary btn-lg">
                    Cancel
                  </Link>
=======
                    {loading ? <><span className="spinner" />Creating…</> : 'Create IPO'}
                  </button>
                  <Link to="/admin/ipos" className="btn btn-secondary btn-lg">Cancel</Link>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* 2. IMPORT JSON TAB (INPUT STAGE) */}
      {mode === 'import' && !previewData && (
        <div className="card">
          <div className="card-header flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
<<<<<<< HEAD
              <h3 className="section-title text-base">Import IPO JSON</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Get the JSON from ChatGPT with the ready-made prompt (Step 1),
                then paste it (Step 2).
=======
              <h3 className="section-title text-base">Paste IPO Gyani JSON</h3>
              <p className="text-xs text-gray-500 mt-0.5">
                Paste the full JSON object including <code>ipo_details</code>, <code>ipo_dates</code>, <code>gmp</code>, <code>subscription</code>, etc.
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
              </p>
            </div>
            <div className="flex gap-2 items-center">
              <button
                type="button"
                onClick={handlePasteClipboard}
                className="btn btn-secondary btn-sm"
              >
<<<<<<< HEAD
                Paste JSON
=======
                📋 Paste JSON
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
              </button>
              <button
                type="button"
                onClick={handleClearJson}
                disabled={!jsonInput}
                className="btn btn-secondary btn-sm text-red-600 hover:text-red-700"
              >
<<<<<<< HEAD
                Clear
=======
                🗑 Clear
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
              </button>
            </div>
          </div>

          <div className="card-body space-y-4">
<<<<<<< HEAD
            <IpoPromptHelper />

            {pasteSuccess && (
              <div className="alert-info text-xs py-2">
                <span> </span>
=======
            {pasteSuccess && (
              <div className="alert-info text-xs py-2">
                <span>ℹ</span>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                <span>{pasteSuccess}</span>
              </div>
            )}

            {parseError && (
              <div className="alert-error">
<<<<<<< HEAD
                <span> </span>
=======
                <span>⚠</span>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                <span className="text-xs font-mono">{parseError}</span>
              </div>
            )}

            <div>
<<<<<<< HEAD
              <label
                htmlFor="json-textarea"
                className="label flex justify-between items-center"
              >
                <span>
                  Step 2 — Paste the JSON here{' '}
                  <span className="font-normal text-gray-400">
                    (the whole ChatGPT answer is fine, including the ``` marks)
                  </span>
                </span>
                <span className="text-xs text-gray-400 font-normal">
                  {jsonInput.length
                    ? `${jsonInput.length} characters`
                    : 'Double-quotes required'}
=======
              <label htmlFor="json-textarea" className="label flex justify-between items-center">
                <span>JSON Payload</span>
                <span className="text-xs text-gray-400 font-normal">
                  {jsonInput.length ? `${jsonInput.length} characters` : 'Double-quotes required'}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                </span>
              </label>
              <textarea
                id="json-textarea"
                rows={16}
                value={jsonInput}
<<<<<<< HEAD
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
=======
                onChange={e => { setJsonInput(e.target.value); setParseError('') }}
                placeholder='{\n  "ipo_details": {\n    "ipo_name": "Sample IPO",\n    "maximum_price": 150,\n    "lot_size": 100\n  },\n  "ipo_dates": {\n    "opening_date": "2026-10-20",\n    "closing_date": "2026-10-24"\n  }\n}'
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
                className="w-full font-mono text-xs p-3.5 bg-gray-900 text-gray-100 rounded-xl border border-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 placeholder-gray-500"
                spellCheck="false"
              />
            </div>

            <div className="alert-info text-xs">
<<<<<<< HEAD
              <span> </span>
              <span>
                Clicking <strong>Preview IPO</strong> will parse and validate
                the JSON in your browser without saving anything to the
                database. You will see the page exactly as it will look, plus a
                list of every field the JSON did not contain, which you can fill
                in, ignore, or fix by pasting a better JSON.
=======
              <span>ℹ</span>
              <span>
                Clicking <strong>Preview IPO</strong> will parse and validate the JSON in your browser without saving anything to the database. You will see every detail and can edit it before creating.
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
              </span>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={handlePreviewJson}
                disabled={isValidating || !jsonInput.trim()}
                className="btn bg-indigo-600 text-white hover:bg-indigo-700 flex-1 btn-lg shadow-sm"
              >
<<<<<<< HEAD
                {isValidating ? (
                  <>
                    <span className="spinner" />
                    Validating…
                  </>
                ) : (
                  ' Preview IPO'
                )}
              </button>
              <Link to="/admin/ipos" className="btn btn-secondary btn-lg">
                Cancel
              </Link>
=======
                {isValidating ? <><span className="spinner" />Validating…</> : '🔍 Preview IPO'}
              </button>
              <Link to="/admin/ipos" className="btn btn-secondary btn-lg">Cancel</Link>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
            </div>
          </div>
        </div>
      )}

      {/* 3. IMPORT JSON PREVIEW STAGE */}
      {previewData && (
        <div className="space-y-4">
          {parseWarnings.length > 0 && (
            <div className="alert-warning text-xs space-y-1">
              <p className="font-semibold">Import Warnings & Notes:</p>
              <ul className="list-disc list-inside space-y-0.5">
                {parseWarnings.map((w, idx) => (
                  <li key={idx}>{w}</li>
                ))}
              </ul>
            </div>
          )}

<<<<<<< HEAD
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

=======
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
          <IpoPreview
            canonicalData={previewData}
            onUpdateCanonical={setPreviewData}
            onConfirmCreate={handleConfirmImportCreate}
<<<<<<< HEAD
            onBackToEditor={handleBackToEditor}
            creating={loading}
            apiError={apiError}
            createBlockedReason={createBlockedReason}
=======
            onBackToEditor={() => setPreviewData(null)}
            creating={loading}
            apiError={apiError}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
          />
        </div>
      )}
    </div>
  )
}
