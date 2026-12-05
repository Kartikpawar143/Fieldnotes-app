import { useState, type MouseEvent, type ReactNode } from 'react'
import { ArrowLeft, Check, KeyRound, RefreshCw, ShieldCheck, Terminal } from 'lucide-react'
import type { Navigate } from '../../lib/navigation'
import { useAuth } from '../../lib/auth-context'
import { ThemeToggle } from '../ThemeToggle'
import { UserProfileMenu } from '../UserProfileMenu'
import './auth.css'

interface AuthLinkProps {
  href: string
  navigate: Navigate
  className?: string
  children: ReactNode
  onClick?: () => void
}

export function AuthLink({ href, navigate, className, children, onClick }: AuthLinkProps) {
  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.()
    if (
      event.defaultPrevented
      || event.button !== 0
      || event.metaKey
      || event.ctrlKey
      || event.shiftKey
      || event.altKey
    ) return
    event.preventDefault()
    navigate(href)
  }

  return <a href={href} className={className} onClick={handleClick}>{children}</a>
}

interface AuthShellProps {
  eyebrow: string
  title: ReactNode
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
  visualTitle?: string
  visualDescription?: string
}

const visualHighlights = [
  { icon: ShieldCheck, label: 'Email and password authentication' },
  { icon: RefreshCw, label: 'Session restored after a refresh' },
  { icon: KeyRound, label: 'Secure password recovery by email' },
]

export function AuthShell({
  eyebrow,
  title,
  description,
  children,
  footer,
  wide = false,
  visualTitle = 'One account for your whole Fieldnotes workspace.',
  visualDescription = 'Sign in across devices and keep your study library, practice history, and saved material together.',
}: AuthShellProps) {
  const [logoUnavailable, setLogoUnavailable] = useState(false)
  const { user } = useAuth()

  return <div className="auth-page">
    <div className="auth-backdrop" aria-hidden="true">
      <span className="auth-orb auth-orb-one" />
      <span className="auth-orb auth-orb-two" />
    </div>

    <header className="auth-topbar">
      <a href="/" className="auth-brand">
        {logoUnavailable
          ? <><span className="auth-brand-mark"><Terminal size={17} strokeWidth={2.1} /></span><span>fieldnotes<span className="brand-period">.</span></span></>
          : <img className="fieldnotes-logo auth-brand-logo" src="/images/fieldnotes-logo.png" alt="Fieldnotes" onError={() => setLogoUnavailable(true)} />}
      </a>
      <div className="auth-topbar-actions">
        {user ? <UserProfileMenu /> : <ThemeToggle className="auth-theme-toggle" />}
        <a className="auth-topbar-link" href="/"><ArrowLeft size={14} aria-hidden="true" /> Back to learning</a>
      </div>
    </header>

    <main className={`auth-main${wide ? ' is-wide' : ''}`}>
      <section className="auth-showcase" aria-label="About Fieldnotes accounts">
        <p className="auth-eyebrow"><span className="auth-eyebrow-line" aria-hidden="true" />FIELDNOTES / ACCOUNT</p>
        <h2>{visualTitle}</h2>
        <p className="auth-showcase-copy">{visualDescription}</p>

        <div className="auth-terminal" aria-hidden="true">
          <div className="auth-terminal-bar">
            <span className="auth-terminal-dots"><i /><i /><i /></span>
            <span>fieldnotes / auth</span>
            <span className="auth-terminal-live"><i />SECURE</span>
          </div>
          <div className="auth-terminal-body">
            <p><span className="auth-prompt">$</span> fieldnotes auth status</p>
            <p className="auth-terminal-line is-ok"><Check size={13} /> supabase session ready</p>
            <p className="auth-terminal-line is-ok"><Check size={13} /> profile protected by row-level security</p>
            <p className="auth-terminal-line is-muted">› tokens stay on this device · passwords are never stored by Fieldnotes</p>
            <p><span className="auth-prompt">$</span> <span className="auth-caret" /></p>
          </div>
        </div>

        <ul className="auth-highlights">
          {visualHighlights.map(({ icon: Icon, label }) => <li key={label}><span><Icon size={15} strokeWidth={1.8} aria-hidden="true" /></span>{label}</li>)}
        </ul>
      </section>

      <section className="auth-panel" aria-label="Authentication form">
        <div className="auth-card">
          <header className="auth-card-head">
            <p className="auth-card-eyebrow">{eyebrow}</p>
            <h1>{title}</h1>
            {description && <p className="auth-card-description">{description}</p>}
          </header>
          {children}
        </div>
        {footer && <div className="auth-card-footer">{footer}</div>}
        <p className="auth-fine-print">Protected by Supabase Auth · Fieldnotes never stores your password.</p>
      </section>
    </main>

    <footer className="auth-footer">
      <span>© 2026 Fieldnotes</span>
      <span className="auth-footer-mono">FOCUSED TECHNICAL LEARNING</span>
    </footer>
  </div>
}
