
import { useEffect, useMemo, useState } from 'react'
import { deleteListingPerformance, getAdminListingPerformance, saveListingPerformance } from '../../services/ipoService'
import { formatDate } from '../../utils/formatters'
import {
  buildPerformancePayload,
  changeClass,
  emptyPerformanceForm,
  formatPrice,
  formatSignedPercent,
  formatTimes,
  performanceToForm,
  resolveListingGain,
  toNumber,
  validatePerformanceForm,
} from '../../utils/listingPerformance'

const byListingDateDesc = (a, b) =>
  (b.listing_date ?? '').localeCompare(a.listing_date ?? '') ||
  a.ipo_name.localeCompare(b.ipo_name)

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

  const [reloadTick, setReloadTick] = useState(0)

  // The last answer, tagged with the read it belongs to; while a fresh read is pending we are loading.
  const [result, setResult] = useState({ key: null, rows: [], error: '' })

  useEffect(() => {
    let isMounted = true

    getAdminListingPerformance()
      .then(rows => {
        if (isMounted) setResult({ key: reloadTick, rows, error: '' })
      })
      .catch(err => {
        if (isMounted) {
          setResult({
            key: reloadTick,
            rows: [],
            error: err?.message || 'Failed to load the IPOs.',
          })
        }
      })

    return () => {
      isMounted = false
    }
  }, [reloadTick])

  const { rows, error: listError } = result
  const loading = result.key !== reloadTick
  const reloadList = () => setReloadTick(t => t + 1)

  const records = useMemo(
    () => rows.filter(r => r.hasRecord).sort(byListingDateDesc),
    [rows]
  )

  const choices = useMemo(
    () => rows.filter(r => !r.hasRecord).sort(byListingDateDesc),
    [rows]
  )

  const selected = rows.find(r => r.ipo_id === form.ipoId) ?? null

  const setField = (field) => (e) => {
    setForm(f => ({ ...f, [field]: e.target.value }))
    setErrors(prev => ({ ...prev, [field]: '', form: '' }))
    setApiError('')
  }

  const resetForm = () => {
    setForm(emptyPerformanceForm())
    setEditing(false)
    setErrors({})
    setApiError('')
  }

  const startEdit = (row) => {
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
          : 'Saved. The Home page now shows this IPO in the Listing Performance table.'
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
        `Delete the listing performance entered for "${row.ipo_name}"?\n\nThe list price, listing gain, subscription and day 3 figures are removed. The IPO itself is not affected, and it still shows on Home if it has already listed (with dashes).`
      )
    )
      return setDeletingId(row.ipo_id)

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

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in">
      <div>
        <h1 className="page-title">Listing Performance</h1>
        <p className="text-gray-500 text-sm mt-1">
          Fill in how an IPO did after listing. The list date and issue price are read from the IPO itself; the figures you
          save here appear in the “IPO Listing Performance” table on the Home page.
        </p>
      </div>

      {notice && (
        <div className="alert-success">
          <span>✓</span>
          <span>{notice}</span>
        </div>
      )}

      {apiError && (
        <div className="alert-error">
          <span> </span>
          <span>{apiError}</span>
        </div>
      )}

      {listError && (
        <div className="alert-error">
          <span> </span>
          <span>{listError}</span>
        </div>
      )}

      {/* Add / edit form */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="section-title text-base">
            {editing ? 'Edit listing performance' : 'Add listing performance'}
          </h2>
          {editing && <span className="badge badge-yellow">Editing</span>}
        </div>

        <form onSubmit={handleSubmit} noValidate className="card-body space-y-5">
          {errors.form && (
            <div className="alert-error">
              <span> </span>
              <span>{errors.form}</span>
            </div>
          )}

          <div>
            <label htmlFor="lp-ipo" className="label label-required">
              IPO
            </label>

            <select
              id="lp-ipo"
              value={form.ipoId}
              onChange={setField('ipoId')}
              disabled={saving || editing || loading}
              className={`input ${errors.ipoId ? 'input-error' : ''}`}
            >
              <option value="">
                {loading
                  ? 'Loading IPOs…'
                  : choices.length || editing
                    ? 'Choose an IPO…'
                    : 'Every IPO already has performance entered'}
              </option>

              {editing && selected && (
                <option value={selected.ipo_id}>
                  {selected.ipo_name} ({selected.ipo_code})
                </option>
              )}

              {choices.map(r => (
                <option key={r.ipo_id} value={r.ipo_id}>
                  {r.ipo_name} ({r.ipo_code}) —{' '}
                  {r.listing_date ? `lists ${formatDate(r.listing_date)}` : 'no listing date'}
                </option>
              ))}
            </select>

            {errors.ipoId && <p className="error-msg">{errors.ipoId}</p>}
          </div>

          {selected && (
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm">
              <div>
                <dt className="text-xs text-gray-500">List date (from the IPO)</dt>
                <dd
                  className={
                    selected.listing_date
                      ? 'font-semibold text-gray-900'
                      : 'text-gray-400'
                  }
                >
                  {selected.listing_date
                    ? formatDate(selected.listing_date)
                    : 'Not set - add it with “Edit schedule” on the IPO page'}
                </dd>
              </div>

              <div>
                <dt className="text-xs text-gray-500">
                  Issue price per share (from the IPO)
                </dt>
                <dd
                  className={
                    selected.issue_price
                      ? 'font-semibold text-gray-900'
                      : 'text-gray-400'
                  }
                >
                  {selected.issue_price
                    ? formatPrice(selected.issue_price)
                    : 'Not available - this IPO has no cut-off price or price band, so the gain cannot be calculated'}
                </dd>
              </div>
            </dl>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="lp-list-price" className="label">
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
                className={`input ${errors.listPrice ? 'input-error' : ''}`}
              />
              {errors.listPrice && <p className="error-msg">{errors.listPrice}</p>}
            </div>

            <div>
              <label htmlFor="lp-gain" className="label">
                Listing gain (%) <span className="font-normal text-gray-400">(optional)</span>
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
                className={`input ${errors.listingGainPercent ? 'input-error' : ''}`}
              />

              {errors.listingGainPercent ? (
                <p className="error-msg">{errors.listingGainPercent}</p>
              ) : (
                <p className="helper-msg">
                  {toNumber(form.listingGainPercent) !== null
                    ? 'This value is shown instead of the calculated one.'
                    : preview.value !== null
                      ? (
                          <>
                            Left blank, Home shows the calculated gain:{' '}
                            <strong className={changeClass(preview.value)}>
                              {formatSignedPercent(preview.value)}
                            </strong>
                          </>
                        )
                      : 'Left blank, it is calculated from the list price and the issue price (needs both).'}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="lp-subscription" className="label">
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
                className={`input ${errors.subscriptionTimes ? 'input-error' : ''}`}
              />
              {errors.subscriptionTimes ? (
                <p className="error-msg">{errors.subscriptionTimes}</p>
              ) : (
                <p className="helper-msg">Shown as, for example, 69.43x.</p>
              )}
            </div>

            <div>
              <label htmlFor="lp-day3" className="label">
                Day 3 performance (%)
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
                className={`input ${errors.day3PerformancePercent ? 'input-error' : ''}`}
              />
              {errors.day3PerformancePercent && (
                <p className="error-msg">{errors.day3PerformancePercent}</p>
              )}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || loading}
              className="btn bg-indigo-600 text-white hover:bg-indigo-700 btn-lg flex-1 sm:flex-none"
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
                className="btn btn-secondary btn-lg"
              >
                {editing ? 'Cancel edit' : 'Clear'}
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Saved performance */}
      <div className="card">
        <div className="card-header flex items-center justify-between">
          <h2 className="section-title text-base">Entered performance</h2>
          <span className="text-xs text-gray-500">
            {records.length} IPO{records.length === 1 ? '' : 's'}
          </span>
        </div>

        {loading && rows.length === 0 ? (
          <div className="flex justify-center py-12">
            <span className="spinner w-8 h-8 text-indigo-600" />
          </div>
        ) : records.length === 0 ? (
          <p className="text-center text-sm text-gray-500 py-10">
            Nothing entered yet. Add the first IPO above.
          </p>
        ) : (
          <div className={`overflow-x-auto transition-opacity ${loading ? 'opacity-60' : ''}`}>
            <table className="min-w-[820px] w-full text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-4 py-3 text-left font-semibold">IPO</th>
                  <th className="px-4 py-3 text-left font-semibold">List date</th>
                  <th className="px-4 py-3 text-right font-semibold">Issue price</th>
                  <th className="px-4 py-3 text-right font-semibold">List price</th>
                  <th className="px-4 py-3 text-right font-semibold">Listing gain</th>
                  <th className="px-4 py-3 text-right font-semibold">Subscription</th>
                  <th className="px-4 py-3 text-right font-semibold">Day 3</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>

              <tbody className="divide-y divide-gray-100">
                {records.map(row => {
                  const gain = resolveListingGain(row)

                  return (
                    <tr
                      key={row.ipo_id}
                      className={
                        form.ipoId === row.ipo_id && editing
                          ? 'bg-yellow-50/60'
                          : ''
                      }
                    >
                      <td className="px-4 py-3">
                        <span className="font-semibold text-gray-900">
                          {row.ipo_name}
                        </span>
                        <span className="ml-2 text-[11px] font-mono text-gray-500">
                          {row.ipo_code}
                        </span>
                      </td>

                      <td className="px-4 py-3 whitespace-nowrap text-gray-700">
                        {formatDate(row.listing_date)}
                      </td>

                      <td className="px-4 py-3 text-right text-gray-700">
                        {formatPrice(row.issue_price)}
                      </td>

                      <td className="px-4 py-3 text-right text-gray-700">
                        {formatPrice(row.list_price)}
                      </td>

                      <td className={`px-4 py-3 text-right ${changeClass(gain.value)}`}>
                        {formatSignedPercent(gain.value)}
                        {gain.value !== null && gain.calculated && (
                          <span className="ml-1 text-[10px] font-normal text-gray-400">
                            calc.
                          </span>
                        )}
                      </td>

                      <td className="px-4 py-3 text-right text-gray-700">
                        {formatTimes(row.subscription_times)}
                      </td>

                      <td className={`px-4 py-3 text-right ${changeClass(row.day3_performance_percent)}`}>
                        {formatSignedPercent(row.day3_performance_percent)}
                      </td>

                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => startEdit(row)}
                            disabled={saving || deletingId === row.ipo_id}
                            className="btn btn-secondary btn-sm"
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            disabled={saving || deletingId === row.ipo_id}
                            className="btn btn-secondary btn-sm text-red-600 hover:text-red-700"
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
      </div>
    </div>
  )
}
