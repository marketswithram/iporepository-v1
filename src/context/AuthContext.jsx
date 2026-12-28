import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'
import { supabase } from '../lib/supabaseClient'
import { ADMIN_PERIOD_KEY, savePeriod } from '../utils/reportPeriod'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(undefined)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  // True when the page was opened from a password-reset email. Read once, before Supabase clears the URL.
  const [isPasswordRecovery, setPasswordRecovery] = useState(() =>
    /[#&?]type=recovery\b/.test(window.location.hash + window.location.search),
  )

  const fetchProfile = useCallback(async (userId) => {
    if (!userId) {
      setProfile(null)
      return
    }
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()
    if (error) {
      console.error('fetchProfile error:', error)
      setProfile(null)
    } else setProfile(data)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
      fetchProfile(session?.user?.id).finally(() => setLoading(false))
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_OUT') {
        savePeriod(null, null)
        savePeriod(null, null, ADMIN_PERIOD_KEY)
      }
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true)
      setSession(session)
      await fetchProfile(session?.user?.id)
      setLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [fetchProfile])

  const signUp = async ({
    email,
    password,
    username,
    fullName,
    panNumber,
    registrationPass,
  }) => {
    return supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          full_name: fullName,
          registration_pass: registrationPass,
          // Optional — only sent when the user entered a PAN
          ...(panNumber ? { pan_number: panNumber } : {}),
        },
      },
    })
  }

  const signIn = async ({ email, password }) =>
    supabase.auth.signInWithPassword({ email, password })

  const signOut = async () => {
    await supabase.auth.signOut()
    setProfile(null)
    setPasswordRecovery(false)
  }

  // "Forgot password": Supabase emails a one-time link that returns to /reset-password
  const requestPasswordReset = async (email) =>
    supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })

  // Sets a new password for the signed-in user (used after the emailed link, and by "Change password")
  const updatePassword = async (newPassword) =>
    supabase.auth.updateUser({ password: newPassword })

  // "Change password" for a signed-in user: re-check the current password first
  const changePassword = async ({ currentPassword, newPassword }) => {
    const email = session?.user?.email
    if (!email)
      return {
        error: { message: 'You need to be signed in to change your password.' },
      }
    const check = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    })
    if (check.error)
      return { error: { message: 'Your current password is incorrect.' } }
    return supabase.auth.updateUser({ password: newPassword })
  }

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        isAdmin: profile?.role === 'admin',
        isAuthenticated: !!session?.user,
        isPasswordRecovery,
        signUp,
        signIn,
        signOut,
        requestPasswordReset,
        updatePassword,
        changePassword,
        refreshProfile: () => fetchProfile(session?.user?.id),
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
