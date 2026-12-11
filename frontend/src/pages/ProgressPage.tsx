import { Bookmark, CheckCircle2, ClipboardCheck, Cloud, GraduationCap, Server, Shield, TerminalSquare, Wrench } from 'lucide-react'
import { AuthShell, AuthLink } from '../components/auth/AuthShell'
import { WorkspaceNavigation } from '../components/WorkspaceNavigation'
import { useAuth } from '../lib/auth-context'
import type { Navigate } from '../lib/navigation'
import { useUserData } from '../lib/userData'
import type { SavedBookmark } from '../lib/questionBookmarks'
import type { Az900Progress } from '../lib/azureProgress'
import type { LearningProgress } from '../lib/learningProgress'
import './progress.css'

type LabProgress = Record<string, { bestScore: number; attempts: number; completed: boolean }>
interface PracticeResultSummary { id: string; department: string; departmentName: string; percentage: number; correct: number; total: number; submittedAt: string }

const parseBookmarks = (value: unknown): SavedBookmark[] => Array.isArray(value) ? value as SavedBookmark[] : []
const parseLearning = (value: unknown): LearningProgress => value && typeof value === 'object' && 'departments' in value ? value as LearningProgress : { departments: {} }
const parseAz900 = (value: unknown): Az900Progress => value && typeof value === 'object' && 'completedLessonIds' in value ? value as Az900Progress : { version: 1, completedLessonIds: [], bookmarkedLessonIds: [], resume: null, attempts: [] }
const parseLabs = (value: unknown): LabProgress => value && typeof value === 'object' && !Array.isArray(value) ? value as LabProgress : {}
const parsePractice = (value: unknown): PracticeResultSummary[] => Array.isArray(value) ? value as PracticeResultSummary[] : []

const departments = [
  { id: 'linux', name: 'Linux Administration', icon: Server, path: '/linux' },
  { id: 'aws', name: 'AWS Cloud', icon: Cloud, path: '/aws' },
  { id: 'azure', name: 'Microsoft Azure', icon: Shield, path: '/azure' },
] as const

function countDepartmentProgress(progress: LearningProgress, id: (typeof departments)[number]['id']) {
  const record = progress.departments[id]
  return {
    completedQuestions: record?.completedQuestionIds.length ?? 0,
    completedTopics: record?.completedTopicIds.length ?? 0,
  }
}

