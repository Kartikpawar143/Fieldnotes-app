import { ArrowLeft, LayoutDashboard } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Az900Section } from '../../types/azure'
import type { Navigate } from '../../lib/navigation'
import { useAuth } from '../../lib/auth-context'
import { AzureTopNavigation } from './AzureTopNavigation'
import { Brand } from '../Brand'
import { WorkspaceNavigation, workspaceIcons, type WorkspaceGroup } from '../WorkspaceNavigation'

export function AzureLayout({ children, sections, activeSectionId, navigate, openSection, openOverview, openExam }: {
  children: ReactNode
  sections: Az900Section[]
  activeSectionId?: string
  navigate: Navigate
  openSection: (section: Az900Section) => void
  openOverview: () => void
  openExam: () => void
}) {
  const { user } = useAuth()
  const home = () => navigate(user ? '/dashboard' : '/')
  const overview = () => openOverview()
  const groups: WorkspaceGroup[] = [
    { id: 'az900-learning', label: 'AZ-900 CERTIFICATION', items: [
      { id: 'overview', label: 'Course overview', icon: workspaceIcons.BookOpen, active: !activeSectionId, onSelect: overview },
      { id: 'practice-exam', label: 'Timed practice exam', icon: workspaceIcons.BriefcaseBusiness, onSelect: openExam },
    ] },
    { id: 'course-sections', label: 'COURSE SECTIONS', items: sections.map((section) => ({ id: `section-${section.id}`, label: section.title, icon: workspaceIcons.Layers3, count: section.number, active: activeSectionId === section.id, onSelect: () => openSection(section) })) },
  ]

  return <WorkspaceNavigation department="AZ-900" subtitle="MICROSOFT AZURE FUNDAMENTALS" navigate={navigate} groups={groups} visualPath="/azure/visual-learning" questionsPath="/azure/questions" practiceAction={openExam} hideMobileToggle><div className="learn-app"><header className="learn-header">
    <Brand variant="learn" onClick={home} />
    <div className="learn-header-label"><span className="header-status-dot" /> TECHNICAL INTERVIEW PREP</div>
    <button className="learn-home-link" onClick={home}>{user ? <LayoutDashboard size={14} /> : <ArrowLeft size={14} />} {user ? 'Dashboard' : 'Home'}</button>
  </header>
  <div className="learn-frame az900-course-frame">
    <main className="learn-main azure-admin-main"><AzureTopNavigation active="az900" navigate={navigate} />{children}</main>
  </div>
  </div></WorkspaceNavigation>
}
