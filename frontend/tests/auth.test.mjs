import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

const source = await readFile(new URL('../src/lib/auth-validation.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText
const validation = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)

const urlSource = await readFile(new URL('../src/lib/supabase-url.ts', import.meta.url), 'utf8')
const urlCompiled = ts.transpileModule(urlSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText
const { normalizeSupabaseUrl } = await import(`data:text/javascript;base64,${Buffer.from(urlCompiled).toString('base64')}`)

test('Supabase project URLs are normalized before creating the client', () => {
  assert.equal(normalizeSupabaseUrl('https://abc.supabase.co'), 'https://abc.supabase.co')
  assert.equal(normalizeSupabaseUrl('  https://abc.supabase.co/  '), 'https://abc.supabase.co')
  assert.equal(normalizeSupabaseUrl('https://abc.supabase.co/rest/v1/'), 'https://abc.supabase.co')
  assert.equal(normalizeSupabaseUrl('https://abc.supabase.co/auth/v1'), 'https://abc.supabase.co')
  assert.equal(normalizeSupabaseUrl(''), '')
})

test('email validation accepts normal addresses and rejects malformed input', () => {
  assert.equal(validation.validateEmail('ada@example.com'), null)
  assert.equal(validation.validateEmail('  ada@example.com  '), null)
  assert.match(validation.validateEmail(''), /Enter your email/)
  assert.match(validation.validateEmail('ada@example'), /valid email/)
  assert.match(validation.validateEmail('ada example.com'), /valid email/)
})

test('password validation requires length, case, and a number', () => {
  assert.equal(validation.validatePassword('Fieldnotes1'), null)
  assert.match(validation.validatePassword('short'), /at least 8/)
  assert.match(validation.validatePassword('lowercase1'), /uppercase/)
  assert.match(validation.validatePassword('UPPERCASE1'), /lowercase/)
  assert.match(validation.validatePassword('NoNumbers'), /number/)
  assert.deepEqual(validation.getPasswordChecks('Fieldnotes1'), { length: true, lowercase: true, uppercase: true, number: true })
})

test('confirmation and full name validation are explicit', () => {
  assert.equal(validation.validateConfirmPassword('Fieldnotes1', 'Fieldnotes1'), null)
  assert.match(validation.validateConfirmPassword('Fieldnotes1', 'other'), /do not match/)
  assert.equal(validation.validateFullName('Ada Lovelace'), null)
  assert.match(validation.validateFullName('A'), /at least 2/)
})

test('post-login redirects only allow same-origin app paths', () => {
  assert.equal(validation.safeRedirectPath('/bookmarks?department=aws'), '/bookmarks?department=aws')
  assert.equal(validation.safeRedirectPath(null), '/account')
  assert.equal(validation.safeRedirectPath('https://evil.example/steal'), '/account')
  assert.equal(validation.safeRedirectPath('//evil.example/steal'), '/account')
  assert.equal(validation.safeRedirectPath('/\\evil.example'), '/account')
  assert.equal(validation.safeRedirectPath('/login'), '/account')
  assert.equal(validation.safeRedirectPath('/signup?next=/account'), '/account')
})

test('next parameters survive auth page links', () => {
  assert.equal(validation.withNext('/signup', '/account'), '/signup')
  assert.equal(validation.withNext('/signup', '/dashboard'), '/signup')
  assert.equal(validation.withNext('/signup', '/bookmarks'), '/signup?next=%2Fbookmarks')
})

test('auth routes, provider, guards, and bearer token wiring are present', async () => {
  const [app, main, api, supabase, context] = await Promise.all([
    readFile(new URL('../src/App.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/main.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/lib/api.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/lib/supabase.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/lib/auth-context.tsx', import.meta.url), 'utf8'),
  ])

  for (const route of ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-email', '/account']) {
    assert.ok(app.includes(`'${route}'`), `${route} should be routed`)
  }
  assert.match(app, /RequireAuth/)
  assert.match(app, /RedirectIfAuthenticated/)
  assert.match(main, /AuthProvider/)
  assert.match(api, /getAccessToken/)
  assert.match(api, /Authorization/)
  assert.match(api, /Bearer/)
  assert.match(api, /refreshAccessToken/)
  assert.match(api, /response\.status === 401/)
  assert.match(supabase, /VITE_SUPABASE_URL/)
  assert.doesNotMatch(supabase, /SERVICE_ROLE|service_role/i)
  assert.match(context, /updateProfile/)
  assert.match(context, /\.eq\('id', user\.id\)/)
  assert.doesNotMatch(context, /SERVICE_ROLE|service_role/i)
})

test('guest-first navigation hides auth buttons and shows the profile menu only when signed in', async () => {
  const [home, profileMenu, workspace] = await Promise.all([
    readFile(new URL('../src/pages/FieldnotesHomePage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/UserProfileMenu.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/WorkspaceNavigation.tsx', import.meta.url), 'utf8'),
  ])

  assert.doesNotMatch(home, /fn-header-auth|fn-nav-auth|Log in|Sign up/i)
  assert.match(home, /<ThemeToggle[^>]*\/>/)
  assert.doesNotMatch(home, /UserProfileMenu/)
  assert.match(profileMenu, /if \(!user\) return null/)
  for (const item of ['My Profile', 'My Learning Progress', 'My Bookmarks', 'Theme', 'Sign Out']) assert.ok(profileMenu.includes(item), `${item} should be in the profile menu`)
  for (const key of ["event.key === 'Escape'", "'ArrowDown'", "'ArrowUp'", "'Home'", "'End'"]) assert.ok(profileMenu.includes(key), `${key} keyboard handling should exist`)
  assert.match(profileMenu, /pointerdown/)
  assert.match(workspace, /!user && <ThemeToggle/)
  assert.match(workspace, /<UserProfileMenu/)
})

test('authenticated visitors skip the landing page and get Dashboard navigation with theme in the profile menu', async () => {
  const [app, workspace, profileMenu, authShell, dashboard] = await Promise.all([
    readFile(new URL('../src/App.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/WorkspaceNavigation.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/UserProfileMenu.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/auth/AuthShell.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/DashboardPage.tsx', import.meta.url), 'utf8'),
  ])

  assert.match(app, /const \{ loading: authLoading, user \} = useAuth\(\)/)
  assert.match(app, /redirectAuthenticatedHome/)
  assert.match(app, /window\.history\.replaceState\(\{\}, '', '\/dashboard'\)/)
  assert.match(app, /AuthRouteLoading label="Checking your session…"/)
  assert.match(app, /AuthRouteLoading label="Opening your dashboard…"/)
  assert.match(app, /pathname === '\/dashboard'/)
  assert.match(app, /<RequireAuth[^>]*><DashboardPage/)
  assert.match(app, /startupState !== 'ready' && !isAuthExperience && !user/)

  assert.match(workspace, /label: 'Dashboard'/)
  assert.match(workspace, /label: 'Home'/)
  assert.match(workspace, /pathname === '\/dashboard'/)
  assert.match(profileMenu, /useTheme/)
  assert.match(profileMenu, /toggleTheme/)
  assert.match(profileMenu, /Switch to \$\{theme === 'dark' \? 'light' : 'dark'\} theme/)
  assert.match(authShell, /\{user \? <UserProfileMenu \/> : <ThemeToggle/)
  assert.match(dashboard, /Your Learning Overview/)
  assert.match(dashboard, /Learning Activity/)
  assert.match(dashboard, /Practice Performance/)
  assert.match(dashboard, /Fieldnotes AI Assistant/)
})

test('save actions require auth and personal data goes through Supabase RLS', async () => {
  const [gate, questionBookmark, diagramBookmark, progression, az900, awsLabs, azureScenarios, userData, tests] = await Promise.all([
    readFile(new URL('../src/components/auth/AuthGate.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/QuestionBookmarkButton.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/DiagramBookmarkButton.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/QuestionProgression.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/Az900Page.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/AwsTroubleshootingPage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/AzureAdministrationPage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/lib/userData.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/DepartmentTestsPage.tsx', import.meta.url), 'utf8'),
  ])

  assert.ok(gate.includes('Create your free Fieldnotes account'))
  assert.ok(gate.includes('Sign up to save your learning progress, bookmark questions and access your personal learning dashboard across devices.'))
  for (const button of ['Create Free Account', 'Log In', 'Continue Exploring']) assert.ok(gate.includes(button))
  assert.match(gate, /role="dialog"/)
  assert.match(gate, /aria-modal="true"/)
  assert.match(gate, /event\.key === 'Escape'/)
  assert.match(gate, /event\.key !== 'Tab'/)

  for (const [name, source] of [['question bookmark', questionBookmark], ['diagram bookmark', diagramBookmark], ['progression', progression], ['AZ-900', az900], ['AWS labs', awsLabs], ['Azure scenarios', azureScenarios]]) {
    assert.match(source, /requireAuth/, `${name} should check authentication before saving`)
  }
  for (const source of [awsLabs, azureScenarios]) assert.match(source, /writeUserData/)
  assert.match(userData, /from\('user_learning_data'\)/)
  assert.match(userData, /if \(!ownerId \|\| !hydratedOwners\.has\(ownerId\)\) return false/)
  assert.doesNotMatch(userData, /SERVICE_ROLE|service_role/i)
  assert.match(tests, /savePracticeResult/)
  assert.match(tests, /Create an account to save it/)
})