export function ProgressPage({ navigate }: { navigate: Navigate }) {
  const { user, profile } = useAuth()
  const [bookmarks] = useUserData<SavedBookmark[]>('bookmarks', [], parseBookmarks)
  const [learning] = useUserData<LearningProgress>('learning-progress', { departments: {} }, parseLearning)
  const [az900] = useUserData<Az900Progress>('az900-progress', { version: 1, completedLessonIds: [], bookmarkedLessonIds: [], resume: null, attempts: [] }, parseAz900)
  const [awsLabs] = useUserData<LabProgress>('aws-troubleshooting', {}, parseLabs)
  const [azureScenarios] = useUserData<LabProgress>('azure-scenarios', {}, parseLabs)
  const [practiceResults] = useUserData<PracticeResultSummary[]>('practice-results', [], parsePractice)

  const name = profile?.full_name ?? user?.email?.split('@')[0] ?? 'learner'
  const completedLabs = Object.values(awsLabs).filter((item) => item.completed).length
  const completedScenarios = Object.values(azureScenarios).filter((item) => item.completed).length
  const completedQuestions = departments.reduce((total, department) => total + countDepartmentProgress(learning, department.id).completedQuestions, 0)
  const totalBookmarks = bookmarks.length
  const bestPractice = practiceResults.length ? Math.max(...practiceResults.map((item) => item.percentage)) : null

  return <WorkspaceNavigation department="Learning Progress" subtitle="LEARNING WORKSPACE" navigate={navigate} groups={[]} visualPath="" questionsPath="">
    <AuthShell
    eyebrow="YOUR LEARNING PROGRESS"
    title={<>Your progress, <span>{name.split(' ')[0]}.</span></>}
    description="Everything you have saved is tied to your Fieldnotes account and follows you across devices."
    wide
    visualTitle="Study once. Pick it up anywhere."
    visualDescription="Completed questions, bookmarks, labs, and practice results are stored against your authenticated account."
    footer={<p className="auth-switch">Looking for saved questions? <AuthLink href="/bookmarks" navigate={navigate} className="auth-inline-link">Open your bookmarks</AuthLink></p>}
  >
    <div className="progress-dashboard">
      <section className="progress-summary" aria-label="Progress summary">
        <div><span>QUESTIONS COMPLETED</span><strong>{completedQuestions}</strong></div>
        <div><span>BOOKMARKS</span><strong>{totalBookmarks}</strong></div>
        <div><span>LABS &amp; SCENARIOS</span><strong>{completedLabs + completedScenarios}</strong></div>
        <div><span>BEST PRACTICE SCORE</span><strong>{bestPractice === null ? '—' : `${bestPractice}%`}</strong></div>
      </section>

      <section className="progress-block" aria-labelledby="progress-departments">
        <div className="progress-block-head"><span className="section-overline">DEPARTMENT PROGRESS</span><h2 id="progress-departments">Learning by path</h2></div>
        <div className="progress-department-grid">
          {departments.map(({ id, name: departmentName, icon: Icon, path }) => {
            const record = countDepartmentProgress(learning, id)
            return <button type="button" className="progress-department" key={id} onClick={() => navigate(path)}>
              <span className="progress-department-icon"><Icon size={16} aria-hidden="true" /></span>
              <span className="progress-department-copy"><b>{departmentName}</b><small>{record.completedQuestions} questions · {record.completedTopics} topics complete</small></span>
              {record.completedQuestions || record.completedTopics ? <CheckCircle2 size={15} className="progress-check" aria-label="Has progress" /> : null}
            </button>
          })}
        </div>
      </section>

      <div className="progress-split">
        <section className="progress-block" aria-labelledby="progress-az900">
          <div className="progress-block-head"><span className="section-overline">AZ-900 COURSE</span><h2 id="progress-az900">Certification study</h2></div>
          <div className="progress-metrics">
            <span><GraduationCap size={15} aria-hidden="true" /> {az900.completedLessonIds.length} lessons complete</span>
            <span><Bookmark size={15} aria-hidden="true" /> {az900.bookmarkedLessonIds.length} lessons bookmarked</span>
            <span><ClipboardCheck size={15} aria-hidden="true" /> {az900.attempts.length} quiz attempts</span>
          </div>
          <button type="button" className="progress-link" onClick={() => navigate('/azure/az-900')}>Continue AZ-900 <span aria-hidden="true">→</span></button>
        </section>

        <section className="progress-block" aria-labelledby="progress-labs">
          <div className="progress-block-head"><span className="section-overline">LABS &amp; SCENARIOS</span><h2 id="progress-labs">Applied practice</h2></div>
          <div className="progress-metrics">
            <span><TerminalSquare size={15} aria-hidden="true" /> {completedLabs} AWS labs completed</span>
            <span><Wrench size={15} aria-hidden="true" /> {completedScenarios} Azure scenarios completed</span>
          </div>
          <div className="progress-link-row">
            <button type="button" className="progress-link" onClick={() => navigate('/aws/troubleshooting')}>AWS labs <span aria-hidden="true">→</span></button>
            <button type="button" className="progress-link" onClick={() => navigate('/azure/scenarios')}>Azure scenarios <span aria-hidden="true">→</span></button>
          </div>
        </section>
      </div>

      <section className="progress-block" aria-labelledby="progress-history">
        <div className="progress-block-head"><span className="section-overline">PRACTICE HISTORY</span><h2 id="progress-history">Saved test results</h2></div>
        {practiceResults.length
          ? <ul className="progress-history">
              {[...practiceResults].reverse().slice(0, 8).map((result) => <li key={result.id}>
                <span className="progress-history-main"><b>{result.departmentName}</b><small>{new Date(result.submittedAt).toLocaleDateString()}</small></span>
                <span className="progress-history-score">{result.percentage}%<small>{result.correct}/{result.total}</small></span>
              </li>)}
            </ul>
          : <p className="progress-empty">No saved practice results yet. Your next completed department test will appear here.</p>}
        <button type="button" className="progress-link" onClick={() => navigate('/tests')}>Start a practice test <span aria-hidden="true">→</span></button>
      </section>
    </div>
    </AuthShell>
  </WorkspaceNavigation>
}
