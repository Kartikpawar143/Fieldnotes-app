import { useCallback, useEffect, useState } from 'react'
import HomePage from './pages/HomePage'
import { LinuxCommandsPage } from './pages/LinuxCommandsPage'
import { LinuxDashboard } from './pages/LinuxDashboard'
import { LinuxQuestionPage } from './pages/LinuxQuestionPage'
import { LinuxQuestionBankPage } from './pages/LinuxQuestionBankPage'
import { LinuxTopicPage } from './pages/LinuxTopicPage'
import { LinuxVisualLearningPage } from './pages/LinuxVisualLearningPage'
import { Az900Page } from './pages/Az900Page'
import { AzureAdministrationPage } from './pages/AzureAdministrationPage'
import { AzureVisualLearningPage } from './pages/AzureVisualLearningPage'
import { AwsPage } from './pages/AwsPage'
import { AwsVisualLearningPage } from './pages/AwsVisualLearningPage'
import { AwsTroubleshootingPage } from './pages/AwsTroubleshootingPage'
import { DepartmentTestsPage } from './pages/DepartmentTestsPage'
import { BookmarksPage } from './pages/BookmarksPage'
import { AccountPage } from './pages/AccountPage'
import { ProgressPage } from './pages/ProgressPage'
import { LoginPage } from './pages/auth/LoginPage'
import { SignUpPage } from './pages/auth/SignUpPage'
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage'
import { ResetPasswordPage } from './pages/auth/ResetPasswordPage'
import { VerifyEmailPage } from './pages/auth/VerifyEmailPage'
import { DashboardPage } from './pages/DashboardPage'
import { RedirectIfAuthenticated, RequireAuth } from './components/auth/RouteGuards'
import { AuthRouteLoading } from './components/auth/AuthRouteLoading'
import { AuthGateProvider } from './components/auth/AuthGate'
import { StartupLoader } from './components/StartupLoader'
import { useAuth } from './lib/auth-context'
import { useTheme } from './lib/theme'
import { safeRedirectPath } from './lib/auth-validation'

const STARTUP_SEEN_KEY = 'fieldnotes.startup-loader-seen.v1'

function hasSeenStartupLoader() {
  try { return window.sessionStorage.getItem(STARTUP_SEEN_KEY) === 'true' } catch { return false }
}

