import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Session, User } from '@supabase/supabase-js'
import type { UserProfile } from '../types/auth'
import { authErrorMessage } from './auth-errors'
import { authRedirectUrl, isSupabaseConfigured, supabase } from './supabase'
import { hydrateUserData, setUserDataOwner } from './userData'

const PROFILE_COLUMNS = 'id, full_name, email, avatar_url, created_at, updated_at'

export interface SignUpInput {
  fullName: string
  email: string
  password: string
}

export interface AuthActionResult {
  error: string | null
}

export interface SignUpResult extends AuthActionResult {
  requiresVerification: boolean
}

interface AuthContextValue {
  isConfigured: boolean
  loading: boolean
  session: Session | null
  user: User | null
  profile: UserProfile | null
  profileLoading: boolean
  profileError: string | null
  signIn: (email: string, password: string) => Promise<AuthActionResult>
  signUp: (input: SignUpInput) => Promise<SignUpResult>
  signOut: () => Promise<AuthActionResult>
  sendPasswordReset: (email: string) => Promise<AuthActionResult>
  updatePassword: (password: string) => Promise<AuthActionResult>
  updateProfile: (fullName: string) => Promise<AuthActionResult>
  resendVerification: (email: string) => Promise<AuthActionResult>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

function metadataFullName(user: User): string | null {
  const value = user.user_metadata?.full_name
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed.length >= 2 && trimmed.length <= 80 ? trimmed : null
}

function profileErrorMessage(error: unknown): string {
  const message = authErrorMessage(error, 'Your profile details aren’t available right now.')
  if (/relation|does not exist|permission denied|row-level security|schema|column/i.test(message)) {
    return 'Your profile details aren’t available right now. Your account is still signed in.'
  }
  return message
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(isSupabaseConfigured)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileError, setProfileError] = useState<string | null>(null)
  const mountedRef = useRef(true)
  const profileRequestRef = useRef(0)

  const loadProfile = useCallback(async (nextUser: User) => {
    if (!supabase) return
    const requestId = profileRequestRef.current + 1
    profileRequestRef.current = requestId
    setProfileLoading(true)
    setProfileError(null)

    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select(PROFILE_COLUMNS)
        .eq('id', nextUser.id)
        .maybeSingle()

      if (!mountedRef.current || requestId !== profileRequestRef.current) return

      if (error) {
        setProfile(null)
        setProfileError(profileErrorMessage(error))
        setProfileLoading(false)
        return
      }

      if (data) {
        setProfile(data as UserProfile)
        setProfileLoading(false)
        return
      }

      const { data: created, error: createError } = await supabase
        .from('user_profiles')
        .upsert(
          {
            id: nextUser.id,
            full_name: metadataFullName(nextUser),
            email: nextUser.email ?? null,
          },
          { onConflict: 'id' },
        )
        .select(PROFILE_COLUMNS)
        .single()

      if (!mountedRef.current || requestId !== profileRequestRef.current) return

      if (createError) {
        setProfile(null)
        setProfileError(profileErrorMessage(createError))
      } else {
        setProfile(created as UserProfile)
      }
      setProfileLoading(false)
    } catch (error) {
      if (!mountedRef.current || requestId !== profileRequestRef.current) return
      setProfile(null)
      setProfileError(profileErrorMessage(error))
      setProfileLoading(false)
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true

    if (!supabase) {
      setLoading(false)
      return () => {
        mountedRef.current = false
      }
    }

    let active = true
    void supabase.auth.getSession().then(({ data }) => {
      if (!active) return
      setSession(data.session)
      setUser(data.session?.user ?? null)
      setLoading(false)
      if (data.session?.user) void loadProfile(data.session.user)
    }).catch(() => {
      if (active) setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      setSession(nextSession)
      setUser(nextSession?.user ?? null)
      setLoading(false)

      if (!nextSession?.user) {
        profileRequestRef.current += 1
        setProfile(null)
        setProfileError(null)
        setProfileLoading(false)
        return
      }

      if (event === 'SIGNED_IN' || event === 'USER_UPDATED') {
        const nextUser = nextSession.user
        window.setTimeout(() => {
          if (active) void loadProfile(nextUser)
        }, 0)
      }
    })

    return () => {
      active = false
      mountedRef.current = false
      listener.subscription.unsubscribe()
    }
  }, [loadProfile])

  useEffect(() => {
    setUserDataOwner(user?.id ?? null)
    if (user) void hydrateUserData(user.id)
  }, [user?.id])

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: 'Authentication is not configured in this environment.' }
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  const signUp = useCallback(async ({ fullName, email, password }: SignUpInput): Promise<SignUpResult> => {
    if (!supabase) return { error: 'Authentication is not configured in this environment.', requiresVerification: false }
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: { full_name: fullName.trim() },
        emailRedirectTo: authRedirectUrl('/verify-email'),
      },
    })

    if (error) return { error: authErrorMessage(error), requiresVerification: false }

    // Supabase returns an obfuscated user with no identities when the email
    // already belongs to an account and email confirmation is enabled.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      return { error: 'An account with this email already exists. Try signing in instead.', requiresVerification: false }
    }

    return { error: null, requiresVerification: Boolean(data.user && !data.session) }
  }, [])

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!supabase) return { error: null }
    profileRequestRef.current += 1
    const { error } = await supabase.auth.signOut()
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  const sendPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: 'Authentication is not configured in this environment.' }
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: authRedirectUrl('/reset-password'),
    })
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  const updatePassword = useCallback(async (password: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: 'Authentication is not configured in this environment.' }
    const { error } = await supabase.auth.updateUser({ password })
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  const updateProfile = useCallback(async (fullName: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: 'Authentication is not configured in this environment.' }
    if (!user) return { error: 'Sign in to update your profile.' }

    // The row is always scoped to the authenticated user's ID. Supabase RLS
    // independently enforces auth.uid() = id, so a tampered client cannot
    // update another account's profile.
    const { data, error } = await supabase
      .from('user_profiles')
      .update({ full_name: fullName.trim() })
      .eq('id', user.id)
      .select(PROFILE_COLUMNS)
      .single()

    if (error) return { error: profileErrorMessage(error) }
    setProfile(data as UserProfile)
    return { error: null }
  }, [user])

  const resendVerification = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!supabase) return { error: 'Authentication is not configured in this environment.' }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim(),
      options: { emailRedirectTo: authRedirectUrl('/verify-email') },
    })
    return { error: error ? authErrorMessage(error) : null }
  }, [])

  const refreshProfile = useCallback(async () => {
    if (user) await loadProfile(user)
  }, [loadProfile, user])

  const value = useMemo<AuthContextValue>(() => ({
    isConfigured: isSupabaseConfigured,
    loading,
    session,
    user,
    profile,
    profileLoading,
    profileError,
    signIn,
    signUp,
    signOut,
    sendPasswordReset,
    updatePassword,
    updateProfile,
    resendVerification,
    refreshProfile,
  }), [
    loading,
    session,
    user,
    profile,
    profileLoading,
    profileError,
    signIn,
    signUp,
    signOut,
    sendPasswordReset,
    updatePassword,
    updateProfile,
    resendVerification,
    refreshProfile,
  ])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}
