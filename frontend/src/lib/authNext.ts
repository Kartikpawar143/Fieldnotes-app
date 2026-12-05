import { safeRedirectPath } from './auth-validation'

const AUTH_NEXT_KEY = 'fieldnotes.auth.next.v1'

export function rememberAuthNext(path: string): void {
  try {
    window.localStorage.setItem(AUTH_NEXT_KEY, safeRedirectPath(path))
  } catch {
    /* The query parameter still carries the destination when storage is blocked. */
  }
}

export function peekAuthNext(fallback = '/account'): string {
  try {
    return safeRedirectPath(window.localStorage.getItem(AUTH_NEXT_KEY), fallback)
  } catch {
    return fallback
  }
}

export function consumeAuthNext(fallback = '/account'): string {
  const value = peekAuthNext(fallback)
  try {
    window.localStorage.removeItem(AUTH_NEXT_KEY)
  } catch {
    /* Nothing else to clean up when storage is blocked. */
  }
  return value
}
