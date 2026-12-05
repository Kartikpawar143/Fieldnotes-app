import { useEffect, type ReactNode } from 'react'
import type { Navigate } from '../../lib/navigation'
import { useAuth } from '../../lib/auth-context'
import { AuthRouteLoading } from './AuthRouteLoading'

export function RequireAuth({ navigate, children }: { navigate: Navigate; children: ReactNode }) {
  const { loading, user } = useAuth()
  const shouldRedirect = !loading && !user

  useEffect(() => {
    if (!shouldRedirect) return
    const next = `${window.location.pathname}${window.location.search}`
    navigate(`/login?next=${encodeURIComponent(next)}`)
  }, [navigate, shouldRedirect])

  if (loading) return <AuthRouteLoading label="Restoring your session…" />
  if (!user) return <AuthRouteLoading label="Redirecting to sign in…" />
  return <>{children}</>
}

export function RedirectIfAuthenticated({ navigate, nextPath, children }: { navigate: Navigate; nextPath: string; children: ReactNode }) {
  const { loading, user } = useAuth()
  const shouldRedirect = !loading && Boolean(user)

  useEffect(() => {
    if (shouldRedirect) navigate(nextPath)
  }, [navigate, nextPath, shouldRedirect])

  if (loading) return <AuthRouteLoading label="Checking your session…" />
  if (user) return <AuthRouteLoading label="Opening your account…" />
  return <>{children}</>
}
