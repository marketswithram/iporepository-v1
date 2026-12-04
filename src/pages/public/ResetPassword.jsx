import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LogoMark } from '../../components/brand/Brand'

const MIN_LENGTH = 8
const FIELD =
  'w-full px-3.5 py-2.5 text-slate-900 border rounded-lg text-sm placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors disabled:bg-slate-50 disabled:text-slate-500'

function Shell({ children }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16 sm:py-24 bg-[#f8fafc]">
      <div className="w-full max-w-[460px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-slide-up">
        {children}
      </div>
    </div>
  )
}

export default function ResetPassword() {
  const {
    loading: authLoading,
    session,
    isPasswordRecovery,
    updatePassword,
    signOut,
  } = useAuth()
  const navigate = useNavigate()

  // A link that expired or was already used comes back with an error in the address (read once, on first render)
  const [linkExpired] = useState(() =>
    /error_code=otp_expired|error=access_denied/.test(
      window.location.hash + window.location.search,
    ),
  )

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [saving, setSaving] = useState(false)

  if (authLoading) {
    return (
      <Shell>
        <div className="p-10 flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-slate-500">Checking your link…</p>
        </div>
      </Shell>
    )
  }

  // Not opened from the email link (or the link is expired / used): explain and offer a new link
  if (linkExpired || !isPasswordRecovery || !session) {
    return (
      <Shell>
        <div className="p-8 sm:p-10 text-center">
          <div className="w-14 h-14 rounded-full bg-amber-50 border border-amber-100 text-amber-600 flex items-center justify-center mx-auto mb-5 text-2xl">
            ⏱
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            {linkExpired ? 'This link has expired' : 'Reset link needed'}
          </h1>
          <p className="text-[15px] text-slate-500 mt-2">
            {linkExpired
              ? 'Reset links work once and only for a limited time. Request a new one to continue.'
              : 'Open the link from your password-reset email, or request a new one.'}
          </p>
          <Link
            to="/forgot-password"
            className="mt-6 inline-flex items-center justify-center w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-sm rounded-lg transition-colors shadow-sm"
          >
            Request a new link
          </Link>
          <p className="mt-4 text-sm text-slate-500">
            <Link
              to="/login"
              className="text-emerald-600 font-semibold hover:text-emerald-700"
            >
              Back to sign in
            </Link>
          </p>
        </div>
      </Shell>
    )
  }

  const validate = () => {
    const e = {}
    if (!password) e.password = 'New password is required'
    else if (password.length < MIN_LENGTH)
      e.password = `Min ${MIN_LENGTH} characters`
    if (!confirm) e.confirm = 'Please confirm your password'
    else if (password !== confirm) e.confirm = 'Passwords do not match'
    return e
  }

  const handleSubmit = async (ev) => {
    ev.preventDefault()
    setApiError('')
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setSaving(true)
    try {
      const { error } = await updatePassword(password)
      if (error) {
        setApiError(
          /same|different/i.test(error.message || '')
            ? 'Your new password must be different from the old one.'
            : error.message ||
                'Could not update your password. Please try again.',
        )
        return
      }
      // End the recovery session so the user signs in fresh with the new password
      await signOut()
      navigate('/login', {
        replace: true,
        state: {
          notice:
            'Your password has been updated. Please sign in with your new password.',
        },
      })
    } catch {
      setApiError('Unexpected error. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Shell>
      <div className="p-8 sm:p-10">
        <div className="flex justify-center mb-6">
          <LogoMark
            size="w-14 h-14"
            iconSize="w-7 h-7"
            className="!rounded-2xl"
          />
        </div>
        <div className="text-center mb-8">
          <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
            Set a new password
          </h1>
          <p className="text-[15px] text-slate-500 mt-2">
            Choose a password you haven&apos;t used before.
          </p>
        </div>

        {apiError && (
          <div className="flex items-start gap-3 p-3.5 mb-5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
            <span>⚠</span>
            <span>{apiError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <div>
            <label
              htmlFor="reset-password"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              New password <span className="text-red-500">*</span>
            </label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              autoFocus
              value={password}
              onChange={(e) => {
                setPassword(e.target.value)
                setErrors((p) => ({ ...p, password: '' }))
                setApiError('')
              }}
              className={`${FIELD} ${errors.password ? 'border-red-400 focus:ring-red-500 focus:border-red-500' : 'border-slate-300'}`}
              placeholder={`At least ${MIN_LENGTH} characters`}
              disabled={saving}
            />
            {errors.password && (
              <p className="text-xs text-red-600 mt-1">{errors.password}</p>
            )}
          </div>
          <div>
            <label
              htmlFor="reset-confirm"
              className="block text-sm font-medium text-slate-700 mb-1.5"
            >
              Confirm new password <span className="text-red-500">*</span>
            </label>
            <input
              id="reset-confirm"
              type="password"
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => {
                setConfirm(e.target.value)
                setErrors((p) => ({ ...p, confirm: '' }))
                setApiError('')
              }}
              className={`${FIELD} ${errors.confirm ? 'border-red-400 focus:ring-red-500 focus:border-red-500' : 'border-slate-300'}`}
              placeholder="Re-enter password"
              disabled={saving}
            />
            {errors.confirm && (
              <p className="text-xs text-red-600 mt-1">{errors.confirm}</p>
            )}
          </div>
          <button
            id="reset-submit"
            type="submit"
            disabled={saving}
            className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-base rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
          >
            {saving ? (
              <>
                <span className="spinner" />
                Saving…
              </>
            ) : (
              'Update password'
            )}
          </button>
        </form>
      </div>
    </Shell>
  )
}
