import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAuth } from '../../context/AuthContext'
import { updateIpoWithDetails } from '../../services/ipoService'
import { formatCurrency } from '../../utils/formatters'
import { normalizeIso } from '../../utils/ipoCalendar'
import { normalizeNumber } from '../../utils/ipoNormalizers'
import { safeParseIpoJson } from '../../utils/ipoJsonParser'
import { validateIpoJson } from '../../utils/ipoJsonValidator'
import {
  findMissingFields,
  findBlockingIssues,
  getUnresolved,
  applyFieldValue,
} from '../../utils/ipoMissingFields'
import IpoPreview from './IpoPreview'
import MissingFieldsPanel from './MissingFieldsPanel'
import IpoPromptHelper from './IpoPromptHelper'
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
} from '../../utils/adminUi'
import {
  formatNseIssueUrl,
  parseNseIssueUrl,
} from '../../utils/nseSubscription'

const LABEL = 'block text-xs font-semibold text-slate-700 mb-1.5'
const ERR_INPUT = '!border-red-400 focus:!ring-red-500 focus:!border-red-500'
const ERR_MSG = 'text-xs text-red-600 mt-1.5'
const SPINNER =
  'inline-block w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin'

const textVal = (v) => (v === null || v === undefined ? '' : String(v))
const optText = (v) => {
  const s = String(v ?? '').trim()
  return s === '' ? null : s
}
const optNum = (v) => {
  const s = String(v ?? '').trim()
  if (s === '') return null
  const n = Number(s)
  return Number.isFinite(n) ? n : null
}

function buildInitialForm(ipo) {
  const d = ipo?.details || {}
  const gmp = d.gmp_data || {}
  const sub = d.subscription_data || {}

  return {
    ipoName: ipo?.ipo_name ?? '',
    ipoPrice: textVal(ipo?.ipo_price),
    startDate: normalizeIso(ipo?.start_date) ?? '',
    endDate: normalizeIso(ipo?.end_date) ?? '',
    listingDate: normalizeIso(d.listing_date) ?? '',
    companyName: d.company_name ?? '',
    ipoType: d.ipo_type ?? '',
    marketSegment: d.market_segment ?? '',
    issueSize: d.issue_size ?? '',
    lotSize: textVal(d.lot_size),
    minPrice: textVal(d.min_price),
    maxPrice: textVal(d.max_price),
    cutoffPrice: textVal(d.cutoff_price),
    allotmentDate: normalizeIso(d.allotment_date) ?? '',
    refundDate: normalizeIso(d.refund_date) ?? '',
    dematCreditDate: normalizeIso(d.demat_credit_date) ?? '',
    gmpPremium: textVal(gmp.premium),
    gmpPct: textVal(gmp.premium_percentage),
    gmpEstListing: textVal(gmp.estimated_listing_price),
    gmpProfitPerLot: textVal(gmp.estimated_profit_per_lot),
    gmpUpdatedLabel: gmp.source_update_label ?? '',
    subTotal: textVal(normalizeNumber(sub.total)),
    subRetail: textVal(normalizeNumber(sub.retail)),
    subNii: textVal(normalizeNumber(sub.nii)),
    subQib: textVal(normalizeNumber(sub.qib)),
    subEmployees: textVal(normalizeNumber(sub.employees)),
    subPeriodLabel: sub.period_label ?? '',
    subTrackerStatus: sub.tracker_status ?? '',
    nseUrl: d.nse_symbol ? formatNseIssueUrl(d.nse_symbol, d.nse_series) : '',
    offeredTotal: textVal(d.reservation_quota?.offered_shares?.total),
    offeredQib: textVal(d.reservation_quota?.offered_shares?.qib),
    offeredNii: textVal(d.reservation_quota?.offered_shares?.nii),
    offeredRetail: textVal(d.reservation_quota?.offered_shares?.retail),
  }
}

function PriceChangeWarning({ count, currentPrice, nextPrice }) {
  if (
    !count ||
    nextPrice === '' ||
    nextPrice === null ||
    nextPrice === undefined
  ) {
    return null
  }
  const n = Number(nextPrice)
  if (!Number.isFinite(n) || n === Number(currentPrice)) return null

  return (
    <div className="flex items-start gap-2.5 p-3 rounded-xl text-xs bg-amber-50 text-amber-900 border border-amber-200">
            <span aria-hidden="true"></span>     {' '}
      <span>
                This IPO already has <strong>{count}</strong> application      
          {count === 1 ? '' : 's'}. Changing the IPO price from        {' '}
        <strong>{formatCurrency(currentPrice)}</strong> to        {' '}
        <strong>{formatCurrency(n)}</strong> updates the IPO record and future  
              applications; existing applications keep their recorded
        contribution         amounts.      {' '}
      </span>
         {' '}
    </div>
  )
}

