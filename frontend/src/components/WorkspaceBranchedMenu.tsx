import { useEffect, useMemo, useState } from 'react'
import {
  Activity, BookOpen, Bookmark, ChartNoAxesColumnIncreasing, CheckSquare, Cloud,
  Command, FileText, GraduationCap, LayoutDashboard, Network, Settings, Terminal,
} from 'lucide-react'
import BranchedMenu from './BranchedMenu.jsx'
import type { BranchedMenuItem, BranchedMenuSection } from './BranchedMenu.jsx'
import { ThemeToggle } from './ThemeToggle'
import { UserProfileMenu } from './UserProfileMenu'
import type { WorkspaceGroup } from './WorkspaceNavigation'
import type { Navigate } from '../lib/navigation'

interface WorkspaceBranchedMenuProps {
  navigate: Navigate
  groups: WorkspaceGroup[]
  isAuthenticated: boolean
}

const icon = (Icon: typeof BookOpen) => <Icon size={15} strokeWidth={1.8} aria-hidden="true" />

export function WorkspaceBranchedMenu({ navigate, groups, isAuthenticated }: WorkspaceBranchedMenuProps) {
  const pathname = window.location.pathname
  const search = window.location.search
  const [locationKey, setLocationKey] = useState(() => `${window.location.pathname}${window.location.search}${window.location.hash}`)
  const branchKey = `${pathname}${search}${window.location.hash}:${locationKey}`
  useEffect(() => {
    const updateLocation = () => setLocationKey(`${window.location.pathname}${window.location.search}${window.location.hash}`)
    window.addEventListener('popstate', updateLocation)
    window.addEventListener('hashchange', updateLocation)
    return () => {
      window.removeEventListener('popstate', updateLocation)
      window.removeEventListener('hashchange', updateLocation)
    }
  }, [])
  const menus = useMemo(() => {
    const link = (value: string, label: string, href: string, Icon: typeof BookOpen): BranchedMenuItem => ({ value, label, href, icon: icon(Icon) })
    const action = (value: string, label: string, onSelect: () => void, Icon: typeof BookOpen): BranchedMenuItem => ({ value, label, onSelect, icon: icon(Icon) })
    const az900Group = groups.find((group) => group.id === 'az900-learning')
    const az900Content = groups.find((group) => group.id === 'course-sections')?.items[0]
    const az900Exam = az900Group?.items.find((item) => item.id === 'practice-exam')

    const paths: BranchedMenuSection[] = [
      {
        label: 'Linux Administration',
        children: [
          link('linux-overview', 'Overview', '/linux', Terminal),
          link('linux-questions', 'Browse Questions', '/linux/questions', BookOpen),
          link('linux-topics', 'Topics', '/linux#department-topics', FileText),
          link('linux-visual', 'Visual Learning', '/linux/visual-learning', Network),
          link('linux-commands', 'Command Reference', '/linux/commands', Command),
          link('linux-tests', 'Tests & Quizzes', '/tests/linux', CheckSquare),
          link('linux-results', 'Test Results', '/progress#progress-history', ChartNoAxesColumnIncreasing),
        ],
      },
      {
        label: 'AWS Cloud',
        children: [
          link('aws-overview', 'Overview', '/aws', Cloud),
          link('aws-topics', 'Topics', '/aws#department-topics', FileText),
          link('aws-visual', 'Visual Learning', '/aws/visual-learning', Network),
          link('aws-tests', 'Tests & Quizzes', '/tests/aws', CheckSquare),
          link('aws-results', 'Test Results', '/progress#progress-history', ChartNoAxesColumnIncreasing),
        ],
      },
      {
        label: 'Microsoft Azure',
        children: [
          link('azure-overview', 'Overview', '/azure', Cloud),
          link('azure-topics', 'Topics', '/azure#department-topics', FileText),
          link('azure-visual', 'Visual Learning', '/azure/visual-learning', Network),
          link('azure-tests', 'Tests & Quizzes', '/tests/azure', CheckSquare),
          link('azure-results', 'Test Results', '/progress#progress-history', ChartNoAxesColumnIncreasing),
        ],
      },
      {
        label: 'AZ-900 Certification',
        children: [
          link('az900-overview', 'Overview', '/azure/az-900', Cloud),
          az900Content?.onSelect
            ? action('az900-content', 'Learning Content', az900Content.onSelect, GraduationCap)
            : link('az900-content', 'Learning Content', '/azure/az-900', GraduationCap),
          link('az900-visual', 'Visual Learning', '/azure/visual-learning', Network),
          az900Exam?.onSelect
            ? action('az900-tests', 'Tests & Quizzes', az900Exam.onSelect, CheckSquare)
            : link('az900-tests', 'Tests & Quizzes', '/azure/az-900', CheckSquare),
          link('az900-results', 'Test Results', '/azure/az-900#az900-history', ChartNoAxesColumnIncreasing),
        ],
      },
    ]

    return {
      main: [
        link('dashboard', 'Dashboard', '/dashboard', LayoutDashboard),
        link('learning-progress', 'Learning Progress', '/progress', Activity),
      ] satisfies BranchedMenuSection[],
      paths,
      workspace: [
        link('bookmarks', 'Bookmarks', '/bookmarks', Bookmark),
        link('settings', 'Settings', '/account', Settings),
      ] satisfies BranchedMenuSection[],
    }
  }, [groups])

  const currentAz900Section = groups.find((group) => group.id === 'course-sections')?.items.find((item) => item.active)
  const activeValue = (() => {
    if (pathname === '/dashboard') return 'dashboard'
    if (pathname === '/progress') return 'learning-progress'
    if (pathname === '/bookmarks') return 'bookmarks'
    if (pathname === '/account') return 'settings'
    if (/^\/tests\/(?:results|exam)\//.test(pathname)) return ''
    if (/^\/tests\/(linux|aws|azure)$/.test(pathname)) return `${pathname.split('/')[2]}-tests`
    if (pathname.startsWith('/linux/topics/')) return 'linux-topics'
    if (pathname.startsWith('/linux/questions')) return 'linux-questions'
    if (pathname === '/linux' && window.location.hash === '#department-topics') return 'linux-topics'
    if (pathname === '/linux/visual-learning') return 'linux-visual'
    if (pathname === '/linux/commands') return 'linux-commands'
    if (pathname === '/linux') return 'linux-overview'
    if (pathname === '/aws/questions' || pathname.startsWith('/aws/questions/')) return ''
    if (pathname.startsWith('/aws/topics/')) return 'aws-topics'
    if (pathname === '/aws' && window.location.hash === '#department-topics') return 'aws-topics'
    if (pathname === '/aws/visual-learning') return 'aws-visual'
    if (pathname === '/aws') return 'aws-overview'
    if (pathname.startsWith('/azure/az-900/')) return 'az900-content'
    if (pathname === '/azure/az-900' && window.location.hash === '#az900-history') return 'az900-results'
    if (pathname === '/azure/az-900') return currentAz900Section ? 'az900-content' : 'az900-overview'
    if (pathname.startsWith('/azure/topics/')) return 'azure-topics'
    if (pathname === '/azure' && window.location.hash === '#department-topics') return 'azure-topics'
    if (pathname === '/azure/visual-learning') return 'azure-visual'
    if (pathname === '/azure/questions' || pathname.startsWith('/azure/questions/')) return ''
    if (pathname.startsWith('/azure/scenarios')) return ''
    if (pathname === '/azure') return 'azure-overview'
    return ''
  })()
  const mainActiveValue = pathname === '/progress' ? 'learning-progress' : activeValue

  const activePathIndex = (() => {
    if (pathname.startsWith('/linux') || pathname === '/tests/linux') return 0
    if (pathname.startsWith('/aws') || pathname === '/tests/aws') return 1
    if (pathname.startsWith('/azure/az-900')) return 3
    if (pathname.startsWith('/azure') || pathname === '/tests/azure') return 2
    return -1
  })()
  const select = (_value: string, item: BranchedMenuItem) => {
    if (item.onSelect) {
      item.onSelect()
      return
    }
    if (!item.href) return
    const [, hash] = item.href.split('#')
    navigate(item.href)
    if (hash) window.setTimeout(() => document.getElementById(hash)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }), 80)
  }

  return <div className="workspace-desktop-nav">
    <a className="workspace-desktop-brand" href="/" aria-label="Fieldnotes home" onClick={(event) => { event.preventDefault(); navigate('/') }}>
      <img src="/images/fieldnotes-logo.png" alt="Fieldnotes" />
      <span>Linux Learning Workspace</span>
    </a>
    <div className="workspace-desktop-menu-scroll">
      <span className="workspace-desktop-section-label">MAIN MENU</span>
      <BranchedMenu
        key={`${branchKey}-main`}
        ariaLabel="Main menu"
        items={menus.main}
        defaultActive={mainActiveValue}
        onSelect={select}
        color="var(--fn-ink)" accentColor="var(--fn-ink-muted)" lineColor="var(--fn-border-strong)"
        width={276} fontSize={12} rowHeight={34} indent={34} className="workspace-branched-menu"
      />
      <span className="workspace-desktop-section-label">LEARNING PATHS</span>
      <BranchedMenu
        key={`${branchKey}-paths`}
        ariaLabel="Learning paths"
        items={menus.paths}
        defaultOpen={activePathIndex}
        defaultActive={activeValue}
        activeParentIndex={activePathIndex}
        onSelect={select}
        color="var(--fn-ink)" accentColor="var(--fn-accent-strong)" lineColor="var(--fn-border-strong)"
        width={276} fontSize={12} rowHeight={33} indent={34} className="workspace-branched-menu"
      />
      <span className="workspace-desktop-section-label">WORKSPACE</span>
      <BranchedMenu
        key={`${branchKey}-workspace`}
        ariaLabel="Workspace"
        items={menus.workspace}
        defaultActive={activeValue}
        onSelect={select}
        color="var(--fn-ink)" accentColor="var(--fn-ink-muted)" lineColor="var(--fn-border-strong)"
        width={276} fontSize={12} rowHeight={34} indent={34} className="workspace-branched-menu"
      />
    </div>
    <div className="workspace-desktop-account">
      {isAuthenticated && <UserProfileMenu placement="rail" navigate={navigate} />}
      <ThemeToggle className="workspace-desktop-theme-toggle" />
    </div>
  </div>
}
