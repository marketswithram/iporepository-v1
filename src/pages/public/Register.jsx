import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { isValidPan, normalizePan } from '../../utils/pan'

<<<<<<< HEAD
const FIELDS = [
  {
    id: 'reg-username',
    field: 'username',
    label: 'Username',
    type: 'text',
    placeholder: 'johndoe123',
    help: 'Letters, numbers, _ . - only. Min 3 chars.',
  },
  {
    id: 'reg-fullname',
    field: 'fullName',
    label: 'Full Name',
    type: 'text',
    placeholder: 'John Doe',
  },
  {
    id: 'reg-email',
    field: 'email',
    label: 'Email address',
    type: 'email',
    placeholder: 'you@example.com',
  },
  {
    id: 'reg-pan',
    field: 'pan',
    label: 'PAN Number (optional)',
    type: 'text',
    placeholder: 'ABCDE1234F',
    help: 'Optional. If added, it is used as your application number when you apply for IPOs.',
    optional: true,
    maxLength: 10,
  },
  {
    id: 'reg-password',
    field: 'password',
    label: 'Password',
    type: 'password',
    placeholder: 'At least 8 characters',
  },
  {
    id: 'reg-confirm',
    field: 'confirm',
    label: 'Confirm Password',
    type: 'password',
    placeholder: 'Re-enter password',
  },
]

