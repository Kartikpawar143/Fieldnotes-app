import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { BookMarked, BookOpen, Bookmark, BriefcaseBusiness, ChevronDown, ChevronRight, ClipboardCheck, Cloud, Command, Home, Layers3, LayoutGrid, Menu, Network, PanelLeftClose, PanelLeftOpen, Search, Server, Settings, Shield, ShieldAlert, X } from 'lucide-react'
import type { Navigate } from '../lib/navigation'
import './workspace.css'

export interface WorkspaceItem {
  id: string
  label: string
  icon?: LucideIcon
  href?: string
  active?: boolean
  count?: number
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
}

const COLLAPSED_KEY = 'fieldnotes.workspace.sidebar-collapsed.v1'

export function WorkspaceNavigation({ department, subtitle, navigate, groups, children, visualPath, questionsPath, practiceAction }: WorkspaceNavigationProps) {
  const [collapsed, setCollapsed] = useState(() => {
    if (window.location.pathname.startsWith('/bookmarks')) return false
    try { return window.localStorage.getItem(COLLAPSED_KEY) === 'true' } catch { return false }
  })
  const [sidebarOpen, setSidebarOpen] = useState(() => window.location.pathname.startsWith('/bookmarks'))
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [selectedRailSection, setSelectedRailSection] = useState<'departments' | 'visual' | 'practice' | null>(null)
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(() => Object.fromEntries(groups.map((group) => [group.id, true])))
  const currentPath = `${window.location.pathname}${window.location.search}`

  useEffect(() => {
    setSelectedRailSection(null)
  }, [currentPath])

  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') { setSidebarOpen(false); setSettingsOpen(false) } }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [])

  const homeSection = (id: string) => {
    navigate(`/#${id}`)
    window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80)
  }
  const go = (href: string) => {
    setSidebarOpen(false); setSettingsOpen(false)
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
    setSettingsOpen(false)
  }
  const openBookmarks = () => {
    setSelectedRailSection(null)
    setCollapsedPersisted(false)
    setSettingsOpen(false)
    go('/bookmarks')
    setSidebarOpen(true)
  }
  const railSectionSelected = selectedRailSection !== null
  const iconItems = [
    { id: 'home', label: 'Home', icon: Home, href: '/' },
    { id: 'departments', label: 'Departments', icon: LayoutGrid, action: () => openRailSection('departments'), active: railSectionSelected && selectedRailSection === 'departments', expandable: true },
    { id: 'visual', label: 'Visual learning', icon: Network, action: () => openRailSection('visual'), active: railSectionSelected ? selectedRailSection === 'visual' : Boolean(visualPath && window.location.pathname === visualPath), expanded: selectedRailSection === 'visual', expandable: true },
    { id: 'test', label: 'MCQ Tests', icon: ClipboardCheck, action: () => go('/tests'), active: !railSectionSelected && window.location.pathname.startsWith('/tests') },
    { id: 'bookmarks', label: 'Bookmarks', icon: Bookmark, action: openBookmarks, active: !railSectionSelected && window.location.pathname.startsWith('/bookmarks') },
  ]
  const departmentItems: WorkspaceItem[] = [
    { id: 'linux-department', label: 'Linux Administration', icon: Server, href: '/linux', active: window.location.pathname.startsWith('/linux') },
    { id: 'aws-department', label: 'AWS Cloud', icon: Cloud, href: '/aws', active: window.location.pathname.startsWith('/aws') },
    { id: 'azure-department', label: 'Microsoft Azure', icon: Shield, href: '/azure', active: window.location.pathname === '/azure' || window.location.pathname.startsWith('/azure/topics') || window.location.pathname.startsWith('/azure/questions') || window.location.pathname.startsWith('/azure/scenarios') },
  ]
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
    if (item.onSelect) {
      if (window.matchMedia('(max-width: 1024px)').matches) setSidebarOpen(false)
      item.onSelect()
      return
    }
    if (item.href) go(item.href)
  }

  return <div className={`workspace-shell${collapsed ? ' is-collapsed' : ''}${sidebarOpen ? ' is-sidebar-open' : ''}`}>
    <nav className="workspace-rail" aria-label="Workspace shortcuts">
      <a className="workspace-mark" href="/" aria-label="Fieldnotes home" onClick={(event) => { event.preventDefault(); go('/') }}><FieldnotesBrandMark /></a>
      <button className="workspace-mobile-brand" type="button" onClick={() => go('/')} aria-label="Fieldnotes home"><FieldnotesBrandMark /></button>
      <button className="workspace-mobile-toggle" type="button" aria-label={sidebarOpen ? 'Close workspace navigation' : 'Open workspace navigation'} aria-expanded={sidebarOpen} onClick={() => setSidebarOpen((value) => !value)}>{sidebarOpen ? <X size={20} /> : <Menu size={20} />}</button>
      <div className="workspace-rail-divider" />
      <div className="workspace-rail-links">{iconItems.map(({ id, label, icon: Icon, href, action, active, expandable, expanded }) => <button key={id} type="button" className={`workspace-rail-link${active ? ' is-active' : ''}`} aria-label={label} aria-current={active && !expandable ? 'page' : undefined} aria-expanded={expandable ? expanded ?? active : undefined} aria-controls={expandable ? 'workspace-sidebar' : undefined} data-tooltip={label} onClick={() => href ? go(href) : action?.()}><Icon size={19} strokeWidth={1.8} /></button>)}</div>
      <div className="workspace-rail-bottom">
        <button className="workspace-rail-link" type="button" aria-label={collapsed ? 'Expand navigation sidebar' : 'Collapse navigation sidebar'} data-tooltip={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setCollapsedPersisted(!collapsed)}>{collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}</button>
        <button className={`workspace-rail-link${settingsOpen ? ' is-active' : ''}`} type="button" aria-label="Workspace settings" aria-expanded={settingsOpen} data-tooltip="Settings" onClick={() => setSettingsOpen((value) => !value)}><Settings size={18} strokeWidth={1.8} /></button>
      </div>
      {settingsOpen && <div className="workspace-settings" role="dialog" aria-label="Workspace settings"><span className="workspace-group-label">WORKSPACE SETTINGS</span><b>{department}</b><p>Choose how much navigation stays open while you study.</p><button type="button" onClick={() => setCollapsedPersisted(!collapsed)}>{collapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}{collapsed ? 'Keep sidebar expanded' : 'Collapse sidebar'}</button></div>}
    </nav>
    {sidebarOpen && <button className="workspace-scrim" aria-label="Close workspace navigation" onClick={() => setSidebarOpen(false)} />}
    <aside id="workspace-sidebar" className="workspace-sidebar" aria-label={`${department} learning navigation`}>
      <div className="workspace-sidebar-brand"><span><b>fieldnotes<span>.</span></b><small>{subtitle}</small></span></div>
      <div className="workspace-sidebar-scroll">{displayedGroups.map((group) => {
        const expanded = openGroups[group.id] ?? true
        return <section className="workspace-nav-group" key={group.id}>
          <button className="workspace-group-toggle" type="button" aria-expanded={expanded} onClick={() => setOpenGroups((current) => ({ ...current, [group.id]: !expanded }))}><span className="workspace-group-label">{group.label}</span>{expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}</button>
          {expanded && <nav aria-label={group.label}>{group.items.map((item) => {
            const Icon = item.icon ?? BookOpen
            return <button type="button" key={item.id} className={`workspace-nav-item${item.active ? ' is-active' : ''}`} aria-current={item.active ? 'page' : undefined} onClick={() => run(item)}><Icon size={16} strokeWidth={1.7} /><span>{item.label}</span>{typeof item.count === 'number' && item.count > 0 && <small>{item.count}</small>}</button>
          })}</nav>}
        </section>
      })}</div>
      <div className="workspace-sidebar-footer"><span className="workspace-status-dot" />FIELDNOTES / {department.toUpperCase()}<button className="workspace-sidebar-settings" type="button" aria-label="Workspace settings" onClick={() => setSettingsOpen((value) => !value)}><Settings size={15} />Settings</button></div>
    </aside>
    <div className="workspace-main"><div className="workspace-content">{children}</div></div>
  </div>
}

export const workspaceIcons = { BookMarked, BookOpen, BriefcaseBusiness, Command, Layers3, Network, Search, ShieldAlert }

function FieldnotesBrandMark() {
  return <span className="workspace-brand-mark" aria-hidden="true"><i /><i /><i /></span>
}
