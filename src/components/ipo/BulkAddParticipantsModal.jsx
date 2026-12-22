import { useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  getAssignableUsers,
  bulkAddIpoParticipants,
} from '../../services/ipoService'
import { formatCurrency } from '../../utils/formatters'
import { restrictedInvestors } from '../../services/depositService'
import {
  parseBulkParticipants,
  matchBulkParticipants,
  buildBulkPayload,
} from '../../utils/bulkParticipants'

/**
 * Admin's "Bulk add participants" popup (/admin/ipos/:ipoId).
 * Paste the sheet's Name | Amount | Applied From columns, check the matches, add everybody at once.
 * Each person becomes their own application (no 80/20 split); people who applied together are marked
 * as a joint set in the application number.
 */
const STATUS_STYLE = {
  ok: 'text-green-700',
  invalid: 'text-red-600',
  not_found: 'text-red-600',
  ambiguous: 'text-amber-600',
  already: 'text-amber-600',
  duplicate: 'text-amber-600',
}
const STATUS_LABEL = {
  ok: 'Will be added',
  invalid: 'Invalid row',
  not_found: 'Not registered',
  ambiguous: 'Several users',
  already: 'Already added',
  duplicate: 'Listed twice',
}

export default function BulkAddParticipantsModal({
  ipo,
  takenUserIds = [],
  onClose,
  onAdded,
}) {
  const [text, setText] = useState('')
  const [matched, setMatched] = useState(null) // { rows, summary }
  const [checking, setChecking] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dialogRef = useRef(null)

  const close = () => {
    if (!saving) onClose()
  }

  const handleCheck = async () => {
    setError('')
    const parsed = parseBulkParticipants(text)
    if (parsed.rows.length === 0) {
      setError('Paste at least one line first.')
      return
    }
    setChecking(true)
    try {
      const users = await getAssignableUsers()
      const matches = matchBulkParticipants(parsed.rows, users, takenUserIds)
      const ids = buildBulkPayload(matches.rows).map((row) => row.user_id)
      const restricted = await restrictedInvestors(ids).catch(() => null)
      setMatched({ ...matches, restricted })
    } catch (e) {
      setError(e.message || 'Could not load the registered users.')
    } finally {
      setChecking(false)
    }
  }

  const handleAdd = async () => {
    const payload = buildBulkPayload(matched.rows)
    if (payload.length === 0) return
    setSaving(true)
    setError('')
    try {
      const res = await bulkAddIpoParticipants(ipo.id, payload)
      onAdded(
        `Added ${res.added} participant${res.added === 1 ? '' : 's'} to ${ipo.ipo_name}.`,
      )
    } catch (e) {
      setError(e.message || 'Could not add the participants.')
      setSaving(false)
    }
  }

  const summary = matched?.summary

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 bg-black/50 overflow-y-auto"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="bulk-add-title"
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl my-auto outline-none"
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-gray-100">
          <div className="min-w-0">
            <h2 id="bulk-add-title" className="text-lg font-bold text-gray-900">
              Bulk add participants
            </h2>
            <p className="text-xs text-gray-500 mt-0.5">
              {ipo?.ipo_name} · IPO price per lot{' '}
              {formatCurrency(ipo?.ipo_price)}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            disabled={saving}
            aria-label="Close"
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none disabled:opacity-50"
          >
            ×
          </button>
        </div>
        <div className="px-6 py-5 space-y-4">
          {error && (
            <div className="alert-error text-sm">
              <span>✕</span>
              <span>{error}</span>
            </div>
          )}
          <div>
            <label
              htmlFor="bulk-text"
              className="text-sm font-medium text-gray-700 block mb-1"
            >
              Paste from Excel: Name, Amount, Applied From
            </label>
            <textarea
              id="bulk-text"
              rows={9}
              value={text}
              disabled={saving}
              onChange={(e) => {
                setText(e.target.value)
                setMatched(null)
              }}
              placeholder={
                'Karthika Ram\t14807\tKarthika Ram\nSandhib\t9900\tKamal\nSandhib_Frnd_Ann\t4907\n…'
              }
              className="input w-full font-mono text-xs"
            />
            <p className="text-xs text-gray-500 mt-1">
              One person per line. The S.No column and a header line are
              optional. A blank <strong>Applied From</strong> means &quot;same
              as the line above&quot; - everyone with the same Applied From is
              one joint set. Names must match a registered user&apos;s full name
              or username. Each person is added as their own application, so
              there is no 80/20 account-holder split.
            </p>
          </div>
          {summary && (
            <>
              <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
                <span>
                  <strong>{summary.ok}</strong> of {summary.total} will be added
                </span>
                <span>
                  Total <strong>{formatCurrency(summary.totalAmount)}</strong>
                </span>
                <span>
                  Joint sets: <strong>{summary.jointSets}</strong>
                </span>
                {summary.skipped > 0 && (
                  <span className="text-amber-700">
                    {summary.skipped} row{summary.skipped === 1 ? '' : 's'} will
                    be skipped
                  </span>
                )}
              </div>
              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-gray-500 bg-gray-50">
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Name</th>
                      <th className="px-3 py-2 text-right">Amount</th>
                      <th className="px-3 py-2">Applied from</th>
                      <th className="px-3 py-2">Application no.</th>
                      <th className="px-3 py-2">Result</th>
                    </tr>
                  </thead>
                  <tbody>
                    {matched.rows.map((r, i) => (
                      <tr
                        key={`${r.line}:${i}`}
                        className="border-t border-gray-100"
                      >
                        <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                        <td className="px-3 py-2">
                          <div className="font-medium text-gray-900">
                            {r.user?.full_name || r.name || '—'}
                          </div>
                          {r.user?.username && (
                            <div className="text-xs text-gray-400">
                              @{r.user.username}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-2 text-right">
                          {r.amount != null ? formatCurrency(r.amount) : '—'}
                        </td>
                        <td className="px-3 py-2">
                          {r.appliedFrom || '—'}
                          {r.jointWith > 1 && (
                            <span className="ml-1 text-xs text-indigo-600">
                              (joint · {r.jointWith})
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 font-mono text-xs">
                          {r.applicationNumber || '—'}
                        </td>
                        <td className={`px-3 py-2 ${STATUS_STYLE[r.status]}`}>
                          <div className="font-medium">
                            {STATUS_LABEL[r.status]}
                          </div>
                          {r.status === 'ok' &&
                            (!matched.restricted ||
                              matched.restricted.has(r.user.id)) && (
                              <div className="text-xs text-amber-700">
                                {matched.restricted
                                  ? 'Zero deposit · admin override will be recorded'
                                  : 'Deposit check unavailable'}
                              </div>
                            )}
                          {r.message && (
                            <div className="text-xs">{r.message}</div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2 px-6 py-4 border-t border-gray-100">
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="btn btn-secondary btn-sm"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleCheck}
            disabled={checking || saving || !text.trim()}
            className="btn btn-secondary btn-sm"
          >
            {checking ? <span className="spinner" /> : null} Check
          </button>
          <button
            type="button"
            onClick={handleAdd}
            disabled={saving || !summary || summary.ok === 0}
            className="btn btn-primary btn-sm"
          >
            {saving ? <span className="spinner" /> : null}
            {summary
              ? ` Add ${summary.ok} participant${summary.ok === 1 ? '' : 's'}`
              : ' Add participants'}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
