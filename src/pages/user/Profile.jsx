import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { updateMyPan } from '../../services/ipoService'
import { formatDateTime } from '../../utils/formatters'
import { isValidPan, normalizePan } from '../../utils/pan'

export default function UserProfile() {
<<<<<<< HEAD
  const { profile, refreshProfile } = useAuth()
  const [panInput, setPanInput] = useState('')
  const [saving, setSaving] = useState(false)
  const [panError, setPanError] = useState('')
  const [panMsg, setPanMsg] = useState('')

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

  const rows = [
    ['Username', profile.username],
    ['Full Name', profile.full_name],
    ['Email', profile.email],
    ['PAN Number', profile.pan_number || 'Not added'],
    ['Role', profile.role],
    ['Status', profile.is_active ? 'Active' : 'Inactive'],
    ['Member Since', formatDateTime(profile.created_at)],
  ]

  return (
    <div
      className="px-6 py-10 animate-fade-in"
      data-purpose="profile-page-content"
    >
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center pb-2">
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            My Profile
          </h1>
        </div>

        {/* Hero card */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card-subtle p-6 flex items-center gap-5">
          <div className="w-16 h-16 rounded-full bg-emerald-600 flex items-center justify-center text-white font-bold text-2xl flex-shrink-0 shadow-sm">
            {profile.full_name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-slate-900 leading-tight truncate">
              {profile.full_name}
            </h2>
            <p className="text-sm text-slate-500 font-medium">
              @{profile.username}
            </p>
            <div className="mt-2">
              <span
                className={`inline-block text-xs font-semibold px-2.5 py-0.5 rounded-full border ${
                  profile.role === 'admin'
                    ? 'bg-purple-50 text-purple-700 border-purple-100'
                    : 'bg-emerald-50 text-emerald-700 border-emerald-100'
                }`}
              >
                {profile.role}
              </span>
            </div>
          </div>
        </section>

        {/* Account details */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card-subtle overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-100">
            <h2 className="text-base font-bold text-slate-900">
              Account Details
            </h2>
          </div>
          <div className="divide-y divide-slate-100 text-sm">
            {rows.map(([label, value]) => (
              <div
                key={label}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <span className="text-slate-500 font-medium">{label}</span>
                <span
                  className={`text-right break-all ${
                    label === 'PAN Number' && !profile.pan_number
                      ? 'text-slate-400 font-normal'
                      : `text-slate-900 font-bold ${label === 'PAN Number' ? 'tracking-wide' : ''}`
                  }`}
                >
                  {value}
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* PAN */}
        <section className="bg-white rounded-2xl border border-slate-200/80 shadow-card-subtle p-6">
          <h2 className="text-base font-bold text-slate-900 mb-2">
            {profile.pan_number ? 'Update PAN Number' : 'Add PAN Number'}
          </h2>
          <p className="text-xs text-slate-500 mb-5 leading-relaxed">
            Optional. When your profile has a PAN, it is filled in as your
            application number when you apply for an IPO, so you don&apos;t have
            to type one each time.
          </p>

          {panError && (
            <div className="flex items-start gap-3 p-3.5 mb-4 rounded-lg text-sm bg-red-50 text-red-800 border border-red-200">
              <span> </span>
              <span>{panError}</span>
            </div>
          )}

          {panMsg && (
            <div className="flex items-start gap-3 p-3.5 mb-4 rounded-lg text-xs bg-emerald-50 text-emerald-800 border border-emerald-100">
              <span>✓</span>
              <span>{panMsg}</span>
            </div>
          )}

          <form
            onSubmit={handleSavePan}
            noValidate
            className="flex items-center gap-3"
          >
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
            />
            <button
              type="submit"
              disabled={saving}
              className="bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white font-semibold text-sm px-6 py-2.5 rounded-xl transition-colors shadow-sm shadow-emerald-200/50 flex-shrink-0 disabled:opacity-60 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {saving ? (
                <>
                  <span className="spinner" />
                  Saving…
                </>
              ) : (
                'Save PAN'
              )}
            </button>
          </form>
        </section>

        {/* Info banner */}
        <div className="bg-emerald-50/60 border border-emerald-100 rounded-xl px-5 py-3.5 text-center">
          <p className="text-xs font-medium text-emerald-800">
            To update any other profile information, please contact the
            administrator.
          </p>
        </div>
      </div>
    </div>
  )
}
=======
  const { profile, refreshProfile } = useAuth()
  const [panInput, setPanInput] = useState('')
  const [saving,   setSaving]   = useState(false)
  const [panError, setPanError] = useState('')
  const [panMsg,   setPanMsg]   = useState('')

  if (!profile) return null

  const handleSavePan = async (e) => {
    e.preventDefault()
    setPanError(''); setPanMsg('')
    const pan = normalizePan(panInput)
    if (!pan) { setPanError('Enter your PAN number.'); return }
    if (!isValidPan(pan)) { setPanError('Invalid PAN. Format: 5 letters, 4 digits, 1 letter (e.g. ABCDE1234F)'); return }
    setSaving(true)
    try {
      await updateMyPan(pan)
      await refreshProfile()
      setPanInput('')
      setPanMsg('PAN saved. It will now be used as your application number when you apply for IPOs.')
    } catch (err) {
      setPanError(err?.message ?? 'Could not save PAN. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto space-y-6 animate-fade-in">
      <h1 className="page-title">My Profile</h1>
      <div className="card">
        <div className="card-body flex items-center gap-5">
          <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
            <span className="text-white font-bold text-2xl">{profile.full_name?.[0]?.toUpperCase()}</span>
          </div>
          <div>
            <p className="text-xl font-bold text-gray-900">{profile.full_name}</p>
            <p className="text-gray-500">@{profile.username}</p>
            <span className={`badge mt-1 ${profile.role === 'admin' ? 'badge-purple' : 'badge-blue'}`}>{profile.role}</span>
          </div>
        </div>
      </div>
      <div className="card">
        <div className="card-header"><h2 className="section-title">Account Details</h2></div>
        <div className="card-body space-y-3">
          {[
            ['Username',   profile.username],
            ['Full Name',  profile.full_name],
            ['Email',      profile.email],
            ['PAN Number', profile.pan_number || 'Not added'],
            ['Role',       profile.role],
            ['Status',     profile.is_active ? 'Active' : 'Inactive'],
            ['Member Since', formatDateTime(profile.created_at)],
          ].map(([label, value]) => (
            <div key={label} className="flex justify-between items-center py-2 border-b border-gray-100 last:border-0">
              <span className="text-sm text-gray-500">{label}</span>
              <span className={`text-sm font-semibold ${label === 'PAN Number' && !profile.pan_number ? 'text-gray-400 font-normal' : 'text-gray-900'}`}>{value}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="card">
        <div className="card-header"><h2 className="section-title">{profile.pan_number ? 'Update PAN Number' : 'Add PAN Number'}</h2></div>
        <form onSubmit={handleSavePan} noValidate className="card-body space-y-3">
          <p className="text-xs text-gray-500">
            Optional. When your profile has a PAN, it is filled in as your application number when you apply for an IPO,
            so you don&apos;t have to type one each time.
          </p>
          {panError && <div className="alert-error"><span> </span><span>{panError}</span></div>}
          {panMsg && <div className="alert-info text-xs"><span>✓</span><span>{panMsg}</span></div>}
          <div className="flex gap-2">
            <input
              id="profile-pan"
              type="text"
              value={panInput}
              onChange={e => { setPanInput(e.target.value.toUpperCase()); setPanError(''); setPanMsg('') }}
              maxLength={10}
              autoComplete="off"
              placeholder="ABCDE1234F"
              disabled={saving}
              className={`input flex-1 ${panError ? 'input-error' : ''}`}
            />
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? <><span className="spinner" />Saving…</> : 'Save PAN'}
            </button>
          </div>
        </form>
      </div>

      <div className="alert-info text-xs">
        <span> </span>
        <span>To update any other profile information, please contact the administrator.</span>
      </div>
    </div>
  )
}
>>>>>>> 45f09253dec763d2924bb8b266a30620c25531d4
