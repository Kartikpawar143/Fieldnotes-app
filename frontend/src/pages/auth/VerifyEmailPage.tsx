import { useEffect, useState } from 'react'
import { CheckCircle2, Mail, MailCheck, RefreshCw } from 'lucide-react'
import { AuthShell, AuthLink } from '../../components/auth/AuthShell'
import { FormAlert } from '../../components/auth/AuthForm'
import { useAuth } from '../../lib/auth-context'
import { authErrorMessage, readAuthErrorFromUrl } from '../../lib/auth-errors'
import { consumeAuthNext } from '../../lib/authNext'
import type { Navigate } from '../../lib/navigation'

interface VerifyEmailPageProps {
  navigate: Navigate
  search: string
}

export function VerifyEmailPage({ navigate, search }: VerifyEmailPageProps) {
  const { user, loading, resendVerification, isConfigured } = useAuth()
  const email = new URLSearchParams(search).get('email') ?? user?.email ?? ''
  const confirmed = Boolean(user?.email_confirmed_at)
  const [cooldown, setCooldown] = useState(0)
  const [sending, setSending] = useState(false)
  const [resendError, setResendError] = useState<string | null>(null)
  const [resendMessage, setResendMessage] = useState<string | null>(null)
  const [urlError] = useState<string | null>(() => {
    const value = readAuthErrorFromUrl(search)
    return value ? authErrorMessage(value) : null
  })

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = window.setTimeout(() => setCooldown((current) => Math.max(0, current - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [cooldown])

  const handleResend = async () => {
    if (!email || cooldown > 0 || sending) return
    setSending(true)
    setResendError(null)
    setResendMessage(null)
    const result = await resendVerification(email)
    setSending(false)
    if (result.error) {
      setResendError(result.error)
      return
    }
    setResendMessage('Verification email sent again. Check your inbox.')
    setCooldown(60)
  }

  return <AuthShell
    eyebrow="EMAIL VERIFICATION"
    title={loading ? <>Confirming your <span>link.</span></> : confirmed ? <>Email <span>verified.</span></> : <>Verify your <span>email.</span></>}
    description={loading
      ? 'One moment while we finish securing your account.'
      : confirmed
        ? 'Your account is active. Continue to your Fieldnotes account.'
        : email
          ? 'One quick step before your account is ready.'
          : 'Open the verification link from your sign-up email.'}
    footer={<p className="auth-switch">Already verified? <AuthLink href="/login" navigate={navigate}>Sign in</AuthLink></p>}
  >
    <div className="auth-state">
      {urlError && <FormAlert>{urlError}</FormAlert>}

      {loading
        ? <>
            <span className="auth-state-icon is-info" aria-hidden="true"><MailCheck size={22} strokeWidth={1.7} /></span>
            <p role="status" aria-live="polite">Checking your verification link…</p>
          </>
        : confirmed
        ? <>
            <span className="auth-state-icon is-success"><CheckCircle2 size={22} strokeWidth={1.7} aria-hidden="true" /></span>
            <p>Your email address is confirmed.</p>
            <button type="button" className="auth-secondary-button" onClick={() => navigate(consumeAuthNext('/dashboard'))}>Continue to Dashboard</button>
          </>
        : <>
            <span className="auth-state-icon is-info"><Mail size={22} strokeWidth={1.7} aria-hidden="true" /></span>
            {email
              ? <p>We sent a verification link to <strong>{email}</strong>. Open it to activate your account.</p>
              : <p>Enter the email you signed up with to resend the verification link.</p>}
            {resendMessage && <FormAlert tone="success">{resendMessage}</FormAlert>}
            {resendError && <FormAlert>{resendError}</FormAlert>}
            <button
              type="button"
              className="auth-secondary-button"
              disabled={!email || cooldown > 0 || sending || !isConfigured}
              onClick={() => void handleResend()}
            >
              <RefreshCw size={15} className={sending ? 'auth-spin' : undefined} aria-hidden="true" />
              {cooldown > 0 ? `Resend in ${cooldown}s` : sending ? 'Sending…' : 'Resend verification email'}
            </button>
            <div className="auth-state-links">
              <AuthLink href="/signup" navigate={navigate} className="auth-inline-link">Use a different email</AuthLink>
              <span aria-hidden="true">·</span>
              <AuthLink href="/login" navigate={navigate} className="auth-inline-link"><MailCheck size={14} aria-hidden="true" /> Back to sign in</AuthLink>
            </div>
          </>}
    </div>
  </AuthShell>
}
