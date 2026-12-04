import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LogoMark } from '../../components/brand/Brand'

const COOLDOWN_SECONDS = 60
const FIELD =
  'w-full px-3.5 py-2.5 text-slate-900 border rounded-lg text-sm placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors disabled:bg-slate-50 disabled:text-slate-500'

export default function ForgotPassword() {
  const { requestPasswordReset } = useAuth()
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState('')
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)
  const [sentTo, setSentTo] = useState('')
  const [cooldown, setCooldown] = useState(0)

  // count down before the user may ask for another email (Supabase also limits how often it sends)
  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  const send = async () => {
    const clean = email.trim()
    if (!clean) {
      setEmailError('Email is required')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setEmailError('Invalid email address')
      return
    }
    setLoading(true)
    setApiError('')
    try {
      const { error } = await requestPasswordReset(clean)
      if (error) {
        // Shown to the developer in the browser console; users only see the friendly message below
        console.error(
          'Password reset email failed:',
          error.status,
          error.code,
          error.message,
        )
        const limited = /rate|too many|seconds/i.test(error.message || '')
        setApiError(
          limited
            ? 'Too many requests. Please wait a minute and try again.'
            : 'We could not send the email. Please try again.',
        )
        return
      }
      // Same message whether or not the address has an account, so this page cannot be used to find out who is registered
      setSentTo(clean)
      setCooldown(COOLDOWN_SECONDS)
    } catch {
      setApiError('Unexpected error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    send()
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16 sm:py-24 bg-[#f8fafc]">
      <div className="w-full max-w-[460px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-slide-up">
        <div className="p-8 sm:p-10">
          <div className="flex justify-center mb-6">
            <LogoMark
              size="w-14 h-14"
              iconSize="w-7 h-7"
              className="!rounded-2xl"
            />
          </div>

          {sentTo ? (
            <div className="text-center">
              <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                Check your email
              </h1>
              <p className="text-[15px] text-slate-500 mt-2">
                If{' '}
                <span className="font-semibold text-slate-700 break-all">
                  {sentTo}
                </span>{' '}
                has an account, we&apos;ve sent a link to reset the password.
                The link works for a limited time.
              </p>
              <p className="text-xs text-slate-400 mt-4">
                Nothing in your inbox? Check the spam folder, or request another
                link.
              </p>
              <button
                type="button"
                onClick={send}
                disabled={loading || cooldown > 0}
                className="mt-6 w-full py-3 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-sm rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading
                  ? 'Sending…'
                  : cooldown > 0
                    ? `Send again in ${cooldown}s`
                    : 'Send the link again'}
              </button>
              {apiError && (
                <div className="flex items-start gap-3 p-3.5 mt-4 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200 text-left">
                  <span>⚠</span>
                  <span>{apiError}</span>
                </div>
              )}
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
                  Forgot password?
                </h1>
                <p className="text-[15px] text-slate-500 mt-2">
                  Enter your email and we&apos;ll send you a link to set a new
                  one.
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
                    htmlFor="forgot-email"
                    className="block text-sm font-medium text-slate-700 mb-1.5"
                  >
                    Email address <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    autoFocus
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value)
                      setEmailError('')
                      setApiError('')
                    }}
                    className={`${FIELD} ${emailError ? 'border-red-400 focus:ring-red-500 focus:border-red-500' : 'border-slate-300'}`}
                    placeholder="you@example.com"
                    disabled={loading}
                  />
                  {emailError && (
                    <p className="text-xs text-red-600 mt-1">{emailError}</p>
                  )}
                </div>
                <button
                  id="forgot-submit"
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-base rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <span className="spinner" />
                      Sending…
                    </>
                  ) : (
                    'Send reset link'
                  )}
                </button>
              </form>
            </>
          )}
        </div>

        <div className="px-8 py-5 bg-slate-50/50 border-t border-slate-100 text-center text-sm text-slate-600">
          Remembered it?{' '}
          <Link
            to="/login"
            className="text-emerald-600 font-semibold hover:text-emerald-700 transition-colors"
          >
            Back to sign in
          </Link>
        </div>
      </div>
    </div>
  )
}