export default function Register() {
  const { signUp } = useAuth()
  const [form, setForm] = useState({
    username: '',
    fullName: '',
    email: '',
    pan: '',
    password: '',
    confirm: '',
  })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [success, setSuccess] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.username.trim()) e.username = 'Username is required'
    else if (form.username.length < 3) e.username = 'Min 3 characters'
    else if (!/^[a-zA-Z0-9_.-]+$/.test(form.username))
      e.username = 'Letters, numbers, _ . - only'
    if (!form.fullName.trim()) e.fullName = 'Full name is required'
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Invalid email'
    // PAN is optional, but must be well-formed when provided
    if (form.pan.trim() && !isValidPan(form.pan))
      e.pan =
        'Invalid PAN. Format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)'
    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 8) e.password = 'Min 8 characters'
    if (!form.confirm) e.confirm = 'Please confirm password'
    else if (form.password !== form.confirm)
      e.confirm = 'Passwords do not match'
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
      const { data, error } = await signUp({
        email: form.email.trim(),
        password: form.password,
        username: form.username.trim().toLowerCase(),
        fullName: form.fullName.trim(),
        panNumber: normalizePan(form.pan) || undefined,
      })
      if (error) {
        setApiError(
          error.message?.includes('already registered')
            ? 'This email is already registered.'
            : error.message,
        )
        return
      }
      if (data?.user?.identities?.length === 0) {
        setApiError('This email is already registered.')
        return
      }
      setSuccess(true)
    } catch {
      setApiError('Unexpected error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const set = (field) => (e) => {
    const value =
      field === 'pan' ? e.target.value.toUpperCase() : e.target.value
    setForm((p) => ({ ...p, [field]: value }))
    setErrors((p) => ({ ...p, [field]: '' }))
    setApiError('')
  }

  if (success)
    return (
      <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-[#f8fafc]">
        <div className="w-full max-w-[480px] text-center animate-slide-up">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto mb-5">
              <svg
                className="w-7 h-7 text-emerald-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
              Account created!
            </h2>
            <p className="text-slate-500 text-sm mb-6">
              Please check your email for a confirmation link, then sign in.
            </p>
            <Link
              to="/login"
              className="inline-flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-6 py-2.5 rounded-lg shadow-sm transition-colors"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    )

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 bg-[#f8fafc]">
      <div className="w-full max-w-[480px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-slide-up">
        <div className="p-8 sm:p-10">
          <div className="flex flex-col items-center mb-8">
            <div className="w-12 h-12 rounded-xl bg-emerald-600 flex items-center justify-center text-white font-bold text-sm mb-4 shadow-sm">
              IPO
            </div>
            <h1 className="text-2xl font-bold text-slate-900 text-center tracking-tight">
              Create your account
            </h1>
          </div>

          {apiError && (
            <div className="flex items-start gap-3 p-3.5 mb-5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
              <span> </span>
              <span>{apiError}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {FIELDS.map(
              ({
                id,
                field,
                label,
                type,
                placeholder,
                help,
                optional,
                maxLength,
              }) => (
                <div key={field}>
                  <label
                    htmlFor={id}
                    className="block text-sm font-medium text-slate-700 mb-1"
                  >
                    {label}
                    {!optional && <span className="text-red-500"> *</span>}
                  </label>
                  <input
                    id={id}
                    type={type}
                    value={form[field]}
                    onChange={set(field)}
                    maxLength={maxLength}
                    autoComplete={field === 'pan' ? 'off' : undefined}
                    className={
                      'w-full rounded-lg border text-slate-900 placeholder-slate-400 text-sm bg-white py-2.5 px-3 transition-colors focus:outline-none focus:ring-2 disabled:bg-slate-50 disabled:text-slate-500 ' +
                      (field === 'pan'
                        ? 'uppercase placeholder:normal-case '
                        : '') +
                      (errors[field]
                        ? 'border-red-400 focus:ring-red-500 focus:border-red-500'
                        : 'border-slate-300 focus:ring-emerald-500 focus:border-emerald-500')
                    }
                    placeholder={placeholder}
                    disabled={loading}
                  />
                  {errors[field] ? (
                    <p className="text-xs text-red-600 mt-1">{errors[field]}</p>
                  ) : (
                    help && (
                      <p className="text-xs text-slate-500 mt-1 leading-normal">
                        {help}
                      </p>
                    )
                  )}
                </div>
              ),
            )}

            <div className="pt-2">
              <button
                id="register-submit"
                type="submit"
                disabled={loading}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-lg shadow-sm transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    Creating account…
                  </>
                ) : (
                  'Create Account'
                )}
              </button>
            </div>
          </form>
        </div>

        <div className="bg-slate-50 px-8 py-4 border-t border-slate-100 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link
            to="/login"
            className="text-emerald-600 font-medium hover:text-emerald-700 hover:underline"
          >
            Sign in
          </Link>
        </div>
      </div>
    </div>
  )
}
=======
export default function Register() {
  const { signUp } = useAuth()
  const [form, setForm] = useState({ username: '', fullName: '', email: '', pan: '', password: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [apiError, setApiError] = useState('')
  const [success, setSuccess] = useState(false)

  const validate = () => {
    const e = {}
    if (!form.username.trim()) e.username = 'Username is required'
    else if (form.username.length < 3) e.username = 'Min 3 characters'
    else if (!/^[a-zA-Z0-9_.-]+$/.test(form.username)) e.username = 'Letters, numbers, _ . - only'
    if (!form.fullName.trim()) e.fullName = 'Full name is required'
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Invalid email'
    // PAN is optional, but must be well-formed when provided
    if (form.pan.trim() && !isValidPan(form.pan)) e.pan = 'Invalid PAN. Format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)'
    if (!form.password) e.password = 'Password is required'
    else if (form.password.length < 8) e.password = 'Min 8 characters'
    if (!form.confirm) e.confirm = 'Please confirm password'
    else if (form.password !== form.confirm) e.confirm = 'Passwords do not match'
    return e
  }

  const handleSubmit = async (e) => {
    e.preventDefault(); setApiError('')
    const errs = validate()
    if (Object.keys(errs).length) { setErrors(errs); return }
    setLoading(true)
    try {
      const { data, error } = await signUp({ email: form.email.trim(), password: form.password, username: form.username.trim().toLowerCase(), fullName: form.fullName.trim(), panNumber: normalizePan(form.pan) || undefined })
      if (error) { setApiError(error.message?.includes('already registered') ? 'This email is already registered.' : error.message); return }
      if (data?.user?.identities?.length === 0) { setApiError('This email is already registered.'); return }
      setSuccess(true)
    } catch { setApiError('Unexpected error. Please try again.') }
    finally { setLoading(false) }
  }

  const set = (field) => (e) => {
    const value = field === 'pan' ? e.target.value.toUpperCase() : e.target.value
    setForm(p => ({ ...p, [field]: value })); setErrors(p => ({ ...p, [field]: '' })); setApiError('')
  }

  if (success) return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center animate-slide-up">
        <div className="card p-10">
          <div className="text-5xl mb-4"> </div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">Account created!</h2>
          <p className="text-gray-500 text-sm mb-6">Please check your email for a confirmation link, then sign in.</p>
          <Link to="/login" className="btn btn-primary">Go to Login</Link>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-gray-50">
      <div className="w-full max-w-md animate-slide-up">
        <div className="card">
          <div className="card-header text-center py-6">
            <div className="w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center mx-auto mb-3">
              <span className="text-white font-bold text-lg">IPO</span>
            </div>
            <h1 className="text-xl font-bold text-gray-900">Create your account</h1>
          </div>
          <div className="card-body">
            {apiError && <div className="alert-error mb-4"><span> </span><span>{apiError}</span></div>}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {[
                { id: 'reg-username', field: 'username', label: 'Username',     type: 'text',     placeholder: 'johndoe123', help: 'Letters, numbers, _ . - only. Min 3 chars.' },
                { id: 'reg-fullname', field: 'fullName', label: 'Full Name',    type: 'text',     placeholder: 'John Doe' },
                { id: 'reg-email',    field: 'email',    label: 'Email address', type: 'email',   placeholder: 'you@example.com' },
                { id: 'reg-pan',      field: 'pan',      label: 'PAN Number (optional)', type: 'text', placeholder: 'ABCDE1234F', help: 'Optional. If added, it is used as your application number when you apply for IPOs.', optional: true, maxLength: 10 },
                { id: 'reg-password', field: 'password', label: 'Password',     type: 'password', placeholder: 'At least 8 characters' },
                { id: 'reg-confirm',  field: 'confirm',  label: 'Confirm Password', type: 'password', placeholder: 'Re-enter password' },
              ].map(({ id, field, label, type, placeholder, help, optional, maxLength }) => (
                <div key={field}>
                  <label htmlFor={id} className={optional ? 'label' : 'label label-required'}>{label}</label>
                  <input id={id} type={type} value={form[field]} onChange={set(field)} maxLength={maxLength}
                    autoComplete={field === 'pan' ? 'off' : undefined}
                    className={`input ${errors[field] ? 'input-error' : ''}`} placeholder={placeholder} disabled={loading} />
                  {errors[field] ? <p className="error-msg">{errors[field]}</p> : help && <p className="helper-msg">{help}</p>}
                </div>
              ))}
              <button id="register-submit" type="submit" disabled={loading} className="btn btn-primary w-full btn-lg mt-2">
                {loading ? <><span className="spinner" />Creating account…</> : 'Create Account'}
              </button>
            </form>
          </div>
          <div className="card-footer text-center text-sm text-gray-600">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-semibold hover:underline">Sign in</Link>
          </div>
        </div>
      </div>
    </div>
  )
}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
