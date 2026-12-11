import { useState, type FormEvent } from 'react'
import { ArrowUpRight, Bookmark, CalendarDays, ClipboardCheck, LogOut, MailCheck, RefreshCw, ShieldCheck, UserRound } from 'lucide-react'
import { AuthShell, AuthLink } from '../components/auth/AuthShell'
import { WorkspaceNavigation } from '../components/WorkspaceNavigation'
import { AuthRouteLoading } from '../components/auth/AuthRouteLoading'
import { AuthField, FormAlert } from '../components/auth/AuthForm'
import { useAuth } from '../lib/auth-context'
import { flagSignedOutNotice } from '../lib/authNotice'
import { validateFullName } from '../lib/auth-validation'
import type { Navigate } from '../lib/navigation'

function formatDate(value: string | null | undefined): string {
  if (!value) return 'Not available'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not available'
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' }).format(date)
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'FN'
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return `${first}${last}`.toUpperCase()
}

export function AccountPage({ navigate }: { navigate: Navigate }) {
  const { user, profile, profileLoading, profileError, refreshProfile, updateProfile, signOut } = useAuth()
  const [signingOut, setSigningOut] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [editingName, setEditingName] = useState(false)
  const [nameDraft, setNameDraft] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [nameSaved, setNameSaved] = useState(false)
  const [savingName, setSavingName] = useState(false)

  if (!user) return <AuthRouteLoading label="Opening your account…" />

  const metadataName = typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null
  const fullName = profile?.full_name?.trim() || metadataName?.trim() || user.email?.split('@')[0] || 'Fieldnotes learner'
  const avatarUrl = profile?.avatar_url ?? (typeof user.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null)
  const verified = Boolean(user.email_confirmed_at)

  const handleSignOut = async () => {
    setSigningOut(true)
    await signOut()
    setSigningOut(false)
    flagSignedOutNotice()
    navigate('/')
  }

  const startEditingName = () => {
    setNameDraft(profile?.full_name?.trim() || metadataName?.trim() || '')
    setNameError(null)
    setNameSaved(false)
    setEditingName(true)
  }

  const handleProfileSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const validationError = validateFullName(nameDraft)
    setNameError(validationError)
    if (validationError) return

    setSavingName(true)
    const result = await updateProfile(nameDraft)
    setSavingName(false)
    if (result.error) {
      setNameError(result.error)
      return
    }
    setEditingName(false)
    setNameSaved(true)
  }

  return <WorkspaceNavigation department="Settings" subtitle="LEARNING WORKSPACE" navigate={navigate} groups={[]} visualPath="" questionsPath="">
    <AuthShell
    eyebrow="YOUR ACCOUNT"
    title={<>Hello, <span>{fullName.split(' ')[0]}.</span></>}
    description="Manage your Fieldnotes account and jump back into learning."
    wide
    visualTitle="Your account, kept simple."
    visualDescription="Your profile is tied to your authenticated Supabase user ID. Row-level security keeps it yours."
    footer={<p className="auth-switch">Need a fresh start? <AuthLink href="/" navigate={navigate} className="auth-inline-link">Return to Fieldnotes</AuthLink></p>}
  >
    <div className="account-card">
      <div className="account-identity">
        <span className="account-avatar" aria-hidden="true">
          {avatarUrl && !avatarFailed
            ? <img src={avatarUrl} alt="" onError={() => setAvatarFailed(true)} />
            : initialsFor(fullName)}
        </span>
        <div className="account-identity-copy">
          <h2>{fullName}</h2>
          <p>{user.email}</p>
          <span className={`account-badge ${verified ? 'is-verified' : 'is-pending'}`}>
            {verified ? <ShieldCheck size={13} aria-hidden="true" /> : <MailCheck size={13} aria-hidden="true" />}
            {verified ? 'Email verified' : 'Email verification pending'}
          </span>
        </div>
      </div>

      {editingName
        ? <form className="account-profile-form" onSubmit={handleProfileSubmit} noValidate>
            <AuthField
              label="Full name"
              name="profile-full-name"
              type="text"
              autoComplete="name"
              placeholder="Ada Lovelace"
              value={nameDraft}
              error={nameError}
              onChange={(event) => {
                setNameDraft(event.target.value)
                if (nameError) setNameError(null)
              }}
            />
            <div className="account-profile-actions">
              <button type="submit" className="auth-secondary-button" disabled={savingName}>
                {savingName ? 'Saving…' : 'Save name'}
              </button>
              <button type="button" className="auth-inline-button" onClick={() => setEditingName(false)}>Cancel</button>
            </div>
          </form>
        : <button type="button" className="auth-inline-button account-edit-name" onClick={startEditingName}>Edit profile name</button>}

      {nameSaved && <FormAlert tone="success">Your profile name was updated.</FormAlert>}

      {!verified && <FormAlert tone="notice">
        Verify your email to secure your account. <AuthLink href={`/verify-email?email=${encodeURIComponent(user.email ?? '')}`} navigate={navigate} className="auth-inline-link">Resend verification email</AuthLink>
      </FormAlert>}

      {profileLoading && !profile && <p className="account-loading" role="status">Loading your profile details…</p>}

      {profileError && <FormAlert tone="notice">
        {profileError}
        <button type="button" className="auth-inline-button" onClick={() => void refreshProfile()} disabled={profileLoading}>
          <RefreshCw size={13} className={profileLoading ? 'auth-spin' : undefined} aria-hidden="true" /> Retry
        </button>
      </FormAlert>}

      <dl className="account-details">
        <div>
          <dt><CalendarDays size={14} aria-hidden="true" /> Member since</dt>
          <dd>{formatDate(profile?.created_at ?? user.created_at)}</dd>
        </div>
        <div>
          <dt><UserRound size={14} aria-hidden="true" /> Last sign in</dt>
          <dd>{formatDate(user.last_sign_in_at)}</dd>
        </div>
        <div>
          <dt><ShieldCheck size={14} aria-hidden="true" /> Auth provider</dt>
          <dd>Email &amp; password</dd>
        </div>
      </dl>

      <div className="account-actions">
        <AuthLink href="/bookmarks" navigate={navigate} className="account-action">
          <Bookmark size={16} aria-hidden="true" /><span><strong>Saved bookmarks</strong><small>Review questions and diagrams you saved.</small></span><ArrowUpRight size={15} aria-hidden="true" />
        </AuthLink>
        <AuthLink href="/tests" navigate={navigate} className="account-action">
          <ClipboardCheck size={16} aria-hidden="true" /><span><strong>Practice tests</strong><small>Start a department MCQ session.</small></span><ArrowUpRight size={15} aria-hidden="true" />
        </AuthLink>
      </div>

      <button type="button" className="account-signout" onClick={() => void handleSignOut()} disabled={signingOut}>
        <LogOut size={15} aria-hidden="true" /> {signingOut ? 'Signing out…' : 'Sign out'}
      </button>
    </div>
    </AuthShell>
  </WorkspaceNavigation>
}
