import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowRight, Compass, LockKeyhole, LogIn, X } from 'lucide-react'
import { useAuth } from '../../lib/auth-context'
import { rememberAuthNext } from '../../lib/authNext'
import type { Navigate } from '../../lib/navigation'
import { USER_DATA_ERROR_EVENT } from '../../lib/userData'
import './auth-gate.css'

interface AuthGateOptions {
  action?: string
  next?: string
}

interface AuthGateContextValue {
  requireAuth: (options?: AuthGateOptions) => boolean
}

const AuthGateContext = createContext<AuthGateContextValue | null>(null)

function currentPath(): string {
  const path = `${window.location.pathname}${window.location.search}`
  return /^\/(login|signup|forgot-password|reset-password|verify-email)(\/|$)/.test(path) ? '/' : path
}

export function AuthGateProvider({ navigate, children }: { navigate: Navigate; children: ReactNode }) {
  const { user } = useAuth()
  const [request, setRequest] = useState<AuthGateOptions | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)

  const requireAuth = useCallback((options?: AuthGateOptions) => {
    if (user) return true
    const next = options?.next ?? currentPath()
    rememberAuthNext(next)
    setRequest({ action: options?.action, next })
    return false
  }, [user])

  useEffect(() => {
    if (user) setRequest(null)
  }, [user])

  useEffect(() => {
    const handleError = (event: Event) => {
      const message = (event as CustomEvent<{ message?: string }>).detail?.message
      if (message) setSaveError(message)
    }
    window.addEventListener(USER_DATA_ERROR_EVENT, handleError)
    return () => window.removeEventListener(USER_DATA_ERROR_EVENT, handleError)
  }, [])

  useEffect(() => {
    if (!saveError) return
    const timer = window.setTimeout(() => setSaveError(null), 7000)
    return () => window.clearTimeout(timer)
  }, [saveError])

  const close = useCallback(() => setRequest(null), [])
  const next = request?.next ?? '/'
  const goTo = (path: string) => {
    close()
    navigate(`${path}?next=${encodeURIComponent(next)}`)
  }

  return <AuthGateContext.Provider value={{ requireAuth }}>
    {children}
    <AuthRequiredModal
      open={Boolean(request)}
      action={request?.action}
      onClose={close}
      onCreateAccount={() => goTo('/signup')}
      onLogIn={() => goTo('/login')}
    />
    {saveError && <div className="user-data-toast" role="alert" data-ink-ignore>
      <LockKeyhole size={15} aria-hidden="true" />
      <span>{saveError}</span>
      <button type="button" aria-label="Dismiss save error" onClick={() => setSaveError(null)}><X size={14} /></button>
    </div>}
  </AuthGateContext.Provider>
}

export function useRequireAuth(): AuthGateContextValue {
  const context = useContext(AuthGateContext)
  if (!context) throw new Error('useRequireAuth must be used within an AuthGateProvider')
  return context
}

interface AuthRequiredModalProps {
  open: boolean
  action?: string
  onClose: () => void
  onCreateAccount: () => void
  onLogIn: () => void
}

function AuthRequiredModal({ open, action, onClose, onCreateAccount, onLogIn }: AuthRequiredModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const frame = window.requestAnimationFrame(() => closeRef.current?.focus())

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return
      const focusable = dialogRef.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable?.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      window.cancelAnimationFrame(frame)
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus({ preventScroll: true })
    }
  }, [open])

  if (!open) return null

  return <div className="auth-gate-backdrop" data-ink-ignore onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
    <div
      ref={dialogRef}
      className="auth-gate-dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-gate-title"
      aria-describedby="auth-gate-description"
    >
      <button ref={closeRef} type="button" className="auth-gate-close" aria-label="Close sign-up prompt" onClick={onClose}>
        <X size={18} aria-hidden="true" />
      </button>

      <span className="auth-gate-icon" aria-hidden="true"><LockKeyhole size={22} strokeWidth={1.7} /></span>
      <p className="auth-gate-eyebrow">SAVE YOUR WORK</p>
      <h2 id="auth-gate-title">Create your free Fieldnotes account</h2>
      <p id="auth-gate-description" className="auth-gate-description">
        Sign up to save your learning progress, bookmark questions and access your personal learning dashboard across devices.
      </p>
      {action && <p className="auth-gate-action"><span>{action}</span> needs an account to be saved.</p>}

      <div className="auth-gate-actions">
        <button type="button" className="auth-gate-primary" onClick={onCreateAccount}>
          Create Free Account <ArrowRight size={16} aria-hidden="true" />
        </button>
        <button type="button" className="auth-gate-secondary" onClick={onLogIn}>
          <LogIn size={15} aria-hidden="true" /> Log In
        </button>
        <button type="button" className="auth-gate-continue" onClick={onClose}>
          <Compass size={14} aria-hidden="true" /> Continue Exploring
        </button>
      </div>
    </div>
  </div>
}
