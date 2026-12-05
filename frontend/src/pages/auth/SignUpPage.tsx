import { useState, type FormEvent } from 'react'
import { Mail, UserRound } from 'lucide-react'
import { AuthShell, AuthLink } from '../../components/auth/AuthShell'
import { AuthConfigNotice, AuthField, AuthSubmit, FormAlert, PasswordChecklist, PasswordField } from '../../components/auth/AuthForm'
import { useAuth } from '../../lib/auth-context'
import {
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validatePassword,
  withNext,
} from '../../lib/auth-validation'
import { consumeAuthNext } from '../../lib/authNext'
import type { Navigate } from '../../lib/navigation'

interface SignUpPageProps {
  navigate: Navigate
  nextPath: string
}

interface SignUpErrors {
  fullName?: string
  email?: string
  password?: string
  confirm?: string
  terms?: string
}

export function SignUpPage({ navigate, nextPath }: SignUpPageProps) {
  const { signUp, isConfigured } = useAuth()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [terms, setTerms] = useState(false)
  const [errors, setErrors] = useState<SignUpErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const nextErrors: SignUpErrors = {
      fullName: validateFullName(fullName) ?? undefined,
      email: validateEmail(email) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirm: validateConfirmPassword(password, confirm) ?? undefined,
      terms: terms ? undefined : 'Accept the terms to create your account.',
    }
    setErrors(nextErrors)
    if (Object.values(nextErrors).some(Boolean)) return

    setFormError(null)
    setLoading(true)
    const result = await signUp({ fullName, email, password })
    setLoading(false)
    if (result.error) {
      setFormError(result.error)
      return
    }
    if (result.requiresVerification) {
      navigate(`/verify-email?email=${encodeURIComponent(email.trim())}`)
    } else {
      navigate(consumeAuthNext(nextPath))
    }
  }

  return <AuthShell
    eyebrow="CREATE YOUR ACCOUNT"
    title={<>Start your <span>Fieldnotes</span> account.</>}
    description="Keep your study library, bookmarks, and practice history together."
    footer={<p className="auth-switch">Already have an account? <AuthLink href={withNext('/login', nextPath)} navigate={navigate}>Sign in</AuthLink></p>}
  >
    <form className="auth-form" onSubmit={handleSubmit} noValidate>
      <AuthConfigNotice />
      {formError && <FormAlert>{formError}</FormAlert>}

      <AuthField
        label="Full name"
        name="fullName"
        type="text"
        icon={UserRound}
        placeholder="Ada Lovelace"
        autoComplete="name"
        value={fullName}
        error={errors.fullName}
        onChange={(event) => {
          setFullName(event.target.value)
          if (errors.fullName) setErrors((current) => ({ ...current, fullName: undefined }))
        }}
      />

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
        name="new-password"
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
        label="Confirm password"
        name="confirm-password"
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

      <div className="auth-terms">
        <label className="auth-check">
          <input
            type="checkbox"
            checked={terms}
            aria-invalid={errors.terms ? true : undefined}
            aria-describedby={errors.terms ? 'auth-terms-error' : undefined}
            onChange={(event) => {
              setTerms(event.target.checked)
              if (errors.terms) setErrors((current) => ({ ...current, terms: undefined }))
            }}
          />
          <span>I agree to the Fieldnotes Terms of Service and Privacy Policy.</span>
        </label>
        {errors.terms && <p id="auth-terms-error" className="auth-field-error">{errors.terms}</p>}
      </div>

      <AuthSubmit loading={loading} loadingLabel="Creating account…" disabled={!isConfigured}>Create account</AuthSubmit>
    </form>
  </AuthShell>
}
