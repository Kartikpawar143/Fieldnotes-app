import { useId, useState, type InputHTMLAttributes, type ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { AlertCircle, ArrowRight, Check, CheckCircle2, Eye, EyeOff, Info, Loader2, X } from 'lucide-react'
import { getPasswordChecks } from '../../lib/auth-validation'
import { isSupabaseConfigured } from '../../lib/supabase'

interface AuthFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> {
  label: string
  icon?: LucideIcon
  error?: string | null
  hint?: string
  trailing?: ReactNode
}

export function AuthField({ label, icon: Icon, error, hint, trailing, ...input }: AuthFieldProps) {
  const generatedId = useId()
  const id = input.name ? `auth-${input.name}` : `auth-field-${generatedId}`
  const errorId = `${id}-error`
  const hintId = `${id}-hint`
  const describedBy = [error ? errorId : '', hint && !error ? hintId : ''].filter(Boolean).join(' ') || undefined

  return <div className={`auth-field${error ? ' has-error' : ''}`}>
    <label htmlFor={id}>{label}</label>
    <div className={`auth-input-wrap${Icon ? ' has-icon' : ''}`}>
      {Icon && <Icon className="auth-input-icon" size={17} strokeWidth={1.8} aria-hidden="true" />}
      <input
        id={id}
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
      />
      {trailing}
    </div>
    {hint && !error && <p id={hintId} className="auth-field-hint">{hint}</p>}
    {error && <p id={errorId} className="auth-field-error">{error}</p>}
  </div>
}

export function PasswordField(props: Omit<AuthFieldProps, 'type' | 'trailing'>) {
  const [visible, setVisible] = useState(false)
  return <AuthField
    {...props}
    type={visible ? 'text' : 'password'}
    trailing={<button
      type="button"
      className="auth-password-toggle"
      aria-label={visible ? 'Hide password' : 'Show password'}
      aria-pressed={visible}
      onClick={() => setVisible((current) => !current)}
    >{visible ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}</button>}
  />
}

export function FormAlert({ tone = 'error', children }: { tone?: 'error' | 'success' | 'notice'; children: ReactNode }) {
  const Icon = tone === 'success' ? CheckCircle2 : tone === 'notice' ? Info : AlertCircle
  return <div className={`auth-alert is-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
    <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
    <div>{children}</div>
  </div>
}

interface AuthSubmitProps {
  children: ReactNode
  loading?: boolean
  loadingLabel?: string
  disabled?: boolean
  icon?: LucideIcon
}

export function AuthSubmit({ children, loading = false, loadingLabel, disabled = false, icon: Icon = ArrowRight }: AuthSubmitProps) {
  return <button type="submit" className="auth-submit" disabled={disabled || loading} aria-busy={loading}>
    <span>{loading ? loadingLabel ?? children : children}</span>
    {loading
      ? <Loader2 className="auth-spin" size={17} aria-hidden="true" />
      : <Icon size={17} aria-hidden="true" />}
  </button>
}

export function PasswordChecklist({ value }: { value: string }) {
  const checks = getPasswordChecks(value)
  const items = [
    { met: checks.length, label: '8+ characters' },
    { met: checks.lowercase, label: 'Lowercase letter' },
    { met: checks.uppercase, label: 'Uppercase letter' },
    { met: checks.number, label: 'Number' },
  ]

  return <ul className="auth-password-checks" aria-label="Password requirements" aria-live="polite">
    {items.map((item) => <li key={item.label} className={item.met ? 'is-met' : ''}>
      {item.met ? <Check size={12} aria-hidden="true" /> : <X size={12} aria-hidden="true" />}
      <span>{item.label}</span>
      <span className="sr-only">{item.met ? ' requirement met' : ' requirement not met'}</span>
    </li>)}
  </ul>
}

export function AuthConfigNotice() {
  if (isSupabaseConfigured) return null
  return <FormAlert tone="notice">
    <strong>Authentication isn’t configured in this environment.</strong>{' '}
    Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to <code>frontend/.env</code>, then restart the dev server.
  </FormAlert>
}
