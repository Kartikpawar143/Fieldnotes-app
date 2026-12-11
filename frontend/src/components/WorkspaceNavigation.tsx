import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { BookMarked, BookOpen, Bookmark, BriefcaseBusiness, Check, ChevronDown, ChevronRight, ClipboardCheck, Cloud, Command, Home, Layers3, LayoutDashboard, LayoutGrid, Menu, Network, PanelLeftClose, PanelLeftOpen, Search, Server, Shield, ShieldAlert, X } from 'lucide-react'
import type { Navigate } from '../lib/navigation'
import { useAuth } from '../lib/auth-context'
import { ThemeToggle } from './ThemeToggle'
import { UserProfileMenu } from './UserProfileMenu'
import { WorkspaceBranchedMenu } from './WorkspaceBranchedMenu'
import './workspace.css'

export interface WorkspaceItem {
  id: string
  label: string
  icon?: LucideIcon
  href?: string
  active?: boolean
  count?: number
  badge?: string
  disabled?: boolean
  onSelect?: () => void
}

export interface WorkspaceGroup { id: string; label: string; items: WorkspaceItem[] }

interface WorkspaceNavigationProps {
  department: string
  subtitle: string
  navigate: Navigate
  groups: WorkspaceGroup[]
  children: ReactNode
  visualPath: string
  questionsPath: string
  practiceAction?: () => void
  hideMobileToggle?: boolean
}

const COLLAPSED_KEY = 'fieldnotes.workspace.sidebar-collapsed.v1'

