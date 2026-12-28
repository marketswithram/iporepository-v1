import { useState } from 'react'
import { useAdminReport } from '../../hooks/useAdminReport'
import {
  AdminReportControls,
  ScheduleLink,
} from '../../components/admin/AdminReportControls'
import { ReportPagination } from '../../components/ReportControls'
import {
  deleteListingPerformance,
  saveListingPerformance,
} from '../../services/ipoService'
import { formatDate } from '../../utils/formatters'
import {
  buildPerformancePayload,
  emptyPerformanceForm,
  formatPrice,
  formatSignedPercent,
  formatTimes,
  performanceToForm,
  resolveListingGain,
  toNumber,
  validatePerformanceForm,
} from '../../utils/listingPerformance'
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_CARD,
  ADMIN_INPUT,
  ADMIN_TH,
} from '../../utils/adminUi'

const LABEL = 'block text-sm font-semibold text-slate-700 mb-1.5'
const ERROR_MSG = 'mt-1.5 text-xs text-rose-600'
const HELPER_MSG = 'mt-1.5 text-xs text-slate-400 leading-normal'

const inputClass = (hasError) =>
  `${ADMIN_INPUT} ${hasError ? '!border-rose-400 focus:!ring-rose-500 focus:!border-rose-500' : ''}`

/** Emerald / rose text for a positive / negative figure (emerald admin theme). */
function gainClass(value) {
  const n = toNumber(value)
  if (n === null || n === 0) return 'text-slate-700'
  return n > 0
    ? 'text-emerald-600 font-semibold'
    : 'text-rose-600 font-semibold'
}

/**
 * /admin/listing-performance - enter, edit and delete the figures shown in the Home page's
 * "IPO Listing Performance" table. List date and issue price are read from the IPO and cannot be edited here.
 */
