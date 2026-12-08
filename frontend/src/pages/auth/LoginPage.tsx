import { useState, type FormEvent } from 'react'
import { LockKeyhole, Mail } from 'lucide-react'
import { AuthShell, AuthLink } from '../../components/auth/AuthShell'
import { AuthConfigNotice, AuthField, AuthSubmit, FormAlert, PasswordField } from '../../components/auth/AuthForm'
import { useAuth } from '../../lib/auth-context'
import { authErrorMessage, readAuthErrorFromUrl } from '../../lib/auth-errors'
import { consumeAuthNext } from '../../lib/authNext'
import { validateEmail, withNext } from '../../lib/auth-validation'
import type { Navigate } from '../../lib/navigation'
import { getRememberPreference, setRememberPreference } from '../../lib/supabase'

interface LoginPageProps {
  navigate: Navigate
  search: string
  nextPath: string
}

export function LoginPage({ navigate, search, nextPath }: LoginPageProps) {
  const { signIn, isConfigured } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(getRememberPreference)
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({})
  const [formError, setFormError] = useState<string | null>(() => {
    const urlError = readAuthErrorFromUrl(search)
    return urlError ? authErrorMessage(urlError) : null
  })
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors = {
      email: validateEmail(email) ?? undefined,
      password: password ? undefined : 'Enter your password.',
    }
    setErrors(nextErrors)
    if (nextErrors.email || nextErrors.password) return

    setFormError(null)
    setLoading(true)
    setRememberPreference(remember)
    const result = await signIn(email, password)
    setLoading(false)
    if (result.error) {
      setFormError(result.error)
      return
    }
    navigate(consumeAuthNext(nextPath))
  }

  const signUpHref = withNext('/signup', nextPath)
  const forgotHref = `/forgot-password${email.trim() ? `?email=${encodeURIComponent(email.trim())}` : ''}`

  return <AuthShell
    eyebrow="WELCOME BACK"
    title={<>Sign in to <span>Fieldnotes.</span></>}
    description="Pick up where you left off across Linux, AWS, and Azure."
    footer={<p className="auth-switch">New to Fieldnotes? <AuthLink href={signUpHref} navigate={navigate}>Create an account</AuthLink></p>}
  >
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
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
        error={errors.email}
        onChange={(event) => {
          setEmail(event.target.value)
          if (errors.email) setErrors((current) => ({ ...current, email: undefined }))
        }}
      />

      <PasswordField
        label="Password"
        name="password"
        icon={LockKeyhole}
        placeholder="Enter your password"
        autoComplete="current-password"
        value={password}
        error={errors.password}
        onChange={(event) => {
          setPassword(event.target.value)
          if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
        }}
      />

      <div className="auth-form-row">
        <label className="auth-check">
          <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} />
          <span>Remember me</span>
        </label>
        <AuthLink href={forgotHref} navigate={navigate} className="auth-inline-link">Forgot password?</AuthLink>
      </div>

      <AuthSubmit loading={loading} loadingLabel="Signing in…" disabled={!isConfigured}>Sign in</AuthSubmit>
    </form>
  </AuthShell>
}
