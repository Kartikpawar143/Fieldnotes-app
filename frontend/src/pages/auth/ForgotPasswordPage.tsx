import { useState, type FormEvent } from 'react'
import { ArrowLeft, Mail, MailCheck } from 'lucide-react'
import { AuthShell, AuthLink } from '../../components/auth/AuthShell'
import { AuthConfigNotice, AuthField, AuthSubmit, FormAlert } from '../../components/auth/AuthForm'
import { useAuth } from '../../lib/auth-context'
import { validateEmail } from '../../lib/auth-validation'
import type { Navigate } from '../../lib/navigation'

interface ForgotPasswordPageProps {
  navigate: Navigate
  search: string
}

export function ForgotPasswordPage({ navigate, search }: ForgotPasswordPageProps) {
  const { sendPasswordReset, isConfigured } = useAuth()
  const initialEmail = new URLSearchParams(search).get('email') ?? ''
  const [email, setEmail] = useState(initialEmail)
  const [error, setError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const emailError = validateEmail(email)
    setError(emailError)
    if (emailError) return

    setFormError(null)
    setLoading(true)
    const result = await sendPasswordReset(email)
    setLoading(false)
    if (result.error) {
      setFormError(result.error)
      return
    }
    setSubmitted(true)
  }

  return <AuthShell
    eyebrow="PASSWORD RECOVERY"
    title={submitted ? <>Check your <span>inbox.</span></> : <>Reset your <span>password.</span></>}
    description={submitted
      ? `We sent a secure reset link to ${email.trim()}.`
      : 'Enter your account email and we’ll send you a secure link to choose a new password.'}
    footer={<p className="auth-switch">Remembered it? <AuthLink href="/login" navigate={navigate}>Back to sign in</AuthLink></p>}
  >
    {submitted
      ? <div className="auth-state">
          <span className="auth-state-icon is-success"><MailCheck size={22} strokeWidth={1.7} aria-hidden="true" /></span>
          <p>The link expires after a short time. Check your spam folder if it doesn’t arrive within a few minutes.</p>
          <button type="button" className="auth-secondary-button" onClick={() => setSubmitted(false)}>Use a different email</button>
          <AuthLink href="/login" navigate={navigate} className="auth-inline-link"><ArrowLeft size={14} aria-hidden="true" /> Back to sign in</AuthLink>
        </div>
      : <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <AuthConfigNotice />
          {formError && <FormAlert>{formError}</FormAlert>}
          <AuthField
            label="Email address"
            name="email"
            type="email"
            icon={Mail}
            placeholder="you@example.com"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            error={error}
            onChange={(event) => {
              setEmail(event.target.value)
              if (error) setError(null)
            }}
          />
          <AuthSubmit loading={loading} loadingLabel="Sending link…" disabled={!isConfigured}>Send reset link</AuthSubmit>
        </form>}
  </AuthShell>
}
