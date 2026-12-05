interface ErrorLike {
  code?: unknown
  message?: unknown
  status?: unknown
}

export function authErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (!error) return fallback

  let code = ''
  let message = ''
  if (typeof error === 'string') {
    message = error
  } else if (typeof error === 'object') {
    const candidate = error as ErrorLike
    code = typeof candidate.code === 'string' ? candidate.code : ''
    message = typeof candidate.message === 'string' ? candidate.message : ''
  }

  const haystack = `${code} ${message}`.toLowerCase()

  if (haystack.includes('invalid_credentials') || haystack.includes('invalid login credentials')) {
    return 'The email or password is incorrect.'
  }
  if (haystack.includes('email_not_confirmed') || haystack.includes('email not confirmed')) {
    return "Your email isn’t verified yet. Check your inbox, then sign in."
  }
  if (haystack.includes('user_already_exists') || haystack.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in instead.'
  }
  if (haystack.includes('weak_password') || haystack.includes('password should be at least')) {
    return 'That password is too weak. Use at least 8 characters with upper and lower case letters and a number.'
  }
  if (haystack.includes('same_password') || haystack.includes('different from the old password')) {
    return 'Choose a password different from your current one.'
  }
  if (haystack.includes('over_email_send_rate_limit') || haystack.includes('over_request_rate_limit') || haystack.includes('rate limit') || haystack.includes('too many')) {
    return 'Too many attempts. Wait a minute and try again.'
  }
  if (haystack.includes('signup_disabled')) {
    return 'New sign-ups are disabled right now. Contact the Fieldnotes administrator.'
  }
  if (haystack.includes('email_address_invalid') || haystack.includes('invalid email')) {
    return 'Enter a valid email address.'
  }
  if (haystack.includes('session_not_found') || haystack.includes('invalid token') || haystack.includes('expired') || haystack.includes('otp_expired')) {
    return 'This link is invalid or has expired. Request a new one.'
  }
  if (haystack.includes('failed to fetch') || haystack.includes('networkerror') || haystack.includes('network request failed')) {
    return 'We couldn’t reach the authentication service. Check your connection and try again.'
  }

  const cleaned = message.trim()
  return cleaned && cleaned !== '{}' ? cleaned : fallback
}

/** Read errors that Supabase appends to the redirect URL (query or hash). */
export function readAuthErrorFromUrl(search: string, hash = typeof window === 'undefined' ? '' : window.location.hash): string | null {
  const query = new URLSearchParams(search)
  const fragment = hash.startsWith('#') ? new URLSearchParams(hash.slice(1)) : new URLSearchParams()
  const description = query.get('error_description') ?? fragment.get('error_description')
  if (description) return description
  const code = query.get('error_code') ?? fragment.get('error_code') ?? query.get('error') ?? fragment.get('error')
  return code ? code.replace(/_/g, ' ') : null
}

