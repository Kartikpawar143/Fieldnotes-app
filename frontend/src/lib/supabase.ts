import { createClient, type SupabaseClient, type SupportedStorage } from '@supabase/supabase-js'
import { normalizeSupabaseUrl } from './supabase-url'

const supabaseUrl = normalizeSupabaseUrl(import.meta.env.VITE_SUPABASE_URL ?? '')
const supabaseKey = (
  import.meta.env.VITE_SUPABASE_ANON_KEY
  ?? import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
  ?? ''
).trim()

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseKey)

/**
 * Storage preferences are deliberately small and boring:
 * - "Remember me" (default) keeps the Supabase session in localStorage.
 * - Unchecking it keeps session tokens in sessionStorage, so a refresh keeps
 *   you signed in but closing the tab ends the session.
 * - PKCE verifiers always live in localStorage because the confirmation link
 *   can open in a different tab than the one that started the flow. They are
 *   short-lived values, not session tokens.
 */
const SESSION_ONLY_KEY = 'fieldnotes.auth.session-only.v1'

type StorageKind = 'local' | 'session'

function getStorage(kind: StorageKind): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    const storage = kind === 'local' ? window.localStorage : window.sessionStorage
    const probe = `${SESSION_ONLY_KEY}.probe`
    storage.setItem(probe, '1')
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

function usesSessionOnlyStorage(): boolean {
  const storage = getStorage('local')
  try {
    return storage?.getItem(SESSION_ONLY_KEY) === 'true'
  } catch {
    return false
  }
}

function storageKindForKey(key: string): StorageKind {
  if (key.includes('code-verifier')) return 'local'
  return usesSessionOnlyStorage() ? 'session' : 'local'
}

const rememberAwareStorage: SupportedStorage = {
  getItem(key) {
    return getStorage(storageKindForKey(key))?.getItem(key) ?? null
  },
  setItem(key, value) {
    const targetKind = storageKindForKey(key)
    getStorage(targetKind)?.setItem(key, value)
    getStorage(targetKind === 'local' ? 'session' : 'local')?.removeItem(key)
  },
  removeItem(key) {
    getStorage('local')?.removeItem(key)
    getStorage('session')?.removeItem(key)
  },
}

export function getRememberPreference(): boolean {
  return !usesSessionOnlyStorage()
}

export function setRememberPreference(remember: boolean): void {
  const preference = getStorage('local')
  try {
    preference?.setItem(SESSION_ONLY_KEY, remember ? 'false' : 'true')
  } catch {
    /* Keep the current session working if storage is blocked. */
  }

  // Drop stale tokens from the storage we are no longer using so an old
  // session cannot come back when the preference changes.
  const other = getStorage(remember ? 'session' : 'local')
  if (!other) return
  const staleKeys: string[] = []
  for (let index = 0; index < other.length; index += 1) {
    const key = other.key(index)
    // Keep short-lived PKCE verifiers: a reset/confirmation link may still
    // need them even though the session tokens are moving storage.
    if (key?.startsWith('sb-') && key.includes('-auth-token') && !key.includes('code-verifier')) staleKeys.push(key)
  }
  staleKeys.forEach((key) => other.removeItem(key))
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
        storage: rememberAwareStorage,
      },
    })
  : null

export async function getAccessToken(): Promise<string | null> {
  if (!supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.access_token ?? null
}

let refreshPromise: Promise<string | null> | null = null

/**
 * Refresh an expired access token once. Concurrent API calls share the same
 * refresh request so a 401 storm cannot hammer the Auth service. Tokens are
 * returned to the caller only; nothing is logged.
 */
export async function refreshAccessToken(): Promise<string | null> {
  if (!supabase) return null
  if (!refreshPromise) {
    refreshPromise = supabase.auth
      .refreshSession()
      .then(({ data, error }) => (error ? null : data.session?.access_token ?? null))
      .catch(() => null)
      .finally(() => { refreshPromise = null })
  }
  return refreshPromise
}

export function authRedirectUrl(path: string): string {
  if (typeof window === 'undefined') return path
  return `${window.location.origin}${path}`
}
