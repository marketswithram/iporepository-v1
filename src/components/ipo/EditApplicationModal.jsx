import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { restrictedInvestors } from '../../services/depositService'
import {
  getAssignableUsers,
  updateIpoParticipation,
} from '../../services/ipoService'
import {
  formatCurrency,
  formatDateTime,
  getIpoStatusBadgeClass,
  getIpoStatusLabel,
} from '../../utils/formatters'
import {
  deriveParticipationType,
  typeLabel,
  validateApplicationNumber,
  parseAmount,
  suggestApplicationNumber,
  describeEditChanges,
  summarizeEdit,
} from '../../utils/applicationEdit'
import UserPicker from './UserPicker'

/**
 * The admin's "Edit application" popup (/admin/ipos/:ipoId -> Edit).
 * Change the investor, the applied-from user (both are search dropdowns of all users), the amount and the
 * application number / PAN. Saving updates the single application row, so the removed user no longer has
 * it and the added user has it exactly as if they had applied themselves from their portal.
 */
const at = (user) =>
  user?.username ? `@${user.username}` : user?.full_name || 'this user'

function buildOriginal(p, ipo) {
  const holderProfile = p.profiles ?? null
  const investorProfile =
    p.investor ?? (p.investor_user_id === p.user_id ? holderProfile : null)
  return {
    holder: {
      id: p.user_id,
      username: holderProfile?.username ?? null,
      full_name: holderProfile?.full_name ?? null,
    },
    investor: {
      id: p.investor_user_id ?? p.user_id,
      username: investorProfile?.username ?? null,
      full_name: investorProfile?.full_name ?? null,
    },
    applicationNumber: p.application_number ?? '',
    amount: p.amount_contributed ?? ipo?.ipo_price ?? null,
  }
}

