import { useState } from 'react'
import { updateIpoSchedule } from '../../services/ipoService'
import { formatDate } from '../../utils/formatters'
import { normalizeIso, validateSchedule } from '../../utils/ipoCalendar'

/**
 * Admin card on the IPO page: shows the open, close and listing dates and lets the admin change them.
 * These three dates are what the public IPO Calendar is built from.
 */
export default function EditScheduleCard({ ipo, onSaved }) {
  const current = {
    startDate: normalizeIso(ipo.start_date) ?? '',
    endDate: normalizeIso(ipo.end_date) ?? '',
    listingDate: normalizeIso(ipo.details?.listing_date) ?? '',
  }
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(current)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const open = () => {
    setForm(current)
    setError('')
    setEditing(true)
  }
  const setField = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    setError('')
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const problem = validateSchedule(form)
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError('')
    try {
      await updateIpoSchedule({
        ipoId: ipo.id,
        ...form,
        listingDate: form.listingDate || null,
      })
      setEditing(false)
      onSaved(form)
    } catch (err) {
      setError(err?.message || 'Failed to save the schedule.')
    } finally {
      setSaving(false)
    }
  }

  const readOnly = [
    { label: 'Opens', value: formatDate(current.startDate) },
    { label: 'Closes', value: formatDate(current.endDate) },
    {
      label: 'Listing',
      value: current.listingDate ? formatDate(current.listingDate) : 'Not set',
    },
  ]

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm px-5 py-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-gray-900">
            IPO Calendar schedule
          </p>
          <p className="text-xs text-gray-500">
            The IPO shows on the public calendar on every day from open to
            close, and again on its listing day.
          </p>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={open}
            className="btn btn-secondary btn-sm self-start sm:self-auto"
          >
            Edit schedule
          </button>
        )}
      </div>

      {!editing ? (
        <dl className="grid grid-cols-3 gap-4 mt-3">
          {readOnly.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-xs text-gray-500">{label}</dt>
              <dd
                className={`text-sm font-semibold ${value === 'Not set' ? 'text-gray-400' : 'text-gray-900'}`}
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <form onSubmit={handleSave} noValidate className="mt-4 space-y-4">
          {error && (
            <div className="alert-error">
              <span>⚠</span>
              <span>{error}</span>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="sched-start" className="label label-required">
                Open date
              </label>
              <input
                id="sched-start"
                type="date"
                value={form.startDate}
                onChange={setField('startDate')}
                disabled={saving}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="sched-end" className="label label-required">
                Close date
              </label>
              <input
                id="sched-end"
                type="date"
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={setField('endDate')}
                disabled={saving}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="sched-listing" className="label">
                Listing date{' '}
                <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <input
                id="sched-listing"
                type="date"
                min={form.endDate || undefined}
                value={form.listingDate}
                onChange={setField('listingDate')}
                disabled={saving}
                className="input"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="btn bg-indigo-600 text-white hover:bg-indigo-700"
            >
              {saving ? (
                <>
                  <span className="spinner" />
                  Saving…
                </>
              ) : (
                'Save schedule'
              )}
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={saving}
              className="btn btn-secondary"
            >
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  )
}