export function WorkspaceNavigation({ department, subtitle, navigate, groups, children, visualPath, questionsPath, practiceAction, hideMobileToggle = false }: WorkspaceNavigationProps) {
  const { user } = useAuth()
  const [isDesktopNavigation, setIsDesktopNavigation] = useState(() => window.matchMedia('(min-width: 1025px)').matches)
  const [collapsed, setCollapsed] = useState(() => {
    if (window.location.pathname.startsWith('/bookmarks')) return false
    try { return window.localStorage.getItem(COLLAPSED_KEY) === 'true' } catch { return false }
  })
  const [sidebarOpen, setSidebarOpen] = useState(() => window.location.pathname.startsWith('/bookmarks') && !window.matchMedia('(max-width: 820px)').matches)
  const [selectedRailSection, setSelectedRailSection] = useState<'departments' | 'visual' | 'practice' | null>(null)
  const [mobilePicker, setMobilePicker] = useState<'departments' | 'visual' | 'bookmarks' | 'tests' | null>(null)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((group) => [group.id, true])))
  const sidebarScrollRef = useRef<HTMLDivElement>(null)
  const currentPath = `${window.location.pathname}${window.location.search}`

  useEffect(() => {
    const desktopQuery = window.matchMedia('(min-width: 1025px)')
    const updateDesktopNavigation = () => setIsDesktopNavigation(desktopQuery.matches)
    updateDesktopNavigation()
    desktopQuery.addEventListener('change', updateDesktopNavigation)
    return () => desktopQuery.removeEventListener('change', updateDesktopNavigation)
  }, [])

  useEffect(() => {
    setSelectedRailSection(null)
    setMobilePicker(null)
  }, [currentPath])

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSidebarOpen(false)
        setMobilePicker(null)
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  useEffect(() => {
    const closePickerOnDesktop = () => { if (!window.matchMedia('(max-width: 820px)').matches) setMobilePicker(null) }
    window.addEventListener('resize', closePickerOnDesktop)
    return () => window.removeEventListener('resize', closePickerOnDesktop)
  }, [])

  useEffect(() => {
    if (!mobilePicker) return
    const previousOverflow = document.body.style.overflow
    const previousOverscroll = document.body.style.overscrollBehavior
    const previouslyFocused = document.activeElement
    document.body.style.overflow = 'hidden'
    document.body.style.overscrollBehavior = 'none'
    const focusFrame = window.requestAnimationFrame(() => document.querySelector<HTMLButtonElement>('.workspace-mobile-picker-item')?.focus({ preventScroll: true }))
    return () => {
      window.cancelAnimationFrame(focusFrame)
      document.body.style.overflow = previousOverflow
      document.body.style.overscrollBehavior = previousOverscroll
      if (previouslyFocused instanceof HTMLElement && previouslyFocused.isConnected) previouslyFocused.focus({ preventScroll: true })
    }
  }, [mobilePicker])

  const homeSection = (id: string) => {
    navigate(`/#${id}`)
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }
  const go = (href: string) => {
    setSidebarOpen(false)
    setMobilePicker(null)
    if (href.startsWith('/#')) { homeSection(href.slice(2)); return }
    const [path, hash] = href.split('#')
    navigate(path || window.location.pathname)
    if (hash) window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }
  const setCollapsedPersisted = (value: boolean) => {
    setCollapsed(value)
    try { window.localStorage.setItem(COLLAPSED_KEY, String(value)) } catch { /* Keep the state for this session if storage is blocked. */ }
  }
  const openRailSection = (section: 'departments' | 'visual' | 'practice') => {
    setSelectedRailSection(section)
    setOpenGroups((current) => ({ ...current, [`rail-${section}`]: true }))
    if (collapsed) setCollapsedPersisted(false)
    setSidebarOpen(true)
    if (section === 'departments' || section === 'visual') {
      window.requestAnimationFrame(() => sidebarScrollRef.current?.scrollTo({
        top: 0,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      }))
    }
  }
  const selectRailSection = (section: 'departments' | 'visual') => {
    if (window.matchMedia('(max-width: 820px)').matches) {
      setSidebarOpen(false)
      setMobilePicker((current) => current === section ? null : section)
      return
    }
    openRailSection(section)
  }
  const openBookmarks = () => {
    if (window.matchMedia('(max-width: 820px)').matches) {
      setSidebarOpen(false)
      setMobilePicker((current) => current === 'bookmarks' ? null : 'bookmarks')
      return
    }
    setSelectedRailSection(null)
    setCollapsedPersisted(false)
    go('/bookmarks')
    setSidebarOpen(true)
  }
  const openTests = () => {
    if (window.matchMedia('(max-width: 820px)').matches) {
      setSidebarOpen(false)
      setMobilePicker((current) => current === 'tests' ? null : 'tests')
      return
    }
    go('/tests')
  }
  const railSectionSelected = selectedRailSection !== null
  const pathname = window.location.pathname
  const isTestRoute = pathname.startsWith('/tests')
  const isVisualRoute = /\/visual-learning(?:\/|$)/.test(pathname)
  const isBookmarksRoute = pathname.startsWith('/bookmarks')
  const isDepartmentRoute = /^\/(linux|aws|azure)(?:\/|$)/.test(pathname) && !isVisualRoute
  const isDepartmentOverview = /^\/(linux|aws|azure)\/?$/.test(pathname)
  const iconItems = [
    user
      ? { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard', active: pathname === '/dashboard', mobileActive: pathname === '/dashboard', pickerOpen: false }
      : { id: 'home', label: 'Home', icon: Home, href: '/', active: pathname === '/', mobileActive: pathname === '/', pickerOpen: false },
    { id: 'departments', label: 'Departments', icon: LayoutGrid, action: () => selectRailSection('departments'), active: railSectionSelected && selectedRailSection === 'departments', mobileActive: isDepartmentRoute, pickerOpen: mobilePicker === 'departments', expanded: mobilePicker === 'departments' || (selectedRailSection && selectedRailSection === 'departments'), expandable: true },
    { id: 'visual', label: 'Visual learning', icon: Network, action: () => selectRailSection('visual'), active: railSectionSelected ? selectedRailSection === 'visual' : Boolean(visualPath && pathname === visualPath), mobileActive: isVisualRoute, pickerOpen: mobilePicker === 'visual', expanded: mobilePicker === 'visual' || selectedRailSection === 'visual', expandable: true },
    { id: 'test', label: 'MCQ Tests', mobileLabel: 'Tests', icon: ClipboardCheck, action: openTests, active: !railSectionSelected && pathname.startsWith('/tests'), mobileActive: pathname.startsWith('/tests'), pickerOpen: mobilePicker === 'tests', expanded: mobilePicker === 'tests', expandable: window.matchMedia('(max-width: 820px)').matches },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark, action: openBookmarks, active: !railSectionSelected && pathname.startsWith('/bookmarks'), mobileActive: pathname.startsWith('/bookmarks'), pickerOpen: mobilePicker === 'bookmarks', expanded: window.matchMedia('(max-width: 820px)').matches ? mobilePicker === 'bookmarks' : pathname.startsWith('/bookmarks') && sidebarOpen, expandable: true },
  ]
  const departmentItems: WorkspaceItem[] = [
    { id: 'linux-department', label: 'Linux Administration', icon: Server, href: '/linux', active: window.location.pathname.startsWith('/linux') },
    { id: 'aws-department', label: 'AWS Cloud', icon: Cloud, href: '/aws', active: window.location.pathname.startsWith('/aws') },
    { id: 'azure-department', label: 'Microsoft Azure', icon: Shield, href: '/azure', active: pathname === '/azure' || (pathname.startsWith('/azure/') && !isVisualRoute) },
  ]
  const bookmarkDepartment = isBookmarksRoute
    ? new URLSearchParams(window.location.search).get('department') ?? 'linux'
    : null
  const bookmarkDepartmentItems = departmentItems.map((item) => {
    const departmentId = item.id.replace(/-department$/, '')
    return { ...item, href: `/bookmarks?department=${departmentId}`, active: bookmarkDepartment === departmentId }
  })
  const testDepartmentItems = departmentItems.map((item) => {
    const departmentId = item.id.replace(/-department$/, '')
    return { ...item, href: `/tests/${departmentId}`, active: pathname === `/tests/${departmentId}` }
  })
  const visualItems: WorkspaceItem[] = [
    { id: 'linux-visual', label: 'Linux visual learning', icon: Network, href: '/linux/visual-learning', active: window.location.pathname === '/linux/visual-learning' },
    { id: 'aws-visual', label: 'AWS Cloud visual learning', icon: Network, href: '/aws/visual-learning', active: window.location.pathname === '/aws/visual-learning' },
    { id: 'azure-visual', label: 'Azure visual learning', icon: Network, href: '/azure/visual-learning', active: window.location.pathname === '/azure/visual-learning' },
  ]
  const practiceItems: WorkspaceItem[] = [
    { id: 'practice-questions', label: 'Browse questions', icon: Search, href: questionsPath, active: window.location.pathname.includes('/questions') },
    ...(practiceAction ? [{ id: 'practice-mode', label: department === 'AZ-900' ? 'Timed practice exam' : 'Practice mode', icon: BriefcaseBusiness, onSelect: practiceAction }] : []),
  ]
  const railGroup: WorkspaceGroup[] = selectedRailSection ? [{
    id: `rail-${selectedRailSection}`,
    label: selectedRailSection === 'departments' ? 'DEPARTMENTS' : selectedRailSection === 'visual' ? 'VISUAL LEARNING' : 'INTERVIEW PRACTICE',
    items: selectedRailSection === 'departments' ? departmentItems : selectedRailSection === 'visual' ? visualItems : practiceItems,
  }] : []
  const displayedGroups = [...railGroup, ...groups]
  const run = (item: WorkspaceItem) => {
    if (item.disabled) return
    if (item.onSelect) {
      if (window.matchMedia('(max-width: 1024px)').matches) setSidebarOpen(false)
      item.onSelect()
      return
    }
    if (item.href) go(item.href)
  }

  return <div className={`workspace-shell${collapsed ? ' is-collapsed' : ''}${sidebarOpen ? ' is-sidebar-open' : ''}${mobilePicker ? ' has-mobile-picker' : ''}${isDepartmentOverview ? ' is-department-overview' : ''}${isTestRoute ? ' is-test-route' : ''}${isVisualRoute ? ' is-visual-route' : ''}${isBookmarksRoute ? ' is-bookmarks-route' : ''}`}>
    {isDesktopNavigation && <WorkspaceBranchedMenu navigate={navigate} groups={groups} isAuthenticated={Boolean(user)} />}
    <nav className="workspace-rail" aria-label="Workspace shortcuts">
      <a className="workspace-mark" href="/" aria-label="Fieldnotes home" onClick={(event) => { event.preventDefault(); go('/') }}><FieldnotesBrandMark /></a>
      <button className="workspace-mobile-brand" type="button" onClick={() => go('/')} aria-label="Fieldnotes home"><img src="/images/fieldnotes-logo.png" alt="" aria-hidden="true" /></button>
      {!user && <ThemeToggle className="workspace-mobile-theme-toggle" />}
      <UserProfileMenu className="workspace-mobile-profile" navigate={navigate} />
      {!hideMobileToggle && <button className="workspace-mobile-toggle" type="button" aria-label={sidebarOpen ? 'Close workspace navigation' : 'Open workspace navigation'} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((value) => !value)}>{sidebarOpen ? <X size={20} /> : <Menu size={20} />}</button>}
      <div className="workspace-rail-divider" />
      <div className="workspace-rail-links">{iconItems.map(({ id, label, mobileLabel, icon: Icon, href, action, active, mobileActive, pickerOpen, expandable, expanded }) => <button key={id} type="button" className={`workspace-rail-link${active ? ' is-active' : ''}${mobileActive ? ' is-mobile-active' : ''}${pickerOpen ? ' is-picker-open' : ''}`} aria-label={label} aria-current={(active || mobileActive) && !expandable ? 'page' : undefined} aria-expanded={expandable ? Boolean(expanded ?? active) : undefined} aria-controls={expandable ? (id === 'bookmarks' && !window.matchMedia('(max-width: 820px)').matches ? 'workspace-sidebar' : id === 'departments' || id === 'visual' || id === 'bookmarks' || id === 'test' ? 'workspace-mobile-picker' : 'workspace-sidebar') : undefined} data-tooltip={label} onClick={() => href ? go(href) : action?.()}><Icon size={19} strokeWidth={1.8} /><span className="workspace-rail-label">{mobileLabel ?? label}</span></button>)}</div>
      <div className="workspace-rail-bottom">
        {!user && <ThemeToggle className="workspace-rail-link workspace-theme-toggle" />}
        <UserProfileMenu placement="rail" navigate={navigate} />
        <button className="workspace-rail-link" type="button" aria-label={collapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'} data-tooltip={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsedPersisted(!collapsed)}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
      </div>
    </nav>
    {mobilePicker && <>
      <button className="workspace-mobile-picker-scrim" type="button" aria-label="Close department choices" onClick={() => setMobilePicker(null)} />
      <section className="workspace-mobile-picker" id="workspace-mobile-picker" role="dialog" aria-modal="true" aria-labelledby="workspace-mobile-picker-title">
        <div className="workspace-mobile-picker-heading"><div><span>{mobilePicker === 'departments' ? 'DEPARTMENTS' : mobilePicker === 'visual' ? 'VISUAL LEARNING' : mobilePicker === 'bookmarks' ? 'SAVED QUESTIONS' : 'MCQ TESTS'}</span><h2 id="workspace-mobile-picker-title">{mobilePicker === 'visual' ? 'Choose a visual guide' : 'Choose a department'}</h2></div><button type="button" aria-label="Close department choices" onClick={() => setMobilePicker(null)}><X size={18} /></button></div>
        <nav aria-label={mobilePicker === 'visual' ? 'Visual learning departments' : mobilePicker === 'bookmarks' ? 'Bookmark departments' : mobilePicker === 'tests' ? 'Test departments' : 'Departments'}>
          {(mobilePicker === 'departments' ? departmentItems : mobilePicker === 'visual' ? visualItems : mobilePicker === 'bookmarks' ? bookmarkDepartmentItems : testDepartmentItems).map((item) => {
            const Icon = item.icon ?? BookOpen
            return <button type="button" key={item.id} className={`workspace-mobile-picker-item${item.active ? ' is-current' : ''}`} aria-current={item.active ? 'page' : undefined} onClick={() => item.href && go(item.href)}><Icon size={18} strokeWidth={1.7} /><span>{item.label}</span>{item.active ? <Check size={16} strokeWidth={2} /> : <ChevronRight size={16} />}</button>
          })}
        </nav>
      </section>
    </>}
    {sidebarOpen && <button className="workspace-scrim" aria-label="Close workspace navigation" onClick={() => setSidebarOpen(false)} />}
    <aside id="workspace-sidebar" className="workspace-sidebar" aria-label={`${department} learning navigation`}>
      <div className="workspace-sidebar-brand"><span><img className="workspace-sidebar-logo" src="/images/fieldnotes-logo.png" alt="" aria-hidden="true" /><small>{subtitle}</small></span></div>
      <div className="workspace-sidebar-scroll" ref={sidebarScrollRef}>{displayedGroups.map((group) => {
        const expanded = openGroups[group.id] ?? true
        return <section className="workspace-nav-group" key={group.id}>
          <button className="workspace-group-toggle" type="button" aria-expanded={expanded} onClick={() => setOpenGroups((current) => ({ ...current, [group.id]: !expanded }))}><span className="workspace-group-label">{group.label}</span>{expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>
          {expanded && <nav aria-label={group.label}>{group.items.map((item) => {
            const Icon = item.icon ?? BookOpen
            return <button type="button" key={item.id} className={`workspace-nav-item${item.active ? ' is-active' : ''}${item.disabled ? ' is-disabled' : ''}`} aria-current={item.active ? 'page' : undefined} aria-disabled={item.disabled || undefined} disabled={item.disabled} onClick={() => run(item)}><Icon size={16} strokeWidth={1.7} /><span>{item.label}</span>{typeof item.count === 'number' && item.count > 0 ? <small>{item.count}</small> : item.badge ? <small className="workspace-nav-badge">{item.badge}</small> : null}</button>
          })}</nav>}
        </section>
      })}</div>
      <div className="workspace-sidebar-footer"><span className="workspace-status-dot" />FIELDNOTES / {department.toUpperCase()}</div>
    </aside>
    <div className="workspace-main"><div className="workspace-content">{children}</div></div>
  </div>
}

export const workspaceIcons = { BookMarked, BookOpen, BriefcaseBusiness, Command, Layers3, Network, Search, ShieldAlert }

function FieldnotesBrandMark() {
  return <span className="workspace-brand-mark" aria-hidden="true"><i /><i /><i /></span>
}