export default function EditApplicationModal({
  participation,
  ipo,
  takenUserIds = [],
  onClose,
  onSaved,
}) {
  const [orig] = useState(() => buildOriginal(participation, ipo))
  const [holder, setHolder] = useState(orig.holder)
  const [investor, setInvestor] = useState(orig.investor)
  const [warning, setWarning] = useState(null)
  const investorId = investor?.id
  useEffect(() => {
    if (!investorId || investorId === orig.investor.id) return
    let active = true
    restrictedInvestors([investorId])
      .then((ids) => {
        if (active) setWarning(ids.has(investorId) ? investorId : null)
      })
      .catch(() => {
        if (active) setWarning(null)
      })
    return () => {
      active = false
    }
  }, [investorId, orig.investor.id])
  const [appNo, setAppNo] = useState(orig.applicationNumber)
  const [appNoTouched, setAppNoTouched] = useState(false) // true once the admin typed a number themselves
  const [appNoNote, setAppNoNote] = useState('') // '' | 'pan' | 'no-pan'
  const [amountText, setAmountText] = useState(
    orig.amount !== null && orig.amount !== undefined
      ? String(Number(orig.amount))
      : '',
  )
  const [users, setUsers] = useState([])
  const [usersLoading, setUsersLoading] = useState(true)
  const [usersError, setUsersError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [stale, setStale] = useState(false) // the application changed or vanished while the popup was open
  const dialogRef = useRef(null) // one application per user per IPO: these users already have one, so they cannot be chosen as applied-from
  const taken = new Set(takenUserIds) // All users for the two search boxes
  useEffect(() => {
    let alive = true
    getAssignableUsers()
      .then((list) => {
        if (alive) setUsers(list)
      })
      .catch((err) => {
        if (alive) setUsersError(err?.message ?? 'Could not load the users.')
      })
      .finally(() => {
        if (alive) setUsersLoading(false)
      })
    return () => {
      alive = false
    }
  }, [reloadKey]) // The page behind must not scroll; focus the popup so Escape works
  useEffect(() => {
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialogRef.current?.focus()
    return () => {
      document.body.style.overflow = previous
    }
  }, []) // The same person with the PAN from the users list (the application row does not carry the PAN)
  const withDetails = (user) =>
    user ? (users.find((u) => u.id === user.id) ?? user) : null
  const holderFull = withDetails(holder)
  const investorFull = withDetails(investor)
  const pickHolder = (user) => {
    setHolder(user)
    const suggestion = suggestApplicationNumber({
      touched: appNoTouched,
      current: appNo,
      original: orig.applicationNumber,
      originalHolderId: orig.holder.id,
      holder: user,
    })
    setAppNo(suggestion.value)
    setAppNoNote(suggestion.note)
  }
  const type = deriveParticipationType(holder?.id, investor?.id)
  const amount = parseAmount(amountText)
  const appNoError = validateApplicationNumber(appNo)
  const amountError = amount === null ? 'Enter an amount above zero' : ''
  const changes = describeEditChanges(orig, {
    holder: holderFull,
    investor: investorFull,
    applicationNumber: appNo,
    amount: amount ?? orig.amount, // an invalid amount is explained at the field, not in this list
  })
  const blockedReason =
    !holder || !investor
      ? 'Choose both the investor and the applied-from user.'
      : appNoError ||
        amountError ||
        (changes.length === 0 ? 'Nothing has changed yet.' : '')
  const canSave = !blockedReason && !saving
  const close = () => {
    if (!saving) onClose(stale)
  }
  const handleSave = async () => {
    if (!canSave) return
    setSaving(true)
    setError('')
    try {
      const result = await updateIpoParticipation({
        participationId: participation.id,
        appliedFromUserId: holder.id,
        investorUserId: investor.id,
        applicationNumber: appNo.trim(),
        amountContributed: amount,
      })
      onSaved({
        result,
        changes,
        message: summarizeEdit(
          changes,
          orig.holder.full_name || at(orig.holder),
        ),
      })
    } catch (err) {
      const message = err?.message ?? 'Could not save the changes.'
      if (/not found/i.test(message)) setStale(true)
      setError(message)
    } finally {
      setSaving(false)
    }
  }
  const holderPan = holderFull?.pan_number || null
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
        aria-labelledby="edit-application-title"
        tabIndex={-1}
        onKeyDown={(e) => {
          if (e.key === 'Escape') close()
        }}
        className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl my-auto outline-none"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-gray-100">
          <div className="min-w-0">
            <h2
              id="edit-application-title"
              className="text-lg font-bold text-gray-900"
            >
              Edit application
            </h2>
            <p className="text-xs text-gray-500 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-medium text-gray-700">{ipo?.ipo_name}</span>
              <span className={getIpoStatusBadgeClass(ipo?.status)}>
                {getIpoStatusLabel(ipo?.status)}
              </span>
              <span>IPO price per lot {formatCurrency(ipo?.ipo_price)}</span>
              <span>Applied on {formatDateTime(participation.created_at)}</span>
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
        {/* Body */}
        <div className="px-6 py-5 space-y-5">
          {usersError && (
            <div className="alert-warning text-xs">
              <span> </span>
              <div className="flex-1">
                <p>{usersError}</p>
                <button
                  type="button"
                  className="underline font-medium mt-1"
                  onClick={() => {
                    setUsersError('')
                    setUsersLoading(true)
                    setReloadKey((k) => k + 1)
                  }}
                >
                  Try again
                </button>
              </div>
            </div>
          )}
          {warning && warning === investorId && (
            <p className="text-sm text-amber-800">
              This investor has a zero deposit balance. Saving will record an
              admin override.
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <UserPicker
              id="edit-investor"
              label="Investor name"
              required
              value={investorFull}
              onChange={setInvestor}
              users={users}
              loading={usersLoading}
              disabled={saving}
              hint="The actual investor: the money and the profit share are theirs. The application also shows in this user's portal."
              shortcut={
                holder && investor?.id !== holder.id
                  ? {
                      label: 'Same as applied from',
                      onClick: () => setInvestor(holderFull),
                    }
                  : null
              }
            />
            <UserPicker
              id="edit-applied-from"
              label="Applied from name"
              required
              value={holderFull}
              onChange={pickHolder}
              users={users}
              loading={usersLoading}
              disabled={saving}
              hint="The account / PAN used to apply. The application shows in this user's portal."
              unavailable={taken}
              unavailableLabel="Already applied"
              shortcut={
                investor &&
                holder?.id !== investor.id &&
                !taken.has(investor.id)
                  ? {
                      label: 'Same as investor',
                      onClick: () => pickHolder(investorFull),
                    }
                  : null
              }
            />
          </div>
          <p className="text-sm text-gray-700" data-testid="edit-type">
            <span className="text-gray-500">Type after saving: </span>
            <span className="font-semibold">{typeLabel(type)}</span>
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <label
                htmlFor="edit-amount"
                className="text-sm font-medium text-gray-700 block mb-1"
              >
                Amount (₹) <span className="text-red-500">*</span>
              </label>
              <input
                id="edit-amount"
                type="text"
                inputMode="decimal"
                value={amountText}
                disabled={saving}
                onChange={(e) => setAmountText(e.target.value)}
                className={`input input-sm w-full ${amountError ? 'input-error' : ''}`}
              />
              {amountError ? (
                <p className="error-msg">{amountError}</p>
              ) : (
                <p className="text-xs text-gray-500 mt-1">
                  Money contributed for this application. IPO price per lot is{' '}
                  {formatCurrency(ipo?.ipo_price)}.
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="edit-application-number"
                className="text-sm font-medium text-gray-700 block mb-1"
              >
                Application No. / PAN <span className="text-red-500">*</span>
              </label>
              <input
                id="edit-application-number"
                type="text"
                value={appNo}
                disabled={saving}
                onChange={(e) => {
                  setAppNo(e.target.value)
                  setAppNoTouched(true)
                  setAppNoNote('')
                }}
                className={`input input-sm w-full font-mono ${appNoError ? 'input-error' : ''}`}
              />
              {appNoError ? (
                <p className="error-msg">{appNoError}</p>
              ) : appNoNote === 'pan' ? (
                <p className="text-xs text-gray-500 mt-1">
                  Filled from {at(holderFull)}&apos;s profile PAN. You can type
                  a different number.
                </p>
              ) : appNoNote === 'no-pan' ? (
                <p className="text-xs text-amber-700 mt-1">
                  {at(holderFull)} has no PAN on their profile. Check that this
                  number belongs to them.
                </p>
              ) : holderPan && appNo.trim() !== holderPan ? (
                <p className="text-xs text-gray-500 mt-1">
                  {at(holderFull)}&apos;s profile PAN is{' '}
                  <span className="font-mono">{holderPan}</span>.{' '}
                  <button
                    type="button"
                    className="text-indigo-600 hover:underline font-medium"
                    onClick={() => {
                      setAppNo(holderPan)
                      setAppNoNote('pan')
                    }}
                  >
                    Use it
                  </button>
                </p>
              ) : (
                <p className="text-xs text-gray-500 mt-1">
                  3 to 50 characters: letters, numbers, / _ - only.
                </p>
              )}
            </div>
          </div>
          {/* What will change */}
          <div
            className="rounded-xl border border-gray-200 bg-gray-50 p-4"
            data-testid="edit-changes"
          >
            <h3 className="text-sm font-semibold text-gray-800 mb-2">
              What will change
            </h3>
            {changes.length === 0 ? (
              <p className="text-sm text-gray-500">
                Nothing yet. Change a name, the amount or the application
                number.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {changes.map((c) => (
                  <li key={c.key} className="text-sm" data-change={c.key}>
                    <span className="font-semibold text-gray-900">
                      {c.label}:{' '}
                    </span>
                    <span className="text-gray-500 line-through decoration-gray-300">
                      {c.from}
                    </span>
                    <span className="mx-1.5 text-gray-400" aria-hidden="true">
                      →
                    </span>
                    <span className="font-medium text-indigo-700">{c.to}</span>
                    {c.effects.length > 0 && (
                      <ul className="mt-1 ml-5 list-disc text-xs text-gray-600 space-y-0.5">
                        {c.effects.map((effect, i) => (
                          <li key={i}>{effect}</li>
                        ))}
                      </ul>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {error && (
            <div className="alert-error text-sm" role="alert">
              <span> </span>
              <span>{error}</span>
            </div>
          )}
        </div>
        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 px-6 py-4 border-t border-gray-100 bg-gray-50/60 rounded-b-2xl">
          {blockedReason && !saving && (
            <p
              className="text-xs text-gray-500 sm:mr-auto"
              data-testid="edit-blocked-reason"
            >
              {blockedReason}
            </p>
          )}
          <button
            type="button"
            onClick={close}
            disabled={saving}
            className="btn btn-secondary"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={!canSave}
            className="btn bg-indigo-600 text-white hover:bg-indigo-700"
          >
            {saving ? (
              <>
                <span className="spinner" />
                Saving…
              </>
            ) : (
              'Save changes'
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
