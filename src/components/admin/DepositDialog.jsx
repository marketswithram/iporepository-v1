import { useEffect, useRef, useState } from 'react'
import { changeDeposit } from '../../services/depositService'
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
} from '../../utils/adminUi'
import { formatCurrency } from '../../utils/formatters'
import { todayIso } from '../../utils/ipoCalendar'

export default function DepositDialog({ member, kind, onClose, onSaved }) {
  const dialog = useRef(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [amount, setAmount] = useState(
    kind === 'REQUIRE' ? String(member.required_amount) : '',
  )
  const refund = kind === 'REFUND'
  const payment = refund || kind === 'RECEIVE'
  const title = refund
    ? 'Record refund'
    : payment
      ? 'Record payment'
      : 'Edit required amount'
  const today = todayIso()
  const fullRefund = refund && Number(amount) === member.balance

  useEffect(() => {
    const el = dialog.current
    el.showModal()
    return () => el.close()
  }, [])

  async function submit(e) {
    e.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await changeDeposit(
        member,
        kind,
        amount,
        Object.fromEntries(new FormData(e.currentTarget)),
      )
      onSaved()
    } catch (err) {
      setError(
        err.message ||
          'Could not confirm this entry. Check the history before retrying.',
      )
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="deposit-action"
      onCancel={(e) => {
        e.preventDefault()
        if (!saving) onClose()
      }}
      className="w-[92vw] max-w-md rounded-2xl p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/50"
    >
      <form onSubmit={submit} className="p-6 space-y-4">
        <div>
          <h2 id="deposit-action" className="text-lg font-bold">
            {title}
          </h2>
          <p className="text-sm mt-1">
            {member.full_name} · @{member.username}
          </p>
          <p className="text-sm text-slate-600">
            Balance {formatCurrency(member.balance)} · Pending{' '}
            {formatCurrency(member.pending)}
          </p>
        </div>
        <fieldset disabled={saving} className="space-y-3 text-sm font-medium">
          <label className="block">
            Amount (₹)
            <input
              type="number"
              min="0.01"
              step="0.01"
              required
              max={refund ? member.balance : undefined}
              className={ADMIN_INPUT}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          {(refund || (payment && member.pending > 0)) && (
            <button
              type="button"
              className="text-emerald-700 underline"
              onClick={() =>
                setAmount(String(refund ? member.balance : member.pending))
              }
            >
              {refund ? 'Use full balance' : 'Use pending amount'}
            </button>
          )}
          {payment && (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  Transaction date
                  <input
                    className={ADMIN_INPUT}
                    name="date"
                    type="date"
                    required
                    min="1900-01-01"
                    max={today}
                    defaultValue={today}
                  />
                </label>
                <label>
                  Payment method
                  <select className={ADMIN_INPUT} name="method">
                    <option value="">Unspecified</option>
                    <option>UPI</option>
                    <option>Bank transfer</option>
                    <option>Cash</option>
                    <option>Other</option>
                  </select>
                </label>
              </div>
              <label className="block">
                Reference (optional)
                <input
                  className={ADMIN_INPUT}
                  name="reference"
                  maxLength={100}
                />
              </label>
            </>
          )}
          <label className="block">
            Remarks (optional)
            <textarea
              className={ADMIN_INPUT}
              name="remarks"
              rows={2}
              maxLength={500}
            />
          </label>
        </fieldset>
        <div className="text-xs leading-5 text-slate-600 rounded-lg bg-slate-50 p-3">
          {payment
            ? 'Only record money already transferred. This action does not move funds.'
            : 'Changing the required amount leaves the balance unchanged.'}
          {fullRefund && (
            <p className="font-semibold text-amber-800">
              A full refund keeps the deposit required and blocks new
              investments until a payment or exemption.
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-rose-700">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <button
            type="button"
            disabled={saving}
            className={ADMIN_BTN_SECONDARY}
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            className={ADMIN_BTN_PRIMARY}
            disabled={
              saving || (!payment && Number(amount) === member.required_amount)
            }
          >
            {saving ? 'Saving…' : payment ? title : 'Save amount'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
