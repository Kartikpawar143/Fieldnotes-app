import { ArrowLeft, BookOpen, Command, LayoutDashboard, Menu, Network, Search, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { LinuxTopic } from '../../types/linux'
import type { LinuxDiagram } from '../../data/linuxDiagrams'
import type { Navigate } from '../../lib/navigation'
import { useAuth } from '../../lib/auth-context'
import { Brand } from '../Brand'
import { WorkspaceNavigation, workspaceIcons, type WorkspaceGroup } from '../WorkspaceNavigation'

interface LinuxLayoutProps {
  children: ReactNode
  topics: LinuxTopic[]
  activeTopic?: string
  diagrams?: LinuxDiagram[]
  activeDiagramId?: string
  onSelectDiagram?: (id: string) => void
  navigate: Navigate
  eyebrow?: string
  activeItem?: 'overview' | 'visual' | 'questions' | 'commands'
  practiceAction?: () => void
}

export function LinuxLayout({ children, topics, activeTopic, diagrams, activeDiagramId, onSelectDiagram, navigate, eyebrow = 'LINUX LEARNING PATH', activeItem = 'overview', practiceAction }: LinuxLayoutProps) {
  const { user } = useAuth()
  const homePath = user ? '/dashboard' : '/'
  const homeLabel = user ? 'Dashboard' : 'Home'
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [menuOpen])

  const go = (path: string) => { setMenuOpen(false); navigate(path) }
  const selectDiagram = (id: string) => { setMenuOpen(false); onSelectDiagram?.(id) }
  const groups: WorkspaceGroup[] = [
    { id: 'linux-learning', label: 'LINUX LEARNING', items: [
      { id: 'overview', label: 'Overview', icon: workspaceIcons.BookOpen, href: '/linux', active: activeItem === 'overview' && !activeTopic },
      { id: 'questions', label: 'Browse questions', icon: workspaceIcons.Search, href: '/linux/questions', active: activeItem === 'questions' },
    ] },
    { id: 'topic-list', label: 'TOPICS', items: topics.map((topic) => ({ id: `topic-${topic.id}`, label: topic.name, icon: workspaceIcons.BookOpen, href: `/linux/topics/${encodeURIComponent(topic.slug)}`, active: activeTopic === topic.id })) },
    { id: 'reference', label: 'REFERENCE', items: [
      { id: 'commands', label: 'Command reference', icon: workspaceIcons.Command, href: '/linux/commands', active: activeItem === 'commands' },
      { id: 'visual', label: 'Visual learning', icon: workspaceIcons.Network, href: '/linux/visual-learning', active: activeItem === 'visual' },
    ] },
    ...(activeItem === 'visual' && diagrams?.length ? [{ id: 'diagram-list', label: 'VISUAL DIAGRAMS', items: diagrams.map((diagram) => ({ id: `diagram-${diagram.id}`, label: diagram.title, icon: workspaceIcons.Network, active: activeDiagramId === diagram.id, onSelect: () => selectDiagram(diagram.id) })) }] : []),
  ]

  return <WorkspaceNavigation department="Linux" subtitle="LINUX LEARNING WORKSPACE" navigate={navigate} groups={groups} visualPath="/linux/visual-learning" questionsPath="/linux/questions" practiceAction={practiceAction ?? (() => navigate('/linux/questions'))}><div className="learn-app linux-learn-app"><header className="learn-header"><Brand variant="learn" onClick={() => go(homePath)} /><div className="learn-header-label"><span className="header-status-dot" /> TECHNICAL INTERVIEW PREP</div><button className="learn-home-link" onClick={() => go(homePath)}>{user ? <LayoutDashboard size={14} /> : <ArrowLeft size={14} />} {homeLabel}</button><button className="learn-menu-toggle" aria-label={menuOpen ? 'Close Linux navigation' : 'Open Linux navigation'} aria-expanded={menuOpen} aria-controls="linux-sidebar" onClick={() => setMenuOpen((open) => !open)}>{menuOpen ? <X size={20} /> : <Menu size={20} />}</button></header>
    <div className="learn-frame">{menuOpen && <button className="learn-sidebar-scrim" aria-label="Close navigation menu" onClick={() => setMenuOpen(false)} />}<aside id="linux-sidebar" className={`learn-sidebar linux-sidebar${menuOpen ? ' is-open' : ''}`} aria-label={`${eyebrow} navigation`}><div className="linux-context">{activeItem === 'visual' ? <><div className="sidebar-section-label topic-label">VISUAL DIAGRAMS <span>{String(diagrams?.length ?? 0).padStart(2,'0')}</span></div><nav className="topic-nav linux-diagram-nav" aria-label="Linux visual-learning diagrams">{diagrams?.map((diagram, index) => <button key={diagram.id} type="button" className={activeDiagramId === diagram.id ? 'is-active' : ''} aria-current={activeDiagramId === diagram.id ? 'page' : undefined} onClick={() => selectDiagram(diagram.id)}><span className="topic-nav-number">{String(index + 1).padStart(2,'0')}</span><span>{diagram.title}</span></button>)}</nav></> : <><div className="sidebar-section-label topic-label">TOPICS <span>{topics.length.toString().padStart(2,'0')}</span></div><nav className="topic-nav" aria-label="Linux topics">{topics.map((topic, index) => <button key={topic.id} type="button" className={activeTopic === topic.id ? 'is-active' : ''} aria-current={activeTopic === topic.id ? 'page' : undefined} onClick={() => go(`/linux/topics/${encodeURIComponent(topic.slug)}`)}><span className="topic-nav-number">{String(index + 1).padStart(2,'0')}</span><span>{topic.name}</span></button>)}</nav></>}</div></aside><main className="learn-main linux-main"><nav className="linux-top-nav" aria-label="Linux learning areas">
      <button className={activeItem === 'overview' && !activeTopic ? 'is-active' : ''} aria-current={activeItem === 'overview' && !activeTopic ? 'page' : undefined} onClick={() => go('/linux')}><BookOpen size={15} /> Overview</button>
      <button className={activeItem === 'visual' ? 'is-active' : ''} aria-current={activeItem === 'visual' ? 'page' : undefined} onClick={() => go('/linux/visual-learning')}><Network size={15} /> Visual learning</button>
      <button className={activeItem === 'questions' ? 'is-active' : ''} aria-current={activeItem === 'questions' ? 'page' : undefined} onClick={() => go('/linux/questions')}><Search size={15} /> Browse questions</button>
      <button className={activeItem === 'commands' ? 'is-active' : ''} aria-current={activeItem === 'commands' ? 'page' : undefined} onClick={() => go('/linux/commands')}><Command size={15} /> Command reference</button>
    </nav>{children}</main></div>
  </div></WorkspaceNavigation>
}
