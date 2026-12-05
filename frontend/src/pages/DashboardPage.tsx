import { ArrowRight, Bookmark, ClipboardCheck, GraduationCap, TrendingUp } from 'lucide-react'
import { WorkspaceNavigation, workspaceIcons, type WorkspaceGroup } from '../components/WorkspaceNavigation'
import type { Navigate } from '../lib/navigation'
import './dashboard.css'

export function DashboardPage({ navigate }: { navigate: Navigate }) {
  const groups: WorkspaceGroup[] = [
    {
      id: 'dashboard-departments',
      label: 'LEARNING DEPARTMENTS',
      items: [
        { id: 'dashboard-linux', label: 'Linux Administration', icon: workspaceIcons.BookOpen, href: '/linux' },
        { id: 'dashboard-aws', label: 'AWS Cloud', icon: workspaceIcons.Network, href: '/aws' },
        { id: 'dashboard-azure', label: 'Microsoft Azure', icon: workspaceIcons.ShieldAlert, href: '/azure' },
      ],
    },
    {
      id: 'dashboard-library',
      label: 'YOUR LIBRARY',
      items: [
        { id: 'dashboard-progress', label: 'Learning progress', icon: workspaceIcons.Layers3, href: '/progress' },
        { id: 'dashboard-bookmarks', label: 'Bookmarks', icon: workspaceIcons.BookMarked, href: '/bookmarks' },
        { id: 'dashboard-tests', label: 'MCQ tests', icon: workspaceIcons.BriefcaseBusiness, href: '/tests' },
      ],
    },
  ]

  const shortcuts = [
    { label: 'Learning progress', description: 'Review completed questions, labs, and saved results.', icon: TrendingUp, path: '/progress' },
    { label: 'Bookmarks', description: 'Return to saved questions and diagrams.', icon: Bookmark, path: '/bookmarks' },
    { label: 'MCQ tests', description: 'Practise with department assessments.', icon: ClipboardCheck, path: '/tests' },
    { label: 'AZ-900 course', description: 'Continue certification study and practice exams.', icon: GraduationCap, path: '/azure/az-900' },
  ]

  return <WorkspaceNavigation department="Dashboard" subtitle="YOUR FIELDNOTES HOME" navigate={navigate} groups={groups} visualPath="/linux/visual-learning" questionsPath="/linux/questions">
    <main className="learn-content dashboard-placeholder">
      <div className="learn-breadcrumb"><span>FIELDNOTES</span><span>/</span><span>DASHBOARD</span></div>
      <header className="dashboard-heading">
        <div>
          <div className="eyebrow">AUTHENTICATED WORKSPACE</div>
          <h1>Dashboard<span>.</span></h1>
          <p>This is a navigation placeholder. The personalised dashboard will be implemented here later.</p>
        </div>
      </header>

      <section className="dashboard-placeholder-panel" aria-labelledby="dashboard-shortcuts-title">
        <span className="section-overline">COMING SOON</span>
        <h2 id="dashboard-shortcuts-title">Your learning home is being prepared.</h2>
        <p>Everything you already use is still available. Pick up a department or open one of your saved areas below.</p>
        <div className="dashboard-placeholder-links">
          {shortcuts.map(({ label, description, icon: Icon, path }) => <button type="button" key={path} onClick={() => navigate(path)}>
            <Icon size={16} aria-hidden="true" />
            <span><b>{label}</b><small>{description}</small></span>
            <ArrowRight size={14} aria-hidden="true" />
          </button>)}
        </div>
        <div className="dashboard-placeholder-departments">
          <span className="section-overline">LEARNING DEPARTMENTS</span>
          <div>
            <button type="button" onClick={() => navigate('/linux')}>Linux Administration <ArrowRight size={13} /></button>
            <button type="button" onClick={() => navigate('/aws')}>AWS Cloud <ArrowRight size={13} /></button>
            <button type="button" onClick={() => navigate('/azure')}>Microsoft Azure <ArrowRight size={13} /></button>
          </div>
        </div>
      </section>
    </main>
  </WorkspaceNavigation>
}
