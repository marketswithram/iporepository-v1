import { useEffect, useState } from 'react'
import { myDepositBalance } from '../../services/depositService'
import { useAuth } from '../../context/AuthContext'
import { updateMyPan } from '../../services/ipoService'
import { formatCurrency, formatDateTime } from '../../utils/formatters'
import { isValidPan, normalizePan } from '../../utils/pan'

export default function UserProfile() {
  const { profile, refreshProfile, changePassword } = useAuth()
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' })
  const [pwErrors, setPwErrors] = useState({})
  const [pwSaving, setPwSaving] = useState(false)
  const [pwError, setPwError] = useState('')
  const [pwMsg, setPwMsg] = useState('')
  const [panInput, setPanInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [panError, setPanError] = useState('')
  const [panMsg, setPanMsg] = useState('')

  const [deposit, setDeposit] = useState(null)
  const memberId = profile?.id

  useEffect(() => {
    if (!memberId) return
    let active = true
    myDepositBalance()
      .then((balance) => {
        if (active) setDeposit({ memberId, balance })
      })
      .catch(() => {
        if (active) setDeposit(null)
      })
    return () => {
      active = false
    }
  }, [memberId])

  if (!profile) return null

  const handleSavePan = async (e) => {
    e.preventDefault()
    setPanError('')
    setPanMsg('')
    const pan = normalizePan(panInput)
    if (!pan) {
      setPanError('Enter your PAN number.')
      return
    }
    if (!isValidPan(pan)) {
      setPanError(
        'Invalid PAN. Format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)',
      )
      return
    }
    setSaving(true)
    try {
      await updateMyPan(pan)
      await refreshProfile()
      setPanInput('')
      setPanMsg(
        'PAN saved. It will now be used as your application number when you apply for IPOs.',
      )
    } catch (err) {
      setPanError(err?.message ?? 'Could not save PAN. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const setPwField = (field) => (e) => {
    setPw((p) => ({ ...p, [field]: e.target.value }))
    setPwErrors((p) => ({ ...p, [field]: '' }))
    setPwError('')
    setPwMsg('')
  }

  const handleChangePassword = async (e) => {
    e.preventDefault()
    setPwError('')
    setPwMsg('')
    const errs = {}
    if (!pw.current) errs.current = 'Enter your current password'
    if (!pw.next) errs.next = 'Enter a new password'
    else if (pw.next.length < 8) errs.next = 'Min 8 characters'
    else if (pw.next === pw.current)
      errs.next = 'The new password must be different from the current one'
    if (!pw.confirm) errs.confirm = 'Please confirm the new password'
    else if (pw.next && pw.next !== pw.confirm)
      errs.confirm = 'Passwords do not match'
    if (Object.keys(errs).length) {
      setPwErrors(errs)
      return
    }

    setPwSaving(true)
    try {
      const { error } = await changePassword({
        currentPassword: pw.current,
        newPassword: pw.next,
      })
      if (error) {
        setPwError(
          /same|different/i.test(error.message || '')
            ? 'The new password must be different from the current one.'
            : error.message ||
                'Could not change your password. Please try again.',
        )
        return
      }
      setPw({ current: '', next: '', confirm: '' })
      setPwMsg('Your password has been changed.')
    } catch {
      setPwError('Unexpected error. Please try again.')
    } finally {
      setPwSaving(false)
    }
  }

  const pwInput = (hasError) =>
    `w-full rounded-xl border bg-white text-slate-800 placeholder-slate-400 text-sm px-4 py-2.5 focus:outline-none focus:ring-1 disabled:bg-slate-50 ${
      hasError
        ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
        : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-600'
    }`

  const rows = [
    ['Username', profile.username],
    ['Full Name', profile.full_name],
    ['Email', profile.email],
    ['PAN Number', profile.pan_number || 'Not added'],
    ['Role', profile.role],
    ['Status', profile.is_active ? 'Active' : 'Inactive'],
    ...(deposit?.memberId === memberId && deposit.balance != null
      ? [['Refundable Deposit', formatCurrency(deposit.balance)]]
      : []),
    ['Member Since', formatDateTime(profile.created_at)],
  ]

  return (
    <div
      className="px-6 py-10 animate-fade-in"
      data-purpose="profile-page-content"
    >
      {' '}
      <div className="max-w-2xl mx-auto space-y-6">
        {' '}
        <div className="text-center pb-2">
          {' '}
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            My Profile{' '}
          </h1>{' '}
        </div>
        {/* Hero card */}{' '}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card-subtle p-6 flex items-center gap-5">
          {' '}
          <div className="w-16 h-16 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-2xl flex-shrink-0 shadow-sm">
            {profile.full_name?.[0]?.toUpperCase()}{' '}
          </div>{' '}
          <div className="min-w-0">
            {' '}
            <h2 className="text-lg font-bold text-slate-900 leading-tight truncate">
              {profile.full_name}{' '}
            </h2>{' '}
            <p className="text-sm text-slate-500 font-medium">
              @{profile.username}{' '}
            </p>{' '}
            <div className="mt-2">
              {' '}
              <span
                className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  profile.role === 'admin'
                    ? 'bg-purple-50 text-purple-700 border-purple-100'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                }`}
              >
                {profile.role}{' '}
              </span>{' '}
            </div>{' '}
          </div>{' '}
        </section>
        {/* Account details */}{' '}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card-subtle overflow-hidden">
          {' '}
          <div className="px-6 py-5 border-b border-slate-100">
            {' '}
            <h2 className="text-base font-bold text-slate-900">
              Account Details{' '}
            </h2>{' '}
          </div>{' '}
          <div className="divide-y divide-slate-100 text-sm">
            {' '}
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                {' '}
                <span className="text-slate-500 font-medium">{label}</span>{' '}
                <span
                  className={`text-right break-all ${
                    label === 'PAN Number' && !profile.pan_number
                      ? 'text-slate-400 font-normal'
                      : `text-slate-900 font-bold ${label === 'PAN Number' ? 'tracking-wide' : ''}`
                  }`}
                >
                  {value}{' '}
                </span>{' '}
              </div>
            ))}{' '}
          </div>{' '}
        </section>
        {/* PAN */}{' '}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card-subtle p-6">
          {' '}
          <h2 className="text-base font-bold text-slate-900 mb-2">
            {' '}
            {profile.pan_number ? 'Update PAN Number' : 'Add PAN Number'}{' '}
          </h2>{' '}
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            Optional. When your profile has a PAN, it is filled in as your
            application number when you apply for an IPO, so you don&apos;t have
            to type one each time.{' '}
          </p>{' '}
          {panError && (
            <div className="flex items-start gap-3 p-3.5 mb-4 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
              <span> </span>
              <span>{panError}</span>{' '}
            </div>
          )}{' '}
          {panMsg && (
            <div className="flex items-start gap-3 p-3.5 mb-4 rounded-lg text-xs bg-emerald-50 text-emerald-800 border border-emerald-100">
              <span>✓</span>
              <span>{panMsg}</span>{' '}
            </div>
          )}{' '}
          <form
            onSubmit={handleSavePan}
            noValidate
            className="flex items-center gap-3"
          >
            {' '}
            <input
              id="profile-pan"
              type="text"
              value={panInput}
              onChange={(e) => {
                setPanInput(e.target.value.toUpperCase())
                setPanError('')
                setPanMsg('')
              }}
              maxLength={10}
              autoComplete="off"
              placeholder="ABCDE1234F"
              disabled={saving}
              className={`flex-1 min-w-0 rounded-xl border bg-white text-slate-800 uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal placeholder-slate-400 text-sm px-4 py-2.5 focus:outline-none focus:ring-1 disabled:bg-slate-50 ${
                panError
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-500'
                  : 'border-slate-200 focus:border-emerald-600 focus:ring-emerald-600'
              }`}
            />{' '}
            <button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-sm px-6 py-2.5 rounded-xl transition-colors shadow-sm shadow-emerald-200/50 flex-shrink-0 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {' '}
              {saving ? (
                <>
                  <span className="spinner" />
                  Saving…{' '}
                </>
              ) : (
                'Save PAN'
              )}{' '}
            </button>{' '}
          </form>{' '}
        </section>
        {/* Change password */}{' '}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card-subtle p-6">
          {' '}
          <h2 className="text-base font-bold text-slate-900 mb-2">
            Change Password{' '}
          </h2>{' '}
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            Enter your current password, then choose a new one (at least 8
            characters). Forgot your current password? Sign out and use
            &quot;Forgot password?&quot; on the sign-in page.{' '}
          </p>{' '}
          {pwError && (
            <div className="flex items-start gap-3 p-3.5 mb-4 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
              <span> </span>
              <span>{pwError}</span>{' '}
            </div>
          )}{' '}
          {pwMsg && (
            <div className="flex items-start gap-3 p-3.5 mb-4 rounded-lg text-xs bg-emerald-50 text-emerald-800 border border-emerald-100">
              <span>✓</span>
              <span>{pwMsg}</span>{' '}
            </div>
          )}{' '}
          <form
            onSubmit={handleChangePassword}
            noValidate
            className="space-y-4"
          >
            {' '}
            <div>
              {' '}
              <label
                htmlFor="profile-current-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Current password{' '}
              </label>{' '}
              <input
                id="profile-current-password"
                type="password"
                autoComplete="current-password"
                value={pw.current}
                onChange={setPwField('current')}
                disabled={pwSaving}
                className={pwInput(pwErrors.current)}
              />{' '}
              {pwErrors.current && (
                <p className="text-xs text-red-600 mt-1">{pwErrors.current}</p>
              )}{' '}
            </div>{' '}
            <div>
              {' '}
              <label
                htmlFor="profile-new-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                New password{' '}
              </label>{' '}
              <input
                id="profile-new-password"
                type="password"
                autoComplete="new-password"
                value={pw.next}
                onChange={setPwField('next')}
                disabled={pwSaving}
                placeholder="At least 8 characters"
                className={pwInput(pwErrors.next)}
              />{' '}
              {pwErrors.next && (
                <p className="text-xs text-red-600 mt-1">{pwErrors.next}</p>
              )}{' '}
            </div>{' '}
            <div>
              {' '}
              <label
                htmlFor="profile-confirm-password"
                className="block text-sm font-medium text-slate-700 mb-1"
              >
                Confirm new password{' '}
              </label>{' '}
              <input
                id="profile-confirm-password"
                type="password"
                autoComplete="new-password"
                value={pw.confirm}
                onChange={setPwField('confirm')}
                disabled={pwSaving}
                placeholder="Re-enter new password"
                className={pwInput(pwErrors.confirm)}
              />{' '}
              {pwErrors.confirm && (
                <p className="text-xs text-red-600 mt-1">{pwErrors.confirm}</p>
              )}{' '}
            </div>{' '}
            <button
              type="submit"
              disabled={pwSaving}
              className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-sm px-6 py-2.5 rounded-xl transition-colors shadow-sm shadow-emerald-200/50 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer"
            >
              {' '}
              {pwSaving ? (
                <>
                  <span className="spinner" />
                  Updating…{' '}
                </>
              ) : (
                'Change Password'
              )}{' '}
            </button>{' '}
          </form>{' '}
        </section>
        {/* Info banner */}{' '}
        <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl px-5 py-3.5 text-center">
          {' '}
          <p className="text-xs font-medium text-emerald-800">
            To update any other profile information, please contact the
            administrator.{' '}
          </p>{' '}
        </div>{' '}
      </div>{' '}
    </div>
  )
}