/**
 * Admin-only modal for editing an existing IPO's core fields, live GMP / subscription figures,
 * issue details, or re-importing updated JSON from /admin/ipos/:ipoId.
 */
export default function EditIpoModal({
  ipo,
  participantCount = 0,
  onClose,
  onSaved,
}) {
  const { isAdmin } = useAuth()
  const dialogRef = useRef(null)

  const [mode, setMode] = useState('manual') // 'manual' | 'import'
  const [form, setForm] = useState(() => buildInitialForm(ipo))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState('') // JSON update state

  const [jsonInput, setJsonInput] = useState(() =>
    ipo?.details?.raw_json ? JSON.stringify(ipo.details.raw_json, null, 2) : '',
  )
  const [parseError, setParseError] = useState('')
  const [parseWarnings, setParseWarnings] = useState([])
  const [isValidating, setIsValidating] = useState(false)
  const [previewData, setPreviewData] = useState(null)
  const [pasteSuccess, setPasteSuccess] = useState('')
  const [reviewItems, setReviewItems] = useState([])
  const [ignored, setIgnored] = useState(() => new Set())

  useEffect(() => {
    dialogRef.current?.focus()
    const onKeyDown = (e) => {
      if (e.key === 'Escape' && !saving) onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, saving])

  if (!isAdmin || !ipo) return null

  const setField = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }))
    setErrors((p) => ({ ...p, [field]: '' }))
    setApiError('')
  }

  const validateManual = () => {
    const e = {}
    if (!form.ipoName.trim()) e.ipoName = 'IPO name is required'
    if (form.ipoPrice === '') e.ipoPrice = 'IPO price is required'
    else if (isNaN(Number(form.ipoPrice)) || Number(form.ipoPrice) <= 0)
      e.ipoPrice = 'Price must be a positive number'
    if (!form.startDate) e.startDate = 'Start date is required'
    if (!form.endDate) e.endDate = 'End date is required'
    else if (form.startDate && form.endDate < form.startDate)
      e.endDate = 'End date must be on or after start date'
    if (form.listingDate && form.endDate && form.listingDate < form.endDate)
      e.listingDate = 'Listing date must be on or after the end date'

    for (const [key, label] of [
      ['lotSize', 'Lot size'],
      ['minPrice', 'Min price'],
      ['maxPrice', 'Max price'],
      ['cutoffPrice', 'Cut-off price'],
      ['gmpEstListing', 'Estimated listing price'],
      ['subTotal', 'Total subscription'],
      ['subRetail', 'Retail subscription'],
      ['subNii', 'NII / HNI subscription'],
      ['subQib', 'QIB subscription'],
      ['subEmployees', 'Employees subscription'],
    ]) {
      const val = form[key].trim()
      if (val !== '' && isNaN(Number(val))) {
        e[key] = `${label} must be a valid number`
      }
    }
    if (form.nseUrl.trim() !== '' && !parseNseIssueUrl(form.nseUrl)) {
      e.nseUrl =
        'Enter a valid NSE symbol (e.g. SDE) or full issue-information URL containing ?symbol=...'
    }
    if (
      form.minPrice.trim() !== '' &&
      form.maxPrice.trim() !== '' &&
      Number(form.minPrice) > Number(form.maxPrice)
    ) {
      e.maxPrice = 'Max price must be greater than or equal to min price'
    }
    return e
  }

  const handleManualSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    const errs = validateManual()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }

    const existing = ipo.details || null
    const hasDetailEdits = [
      form.listingDate,
      form.companyName,
      form.ipoType,
      form.marketSegment,
      form.issueSize,
      form.lotSize,
      form.minPrice,
      form.maxPrice,
      form.cutoffPrice,
      form.allotmentDate,
      form.refundDate,
      form.dematCreditDate,
      form.gmpPremium,
      form.gmpPct,
      form.gmpEstListing,
      form.gmpProfitPerLot,
      form.gmpUpdatedLabel,
      form.subTotal,
      form.subRetail,
      form.subNii,
      form.subQib,
      form.subEmployees,
      form.subPeriodLabel,
      form.subTrackerStatus,
      form.nseUrl,
      form.offeredTotal,
      form.offeredQib,
      form.offeredNii,
      form.offeredRetail,
    ].some((v) => String(v ?? '').trim() !== '')

    let mergedDetails = null
    if (existing || hasDetailEdits) {
      const base = existing || {}
      const lotSizeNum = optNum(form.lotSize)
      const parsedNse = parseNseIssueUrl(form.nseUrl)
      mergedDetails = {
        ...base,
        company_name: optText(form.companyName) || form.ipoName.trim(),
        ipo_type: optText(form.ipoType),
        market_segment: optText(form.marketSegment),
        issue_size: optText(form.issueSize),
        lot_size: lotSizeNum !== null ? Math.round(lotSizeNum) : null,
        min_price: optNum(form.minPrice),
        max_price: optNum(form.maxPrice),
        cutoff_price: optNum(form.cutoffPrice),
        allotment_date: optText(form.allotmentDate),
        refund_date: optText(form.refundDate),
        demat_credit_date: optText(form.dematCreditDate),
        listing_date: optText(form.listingDate),
        gmp_data: {
          ...(base.gmp_data || {}),
          premium: optNum(form.gmpPremium),
          premium_percentage: optNum(form.gmpPct),
          estimated_listing_price: optNum(form.gmpEstListing),
          estimated_profit_per_lot: optNum(form.gmpProfitPerLot),
          source_update_label: optText(form.gmpUpdatedLabel),
          lot_size:
            lotSizeNum !== null
              ? Math.round(lotSizeNum)
              : (base.gmp_data?.lot_size ?? null),
        },
        subscription_data: {
          total: optNum(form.subTotal),
          retail: optNum(form.subRetail),
          nii: optNum(form.subNii),
          qib: optNum(form.subQib),
          employees: optNum(form.subEmployees),
          period_label: optText(form.subPeriodLabel),
          tracker_status: optText(form.subTrackerStatus),
        },
        reservation_quota: {
          ...(base.reservation_quota || {}),
          offered_shares: {
            total: optNum(form.offeredTotal),
            qib: optNum(form.offeredQib),
            nii: optNum(form.offeredNii),
            retail: optNum(form.offeredRetail),
          },
        },
        source: base.source || 'Manual entry',
      }
      if (parsedNse || 'nse_symbol' in base) {
        mergedDetails.nse_symbol = parsedNse ? parsedNse.symbol : null
        mergedDetails.nse_series = parsedNse ? parsedNse.series : 'EQ'
      }
    }

    setSaving(true)
    try {
      const updated = await updateIpoWithDetails({
        ipoId: ipo.id,
        ipoName: form.ipoName.trim(),
        ipoPrice: Number(form.ipoPrice),
        startDate: form.startDate,
        endDate: form.endDate,
        details: mergedDetails,
        previousDetails: ipo.details,
      })
      onSaved(updated)
    } catch (err) {
      setApiError(err?.message ?? 'Failed to update IPO.')
    } finally {
      setSaving(false)
    }
  }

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
      // Clipboard access not granted; ask user to paste manually
    }
    setPasteSuccess(
      'Please use Ctrl+V or Cmd+V to paste directly into the box.',
    )
    setTimeout(() => setPasteSuccess(''), 4000)
  }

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

  const handleBackToEditor = () => {
    setPreviewData(null)
    setReviewItems([])
    setIgnored(new Set())
  }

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
        return
      }

      const valRes = validateIpoJson(parseRes.data)
      setParseWarnings([...(parseRes.notes || []), ...(valRes.warnings || [])])

      if (valRes.fatal) {
        setParseError(valRes.errors.join(' | '))
        return
      }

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

  const blockingIssues = previewData ? findBlockingIssues(previewData) : []
  const unresolved = previewData
    ? getUnresolved(reviewItems, previewData, ignored)
    : []
  const saveBlockedReason =
    blockingIssues[0] ??
    (unresolved.length > 0
      ? `${unresolved.length} missing field${unresolved.length === 1 ? '' : 's'} still need${unresolved.length === 1 ? 's' : ''} to be filled in or ignored (see the list above).`
      : '')

  const handleConfirmJsonUpdate = async () => {
    if (!previewData || saveBlockedReason) return
    setApiError('')
    setSaving(true)
    try {
      const updated = await updateIpoWithDetails({
        ipoId: ipo.id,
        ipoName: previewData.ipo_name,
        ipoPrice: Number(previewData.ipo_price),
        startDate: previewData.start_date,
        endDate: previewData.end_date,
        details: previewData.details,
        previousDetails: ipo.details,
      })
      onSaved(updated)
    } catch (err) {
      setApiError(err?.message || 'Failed to save IPO changes.')
    } finally {
      setSaving(false)
    }
  }

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 sm:p-6 bg-slate-900/50 backdrop-blur-[1px] overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose()
      }}
    >
           {' '}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-ipo-modal-title"
        tabIndex={-1}
        className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl my-auto overflow-hidden outline-none"
      >
                {/* Header */}       {' '}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-slate-100">
                   {' '}
          <div className="min-w-0">
                       {' '}
            <h2
              id="edit-ipo-modal-title"
              className="text-lg sm:text-xl font-bold text-slate-900"
            >
                            Edit IPO Details            {' '}
            </h2>
                       {' '}
            <p className="text-xs text-slate-500 mt-0.5">
                            {ipo.ipo_name} ·              {' '}
              <code className="bg-slate-100 px-1.5 py-0.5 rounded font-mono">
                                {ipo.ipo_code}             {' '}
              </code>
                         {' '}
            </p>
                     {' '}
          </div>
                   {' '}
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="text-slate-400 hover:text-slate-700 text-2xl leading-none disabled:opacity-50 cursor-pointer focus:outline-none focus:ring-2 focus:ring-emerald-500 rounded"
          >
                        ×          {' '}
          </button>
                 {' '}
        </div>
                {/* Body */}       {' '}
        <div className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
                   {' '}
          {apiError && !previewData && (
            <div className="flex items-start gap-3 p-3.5 rounded-xl text-sm bg-red-50 text-red-800 border border-red-200">
                            <span aria-hidden="true"></span>             {' '}
              <span>{apiError}</span>           {' '}
            </div>
          )}
                   {' '}
          {!previewData && (
            <div className="flex items-center gap-8 border-b border-slate-200 text-sm">
                           {' '}
              <button
                type="button"
                onClick={() => {
                  setMode('manual')
                  setApiError('')
                }}
                disabled={saving}
                className={`pb-2.5 -mb-px tracking-tight transition-all border-b-2 cursor-pointer ${
                  mode === 'manual'
                    ? 'font-semibold text-emerald-600 border-emerald-600'
                    : 'font-medium text-slate-500 hover:text-slate-800 border-transparent'
                }`}
              >
                                Basic &amp; Live Data              {' '}
              </button>
                           {' '}
              <button
                type="button"
                onClick={() => {
                  setMode('import')
                  setApiError('')
                }}
                disabled={saving}
                className={`pb-2.5 -mb-px tracking-tight transition-all border-b-2 cursor-pointer ${
                  mode === 'import'
                    ? 'font-semibold text-emerald-600 border-emerald-600'
                    : 'font-medium text-slate-500 hover:text-slate-800 border-transparent'
                }`}
              >
                                Update via JSON              {' '}
              </button>
                         {' '}
            </div>
          )}
                    {/* 1. BASIC & LIVE DATA FORM */}         {' '}
          {mode === 'manual' && !previewData && (
            <form
              onSubmit={handleManualSubmit}
              noValidate
              className="space-y-6"
            >
                           {' '}
              <div className="space-y-4">
                               {' '}
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                    Core IPO Info                {' '}
                </h3>
                               {' '}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-ipo-name" className={LABEL}>
                                            IPO Name{' '}
                      <span className="text-red-500">*</span>                 
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-ipo-name"
                      type="text"
                      value={form.ipoName}
                      onChange={setField('ipoName')}
                      className={`${ADMIN_INPUT} ${errors.ipoName ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.ipoName && (
                      <p className={ERR_MSG}>{errors.ipoName}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-ipo-price" className={LABEL}>
                                            IPO Price / Lot (₹)                
                            <span className="text-red-500">*</span>             
                           {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-ipo-price"
                      type="number"
                      min="1"
                      step="0.01"
                      value={form.ipoPrice}
                      onChange={setField('ipoPrice')}
                      className={`${ADMIN_INPUT} ${errors.ipoPrice ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.ipoPrice ? (
                      <p className={ERR_MSG}>{errors.ipoPrice}</p>
                    ) : (
                      form.ipoPrice !== '' &&
                      Number(form.ipoPrice) > 0 && (
                        <p className="text-[11px] text-slate-500 mt-1">
                                                    ={' '}
                          {formatCurrency(Number(form.ipoPrice))}               
                                 {' '}
                        </p>
                      )
                    )}
                                     {' '}
                  </div>
                                 {' '}
                </div>
                               {' '}
                <PriceChangeWarning
                  count={participantCount}
                  currentPrice={ipo.ipo_price}
                  nextPrice={form.ipoPrice}
                />
                               {' '}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-ipo-start" className={LABEL}>
                                            Start Date{' '}
                      <span className="text-red-500">*</span>                 
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-ipo-start"
                      type="date"
                      value={form.startDate}
                      onChange={setField('startDate')}
                      className={`${ADMIN_INPUT} ${errors.startDate ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.startDate && (
                      <p className={ERR_MSG}>{errors.startDate}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-ipo-end" className={LABEL}>
                                            End Date{' '}
                      <span className="text-red-500">*</span>                 
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-ipo-end"
                      type="date"
                      min={form.startDate || undefined}
                      value={form.endDate}
                      onChange={setField('endDate')}
                      className={`${ADMIN_INPUT} ${errors.endDate ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.endDate && (
                      <p className={ERR_MSG}>{errors.endDate}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-ipo-listing" className={LABEL}>
                                            Listing Date                      {' '}
                      <span className="font-normal text-slate-400">
                                                (optional)                    
                         {' '}
                      </span>
                                         {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-ipo-listing"
                      type="date"
                      min={form.endDate || form.startDate || undefined}
                      value={form.listingDate}
                      onChange={setField('listingDate')}
                      className={`${ADMIN_INPUT} ${errors.listingDate ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.listingDate && (
                      <p className={ERR_MSG}>{errors.listingDate}</p>
                    )}
                                     {' '}
                  </div>
                                 {' '}
                </div>
                             {' '}
              </div>
                           {' '}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                               {' '}
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                    Issue &amp; Prospectus Summary              
                   {' '}
                </h3>
                               {' '}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
                                   {' '}
                  <div className="sm:col-span-2">
                                       {' '}
                    <label htmlFor="edit-company-name" className={LABEL}>
                                            Company Name                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-company-name"
                      type="text"
                      value={form.companyName}
                      onChange={setField('companyName')}
                      className={ADMIN_INPUT}
                      placeholder="Full legal company name"
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-ipo-type" className={LABEL}>
                                            IPO Type                    {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-ipo-type"
                      type="text"
                      value={form.ipoType}
                      onChange={setField('ipoType')}
                      className={ADMIN_INPUT}
                      placeholder="Mainboard / SME"
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-market-segment" className={LABEL}>
                                            Market Segment                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-market-segment"
                      type="text"
                      value={form.marketSegment}
                      onChange={setField('marketSegment')}
                      className={ADMIN_INPUT}
                      placeholder="BSE, NSE"
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-issue-size" className={LABEL}>
                                            Issue Size                    {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-issue-size"
                      type="text"
                      value={form.issueSize}
                      onChange={setField('issueSize')}
                      className={ADMIN_INPUT}
                      placeholder="e.g. ₹1,200 Cr"
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-lot-size" className={LABEL}>
                                            Lot Size (shares)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-lot-size"
                      type="number"
                      min="1"
                      step="1"
                      value={form.lotSize}
                      onChange={setField('lotSize')}
                      className={`${ADMIN_INPUT} ${errors.lotSize ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.lotSize && (
                      <p className={ERR_MSG}>{errors.lotSize}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-min-price" className={LABEL}>
                                            Price Band Min (₹)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-min-price"
                      type="number"
                      step="0.01"
                      value={form.minPrice}
                      onChange={setField('minPrice')}
                      className={`${ADMIN_INPUT} ${errors.minPrice ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.minPrice && (
                      <p className={ERR_MSG}>{errors.minPrice}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-max-price" className={LABEL}>
                                            Price Band Max (₹)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-max-price"
                      type="number"
                      step="0.01"
                      value={form.maxPrice}
                      onChange={setField('maxPrice')}
                      className={`${ADMIN_INPUT} ${errors.maxPrice ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.maxPrice && (
                      <p className={ERR_MSG}>{errors.maxPrice}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-cutoff-price" className={LABEL}>
                                            Cut-off Price (₹)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-cutoff-price"
                      type="number"
                      step="0.01"
                      value={form.cutoffPrice}
                      onChange={setField('cutoffPrice')}
                      className={`${ADMIN_INPUT} ${errors.cutoffPrice ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.cutoffPrice && (
                      <p className={ERR_MSG}>{errors.cutoffPrice}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-allotment-date" className={LABEL}>
                                            Allotment Date                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-allotment-date"
                      type="date"
                      value={form.allotmentDate}
                      onChange={setField('allotmentDate')}
                      className={ADMIN_INPUT}
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-refund-date" className={LABEL}>
                                            Refund Date                    {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-refund-date"
                      type="date"
                      value={form.refundDate}
                      onChange={setField('refundDate')}
                      className={ADMIN_INPUT}
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-demat-date" className={LABEL}>
                                            Demat Credit Date                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-demat-date"
                      type="date"
                      value={form.dematCreditDate}
                      onChange={setField('dematCreditDate')}
                      className={ADMIN_INPUT}
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                 {' '}
                </div>
                             {' '}
              </div>
                           {' '}
              <div className="pt-4 border-t border-slate-100 space-y-4">
                               {' '}
                <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                                    GMP &amp; Live Subscription              
                   {' '}
                </h3>
                               {' '}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-gmp-premium" className={LABEL}>
                                            GMP Premium (₹)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-gmp-premium"
                      type="number"
                      step="0.01"
                      value={form.gmpPremium}
                      onChange={setField('gmpPremium')}
                      className={ADMIN_INPUT}
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-gmp-pct" className={LABEL}>
                                            GMP (%)                    {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-gmp-pct"
                      type="number"
                      step="0.01"
                      value={form.gmpPct}
                      onChange={setField('gmpPct')}
                      className={ADMIN_INPUT}
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-gmp-listing" className={LABEL}>
                                            Est. Listing (₹)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-gmp-listing"
                      type="number"
                      step="0.01"
                      value={form.gmpEstListing}
                      onChange={setField('gmpEstListing')}
                      className={`${ADMIN_INPUT} ${errors.gmpEstListing ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.gmpEstListing && (
                      <p className={ERR_MSG}>{errors.gmpEstListing}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-gmp-profit" className={LABEL}>
                                            Est. Profit / Lot (₹)              
                           {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-gmp-profit"
                      type="number"
                      step="0.01"
                      value={form.gmpProfitPerLot}
                      onChange={setField('gmpProfitPerLot')}
                      className={ADMIN_INPUT}
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-gmp-updated" className={LABEL}>
                                            GMP Updated Label                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-gmp-updated"
                      type="text"
                      value={form.gmpUpdatedLabel}
                      onChange={setField('gmpUpdatedLabel')}
                      className={ADMIN_INPUT}
                      placeholder="e.g. 2m ago"
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                 {' '}
                </div>
                               {' '}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-7 gap-4">
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-sub-total" className={LABEL}>
                                            Total (x)                    {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-sub-total"
                      type="number"
                      step="0.01"
                      value={form.subTotal}
                      onChange={setField('subTotal')}
                      className={`${ADMIN_INPUT} ${errors.subTotal ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.subTotal && (
                      <p className={ERR_MSG}>{errors.subTotal}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-sub-retail" className={LABEL}>
                                            Retail (x)                    {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-sub-retail"
                      type="number"
                      step="0.01"
                      value={form.subRetail}
                      onChange={setField('subRetail')}
                      className={`${ADMIN_INPUT} ${errors.subRetail ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.subRetail && (
                      <p className={ERR_MSG}>{errors.subRetail}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-sub-nii" className={LABEL}>
                                            NII / HNI (x)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-sub-nii"
                      type="number"
                      step="0.01"
                      value={form.subNii}
                      onChange={setField('subNii')}
                      className={`${ADMIN_INPUT} ${errors.subNii ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.subNii && (
                      <p className={ERR_MSG}>{errors.subNii}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-sub-qib" className={LABEL}>
                                            QIB (x)                    {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-sub-qib"
                      type="number"
                      step="0.01"
                      value={form.subQib}
                      onChange={setField('subQib')}
                      className={`${ADMIN_INPUT} ${errors.subQib ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.subQib && (
                      <p className={ERR_MSG}>{errors.subQib}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-sub-emp" className={LABEL}>
                                            Employees (x)                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-sub-emp"
                      type="number"
                      step="0.01"
                      value={form.subEmployees}
                      onChange={setField('subEmployees')}
                      className={`${ADMIN_INPUT} ${errors.subEmployees ? ERR_INPUT : ''}`}
                      disabled={saving}
                    />
                                       {' '}
                    {errors.subEmployees && (
                      <p className={ERR_MSG}>{errors.subEmployees}</p>
                    )}
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-sub-period" className={LABEL}>
                                            Period Label                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-sub-period"
                      type="text"
                      value={form.subPeriodLabel}
                      onChange={setField('subPeriodLabel')}
                      className={ADMIN_INPUT}
                      placeholder="e.g. Day 3"
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                   {' '}
                  <div>
                                       {' '}
                    <label htmlFor="edit-sub-tracker" className={LABEL}>
                                            Tracker Status                  
                       {' '}
                    </label>
                                       {' '}
                    <input
                      id="edit-sub-tracker"
                      type="text"
                      value={form.subTrackerStatus}
                      onChange={setField('subTrackerStatus')}
                      className={ADMIN_INPUT}
                      placeholder="Live Tracker"
                      disabled={saving}
                    />
                                     {' '}
                  </div>
                                 {' '}
                </div>
                               {' '}
                <div className="pt-2">
                                   {' '}
                  <label htmlFor="edit-nse-url" className={LABEL}>
                                        NSE Live Subscription URL or Symbol (for
                    hourly auto-sync)                  {' '}
                  </label>
                                   {' '}
                  <input
                    id="edit-nse-url"
                    type="text"
                    value={form.nseUrl}
                    onChange={setField('nseUrl')}
                    className={`${ADMIN_INPUT} ${errors.nseUrl ? ERR_INPUT : ''}`}
                    placeholder="https://www.nseindia.in/market-data/issue-information?symbol=SDE&series=EQ&type=Active"
                    disabled={saving}
                  />
                                   {' '}
                  {errors.nseUrl ? (
                    <p className={ERR_MSG}>{errors.nseUrl}</p>
                  ) : (
                    <p className="text-[11px] text-slate-500 mt-1">
                      {(() => {
                        const parsed = parseNseIssueUrl(form.nseUrl)
                        const syncedAt = ipo?.details?.subscription_synced_at
                        const syncNote = syncedAt
                          ? ` · Last synced: ${new Date(syncedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })} IST`
                          : ''
                        return parsed
                          ? `Will auto-sync symbol: ${parsed.symbol} (Series: ${parsed.series})${syncNote}`
                          : `Paste the full NSE URL or bare symbol (e.g. SDE). Leave blank to disable auto-sync.${syncNote}`
                      })()}
                    </p>
                  )}
                </div>

                <div className="pt-2">
                  <p className={LABEL}>
                    Exact Shares Offered — SME auto-sync fallback{' '}
                    <span className="font-normal text-slate-400">
                      (optional, net public ex-Anchor &amp; Market Maker)
                    </span>
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label
                        htmlFor="edit-offered-total"
                        className="block text-[11px] text-slate-500 mb-1"
                      >
                        Total Offered
                      </label>
                      <input
                        id="edit-offered-total"
                        type="number"
                        min="0"
                        value={form.offeredTotal}
                        onChange={setField('offeredTotal')}
                        className={ADMIN_INPUT}
                        placeholder="e.g. 1734400"
                        disabled={saving}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="edit-offered-qib"
                        className="block text-[11px] text-slate-500 mb-1"
                      >
                        QIB Offered
                      </label>
                      <input
                        id="edit-offered-qib"
                        type="number"
                        min="0"
                        value={form.offeredQib}
                        onChange={setField('offeredQib')}
                        className={ADMIN_INPUT}
                        placeholder="e.g. 480000"
                        disabled={saving}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="edit-offered-nii"
                        className="block text-[11px] text-slate-500 mb-1"
                      >
                        NII Offered
                      </label>
                      <input
                        id="edit-offered-nii"
                        type="number"
                        min="0"
                        value={form.offeredNii}
                        onChange={setField('offeredNii')}
                        className={ADMIN_INPUT}
                        placeholder="e.g. 374400"
                        disabled={saving}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="edit-offered-retail"
                        className="block text-[11px] text-slate-500 mb-1"
                      >
                        Retail Offered
                      </label>
                      <input
                        id="edit-offered-retail"
                        type="number"
                        min="0"
                        value={form.offeredRetail}
                        onChange={setField('offeredRetail')}
                        className={ADMIN_INPUT}
                        placeholder="e.g. 867200"
                        disabled={saving}
                      />
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1">
                    Used only when NSE reports 0 offered shares (typical for SME
                    IPOs). Mainboard IPOs do not need these fields.
                  </p>
                </div>
                             {' '}
              </div>
                           {' '}
              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                               {' '}
                <button
                  type="button"
                  onClick={onClose}
                  disabled={saving}
                  className={ADMIN_BTN_SECONDARY}
                >
                                    Cancel                {' '}
                </button>
                               {' '}
                <button
                  type="submit"
                  disabled={saving}
                  className={ADMIN_BTN_PRIMARY}
                >
                                   {' '}
                  {saving ? (
                    <>
                                            <span className={SPINNER} />       
                                    Saving…                    {' '}
                    </>
                  ) : (
                    'Save IPO Changes'
                  )}
                                 {' '}
                </button>
                             {' '}
              </div>
                         {' '}
            </form>
          )}
                    {/* 2. UPDATE VIA JSON (INPUT STAGE) */}         {' '}
          {mode === 'import' && !previewData && (
            <div className="space-y-5">
                           {' '}
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                               {' '}
                <p className="text-xs text-slate-500">
                                    Paste updated IPO JSON (or edit the existing
                  JSON below) and                   preview before saving.      
                           {' '}
                </p>
                               {' '}
                <div className="flex gap-2 items-center">
                                   {' '}
                  <button
                    type="button"
                    onClick={handlePasteClipboard}
                    className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition cursor-pointer"
                  >
                                        Paste JSON                  {' '}
                  </button>
                                   {' '}
                  <button
                    type="button"
                    onClick={handleClearJson}
                    disabled={!jsonInput}
                    className="px-3 py-1.5 text-xs font-medium text-slate-500 hover:text-red-600 bg-white hover:bg-red-50 border border-slate-200 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                  >
                                        Clear                  {' '}
                  </button>
                                 {' '}
                </div>
                             {' '}
              </div>
                            <IpoPromptHelper />             {' '}
              {pasteSuccess && (
                <div className="px-4 py-2 rounded-xl text-xs bg-emerald-50/60 text-emerald-900 border border-emerald-200/80">
                                    {pasteSuccess}               {' '}
                </div>
              )}
                           {' '}
              {parseError && (
                <div className="p-4 rounded-xl text-xs font-mono bg-red-50 text-red-800 border border-red-200">
                                    {parseError}               {' '}
                </div>
              )}
                           {' '}
              <div className="space-y-2">
                               {' '}
                <label
                  htmlFor="edit-json-textarea"
                  className="flex flex-wrap justify-between items-center gap-1 text-xs font-semibold text-slate-800"
                >
                                    <span>Paste updated IPO JSON</span>         
                         {' '}
                  <span className="text-[11px] text-slate-400 font-mono font-normal">
                                       {' '}
                    {jsonInput.length
                      ? `${jsonInput.length} characters`
                      : 'Double-quotes required'}
                                     {' '}
                  </span>
                                 {' '}
                </label>
                               {' '}
                <textarea
                  id="edit-json-textarea"
                  rows={14}
                  value={jsonInput}
                  onChange={(e) => {
                    setJsonInput(e.target.value)
                    setParseError('')
                  }}
                  placeholder='{ "ipo_details": { ... } }'
                  className="w-full font-mono text-xs p-4 bg-[#0d1321] text-emerald-400 leading-relaxed rounded-xl border border-slate-800 shadow-inner resize-y focus:outline-none focus:ring-2 focus:ring-emerald-500 placeholder-slate-500"
                  spellCheck="false"
                />
                             {' '}
              </div>
                           {' '}
              <div className="flex items-center justify-end gap-3 pt-2">
                               {' '}
                <button
                  type="button"
                  onClick={onClose}
                  className={ADMIN_BTN_SECONDARY}
                >
                                    Cancel                {' '}
                </button>
                               {' '}
                <button
                  type="button"
                  onClick={handlePreviewJson}
                  disabled={isValidating || !jsonInput.trim()}
                  className={ADMIN_BTN_PRIMARY}
                >
                                   {' '}
                  {isValidating ? (
                    <>
                                            <span className={SPINNER} />       
                                    Validating…                    {' '}
                    </>
                  ) : (
                    'Preview Changes'
                  )}
                                 {' '}
                </button>
                             {' '}
              </div>
                         {' '}
            </div>
          )}
                    {/* 3. UPDATE VIA JSON (PREVIEW STAGE) */}         {' '}
          {previewData && (
            <div className="space-y-4">
                           {' '}
              {parseWarnings.length > 0 && (
                <div className="p-4 rounded-xl text-xs space-y-1 bg-amber-50 text-amber-800 border border-amber-200">
                                   {' '}
                  <p className="font-semibold">Import Warnings &amp; Notes:</p> 
                                 {' '}
                  <ul className="list-disc list-inside space-y-0.5">
                                       {' '}
                    {parseWarnings.map((w, idx) => (
                      <li key={idx}>{w}</li>
                    ))}
                                     {' '}
                  </ul>
                                 {' '}
                </div>
              )}
                           {' '}
              <PriceChangeWarning
                count={participantCount}
                currentPrice={ipo.ipo_price}
                nextPrice={previewData.ipo_price}
              />
                           {' '}
              <MissingFieldsPanel
                items={reviewItems}
                canonical={previewData}
                ignored={ignored}
                blockingIssues={blockingIssues}
                disabled={saving}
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
                           {' '}
              <IpoPreview
                canonicalData={previewData}
                onUpdateCanonical={setPreviewData}
                onConfirmCreate={handleConfirmJsonUpdate}
                onBackToEditor={handleBackToEditor}
                creating={saving}
                apiError={apiError}
                createBlockedReason={saveBlockedReason}
                previewBadge="JSON Update Preview"
                confirmLabel="✓ Save Changes"
                savingLabel="Saving Changes…"
                readyMessage="Ready to save? Your changes will update this IPO immediately."
              />
                         {' '}
            </div>
          )}
                 {' '}
        </div>
             {' '}
      </div>
         {' '}
    </div>,
    document.body,
  )
}
