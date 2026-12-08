import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LogoMark } from '../../components/brand/Brand'
import { resolveRedirectTarget } from '../../utils/authRedirect'

const FIELD =
  'w-full px-3.5 py-2.5 text-slate-900 border rounded-lg text-sm placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors disabled:bg-slate-50 disabled:text-slate-500'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState('')

  const validate = () => {
    const e = {}
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Invalid email address'
    if (!form.password) e.password = 'Password is required'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setLoading(true)
    try {
      const { error } = await signIn({
        email: form.email.trim(),
        password: form.password,
      })
      if (error) {
        setApiError(
          error.message === 'Invalid login credentials'
            ? 'Incorrect email or password.'
            : error.message,
        )
        return
      }
      const target = resolveRedirectTarget(location)
      navigate(
        target && !target.startsWith('/admin') ? target : '/user/dashboard',
        { replace: true },
      )
    } catch {
      setApiError('Unexpected error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }))
    setErrors((p) => ({ ...p, [field]: '' }))
    setApiError('')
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

          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
              Welcome back
            </h1>
            <p className="text-[15px] text-slate-500 mt-2">
              Sign in to your IPO Tracer account
            </p>
          </div>

          {location.state?.notice && !apiError && (
            <div className="flex items-start gap-3 p-3.5 mb-5 rounded-lg text-sm bg-emerald-50 text-emerald-800 border border-emerald-100">
              <span>✓</span>
              <span>{location.state.notice}</span>
            </div>
          )}

          {apiError && (
            <div className="flex items-start gap-3 p-3.5 mb-5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
              <span>⚠</span>
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Email address <span className="text-red-500">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={set('email')}
                className={`${FIELD} ${errors.email ? 'border-red-400 focus:ring-red-500 focus:border-red-500' : 'border-slate-300'}`}
                placeholder="you@example.com"
                disabled={loading}
              />
              {errors.email && (
                <p className="text-xs text-red-600 mt-1">{errors.email}</p>
              )}
            </div>
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="login-password"
                  className="block text-sm font-medium text-slate-700"
                >
                  Password <span className="text-red-500">*</span>
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  Forgot password?
                </Link>
              </div>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={form.password}
                onChange={set('password')}
                className={`${FIELD} ${errors.password ? 'border-red-400 focus:ring-red-500 focus:border-red-500' : 'border-slate-300'}`}
                placeholder="••••••••"
                disabled={loading}
              />
              {errors.password && (
                <p className="text-xs text-red-600 mt-1">{errors.password}</p>
              )}
            </div>
            <div className="pt-2">
              <button
                id="login-submit"
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-base rounded-lg transition-colors shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Signing in…
                  </>
                ) : (
                  'Sign In'
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="px-8 py-5 bg-slate-50/50 border-t border-slate-100 text-center text-sm text-slate-600">
          Don't have an account?{' '}
          <Link
            to="/register"
            className="text-emerald-600 font-semibold hover:text-emerald-700 transition-colors"
          >
            Register here
          </Link>
        </div>
      </div>
    </div>
  )
}
