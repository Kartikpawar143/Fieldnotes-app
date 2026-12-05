import './auth.css'

export function AuthRouteLoading({ label = 'Loading your account…' }: { label?: string }) {
  return <div className="auth-route-loading" role="status" aria-live="polite">
    <span className="auth-route-mark" aria-hidden="true" />
    <span>{label}</span>
  </div>
}
