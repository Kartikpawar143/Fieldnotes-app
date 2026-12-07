const SIGNED_OUT_NOTICE_KEY = 'fieldnotes.just-signed-out.v1'

/** Marks the next landing-page visit so sign-out gets a clear completion cue. */
export function flagSignedOutNotice(): void {
  try {
    window.sessionStorage.setItem(SIGNED_OUT_NOTICE_KEY, '1')
  } catch {
    /* A toast is optional; sign-out still completes without storage. */
  }
}

/** Returns true once, then clears the flag. */
export function consumeSignedOutNotice(): boolean {
  try {
    if (window.sessionStorage.getItem(SIGNED_OUT_NOTICE_KEY) !== '1') return false
    window.sessionStorage.removeItem(SIGNED_OUT_NOTICE_KEY)
    return true
  } catch {
    return false
  }
}
