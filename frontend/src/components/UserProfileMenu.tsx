import { useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Bookmark, ChevronDown, LogOut, Moon, Sun, TrendingUp, UserRound } from 'lucide-react'
import { useAuth } from '../lib/auth-context'
import { flagSignedOutNotice } from '../lib/authNotice'
import { useTheme } from '../lib/theme'
import { inkOrigin } from '../lib/theme/ink/inkOrigin'
import type { Navigate } from '../lib/navigation'
import './user-menu.css'

interface UserProfileMenuProps {
  navigate?: Navigate
  className?: string
  placement?: 'down' | 'up' | 'rail'
}

function initialsFor(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return 'FN'
  const first = parts[0]?.[0] ?? ''
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? '' : ''
  return `${first}${last}`.toUpperCase()
}

export function UserProfileMenu({ navigate, className = '', placement = 'down' }: UserProfileMenuProps) {
  const { user, profile, signOut } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const [open, setOpen] = useState(false)
  const [avatarFailed, setAvatarFailed] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<(HTMLButtonElement | null)[]>([])

  const name = profile?.full_name
    ?? (typeof user?.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : null)
    ?? user?.email?.split('@')[0]
    ?? 'Fieldnotes learner'
  const email = user?.email ?? ''
  const avatarUrl = profile?.avatar_url
    ?? (typeof user?.user_metadata?.avatar_url === 'string' ? user.user_metadata.avatar_url : null)
  const showAvatar = Boolean(avatarUrl && !avatarFailed)

  const close = useCallback((restoreFocus = false) => {
    setOpen(false)
    if (restoreFocus) window.requestAnimationFrame(() => triggerRef.current?.focus())
  }, [])

  const go = (path: string) => {
    close()
    if (navigate) navigate(path)
    else window.location.assign(path)
  }

  const handleSignOut = async () => {
    setSigningOut(true)
    close()
    await signOut()
    setSigningOut(false)
    flagSignedOutNotice()
    // Navigate after the session is cleared so the final destination is the
    // public landing page, not the login page a route guard may briefly show.
    if (navigate) navigate('/')
    else window.location.assign('/')
  }

  useEffect(() => {
    if (!open) return
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) close()
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        close(true)
      }
    }
    document.addEventListener('pointerdown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    const frame = window.requestAnimationFrame(() => itemRefs.current[0]?.focus())
    return () => {
      window.cancelAnimationFrame(frame)
      document.removeEventListener('pointerdown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, close])

  if (!user) return null

  const moveFocus = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = itemRefs.current.filter((item): item is HTMLButtonElement => Boolean(item))
    if (!items.length) return
    const index = items.indexOf(document.activeElement as HTMLButtonElement)
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      items[(index + 1) % items.length]?.focus()
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      items[(index - 1 + items.length) % items.length]?.focus()
    } else if (event.key === 'Home') {
      event.preventDefault()
      items[0]?.focus()
    } else if (event.key === 'End') {
      event.preventDefault()
      items[items.length - 1]?.focus()
    } else if (event.key === 'Tab') {
      close()
    }
  }

  const menuItems = [
    { id: 'profile', label: 'My Profile', icon: UserRound, action: () => go('/account') },
    { id: 'progress', label: 'My Learning Progress', icon: TrendingUp, action: () => go('/progress') },
    { id: 'bookmarks', label: 'My Bookmarks', icon: Bookmark, action: () => go('/bookmarks') },
  ]

  return <div className={`user-menu is-${placement}${className ? ` ${className}` : ''}`} ref={menuRef}>
    <button
      ref={triggerRef}
      type="button"
      className={`user-menu-trigger${open ? ' is-open' : ''}`}
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls="user-profile-menu"
      aria-label={`Open profile menu for ${name}`}
      title={`${name} · ${email}`}
      onClick={() => setOpen((value) => !value)}
    >
      <span className="user-menu-avatar" aria-hidden="true">
        {showAvatar
          ? <img src={avatarUrl ?? ''} alt="" onError={() => setAvatarFailed(true)} />
          : initialsFor(name)}
      </span>
      <ChevronDown className="user-menu-chevron" size={13} aria-hidden="true" />
    </button>

    <div id="user-profile-menu" className={`user-menu-dropdown${open ? ' is-open' : ''}`} role="menu" aria-label="Account menu" aria-hidden={!open} data-ink-ignore onKeyDown={moveFocus}>
      <div className="user-menu-identity">
        <span className="user-menu-identity-avatar" aria-hidden="true">
          {showAvatar ? <img src={avatarUrl ?? ''} alt="" onError={() => setAvatarFailed(true)} /> : initialsFor(name)}
        </span>
        <span className="user-menu-identity-copy">
          <strong>{name}</strong>
          <small>{email}</small>
        </span>
      </div>
      <div className="user-menu-divider" />
      {menuItems.map((item, index) => {
        const Icon = item.icon
        return <button
          key={item.id}
          ref={(node) => { itemRefs.current[index] = node }}
          type="button"
          role="menuitem"
          className="user-menu-item"
          onClick={item.action}
        >
          <Icon size={15} aria-hidden="true" />
          <span>{item.label}</span>
        </button>
      })}
      <div className="user-menu-divider" />
      <button
        ref={(node) => { itemRefs.current[menuItems.length] = node }}
        type="button"
        role="menuitem"
        className="user-menu-item user-menu-theme"
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
        onClick={(event) => {
          const origin = inkOrigin(event, event.currentTarget)
          close()
          toggleTheme(origin)
        }}
      >
        <span key={theme} className="user-menu-theme-icon" aria-hidden="true">
          {theme === 'dark' ? <Moon size={15} /> : <Sun size={15} />}
        </span>
        <span>Theme</span>
        <small className="user-menu-item-state">{theme === 'dark' ? 'Dark' : 'Light'}</small>
      </button>
      <button
        ref={(node) => { itemRefs.current[menuItems.length + 1] = node }}
        type="button"
        role="menuitem"
        className="user-menu-item is-danger"
        disabled={signingOut}
        onClick={() => void handleSignOut()}
      >
        <LogOut size={15} aria-hidden="true" />
        <span>{signingOut ? 'Signing out…' : 'Sign Out'}</span>
      </button>
    </div>
  </div>
}
