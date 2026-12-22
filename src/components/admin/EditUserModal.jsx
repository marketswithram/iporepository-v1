import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useAuth } from '../../context/AuthContext'
import { adminUpdateUserProfile } from '../../services/ipoService'
import { changeDeposit, getDepositAccount } from '../../services/depositService'
import { formatCurrency } from '../../utils/formatters'
import { isValidPan, normalizePan } from '../../utils/pan'
import {
  ADMIN_BTN_PRIMARY,
  ADMIN_BTN_SECONDARY,
  ADMIN_INPUT,
} from '../../utils/adminUi'

const LABEL = 'block text-xs font-semibold text-slate-700 mb-1.5'
const ERR_INPUT = '!border-red-400 focus:!ring-red-500 focus:!border-red-500'
const ERR_MSG = 'text-xs text-red-600 mt-1.5'
const USERNAME_REGEX = /^[A-Za-z0-9._-]{3,30}$/

/** Admin dialog to edit a user's name, username and PAN. Calls onSaved(updatedProfile) after a save. */
export default function EditUserModal({ user, onClose, onSaved }) {
  const { profile, refreshProfile } = useAuth()
  const [form, setForm] = useState({
    fullName: user.full_name || '',
    username: user.username || '',
    panNumber: user.pan_number || '',
  })
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [saving, setSaving] = useState(false)
  const dialogRef = useRef(null)
  const [deposit, setDeposit] = useState(null)
  const [required, setRequired] = useState(false)
  const [target, setTarget] = useState('5000')
  const [depositError, setDepositError] = useState('')

  useEffect(() => {
    if (user.role !== 'user') return
    let active = true
    getDepositAccount(user.id)
      .then((account) => {
        if (!active) return
        setDeposit(account)
        setRequired(account.required_amount != null)
        setTarget(String(account.required_amount ?? 5000))
      })
      .catch(() => {
        if (active)
          setDepositError(
            'Deposit settings are unavailable. Reopen this form to retry.',
          )
      })
    return () => {
      active = false
    }
  }, [user.id, user.role])

  const close = () => {
    if (!saving) onClose()
  }

  useEffect(() => {
    dialogRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && close()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey) // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saving])

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }))
    setErrors((er) => ({ ...er, [key]: '' }))
    setApiError('')
  }

  const validate = () => {
    const er = {}
    const fullName = form.fullName.trim()
    const username = form.username.trim()
    const pan = normalizePan(form.panNumber)
    if (!fullName) er.fullName = 'Full name is required.'
    if (!username) er.username = 'Username is required.'
    else if (username !== user.username && !USERNAME_REGEX.test(username))
      er.username =
        '3–30 characters: letters, numbers, dot, underscore or hyphen.'
    if (pan && !isValidPan(pan))
      er.panNumber = 'Format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F).'
    setErrors(er)
    return Object.keys(er).length === 0
      ? { fullName, username, panNumber: pan }
      : null
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const values = validate()
    if (!values) return
    if (
      required &&
      (!/^\d+(\.\d{1,2})?$/.test(target) || Number(target) <= 0)
    ) {
      setApiError(
        'Enter a positive deposit amount with up to two decimal places.',
      )
      return
    }
    const changed =
      deposit && (required ? Number(target) : null) !== deposit.required_amount
    setSaving(true)
    setApiError('')
    let profileSaved = false
    try {
      let updated = user
      if (
        values.fullName !== user.full_name ||
        values.username !== user.username ||
        values.panNumber !== (user.pan_number ?? '')
      ) {
        updated = await adminUpdateUserProfile(user.id, values, profile?.id)
        profileSaved = true
      }
      if (changed) {
        await changeDeposit(
          deposit,
          required ? 'REQUIRE' : 'EXEMPT',
          required ? target : null,
        )
      }
      if (user.id === profile?.id) await refreshProfile?.()
      onSaved(updated)
    } catch (err) {
      setApiError(
        (profileSaved ? 'Profile saved. Deposit settings failed. ' : '') +
          (err?.message || 'Could not save changes.'),
      )
    } finally {
      setSaving(false)
    }
  }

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
        aria-labelledby="edit-user-title"
        tabIndex={-1}
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-white rounded-2xl shadow-xl border border-slate-200 outline-none"
      >
        <form onSubmit={handleSubmit} noValidate>
          <div className="px-6 pt-5 pb-4 border-b border-slate-100">
            <h2
              id="edit-user-title"
              className="text-base font-bold text-slate-900"
            >
              Edit User Profile
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              @{user.username} • {user.email}
            </p>
          </div>
          <div className="px-6 py-5 space-y-4">
            <div>
              <label className={LABEL} htmlFor="eu-fullname">
                Full Name
              </label>
              <input
                id="eu-fullname"
                className={`${ADMIN_INPUT} ${errors.fullName ? ERR_INPUT : ''}`}
                value={form.fullName}
                onChange={set('fullName')}
                disabled={saving}
              />
              {errors.fullName && <p className={ERR_MSG}>{errors.fullName}</p>}
            </div>
            <div>
              <label className={LABEL} htmlFor="eu-username">
                Username
              </label>
              <input
                id="eu-username"
                className={`${ADMIN_INPUT} ${errors.username ? ERR_INPUT : ''}`}
                value={form.username}
                onChange={set('username')}
                disabled={saving}
                autoComplete="off"
              />
              {errors.username && <p className={ERR_MSG}>{errors.username}</p>}
            </div>
            <div>
              <label className={LABEL} htmlFor="eu-pan">
                PAN Number{' '}
                <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                id="eu-pan"
                className={`${ADMIN_INPUT} uppercase tracking-wide ${errors.panNumber ? ERR_INPUT : ''}`}
                value={form.panNumber}
                onChange={set('panNumber')}
                disabled={saving}
                maxLength={10}
                placeholder="ABCDE1234F"
                autoComplete="off"
              />
              {errors.panNumber && (
                <p className={ERR_MSG}>{errors.panNumber}</p>
              )}
            </div>
            <div>
              <span className={LABEL}>Email</span>
              <p className="text-sm font-mono text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
                {user.email}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Email is the login ID and can't be changed here.
              </p>
            </div>
            {user.role === 'user' && (
              <fieldset
                className="rounded-xl bg-slate-50 p-3 space-y-2"
                disabled={saving}
              >
                <label className={LABEL} htmlFor="eu-deposit">
                  Refundable Deposit Required
                </label>
                {!deposit ? (
                  <p className="text-xs text-slate-600">
                    {depositError || 'Loading…'}
                  </p>
                ) : (
                  <>
                    <select
                      id="eu-deposit"
                      className={ADMIN_INPUT}
                      value={required ? 'yes' : 'no'}
                      onChange={(e) => setRequired(e.target.value === 'yes')}
                    >
                      <option value="no" disabled={deposit.balance > 0}>
                        No
                      </option>
                      <option value="yes">Yes</option>
                    </select>
                    {required && (
                      <>
                        <label htmlFor="eu-target" className={LABEL}>
                          Required amount (₹)
                        </label>
                        <input
                          id="eu-target"
                          className={ADMIN_INPUT}
                          type="number"
                          min="0.01"
                          step="0.01"
                          value={target}
                          onChange={(e) => setTarget(e.target.value)}
                        />
                        <p className="text-xs text-slate-600">
                          Balance {formatCurrency(deposit.balance)}. Record
                          payments in Security Deposits.{' '}
                          {deposit.balance > 0
                            ? ' Refund the balance before selecting No.'
                            : ' A payment is needed to invest.'}
                        </p>
                      </>
                    )}
                  </>
                )}
              </fieldset>
            )}
            {apiError && (
              <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                {apiError}
              </p>
            )}
          </div>
          <div className="px-6 py-4 border-t border-slate-100 flex justify-end gap-2">
            <button
              type="button"
              onClick={close}
              disabled={saving}
              className={ADMIN_BTN_SECONDARY}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={ADMIN_BTN_PRIMARY}
            >
              {saving ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body,
  )
}