export default function AdminListingPerformance() {
  const [form, setForm] = useState(emptyPerformanceForm)
  const [editing, setEditing] = useState(false)
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState('')
  const [notice, setNotice] = useState('')
  const [deletingId, setDeletingId] = useState(null)
  const model = useAdminReport('performance')
  const pending = useAdminReport('choices')
  const records = model.report?.rows ?? []
  const choices = pending.report?.rows ?? []
  const [selected, setSelected] = useState(null)
  const loading = model.loading

  const reloadList = () => {
    model.retry()
    pending.retry()
  }

  const setField = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setErrors((prev) => ({ ...prev, [field]: '', form: '' }))
    setApiError('')
  }

  const resetForm = () => {
    setSelected(null)
    setForm(emptyPerformanceForm())
    setEditing(false)
    setErrors({})
    setApiError('')
  }

  const startEdit = (row) => {
    setSelected(row)
    setForm(performanceToForm(row))
    setEditing(true)
    setErrors({})
    setApiError('')
    setNotice('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    setNotice('')
    const found = validatePerformanceForm(form)
    if (Object.keys(found).length) {
      setErrors(found)
      return
    }
    setSaving(true)
    try {
      await saveListingPerformance(buildPerformancePayload(form))
      setNotice(
        editing
          ? 'Changes saved. The Home page now shows the updated figures.'
          : 'Saved. The Home page now shows this IPO in the Listing Performance table.',
      )
      resetForm()
      reloadList()
    } catch (err) {
      setApiError(err?.message || 'Failed to save.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (row) => {
    if (
      !window.confirm(
        `Delete the listing performance entered for "${row.ipo_name}"?\n\nThe list price, listing gain, subscription and day 3 figures are removed. The IPO itself is not affected, and it still shows on Home if it has already listed (with dashes).`,
      )
    )
      return
    setDeletingId(row.ipo_id)
    setApiError('')
    setNotice('')
    try {
      await deleteListingPerformance(row.ipo_id)
      if (form.ipoId === row.ipo_id) resetForm()
      setNotice(`Deleted the listing performance of ${row.ipo_name}.`)
      reloadList()
    } catch (err) {
      setApiError(err?.message || 'Failed to delete.')
    } finally {
      setDeletingId(null)
    }
  }

  // The gain the Home page will show for what is typed in the form
  const preview = selected
    ? resolveListingGain({
        listing_gain_percent: form.listingGainPercent,
        list_price: form.listPrice,
        issue_price: selected.issue_price,
      })
    : { value: null, calculated: true }

  const errorBox =
    'flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800'

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-fade-in">
      <header className="space-y-1.5">
        <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
          Listing Performance
        </h1>
        <p className="text-sm text-slate-500 max-w-4xl leading-relaxed">
          Fill in how an IPO did after listing. The list date and issue price
          are read from the IPO itself; the figures you save here appear in the
          “IPO Listing Performance” table on the Home page.
        </p>
      </header>

      {notice && (
        <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>✓</span>
          <span>{notice}</span>
        </div>
      )}

      {apiError && (
        <div className={errorBox}>
          <span> </span>
          <span>{apiError}</span>
        </div>
      )}

      {pending.error && (
        <div className={errorBox}>
          {pending.error}
          <button onClick={pending.retry} className="underline">
            Try again
          </button>
        </div>
      )}

      {/* Add / edit form */}
      <section className={`${ADMIN_CARD} overflow-hidden`}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            {editing ? 'Edit listing performance' : 'Add listing performance'}
          </h2>
          {editing && (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border bg-amber-50 text-amber-700 border-amber-200/70">
              Editing
            </span>
          )}
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          {errors.form && (
            <div className={errorBox}>
              <span> </span>
              <span>{errors.form}</span>
            </div>
          )}

          {!editing && (
            <div className="space-y-1">
              <label htmlFor="lp-search" className={LABEL}>
                Awaiting figures · All years ({pending.total})
              </label>
              <input
                id="lp-search"
                type="search"
                value={pending.search}
                className={ADMIN_INPUT}
                placeholder="Find an IPO by name or code"
                onChange={(e) => pending.selectSearch(e.target.value)}
              />
              {pending.total > 20 && <ReportPagination model={pending} />}
            </div>
          )}

          <div>
            <label htmlFor="lp-ipo" className={LABEL}>
              IPO <span className="text-rose-500">*</span>
            </label>
            <select
              id="lp-ipo"
              value={form.ipoId}
              onChange={(e) => {
                setSelected(
                  choices.find((row) => row.ipo_id === e.target.value) ?? null,
                )
                setField('ipoId')(e)
              }}
              disabled={saving || editing || pending.loading}
              className={inputClass(errors.ipoId)}
            >
              <option value="">
                {pending.loading
                  ? 'Loading IPOs…'
                  : choices.length || editing
                    ? 'Choose an IPO…'
                    : 'No IPOs match this search'}
              </option>
              {selected &&
                !choices.some((row) => row.ipo_id === selected.ipo_id) && (
                  <option value={selected.ipo_id}>
                    {selected.ipo_name} ({selected.ipo_code})
                  </option>
                )}
              {choices.map((r) => (
                <option key={r.ipo_id} value={r.ipo_id}>
                  {r.ipo_name} ({r.ipo_code}) —{' '}
                  {r.listing_date
                    ? `lists ${formatDate(r.listing_date)}`
                    : 'no listing date'}
                </option>
              ))}
            </select>
            {selected && !selected.listing_date && (
              <ScheduleLink ipo={selected} />
            )}
            {errors.ipoId && <p className={ERROR_MSG}>{errors.ipoId}</p>}
          </div>

          {selected && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-slate-50 border border-slate-200 p-3 text-sm">
              <div>
                <dt className="text-xs text-slate-500">
                  List date (from the IPO)
                </dt>
                <dd
                  className={
                    selected.listing_date
                      ? 'font-semibold text-slate-900'
                      : 'text-slate-400'
                  }
                >
                  {selected.listing_date
                    ? formatDate(selected.listing_date)
                    : 'Not set - add it with “Edit schedule” on the IPO page'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">
                  Issue price per share (from the IPO)
                </dt>
                <dd
                  className={
                    selected.issue_price
                      ? 'font-semibold text-slate-900'
                      : 'text-slate-400'
                  }
                >
                  {selected.issue_price
                    ? formatPrice(selected.issue_price)
                    : 'Not available - this IPO has no cut-off price or price band, so the gain cannot be calculated'}
                </dd>
              </div>
            </dl>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="lp-list-price" className={LABEL}>
                List price (₹ per share)
              </label>
              <input
                id="lp-list-price"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={form.listPrice}
                onChange={setField('listPrice')}
                disabled={saving}
                placeholder="e.g. 180"
                className={inputClass(errors.listPrice)}
              />
              {errors.listPrice && (
                <p className={ERROR_MSG}>{errors.listPrice}</p>
              )}
            </div>

            <div>
              <label htmlFor="lp-gain" className={LABEL}>
                Listing gain (%){' '}
                <span className="font-normal text-xs text-slate-400">
                  (optional)
                </span>
              </label>
              <input
                id="lp-gain"
                type="number"
                inputMode="decimal"
                step="0.01"
                value={form.listingGainPercent}
                onChange={setField('listingGainPercent')}
                disabled={saving}
                placeholder="e.g. 20 or -3.5"
                className={inputClass(errors.listingGainPercent)}
              />
              {errors.listingGainPercent ? (
                <p className={ERROR_MSG}>{errors.listingGainPercent}</p>
              ) : (
                <p className={HELPER_MSG}>
                  {toNumber(form.listingGainPercent) !== null ? (
                    'This value is shown instead of the calculated one.'
                  ) : preview.value !== null ? (
                    <>
                      Left blank, Home shows the calculated gain:{' '}
                      <strong className={gainClass(preview.value)}>
                        {formatSignedPercent(preview.value)}
                      </strong>
                    </>
                  ) : (
                    'Left blank, it is calculated from the list price and the issue price (needs both).'
                  )}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="lp-subscription" className={LABEL}>
                Subscription (times)
              </label>
              <input
                id="lp-subscription"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                value={form.subscriptionTimes}
                onChange={setField('subscriptionTimes')}
                disabled={saving}
                placeholder="e.g. 69.43"
                className={inputClass(errors.subscriptionTimes)}
              />
              {errors.subscriptionTimes ? (
                <p className={ERROR_MSG}>{errors.subscriptionTimes}</p>
              ) : (
                <p className={HELPER_MSG}>
                  Shown as, for example, 69.43x. Auto-filled from IPO details
                  after bidding closes (12:00 AM IST) if left blank.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="lp-day3" className={LABEL}>
                Day 3 GMP %
              </label>
              <input
                id="lp-day3"
                type="number"
                inputMode="decimal"
                step="0.01"
                value={form.day3PerformancePercent}
                onChange={setField('day3PerformancePercent')}
                disabled={saving}
                placeholder="e.g. 8.5 or -4"
                className={inputClass(errors.day3PerformancePercent)}
              />
              {errors.day3PerformancePercent ? (
                <p className={ERROR_MSG}>{errors.day3PerformancePercent}</p>
              ) : (
                <p className={HELPER_MSG}>
                  Auto-filled from IPO GMP % after bidding closes (12:00 AM IST)
                  if left blank.
                </p>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="submit"
              disabled={saving || pending.loading}
              className={`${ADMIN_BTN_PRIMARY} flex-1 sm:flex-none`}
            >
              {saving ? (
                <>
                  <span className="spinner" />
                  Saving…
                </>
              ) : editing ? (
                'Save changes'
              ) : (
                'Save performance'
              )}
            </button>
            {(editing || form.ipoId) && (
              <button
                type="button"
                onClick={resetForm}
                disabled={saving}
                className={ADMIN_BTN_SECONDARY}
              >
                {editing ? 'Cancel edit' : 'Clear'}
              </button>
            )}
          </div>
        </form>
      </section>

      <AdminReportControls model={model} />

      <section className={`${ADMIN_CARD} overflow-hidden`}>
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 tracking-tight">
            Entered performance
          </h2>
          <span className="text-xs font-semibold text-slate-400 tracking-wide">
            {model.total} IPO{model.total === 1 ? '' : 's'}
          </span>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <span className="spinner w-8 h-8 text-emerald-600" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-center text-sm text-slate-500 py-10">
            No saved performance matches these filters.
          </p>
        ) : (
          <div
            className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}
          >
            <table className="min-w-[820px] w-full text-left text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th scope="col" className={ADMIN_TH}>
                    IPO
                  </th>
                  <th scope="col" className={`${ADMIN_TH} !px-4`}>
                    List Date
                  </th>
                  <th scope="col" className={`${ADMIN_TH} !px-4`}>
                    Issue Price
                  </th>
                  <th scope="col" className={`${ADMIN_TH} !px-4`}>
                    List Price
                  </th>
                  <th scope="col" className={`${ADMIN_TH} !px-4`}>
                    Listing Gain
                  </th>
                  <th scope="col" className={`${ADMIN_TH} !px-4`}>
                    Subscription
                  </th>
                  <th scope="col" className={`${ADMIN_TH} !px-4`}>
                    Day 3 GMP %
                  </th>
                  <th scope="col" className={`${ADMIN_TH} text-right`}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {records.map((row) => {
                  const gain = resolveListingGain(row)
                  const isEditingRow = form.ipoId === row.ipo_id && editing
                  return (
                    <tr
                      key={row.ipo_id}
                      className={
                        isEditingRow
                          ? 'bg-amber-50/60'
                          : 'hover:bg-slate-50/80 transition-colors'
                      }
                    >
                      <td className="py-4 px-6 font-medium text-slate-900">
                        <div className="flex items-center gap-2">
                          <span className="font-bold">{row.ipo_name}</span>
                          <span className="inline-block text-[11px] px-1.5 py-0.5 font-medium text-slate-500 bg-slate-100 rounded border border-slate-200">
                            {row.ipo_code}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-4 whitespace-nowrap text-slate-600">
                        {row.listing_date ? (
                          formatDate(row.listing_date)
                        ) : (
                          <ScheduleLink ipo={row} />
                        )}
                      </td>
                      <td className="py-4 px-4 text-slate-700 font-medium">
                        {formatPrice(row.issue_price)}
                      </td>
                      <td className="py-4 px-4 text-slate-700 font-medium">
                        {formatPrice(row.list_price)}
                      </td>
                      <td className={`py-4 px-4 ${gainClass(gain.value)}`}>
                        {formatSignedPercent(gain.value)}
                        {gain.value !== null && gain.calculated && (
                          <span className="ml-0.5 text-xs font-normal text-slate-400">
                            calc.
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4 text-slate-700 font-medium">
                        {formatTimes(row.subscription_times)}
                        {row.subscription_auto && (
                          <span className="ml-1 text-xs font-normal text-slate-400">
                            auto
                          </span>
                        )}
                      </td>
                      <td
                        className={`py-4 px-4 ${gainClass(row.day3_performance_percent)}`}
                      >
                        {formatSignedPercent(row.day3_performance_percent)}
                        {row.day3_auto && (
                          <span className="ml-1 text-xs font-normal text-slate-400">
                            auto
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            disabled={saving || deletingId === row.ipo_id}
                            className="px-3 py-1 text-xs font-semibold text-slate-600 bg-white border border-slate-200 rounded-md hover:bg-slate-50 hover:text-slate-800 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            disabled={saving || deletingId === row.ipo_id}
                            className="px-3 py-1 text-xs font-semibold text-rose-600 bg-white border border-rose-200 rounded-md hover:bg-rose-50 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            {deletingId === row.ipo_id ? (
                              <span className="spinner w-4 h-4" />
                            ) : (
                              'Delete'
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
        <ReportPagination model={model} />
      </section>
    </div>
  )
}
