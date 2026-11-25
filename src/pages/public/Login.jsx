import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

<<<<<<< HEAD
const FIELD =
  'w-full px-3.5 py-2.5 text-slate-900 border rounded-lg text-sm placeholder-slate-400 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 transition-colors disabled:bg-slate-50 disabled:text-slate-500'

export default function Login() {
  const { signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({ email: '', password: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
=======
export default function Login() {
  const { signIn } = useAuth()
  const navigate   = useNavigate()
  const location   = useLocation()

  const [form,     setForm]     = useState({ email: '', password: '' })
  const [errors,   setErrors]   = useState({})
  const [loading,  setLoading]  = useState(false)
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
  const [apiError, setApiError] = useState('')

  const validate = () => {
    const e = {}
    if (!form.email.trim()) e.email = 'Email is required'
<<<<<<< HEAD
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Invalid email address'
=======
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email address'
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    if (!form.password) e.password = 'Password is required'
    return e
  }

  const handleSubmit = async (e) => {
<<<<<<< HEAD
    e.preventDefault()
    setApiError('')
    const errs = validate()
    if (Object.keys(errs).length) {
      setErrors(errs)
      return
    }
    setLoading(true)
    try {
      const { data, error } = await signIn({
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
      const from = location.state?.from?.pathname
      navigate(from || '/user/dashboard', { replace: true })
    } catch {
      setApiError('Unexpected error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => {
    setForm((p) => ({ ...p, [field]: e.target.value }))
    setErrors((p) => ({ ...p, [field]: '' }))
=======
    e.preventDefault(); setApiError('')
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const { data, error } = await signIn({ email: form.email.trim(), password: form.password })
      if (error) { setApiError(error.message === 'Invalid login credentials' ? 'Incorrect email or password.' : error.message); return }
      const from = location.state?.from?.pathname
      navigate(from || '/user/dashboard', { replace: true })
    } catch { setApiError('Unexpected error. Please try again.') }
    finally { setLoading(false) }
  }

  const set = (field) => (e) => {
    setForm(p => ({ ...p, [field]: e.target.value }))
    setErrors(p => ({ ...p, [field]: '' }))
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
    setApiError('')
  }

  return (
<<<<<<< HEAD
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-16 sm:py-24 bg-[#f8fafc]">
      <div className="w-full max-w-[460px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-slide-up">
        <div className="p-8 sm:p-10">
          <div className="flex justify-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-emerald-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-emerald-600/20">
              IPO
            </div>
          </div>

          <div className="text-center mb-8">
            <h1 className="text-2xl sm:text-[28px] font-bold text-slate-900 tracking-tight">
              Welcome back
            </h1>
            <p className="text-[15px] text-slate-500 mt-2">
              Sign in to your IPO Tracker account
            </p>
          </div>

          {apiError && (
            <div className="flex items-start gap-3 p-3.5 mb-5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
              <span> </span>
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
              <label
                htmlFor="login-password"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Password <span className="text-red-500">*</span>
              </label>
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
=======
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gray-50">
      <div className="w-full max-w-md animate-slide-up">
        <div className="card">
          <div className="card-header text-center py-6">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-3">
              <span className="text-white font-bold text-lg">IPO</span>
            </div>
            <h1 className="text-xl font-bold text-gray-900">Welcome back</h1>
            <p className="text-sm text-gray-500 mt-1">Sign in to your IPO Tracker account</p>
          </div>
          <div className="card-body">
            {apiError && <div className="alert-error mb-4"><span>⚠</span><span>{apiError}</span></div>}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="login-email" className="label label-required">Email address</label>
                <input id="login-email" type="email" autoComplete="email" value={form.email} onChange={set('email')}
                  className={`input ${errors.email ? 'input-error' : ''}`} placeholder="you@example.com" disabled={loading} />
                {errors.email && <p className="error-msg">{errors.email}</p>}
              </div>
              <div>
                <label htmlFor="login-password" className="label label-required">Password</label>
                <input id="login-password" type="password" autoComplete="current-password" value={form.password} onChange={set('password')}
                  className={`input ${errors.password ? 'input-error' : ''}`} placeholder="••••••••" disabled={loading} />
                {errors.password && <p className="error-msg">{errors.password}</p>}
              </div>
              <button id="login-submit" type="submit" disabled={loading} className="btn btn-primary w-full btn-lg mt-2">
                {loading ? <><span className="spinner" />Signing in…</> : 'Sign In'}
              </button>
            </form>
          </div>
          <div className="card-footer text-center text-sm text-gray-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-600 font-semibold hover:underline">Register here</Link>
          </div>
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
        </div>
      </div>
    </div>
  )
}