function App() {
  const { loading: authLoading, user } = useAuth()
  const { refreshThemeSnapshots } = useTheme()
  const [startupState, setStartupState] = useState<'loading' | 'exiting' | 'ready'>(() => hasSeenStartupLoader() ? 'ready' : 'loading')
  const [route, setRoute] = useState(() => `${window.location.pathname}${window.location.search}`)

  useEffect(() => {
    if (hasSeenStartupLoader()) return
    const exitTimer = window.setTimeout(() => setStartupState('exiting'), 2800)
    const readyTimer = window.setTimeout(() => {
      try { window.sessionStorage.setItem(STARTUP_SEEN_KEY, 'true') } catch { /* Keep the startup experience for this page load if storage is blocked. */ }
      setStartupState('ready')
    }, 3000)
    return () => {
      window.clearTimeout(exitTimer)
      window.clearTimeout(readyTimer)
    }
  }, [])

  const navigate = useCallback((path: string) => {
    if (path === `${window.location.pathname}${window.location.search}`) return
    window.history.pushState({}, '', path)
    setRoute(`${window.location.pathname}${window.location.search}`)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }, [])

  useEffect(() => {
    const handlePopState = () => setRoute(`${window.location.pathname}${window.location.search}`)
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  const [pathname, search = ''] = route.split('?')
  const nextPath = safeRedirectPath(new URLSearchParams(search).get('next'), '/dashboard')
  const isLandingRoute = pathname === '/'
  const redirectAuthenticatedHome = isLandingRoute && !authLoading && Boolean(user)

  // Signed-in visitors go straight into the application. replaceState keeps
  // the landing page out of the back-button history so there is no redirect loop.
  useEffect(() => {
    if (!redirectAuthenticatedHome) return
    window.history.replaceState({}, '', '/dashboard')
    setRoute('/dashboard')
    window.scrollTo({ top: 0 })
  }, [redirectAuthenticatedHome])

  const isAuthRoute = ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-email'].includes(pathname)
  const isAuthExperience = isAuthRoute || pathname === '/account' || pathname === '/progress' || pathname === '/dashboard'

  // Pre-capture the ink snapshots once the route content is stable. The
  // controller debounces and skips capturing while the startup loader is up.
  const inkCaptureKey = (startupState === 'ready' || isAuthExperience || user) ? pathname : null
  useEffect(() => {
    if (!inkCaptureKey) return
    refreshThemeSnapshots(700)
  }, [inkCaptureKey, refreshThemeSnapshots])

  let page
  if (pathname === '/dashboard') page = <RequireAuth navigate={navigate}><DashboardPage navigate={navigate} /></RequireAuth>
  if (pathname === '/login') page = <RedirectIfAuthenticated navigate={navigate} nextPath={nextPath}><LoginPage navigate={navigate} search={search} nextPath={nextPath} /></RedirectIfAuthenticated>
  if (pathname === '/signup') page = <RedirectIfAuthenticated navigate={navigate} nextPath={nextPath}><SignUpPage navigate={navigate} nextPath={nextPath} /></RedirectIfAuthenticated>
  if (pathname === '/forgot-password') page = <ForgotPasswordPage navigate={navigate} search={search} />
  if (pathname === '/reset-password') page = <ResetPasswordPage navigate={navigate} search={search} />
  if (pathname === '/verify-email') page = <VerifyEmailPage navigate={navigate} search={search} />
  if (pathname === '/account') page = <RequireAuth navigate={navigate}><AccountPage navigate={navigate} /></RequireAuth>
  if (pathname === '/progress') page = <RequireAuth navigate={navigate}><ProgressPage navigate={navigate} /></RequireAuth>
  if (pathname === '/bookmarks') page = <BookmarksPage navigate={navigate} />
  if (pathname === '/tests') page = <DepartmentTestsPage navigate={navigate} />
  const testDepartmentMatch = pathname.match(/^\/tests\/(linux|aws|azure)$/)
  if (!page && testDepartmentMatch) page = <DepartmentTestsPage navigate={navigate} department={testDepartmentMatch[1]} />
  const testAttemptMatch = pathname.match(/^\/tests\/exam\/([a-f0-9]{32})$/)
  if (!page && testAttemptMatch) page = <DepartmentTestsPage navigate={navigate} attemptId={testAttemptMatch[1]} />
  const testResultMatch = pathname.match(/^\/tests\/results\/([a-f0-9]{32})$/)
  if (!page && testResultMatch) page = <DepartmentTestsPage navigate={navigate} resultId={testResultMatch[1]} />
  if (pathname === '/aws') page = <AwsPage navigate={navigate} view="overview" />
  if (!page && pathname === '/aws/visual-learning') page = <AwsVisualLearningPage navigate={navigate} requestedDiagramId={new URLSearchParams(search).get('diagram') ?? undefined} />
  if (!page && pathname === '/aws/troubleshooting') page = <AwsTroubleshootingPage navigate={navigate} />
  const awsLabMatch = pathname.match(/^\/aws\/troubleshooting\/([^/]+)$/)
  if (!page && awsLabMatch) {
    let slug = awsLabMatch[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug and show the lab not-found view. */ }
    page = <AwsTroubleshootingPage key={slug} navigate={navigate} slug={slug} />
  }
  if (!page && pathname === '/aws/questions') {
    const params = new URLSearchParams(search)
    page = <AwsPage navigate={navigate} view="questions" topicFilter={params.get('topic') ?? undefined} />
  }
  const awsQuestionMatch = pathname.match(/^\/aws\/questions\/([^/]+)$/)
  if (!page && awsQuestionMatch) {
    let slug = awsQuestionMatch[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug; the page will show the not-found state. */ }
    page = <AwsPage key={slug} navigate={navigate} view="question" slug={slug} />
  }
  const awsTopicMatch = pathname.match(/^\/aws\/topics\/([^/]+)$/)
  if (!page && awsTopicMatch) {
    let slug = awsTopicMatch[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug; the page will show the not-found state. */ }
    page = <AwsPage key={slug} navigate={navigate} view="topic" slug={slug} />
  }
  if (pathname === '/linux') page = <LinuxDashboard navigate={navigate} />
  else if (pathname === '/linux/visual-learning') page = <LinuxVisualLearningPage navigate={navigate} requestedDiagramId={new URLSearchParams(search).get('diagram') ?? undefined} />
  else if (pathname === '/linux/questions') {
    const params = new URLSearchParams(search)
    page = <LinuxQuestionBankPage navigate={navigate} topicFilter={params.get('topic') ?? undefined} />
  }
  const topicMatch = pathname.match(/^\/linux\/topics\/([^/]+)$/)
  if (!page && topicMatch) {
    let slug = topicMatch[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug; the page will show the not-found state. */ }
    page = <LinuxTopicPage key={slug} slug={slug} navigate={navigate} />
  }
  if (!page && pathname === '/linux/commands') page = <LinuxCommandsPage navigate={navigate} />
  const match = pathname.match(/^\/linux\/questions\/([^/]+)$/)
  if (!page && match) {
    let slug = match[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug; the API will return not found. */ }
    page = <LinuxQuestionPage key={slug} slug={slug} navigate={navigate} />
  }
  if (!page && pathname === '/azure/az-900') page = <Az900Page navigate={navigate} />
  if (!page && pathname === '/azure/visual-learning') page = <AzureVisualLearningPage navigate={navigate} requestedDiagramId={new URLSearchParams(search).get('diagram') ?? undefined} />
  const az900Match = pathname.match(/^\/azure\/az-900\/([^/]+)\/([^/]+)$/)
  if (!page && az900Match) {
    let sectionId = az900Match[1]
    let lessonId = az900Match[2]
    try { sectionId = decodeURIComponent(sectionId) } catch { /* Keep raw sectionId if malformed. */ }
    try { lessonId = decodeURIComponent(lessonId) } catch { /* Keep raw lessonId if malformed. */ }
    page = <Az900Page navigate={navigate} sectionId={sectionId} lessonId={lessonId} />
  }
  if (!page && pathname === '/azure') page = <AzureAdministrationPage navigate={navigate} view="overview" />
  if (!page && pathname === '/azure/questions') page = <AzureAdministrationPage navigate={navigate} view="questions" />
  const azureAdminQuestionMatch = pathname.match(/^\/azure\/questions\/([^/]+)$/)
  if (!page && azureAdminQuestionMatch) {
    let slug = azureAdminQuestionMatch[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug; the page will show its not-found state. */ }
    page = <AzureAdministrationPage key={slug} navigate={navigate} view="question" slug={slug} />
  }
  const azureTopicMatch = pathname.match(/^\/azure\/topics\/([^/]+)$/)
  if (!page && azureTopicMatch) {
    let slug = azureTopicMatch[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug; the page will show its not-found state. */ }
    page = <AzureAdministrationPage key={slug} navigate={navigate} view="topic" slug={slug} />
  }
  if (!page && pathname === '/azure/scenarios') page = <AzureAdministrationPage navigate={navigate} view="scenarios" />
  const azureScenarioMatch = pathname.match(/^\/azure\/scenarios\/([^/]+)$/)
  if (!page && azureScenarioMatch) {
    let slug = azureScenarioMatch[1]
    try { slug = decodeURIComponent(slug) } catch { /* Keep the raw slug; the page will show its not-found state. */ }
    page = <AzureAdministrationPage key={slug} navigate={navigate} view="scenario" slug={slug} />
  }
  if (!page && pathname === '/') page = <HomePage />

  // Never paint the public landing page while the session is being checked
  // or while a signed-in visitor is being sent into the application.
  if (isLandingRoute && authLoading) page = <AuthRouteLoading label="Checking your session…" />
  else if (isLandingRoute && user) page = <AuthRouteLoading label="Opening your dashboard…" />

  if (!page) page = <main className="route-not-found"><h1>That page isn’t here.</h1><a href="/linux">Return to Linux learning</a></main>
  if (startupState !== 'ready' && !isAuthExperience && !user) return <StartupLoader exiting={startupState === 'exiting'} />
  return <AuthGateProvider navigate={navigate}>{page}</AuthGateProvider>
}

export default App
