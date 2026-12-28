import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { LogoMark } from '../../components/brand/Brand'
import { isValidPan, normalizePan } from '../../utils/pan'
import {
  isRegistrationPassValid,
  verifyRegistrationCode,
} from '../../services/registrationService'

const SUBMIT_BUTTON =
  'w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold py-3 px-4 rounded-lg shadow-sm transition-colors text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2'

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

function RegistrationCodeForm({ onVerified, notice }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [checking, setChecking] = useState(false)

  async function handleVerify(event) {
    event.preventDefault()
    if (checking) return
    const digits = code.replace(/[\s-]/g, '')
    if (!/^\d{8}$/.test(digits)) {
      setError('Enter the 8-digit registration code.')
      return
    }

    setChecking(true)
    setError('')
    try {
      const pass = await verifyRegistrationCode(digits)
      onVerified(pass)
    } catch (err) {
      setError(err?.message || 'Unable to verify the code. Please try again.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <form onSubmit={handleVerify} noValidate className="space-y-4">
           {' '}
      {notice && (
        <p role="status" className="text-sm text-slate-700">
          {notice}
        </p>
      )}
           {' '}
      <div>
               {' '}
        <label
          htmlFor="registration-code"
          className="block text-sm font-medium text-slate-700 mb-1"
        >
                    Registration code        {' '}
        </label>
               {' '}
        <input
          id="registration-code"
          type="text"
          inputMode="numeric"
          autoComplete="off"
          autoFocus={Boolean(notice)}
          placeholder="0000 0000"
          value={code}
          onChange={(event) => {
            setCode(event.target.value)
            setError('')
          }}
          disabled={checking}
          required
          aria-describedby={
            error
              ? 'registration-code-help registration-code-error'
              : 'registration-code-help'
          }
          aria-invalid={Boolean(error)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2.5 font-mono tracking-widest text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
               {' '}
        <p
          id="registration-code-help"
          className="mt-1.5 text-xs text-slate-500"
        >
                    Enter the 8-digit code shared by your admin.        {' '}
        </p>
             {' '}
      </div>
           {' '}
      {error && (
        <p
          role="alert"
          id="registration-code-error"
          className="text-sm text-red-700"
        >
          {error}
        </p>
      )}
           {' '}
      <button type="submit" disabled={checking} className={SUBMIT_BUTTON}>
                {checking ? 'Checking code…' : 'Continue'}     {' '}
      </button>
         {' '}
    </form>
  )
}

async function needsNewPass(error, pass) {
  if (
    error?.code === 'registration_pass_invalid' ||
    /registration_pass_invalid/i.test(error?.message)
  ) {
    return true
  }
  if (/database error saving new user/i.test(error?.message)) {
    // Auth can hide the trigger's error, so check the pass before resetting the form.
    try {
      return !(await isRegistrationPassValid(pass))
    } catch {
      return false
    }
  }
  return false
}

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
  const [registrationPass, setRegistrationPass] = useState('')

  const validate = () => {
    const e = {}
    if (!form.username.trim()) e.username = 'Username is required'
    else if (form.username.length < 3) e.username = 'Min 3 characters'
    else if (!/^[a-zA-Z0-9_.-]+$/.test(form.username))
      e.username = 'Letters, numbers, _ . - only'
    if (!form.fullName.trim()) e.fullName = 'Full name is required'
    if (!form.email.trim()) e.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = 'Invalid email' // PAN is optional, but must be well-formed when provided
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
    if (!registrationPass || loading) return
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
        registrationPass,
      })
      if (error) throw error
      if (data?.user?.identities?.length === 0) {
        setApiError('This email is already registered.')
        return
      }
      setSuccess(true)
    } catch (err) {
      if (await needsNewPass(err, registrationPass)) {
        setRegistrationPass('')
        setApiError(
          'Please enter the current registration code again. Your account details are still here.',
        )
      } else {
        setApiError(
          err?.message?.includes('already registered')
            ? 'This email is already registered.'
            : err?.message || 'Unexpected error. Please try again.',
        )
      }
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
               {' '}
        <div className="w-full max-w-[480px] text-center animate-slide-up">
                   {' '}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-10">
                       {' '}
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mx-auto mb-5">
                           {' '}
              <svg
                className="w-7 h-7 text-emerald-600"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                               {' '}
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth="2"
                  d="M5 13l4 4L19 7"
                />
                             {' '}
              </svg>
                         {' '}
            </div>
                       {' '}
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight mb-2">
                            Account created!            {' '}
            </h2>
                       {' '}
            <p className="text-slate-500 text-sm mb-6">
                            Please check your email for a confirmation link,
              then sign in.            {' '}
            </p>
                       {' '}
            <Link
              to="/login"
              className="inline-flex items-center justify-center bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm px-6 py-2.5 rounded-lg shadow-sm transition-colors"
            >
                            Go to Login            {' '}
            </Link>
                     {' '}
          </div>
                 {' '}
        </div>
             {' '}
      </div>
    )

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 sm:px-6 lg:px-8 py-12 bg-[#f8fafc]">
           {' '}
      <div className="w-full max-w-[480px] bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden animate-slide-up">
               {' '}
        <div className="p-8 sm:p-10">
                   {' '}
          <div className="flex flex-col items-center mb-8">
                       {' '}
            <LogoMark size="w-12 h-12" iconSize="w-6 h-6" className="mb-4" />   
                   {' '}
            <h1 className="text-2xl font-bold text-slate-900 text-center tracking-tight">
                           {' '}
              {registrationPass ? 'Create your account' : 'Register'}         
               {' '}
            </h1>
                     {' '}
          </div>
                   {' '}
          {registrationPass && apiError && (
            <div
              role="alert"
              className="flex items-start gap-3 p-3.5 mb-5 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200"
            >
                            <span>{apiError}</span>           {' '}
            </div>
          )}
                   {' '}
          {registrationPass ? (
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                           {' '}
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
                                       {' '}
                    <label
                      htmlFor={id}
                      className="block text-sm font-medium text-slate-700 mb-1"
                    >
                                            {label}                     {' '}
                      {!optional && <span className="text-red-500"> *</span>}   
                                     {' '}
                    </label>
                                       {' '}
                    <input
                      id={id}
                      type={type}
                      value={form[field]}
                      onChange={set(field)}
                      maxLength={maxLength}
                      autoComplete={field === 'pan' ? 'off' : undefined}
                      autoFocus={field === 'username'}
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
                                       {' '}
                    {errors[field] ? (
                      <p className="text-xs text-red-600 mt-1">
                        {errors[field]}
                      </p>
                    ) : (
                      help && (
                        <p className="text-xs text-slate-500 mt-1 leading-normal">
                                                    {help}                     
                           {' '}
                        </p>
                      )
                    )}
                                     {' '}
                  </div>
                ),
              )}
                           {' '}
              <div className="pt-2">
                               {' '}
                <button
                  id="register-submit"
                  type="submit"
                  disabled={loading}
                  className={SUBMIT_BUTTON}
                >
                                   {' '}
                  {loading ? (
                    <>
                                            <span className="spinner" />       
                                    Creating account…                    {' '}
                    </>
                  ) : (
                    'Create Account'
                  )}
                                 {' '}
                </button>
                             {' '}
              </div>
                         {' '}
            </form>
          ) : (
            <RegistrationCodeForm
              notice={apiError}
              onVerified={(pass) => {
                setApiError('')
                setRegistrationPass(pass)
              }}
            />
          )}
                 {' '}
        </div>
               {' '}
        <div className="bg-slate-50 px-8 py-4 border-t border-slate-100 text-center text-sm text-slate-600">
                    Already have an account?          {' '}
          <Link
            to="/login"
            className="text-emerald-600 font-medium hover:text-emerald-700 hover:underline"
          >
                        Sign in          {' '}
          </Link>
                 {' '}
        </div>
             {' '}
      </div>
         {' '}
    </div>
  )
}
