export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export interface PasswordChecks {
  length: boolean
  lowercase: boolean
  uppercase: boolean
  number: boolean
}

export function validateFullName(value: string): string | null {
  const name = value.trim()
  if (!name) return 'Enter your full name.'
  if (name.length < 2) return 'Use at least 2 characters for your name.'
  if (name.length > 80) return 'Keep your name under 80 characters.'
  return null
}

export function validateEmail(value: string): string | null {
  const email = value.trim()
  if (!email) return 'Enter your email address.'
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.'
  return null
}

export function getPasswordChecks(value: string): PasswordChecks {
  return {
    length: value.length >= 8,
    lowercase: /[a-z]/.test(value),
    uppercase: /[A-Z]/.test(value),
    number: /\d/.test(value),
  }
}

export function validatePassword(value: string): string | null {
  if (!value) return 'Choose a password.'
  const checks = getPasswordChecks(value)
  if (!checks.length) return 'Use at least 8 characters.'
  if (!checks.lowercase) return 'Add a lowercase letter.'
  if (!checks.uppercase) return 'Add an uppercase letter.'
  if (!checks.number) return 'Add a number.'
  if (value.length > 72) return 'Keep your password under 72 characters.'
  return null
}

export function validateConfirmPassword(password: string, confirmation: string): string | null {
  if (!confirmation) return 'Confirm your password.'
  if (password !== confirmation) return 'Passwords do not match.'
  return null
}

/**
 * Only allow same-origin, absolute paths as post-authentication destinations.
 * Protocol-relative paths ("//evil.example") and auth pages (which would loop)
 * fall back to the default destination.
 */
export function safeRedirectPath(value: string | null | undefined, fallback = '/account'): string {
  if (!value) return fallback
  const candidate = value.trim()
  if (!candidate.startsWith('/') || candidate.startsWith('//') || candidate.includes('\\')) return fallback
  try {
    const base = 'https://fieldnotes.local'
    const parsed = new URL(candidate, base)
    if (parsed.origin !== base) return fallback
    if (/^\/(login|signup|forgot-password|reset-password|verify-email)(\/|$)/.test(parsed.pathname)) return fallback
    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return fallback
  }
}

export function withNext(path: string, nextPath: string): string {
  if (!nextPath || nextPath === '/account' || nextPath === '/dashboard') return path
  return `${path}?next=${encodeURIComponent(nextPath)}`
}
