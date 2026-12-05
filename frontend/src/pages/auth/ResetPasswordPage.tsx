import { useState, type FormEvent } from 'react'
import { CheckCircle2, KeyRound, LockKeyhole } from 'lucide-react'
import { AuthShell, AuthLink } from '../../components/auth/AuthShell'
import { AuthConfigNotice, AuthSubmit, FormAlert, PasswordChecklist, PasswordField } from '../../components/auth/AuthForm'
import { useAuth } from '../../lib/auth-context'
import { authErrorMessage, readAuthErrorFromUrl } from '../../lib/auth-errors'
import { validateConfirmPassword, validatePassword } from '../../lib/auth-validation'
import type { Navigate } from '../../lib/navigation'

interface ResetPasswordPageProps {
  navigate: Navigate
  search: string
}

export function ResetPasswordPage({ navigate, search }: ResetPasswordPageProps) {
  const { session, loading: sessionLoading, updatePassword, isConfigured } = useAuth()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>({})
  const [formError, setFormError] = useState<string | null>(() => {
    const urlError = readAuthErrorFromUrl(search)
    return urlError ? authErrorMessage(urlError) : null
  })
  const [loading, setLoading] = useState(false)
  const [complete, setComplete] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = {
      password: validatePassword(password) ?? undefined,
      confirm: validateConfirmPassword(password, confirm) ?? undefined,
    }
    setErrors(nextErrors)
    if (nextErrors.password || nextErrors.confirm) return

    setFormError(null)
    setLoading(true)
    const result = await updatePassword(password)
    setLoading(false)
    if (result.error) {
      setFormError(result.error)
      return
    }
    setComplete(true)
  }

  if (complete) {
    return <AuthShell
      eyebrow="PASSWORD UPDATED"
      title={<>You’re all <span>set.</span></>}
      description="Your password has been changed. Use it the next time you sign in."
      footer={<p className="auth-switch">Ready to continue? <AuthLink href="/account" navigate={navigate}>Open your account</AuthLink></p>}
    >
      <div className="auth-state">
        <span className="auth-state-icon is-success"><CheckCircle2 size={22} strokeWidth={1.7} aria-hidden="true" /></span>
        <p>Keep it somewhere safe. You’ll use it the next time you sign in.</p>
        <button type="button" className="auth-secondary-button" onClick={() => navigate('/account')}>Continue to account</button>
      </div>
    </AuthShell>
  }

  if (sessionLoading) {
    return <AuthShell eyebrow="NEW PASSWORD" title={<>Checking your <span>reset link.</span></>}>
      <div className="auth-state" role="status" aria-live="polite">
        <span className="auth-state-icon"><KeyRound size={22} strokeWidth={1.7} aria-hidden="true" /></span>
        <p>One moment while we validate your secure link…</p>
      </div>
    </AuthShell>
  }

  if (!session) {
    return <AuthShell
      eyebrow="NEW PASSWORD"
      title={<>This link needs a <span>fresh start.</span></>}
      description="Open the reset link from your email, or request a new one."
      footer={<p className="auth-switch">Need a link? <AuthLink href="/forgot-password" navigate={navigate}>Request a password reset</AuthLink></p>}
    >
      <div className="auth-state">
        <span className="auth-state-icon is-warning"><KeyRound size={22} strokeWidth={1.7} aria-hidden="true" /></span>
        {formError ? <FormAlert>{formError}</FormAlert> : <p>This reset link is invalid or has expired.</p>}
        <button type="button" className="auth-secondary-button" onClick={() => navigate('/forgot-password')}>Request a new link</button>
      </div>
    </AuthShell>
  }

  return <AuthShell
    eyebrow="NEW PASSWORD"
    title={<>Choose a new <span>password.</span></>}
    description={`Updating the password for ${session.user.email ?? 'your account'}.`}
    footer={<p className="auth-switch">Changed your mind? <AuthLink href="/account" navigate={navigate}>Back to your account</AuthLink></p>}
  >
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AuthConfigNotice />
      {formError && <FormAlert>{formError}</FormAlert>}
      <PasswordField
        label="New password"
        name="new-password"
        icon={LockKeyhole}
        placeholder="Create a strong password"
        autoComplete="new-password"
        value={password}
        error={errors.password}
        onChange={(event) => {
          setPassword(event.target.value)
          if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
        }}
      />
      {password && <PasswordChecklist value={password} />}
      <PasswordField
        label="Confirm new password"
        name="confirm-password"
        icon={LockKeyhole}
        placeholder="Repeat your password"
        autoComplete="new-password"
        value={confirm}
        error={errors.confirm}
        hint={confirm && password === confirm ? 'Passwords match.' : undefined}
        onChange={(event) => {
          setConfirm(event.target.value)
          if (errors.confirm) setErrors((current) => ({ ...current, confirm: undefined }))
        }}
      />
      <AuthSubmit loading={loading} loadingLabel="Updating password…" disabled={!isConfigured}>Update password</AuthSubmit>
    </form>
  </AuthShell>
}
