import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  BookOpen,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Cloud,
  Flame,
  Gauge,
  GraduationCap,
  Grid3X3,
  Layers3,
  LineChart,
  LoaderCircle,
  LockKeyhole,
  Minus,
  Pencil,
  Plus,
  Search,
  Send,
  Server,
  Settings,
  Shield,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  UserRound,
  X,
} from 'lucide-react'
import { WorkspaceNavigation, type WorkspaceGroup } from '../components/WorkspaceNavigation'
import { DashboardSearch, type SearchEntry } from '../components/dashboard/DashboardSearch'
import { ActivityChart } from '../components/dashboard/ActivityChart'
import { PerformanceGauge } from '../components/dashboard/PerformanceGauge'
import { AnimatedNumber } from '../components/dashboard/AnimatedNumber'
import { useAuth } from '../lib/auth-context'
import { useSavedBookmarks, type SavedBookmark } from '../lib/questionBookmarks'
import { useUserData } from '../lib/userData'
import { emptyAz900Progress, parseAz900Progress, type Az900Progress } from '../lib/azureProgress'
import { parseLearningProgress, type LearningProgress } from '../lib/learningProgress'
import { parsePracticeResults, type PracticeResultSummary } from '../lib/practiceResults'
import { aggregateSeries, averageScore, buildDailySeries, buildHeatmap, computeStreaks, percentOf, type Granularity, type HeatmapDay } from '../lib/dashboardMetrics'
import {
  getAwsQuestions,
  getAwsTopics,
  getAz900Course,
  getAzureAdminQuestions,
  getAzureAdminTopics,
  getLinuxQuestions,
  getLinuxTopics,
} from '../lib/api'
import type { AwsQuestion, AwsTopic } from '../types/aws'
import type { Az900Course } from '../types/azure'
import type { AzureAdminQuestion, AzureAdminTopic } from '../types/azureAdmin'
import type { LinuxQuestion, LinuxTopic } from '../types/linux'
import type { Navigate } from '../lib/navigation'
import './dashboard.css'

type Range = 30 | 90 | 365
type ContentState = 'loading' | 'ready' | 'partial'

interface LearningGoals {
  weeklyActiveDays: number
  weeklyPractice: number
}

const DEFAULT_GOALS: LearningGoals = { weeklyActiveDays: 3, weeklyPractice: 1 }

function parseGoals(value: unknown): LearningGoals {
  if (!value || typeof value !== 'object') return DEFAULT_GOALS
  const record = value as Record<string, unknown>
  const clamp = (input: unknown, fallback: number, max: number) => typeof input === 'number' && Number.isFinite(input) ? Math.max(1, Math.min(max, Math.round(input))) : fallback
  return {
    weeklyActiveDays: clamp(record.weeklyActiveDays, DEFAULT_GOALS.weeklyActiveDays, 7),
    weeklyPractice: clamp(record.weeklyPractice, DEFAULT_GOALS.weeklyPractice, 7),
  }
}

interface ContentData {
  linuxTopics: LinuxTopic[]
  awsTopics: AwsTopic[]
  azureTopics: AzureAdminTopic[]
  linuxQuestions: LinuxQuestion[]
  awsQuestions: AwsQuestion[]
  azureQuestions: AzureAdminQuestion[]
  az900Course: Az900Course | null
}

interface ActivityEvent {
  id: string
  date: string
  title: string
  department: string
  type: 'Bookmark' | 'Practice' | 'AZ-900'
  href?: string
}

interface ContinueItem {
  id: string
  area: string
  topic: string
  detail: string
  href: string
  icon: typeof Server
}

interface DepartmentRow {
  id: string
  name: string
  icon: typeof Server
  completed: number
  total: number | null
  unit: string
  percent: number
  meta: string
  href: string
}

const EMPTY_CONTENT: ContentData = {
  linuxTopics: [],
  awsTopics: [],
  azureTopics: [],
  linuxQuestions: [],
  awsQuestions: [],
  azureQuestions: [],
  az900Course: null,
}

const DEPARTMENTS = [
  { id: 'linux', name: 'Linux Administration', icon: Server, path: '/linux', questionPath: '/linux/questions' },
  { id: 'aws', name: 'AWS Cloud', icon: Cloud, path: '/aws', questionPath: '/aws/questions' },
  { id: 'azure', name: 'Microsoft Azure', icon: Shield, path: '/azure', questionPath: '/azure/questions' },
] as const

const dateTimeFormatter = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })


function formatDateTime(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'Unknown date' : dateTimeFormatter.format(date)
}

function countLabel(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? '' : 's'}`
}

function isDiagramBookmark(item: SavedBookmark): item is Extract<SavedBookmark, { kind: 'diagram' }> {
  return 'kind' in item && item.kind === 'diagram'
}

function Kpi({ index, label, value, note, icon: Icon, progress, tone, status, href, onOpen }: {
  index: number
  label: string
  value: ReactNode
  note: string
  icon: typeof Server
  progress?: number
  tone: 'teal' | 'cyan' | 'amber' | 'mint' | 'slate'
  status?: string
  href?: string
  onOpen?: (href: string) => void
}) {
  const inner = <>
    <div className="db-kpi-head">
      <span className="db-kpi-icon"><Icon size={16} strokeWidth={1.9} aria-hidden="true" /></span>
      <span>{label}</span>
      {status && <span className="db-kpi-status">{status}</span>}
    </div>
    <p className="db-kpi-value">{value}</p>
    {typeof progress === 'number' && <div className="db-kpi-track" aria-hidden="true"><span style={{ width: `${Math.max(0, Math.min(100, progress))}%` }} /></div>}
    <p className="db-kpi-note">{note}</p>
    {href && <ArrowUpRight className="db-kpi-open" size={12} aria-hidden="true" />}
  </>
  const className = `db-kpi is-${tone}${href ? ' is-clickable' : ''}`
  const style = { '--i': index } as CSSProperties
  return href
    ? <button type="button" className={className} style={style} aria-label={`${label}. ${note}. Open details`} onClick={() => onOpen?.(href)}>{inner}</button>
    : <article className={className} style={style}>{inner}</article>
}

function Panel({ id, overline, title, className = '', action, children }: {
  id: string
  overline: string
  title: string
  className?: string
  action?: ReactNode
  children: ReactNode
}) {
  return <section className={`db-panel ${className}`} aria-labelledby={id}>
    <header className="db-panel-head">
      <div><span className="db-overline">{overline}</span><h2 id={id}>{title}</h2></div>
      {action}
    </header>
    {children}
  </section>
}

function EmptyState({ icon: Icon, title, description, action, compact = false }: { icon: typeof Server; title: string; description: string; action?: ReactNode; compact?: boolean }) {
  return <div className={`db-empty${compact ? ' is-compact' : ''}`}>
    <span className="db-empty-icon"><Icon size={18} strokeWidth={1.7} aria-hidden="true" /></span>
    <h3>{title}</h3>
    <p>{description}</p>
    {action}
  </div>
}

export function DashboardPage({ navigate }: { navigate: Navigate }) {
  const { user, profile } = useAuth()
  const bookmarks = useSavedBookmarks()
  const [learning] = useUserData<LearningProgress>('learning-progress', { departments: {} }, parseLearningProgress)
  const [az900] = useUserData<Az900Progress>('az900-progress', emptyAz900Progress(), (value) => parseAz900Progress(JSON.stringify(value)))
  const [practiceResults] = useUserData<PracticeResultSummary[]>('practice-results', [], parsePracticeResults)
  const [goals, updateGoals] = useUserData<LearningGoals>('learning-goals', DEFAULT_GOALS, parseGoals)
  const [content, setContent] = useState<ContentData>(EMPTY_CONTENT)
  const [contentState, setContentState] = useState<ContentState>('loading')
  const [contentError, setContentError] = useState('')
  const [range, setRange] = useState<Range>(30)
  const [granularity, setGranularity] = useState<Granularity>('day')
  const [hoverDay, setHoverDay] = useState<HeatmapDay | null>(null)
  const [editingGoals, setEditingGoals] = useState(false)
  const [goalDraft, setGoalDraft] = useState<LearningGoals>(DEFAULT_GOALS)
  const [goalStatus, setGoalStatus] = useState<'saved' | 'error' | null>(null)
  const [aiQuery, setAiQuery] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let cancelled = false
    Promise.allSettled([
      getLinuxTopics(controller.signal),
      getAwsTopics(controller.signal),
      getAzureAdminTopics(controller.signal),
      getLinuxQuestions({}, controller.signal),
      getAwsQuestions({}, controller.signal),
      getAzureAdminQuestions({}, controller.signal),
      getAz900Course(controller.signal),
    ]).then((results) => {
      if (cancelled) return
      const [linuxTopicsResult, awsTopicsResult, azureTopicsResult, linuxQuestionsResult, awsQuestionsResult, azureQuestionsResult, az900CourseResult] = results
      const pick = <T,>(result: PromiseSettledResult<T>, fallback: T): T => result.status === 'fulfilled' ? result.value : fallback
      setContent({
        linuxTopics: pick(linuxTopicsResult, []),
        awsTopics: pick(awsTopicsResult, []),
        azureTopics: pick(azureTopicsResult, []),
        linuxQuestions: pick(linuxQuestionsResult, []),
        awsQuestions: pick(awsQuestionsResult, []),
        azureQuestions: pick(azureQuestionsResult, []),
        az900Course: pick(az900CourseResult, null as Az900Course | null),
      })
      const rejected = results.filter((result) => result.status === 'rejected') as PromiseRejectedResult[]
      if (rejected.length) {
        const reason = rejected[0]?.reason
        setContentError(reason instanceof Error ? reason.message : 'Some learning content could not be loaded.')
        setContentState('partial')
      } else {
        setContentState('ready')
      }
    })
    return () => { cancelled = true; controller.abort() }
  }, [])

  const firstName = profile?.full_name?.trim().split(/\s+/)[0] || user?.email?.split('@')[0] || 'learner'
  const now = new Date()
  const hour = now.getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const todayLabel = new Intl.DateTimeFormat('en', { weekday: 'long', month: 'short', day: 'numeric' }).format(now)

  const linuxCompleted = learning.departments.linux?.completedQuestionIds.length ?? 0
  const awsCompleted = learning.departments.aws?.completedQuestionIds.length ?? 0
  const azureCompleted = learning.departments.azure?.completedQuestionIds.length ?? 0
  const completedQuestions = linuxCompleted + awsCompleted + azureCompleted
  const completedTopics = (learning.departments.linux?.completedTopicIds.length ?? 0)
    + (learning.departments.aws?.completedTopicIds.length ?? 0)
    + (learning.departments.azure?.completedTopicIds.length ?? 0)
  const totalQuestions = content.linuxQuestions.length + content.awsQuestions.length + content.azureQuestions.length
  const totalTopics = content.linuxTopics.length + content.awsTopics.length + content.azureTopics.length
  const az900TotalLessons = content.az900Course?.sections.reduce((total, section) => total + section.lessons.length, 0) ?? 0
  const az900Completed = az900.completedLessonIds.length
  const az900Bookmarks = az900.bookmarkedLessonIds.length
  const questionBookmarks = bookmarks.filter((item) => !isDiagramBookmark(item))
  const diagramBookmarks = bookmarks.filter(isDiagramBookmark)
  const totalBookmarks = bookmarks.length + az900Bookmarks
  const practiceAverage = averageScore(practiceResults.map((result) => result.percentage))
  const attempts = practiceResults.length

  const activityEvents = useMemo<ActivityEvent[]>(() => {
    const events: ActivityEvent[] = []
    bookmarks.forEach((item) => {
      const diagram = isDiagramBookmark(item)
      events.push({
        id: `bookmark-${diagram ? item.diagramId : item.questionId}`,
        date: item.savedAt,
        title: diagram ? `Bookmarked diagram · ${item.title}` : `Bookmarked question · ${item.question}`,
        department: DEPARTMENTS.find((department) => department.id === item.department)?.name ?? item.department,
        type: 'Bookmark',
        href: item.href,
      })
    })
    practiceResults.forEach((result) => {
      events.push({
        id: `practice-${result.id}`,
        date: result.submittedAt,
        title: `Practice test · ${result.percentage}%`,
        department: result.departmentName,
        type: 'Practice',
        href: '/progress',
      })
    })
    az900.attempts.forEach((attempt) => {
      events.push({
        id: `az900-${attempt.id}`,
        date: attempt.date,
        title: `AZ-900 ${attempt.kind === 'mock' ? 'mock exam' : 'knowledge check'} · ${attempt.percentage}%`,
        department: 'Microsoft Azure',
        type: 'AZ-900',
        href: '/azure/az-900',
      })
    })
    return events
      .filter((event) => Number.isFinite(Date.parse(event.date)))
      .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  }, [bookmarks, practiceResults, az900.attempts])

  const activityDates = activityEvents.map((event) => event.date)
  const streaks = computeStreaks(activityDates)
  const dailySeries = buildDailySeries(activityDates, range)
  const chartPoints = aggregateSeries(dailySeries, granularity)
  const chartTotal = chartPoints.reduce((total, point) => total + point.count, 0)
  const chartActiveDays = dailySeries.filter((point) => point.count > 0).length
  const hasChartData = chartPoints.some((point) => point.count > 0)
  const heatmapDays = buildHeatmap(activityDates, 26)
  const heatmapActiveDays = heatmapDays.filter((day) => day.count > 0).length
  const heatmapTotal = heatmapDays.reduce((total, day) => total + day.count, 0)
  const hasHeatmapData = heatmapTotal > 0
  const heatmapCaption = heatmapDays.length
    ? `${heatmapDays[0]!.date.toLocaleDateString('en', { month: 'short', day: 'numeric' })} – ${heatmapDays[heatmapDays.length - 1]!.date.toLocaleDateString('en', { month: 'short', day: 'numeric' })}`
    : ''
  const weeklyWindow = buildDailySeries(activityDates, 7)
  const weeklyActiveDays = weeklyWindow.filter((point) => point.count > 0).length
  const weekAgo = Date.now() - 7 * 86_400_000
  const weeklyPractice = practiceResults.filter((result) => Date.parse(result.submittedAt) >= weekAgo).length
  const sortedPracticeResults = [...practiceResults].sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt))
  const latestAttempt = sortedPracticeResults[0] ?? null
  const previousAttempt = sortedPracticeResults[1] ?? null
  const attemptDelta = latestAttempt && previousAttempt ? latestAttempt.percentage - previousAttempt.percentage : null

  const continueItems = useMemo<ContinueItem[]>(() => {
    const items: ContinueItem[] = []
    for (const department of DEPARTMENTS) {
      const progress = learning.departments[department.id]
      if (!progress?.lastQuestionSlug) continue
      const topics = department.id === 'linux' ? content.linuxTopics : department.id === 'aws' ? content.awsTopics : content.azureTopics
      const questions = department.id === 'linux' ? content.linuxQuestions : department.id === 'aws' ? content.awsQuestions : content.azureQuestions
      const topic = topics.find((item) => item.id === progress.currentTopicId)
      const savedQuestion = questions.find((item) => item.slug === progress.lastQuestionSlug)
      items.push({
        id: department.id,
        area: department.name,
        topic: topic?.name ?? savedQuestion?.topic ?? 'Saved question',
        detail: savedQuestion?.question ?? `Question · ${progress.lastQuestionSlug}`,
        href: `${department.questionPath.replace(/\/$/, '')}/${encodeURIComponent(progress.lastQuestionSlug)}`,
        icon: department.icon,
      })
    }
    if (az900.resume && content.az900Course) {
      const section = content.az900Course.sections.find((item) => item.id === az900.resume?.sectionId)
      const lesson = section?.lessons.find((item) => item.id === az900.resume?.lessonId)
      if (section && lesson) {
        items.push({
          id: 'az900',
          area: 'AZ-900 certification',
          topic: section.title,
          detail: lesson.title,
          href: `/azure/az-900/${encodeURIComponent(section.id)}/${encodeURIComponent(lesson.id)}`,
          icon: GraduationCap,
        })
      }
    }
    return items
  }, [learning, az900.resume, content])

  const primaryContinue = continueItems[0]?.href ?? '/linux'

  const departmentRows = useMemo<DepartmentRow[]>(() => {
    const rows: DepartmentRow[] = DEPARTMENTS.map((department) => {
      const progress = learning.departments[department.id]
      const completed = progress?.completedQuestionIds.length ?? 0
      const questions = department.id === 'linux' ? content.linuxQuestions : department.id === 'aws' ? content.awsQuestions : content.azureQuestions
      const total = questions.length || null
      const topics = progress?.completedTopicIds.length ?? 0
      return {
        id: department.id,
        name: department.name,
        icon: department.icon,
        completed,
        total,
        unit: 'questions',
        percent: total ? percentOf(completed, total) : 0,
        meta: `${topics} topic${topics === 1 ? '' : 's'} complete${total ? '' : ' · totals loading'}`,
        href: progress?.lastQuestionSlug ? `${department.questionPath.replace(/\/$/, '')}/${encodeURIComponent(progress.lastQuestionSlug)}` : department.path,
      }
    })
    rows.push({
      id: 'az900',
      name: 'AZ-900 certification',
      icon: GraduationCap,
      completed: az900Completed,
      total: az900TotalLessons || null,
      unit: 'lessons',
      percent: az900TotalLessons ? percentOf(az900Completed, az900TotalLessons) : 0,
      meta: `${az900Bookmarks} lesson${az900Bookmarks === 1 ? '' : 's'} bookmarked`,
      href: '/azure/az-900',
    })
    return rows
  }, [learning, content, az900Completed, az900Bookmarks, az900TotalLessons])

  const achievements = [
    { id: 'questions-10', title: 'First 10 questions', description: 'Complete 10 interview questions', unlocked: completedQuestions >= 10, icon: CheckCircle2 },
    { id: 'questions-50', title: '50 questions', description: 'Complete 50 interview questions', unlocked: completedQuestions >= 50, icon: Layers3 },
    { id: 'first-test', title: 'First practice test', description: 'Submit one practice test', unlocked: attempts >= 1, icon: ClipboardCheck },
    { id: 'streak-5', title: '5-day streak', description: 'Record activity on 5 consecutive days', unlocked: streaks.best >= 5, icon: Flame },
    { id: 'department', title: 'Department completed', description: 'Finish every question in a department', unlocked: departmentRows.some((row) => row.total !== null && row.total > 0 && row.completed >= row.total), icon: Trophy },
  ]

  const searchEntries = useMemo<SearchEntry[]>(() => {
    const pages: SearchEntry[] = [
      { id: 'page-dashboard', label: 'Dashboard', hint: 'Learning overview and analytics', href: '/dashboard', kind: 'page' },
      { id: 'page-linux', label: 'Linux Administration', hint: 'Topics, questions, commands, visual learning', href: '/linux', kind: 'page' },
      { id: 'page-aws', label: 'AWS Cloud', hint: 'Topics, questions, labs, visual learning', href: '/aws', kind: 'page' },
      { id: 'page-azure', label: 'Microsoft Azure', hint: 'Administration topics, questions, scenarios', href: '/azure', kind: 'page' },
      { id: 'page-az900', label: 'AZ-900 course', hint: 'Lessons, knowledge checks, mock exams', href: '/azure/az-900', kind: 'page' },
      { id: 'page-tests', label: 'Practice Tests', hint: 'Department MCQ assessments', href: '/tests', kind: 'page' },
      { id: 'page-bookmarks', label: 'Bookmarks', hint: 'Saved questions and diagrams', href: '/bookmarks', kind: 'page' },
      { id: 'page-progress', label: 'Learning Progress', hint: 'Progress, labs, and practice history', href: '/progress', kind: 'page' },
      { id: 'page-account', label: 'My Profile', hint: 'Account details and display name', href: '/account', kind: 'page' },
    ]
    const topics: SearchEntry[] = [
      ...content.linuxTopics.map((topic) => ({ id: `topic-linux-${topic.id}`, label: topic.name, hint: 'Linux Administration · Topic', href: `/linux/topics/${encodeURIComponent(topic.slug)}`, kind: 'topic' as const })),
      ...content.awsTopics.map((topic) => ({ id: `topic-aws-${topic.id}`, label: topic.name, hint: 'AWS Cloud · Topic', href: `/aws/topics/${encodeURIComponent(topic.slug)}`, kind: 'topic' as const })),
      ...content.azureTopics.map((topic) => ({ id: `topic-azure-${topic.id}`, label: topic.name, hint: 'Microsoft Azure · Topic', href: `/azure/topics/${encodeURIComponent(topic.slug)}`, kind: 'topic' as const })),
    ]
    const questions: SearchEntry[] = [
      ...content.linuxQuestions.map((question) => ({ id: `question-linux-${question.id}`, label: question.question, hint: `Linux Administration · ${question.topic}`, href: `/linux/questions/${encodeURIComponent(question.slug)}`, kind: 'question' as const })),
      ...content.awsQuestions.map((question) => ({ id: `question-aws-${question.id}`, label: question.question, hint: `AWS Cloud · ${question.topic}`, href: `/aws/questions/${encodeURIComponent(question.slug)}`, kind: 'question' as const })),
      ...content.azureQuestions.map((question) => ({ id: `question-azure-${question.id}`, label: question.question, hint: `Microsoft Azure · ${question.topic}`, href: `/azure/questions/${encodeURIComponent(question.slug)}`, kind: 'question' as const })),
    ]
    return [...pages, ...topics, ...questions]
  }, [content])

  const groups: WorkspaceGroup[] = [
    {
      id: 'dashboard-main',
      label: 'MAIN',
      items: [
        { id: 'dashboard-overview', label: 'Dashboard', icon: Gauge, href: '/dashboard', active: true },
        { id: 'dashboard-linux', label: 'Linux Administration', icon: Server, href: '/linux' },
        { id: 'dashboard-aws', label: 'AWS Cloud', icon: Cloud, href: '/aws' },
        { id: 'dashboard-azure', label: 'Microsoft Azure', icon: Shield, href: '/azure' },
        { id: 'dashboard-tests', label: 'Practice Tests', icon: ClipboardCheck, href: '/tests' },
        { id: 'dashboard-bookmarks', label: 'Bookmarks', icon: Bookmark, href: '/bookmarks', count: totalBookmarks },
      ],
    },
    {
      id: 'dashboard-workspace',
      label: 'WORKSPACE',
      items: [
        { id: 'dashboard-progress', label: 'Learning Progress', icon: TrendingUp, href: '/progress' },
        { id: 'dashboard-profile', label: 'My Profile', icon: UserRound, href: '/account' },
        { id: 'dashboard-settings', label: 'Settings', icon: Settings, disabled: true, badge: 'Soon' },
      ],
    },
  ]

  const questionPercent = totalQuestions ? percentOf(completedQuestions, totalQuestions) : 0
  const topicPercent = totalTopics ? percentOf(completedTopics, totalTopics) : 0
  const kpis = [
    { id: 'questions', label: 'Questions Completed', value: <AnimatedNumber value={completedQuestions} />, note: totalQuestions ? `of ${totalQuestions} available questions` : 'Question totals loading…', icon: CheckCircle2, progress: totalQuestions ? questionPercent : undefined, tone: 'teal' as const, status: totalQuestions ? `${questionPercent}%` : undefined, href: '/progress' },
    { id: 'streak', label: 'Learning Streak', value: activityEvents.length ? <><AnimatedNumber value={streaks.current} /><small> days</small></> : <>—</>, note: activityEvents.length ? `Best ${streaks.best} recorded ${streaks.best === 1 ? 'day' : 'days'}` : 'Needs dated activity history', icon: Flame, tone: 'amber' as const, status: streaks.current > 0 ? 'Active' : 'Idle' },
    { id: 'topics', label: 'Topics Completed', value: <AnimatedNumber value={completedTopics} />, note: totalTopics ? `of ${totalTopics} topics` : 'Topic totals loading…', icon: Layers3, progress: totalTopics ? topicPercent : undefined, tone: 'cyan' as const, status: totalTopics ? `${topicPercent}%` : undefined, href: '/progress' },
    { id: 'bookmarks', label: 'Bookmarks', value: <AnimatedNumber value={totalBookmarks} />, note: `${countLabel(questionBookmarks.length, 'question')} · ${countLabel(diagramBookmarks.length, 'diagram')}${az900Bookmarks ? ` · ${countLabel(az900Bookmarks, 'lesson')}` : ''}`, icon: Bookmark, tone: 'slate' as const, status: totalBookmarks ? 'Saved' : 'None yet', href: '/bookmarks' },
    { id: 'performance', label: 'Practice Performance', value: practiceAverage !== null ? <><AnimatedNumber value={practiceAverage} /><small>%</small></> : <>—</>, note: attempts ? `${attempts} completed ${attempts === 1 ? 'attempt' : 'attempts'}` : 'No practice tests completed yet', icon: Target, progress: practiceAverage ?? undefined, tone: 'mint' as const, status: attempts ? (practiceAverage! >= 80 ? 'On target' : 'Below target') : 'No attempts', href: '/tests' },
  ]

  const aiMessage = totalBookmarks
    ? `You have ${totalBookmarks} saved item${totalBookmarks === 1 ? '' : 's'}. Review them while the context is fresh.`
    : attempts
      ? `Your practice average is ${practiceAverage}%. Another short test will sharpen it.`
      : continueItems.length
        ? `Pick up ${continueItems[0]!.area} where you left off.`
        : 'Start with Linux fundamentals or take a short practice test to set a baseline.'

  const aiSearchResults = useMemo(() => {
    const needle = aiQuery.trim().toLowerCase()
    if (!needle) return []
    const pool = [
      ...content.linuxQuestions.map((question) => ({ id: `ai-linux-${question.id}`, title: question.question, hint: `Linux Administration · ${question.topic}`, href: `/linux/questions/${encodeURIComponent(question.slug)}` })),
      ...content.awsQuestions.map((question) => ({ id: `ai-aws-${question.id}`, title: question.question, hint: `AWS Cloud · ${question.topic}`, href: `/aws/questions/${encodeURIComponent(question.slug)}` })),
      ...content.azureQuestions.map((question) => ({ id: `ai-azure-${question.id}`, title: question.question, hint: `Microsoft Azure · ${question.topic}`, href: `/azure/questions/${encodeURIComponent(question.slug)}` })),
    ]
    return pool.filter((item) => `${item.title} ${item.hint}`.toLowerCase().includes(needle)).slice(0, 3)
  }, [aiQuery, content])

  useEffect(() => {
    if (!goalStatus) return
    const timer = window.setTimeout(() => setGoalStatus(null), 2400)
    return () => window.clearTimeout(timer)
  }, [goalStatus])

  const saveGoals = () => {
    const saved = updateGoals(goalDraft)
    setGoalStatus(saved ? 'saved' : 'error')
    if (saved) setEditingGoals(false)
  }

  return <WorkspaceNavigation department="Dashboard" subtitle="LEARNING ANALYTICS" navigate={navigate} groups={groups} visualPath="/linux/visual-learning" questionsPath="/linux/questions">
    <main className="dashboard-page">
      <div className="db-ambient" aria-hidden="true"><span /><span /></div>

      <header className="db-topbar">
        <DashboardSearch entries={searchEntries} navigate={navigate} />
        <div className="db-topbar-meta">
          <span className="db-topbar-date"><CalendarDays size={14} aria-hidden="true" />{todayLabel}</span>
          {contentState === 'loading' && <span className="db-topbar-status"><LoaderCircle size={13} className="spin" aria-hidden="true" /> Syncing content</span>}
        </div>
      </header>

      <div className="db-content">
        <header className="db-welcome">
          <div className="db-welcome-copy">
            <span className="db-overline">OVERVIEW</span>
            <h1>Your Learning Overview<span>.</span></h1>
            <p className="db-greeting">{greeting}, {firstName}.</p>
            <p className="db-welcome-lead">Here’s how your interview preparation is progressing.</p>
          </div>
          <div className="db-welcome-actions">
            <button type="button" className="db-primary" onClick={() => navigate(primaryContinue)}>
              {continueItems.length ? 'Continue learning' : 'Start learning'} <ArrowRight size={15} aria-hidden="true" />
            </button>
            <button type="button" className="db-secondary" onClick={() => navigate('/tests')}>
              <ClipboardCheck size={14} aria-hidden="true" /> Practice test
            </button>
          </div>
        </header>

        {contentError && <div className="db-notice" role="status"><span />Some learning totals couldn’t be loaded: {contentError}. Your saved progress below is still accurate.</div>}

        <section className="db-kpis" aria-label="Learning statistics">
          {kpis.map((kpi, index) => <Kpi key={kpi.id} index={index} {...kpi} onOpen={navigate} />)}
        </section>

        <div className="db-grid">
          <Panel id="db-activity-title" overline="ACTIVITY" title="Learning Activity" className="db-chart-panel" action={
            <div className="db-chart-controls">
              <div className="db-range" role="group" aria-label="Activity time range">
                {([30, 90, 365] as Range[]).map((days) => <button key={days} type="button" className={range === days ? 'is-active' : ''} aria-pressed={range === days} onClick={() => setRange(days)}>{days === 365 ? '1y' : `${days}d`}</button>)}
              </div>
              <div className="db-range" role="group" aria-label="Activity grouping">
                {(['day', 'week', 'month'] as Granularity[]).map((unit) => <button key={unit} type="button" className={granularity === unit ? 'is-active' : ''} aria-pressed={granularity === unit} onClick={() => setGranularity(unit)}>{unit === 'day' ? 'Day' : unit === 'week' ? 'Week' : 'Month'}</button>)}
              </div>
            </div>
          }>
            {hasChartData
              ? <ActivityChart points={chartPoints} rangeKey={`${range}-${granularity}`} />
              : <EmptyState
                  icon={LineChart}
                  title={activityEvents.length ? 'No activity in this range' : 'No recorded activity yet'}
                  description={activityEvents.length
                    ? 'Try a wider range, or keep learning to add new activity.'
                    : 'Dated activity is recorded for bookmarks, practice results, and AZ-900 attempts. Question and topic completion dates aren’t stored yet.'}
                  action={<button type="button" className="db-text-action" onClick={() => navigate('/linux')}>Explore Linux questions <ArrowRight size={13} aria-hidden="true" /></button>}
                />}
            <div className="db-chart-summary">
              <span><b>{chartTotal}</b> recorded events</span>
              <span><b>{chartActiveDays}</b> active days</span>
              <span>{range === 365 ? '1 year' : `${range} days`} · {granularity === 'day' ? 'daily' : granularity === 'week' ? 'weekly' : 'monthly'}</span>
            </div>
            <p className="db-panel-note">Recorded events only. Completion dates for questions and topics aren’t tracked yet, so this chart can understate your learning.</p>
          </Panel>

          <Panel id="db-performance-title" overline="ASSESSMENT" title="Practice Performance" className="db-gauge-panel">
            {practiceAverage !== null
              ? <>
                  <PerformanceGauge value={practiceAverage} attempts={attempts} />
                  <div className="db-gauge-compare">
                    {latestAttempt && <span>Latest attempt <b>{latestAttempt.percentage}%</b></span>}
                    {attemptDelta !== null && <span className={attemptDelta >= 0 ? 'is-up' : 'is-down'}>
                      {attemptDelta >= 0 ? <ArrowUpRight size={12} aria-hidden="true" /> : <ArrowDownRight size={12} aria-hidden="true" />}
                      {attemptDelta >= 0 ? '+' : '−'}{Math.abs(attemptDelta)} pts vs previous
                    </span>}
                  </div>
                </>
              : <EmptyState
                  icon={Gauge}
                  title="No practice tests completed yet"
                  description="Finish a department test to see your average score and attempt history here."
                  action={<button type="button" className="db-text-action" onClick={() => navigate('/tests')}>Start a practice test <ArrowRight size={13} aria-hidden="true" /></button>}
                  compact
                />}
          </Panel>

          <Panel id="db-heatmap-title" overline="CONSISTENCY" title="Learning Consistency" className="db-heatmap-panel">
            {hasHeatmapData
              ? <>
                  <div className="db-heatmap-readout">
                    <span>{hoverDay ? hoverDay.label : 'Hover a day for details'}</span>
                    <span>{heatmapActiveDays} active days · {heatmapTotal} events</span>
                  </div>
                  <div className="db-heatmap-body" onMouseLeave={() => setHoverDay(null)}>
                    <div className="db-heatmap-weekdays" aria-hidden="true">{['', 'Mon', '', 'Wed', '', 'Fri', ''].map((label, index) => <span key={index}>{label}</span>)}</div>
                    <div className="db-heatmap-grid">
                      {heatmapDays.map((day) => <span
                        key={day.key}
                        className={`db-heatmap-cell level-${day.level}${day.future ? ' is-future' : ''}`}
                        title={day.future ? undefined : day.label}
                        onMouseEnter={day.future ? undefined : () => setHoverDay(day)}
                        aria-hidden="true"
                      />)}
                    </div>
                  </div>
                  <div className="db-heatmap-footer">
                    <span>{heatmapCaption} · last 6 months</span>
                    <span className="db-heatmap-legend">Less {[0, 1, 2, 3, 4].map((level) => <i key={level} className={`level-${level}`} />)} More</span>
                  </div>
                  <div className="sr-only">
                    <p>{heatmapTotal} recorded events across {heatmapActiveDays} active days in the last 6 months.</p>
                    <ul>{heatmapDays.filter((day) => day.count > 0).map((day) => <li key={day.key}>{day.label}</li>)}</ul>
                  </div>
                </>
              : <EmptyState
                  icon={Grid3X3}
                  title="No activity to map yet"
                  description="Recorded bookmarks, practice results and AZ-900 attempts will appear here as a daily consistency map."
                  compact
                />}
          </Panel>

          <Panel id="db-goals-title" overline="TARGETS" title="Learning Goals" className="db-goals-panel" action={!editingGoals
            ? <button type="button" className="db-panel-link" onClick={() => { setGoalDraft(goals); setEditingGoals(true); setGoalStatus(null) }}><Pencil size={12} aria-hidden="true" /> Edit</button>
            : undefined}>
            {editingGoals
              ? <div className="db-goals-editor">
                  <div className="db-goal-field"><span>Weekly active days</span><div className="db-goal-stepper">
                    <button type="button" aria-label="Decrease weekly active days" disabled={goalDraft.weeklyActiveDays <= 1} onClick={() => setGoalDraft((draft) => ({ ...draft, weeklyActiveDays: Math.max(1, draft.weeklyActiveDays - 1) }))}><Minus size={12} /></button>
                    <b>{goalDraft.weeklyActiveDays}</b>
                    <button type="button" aria-label="Increase weekly active days" disabled={goalDraft.weeklyActiveDays >= 7} onClick={() => setGoalDraft((draft) => ({ ...draft, weeklyActiveDays: Math.min(7, draft.weeklyActiveDays + 1) }))}><Plus size={12} /></button>
                  </div></div>
                  <div className="db-goal-field"><span>Weekly practice tests</span><div className="db-goal-stepper">
                    <button type="button" aria-label="Decrease weekly practice tests" disabled={goalDraft.weeklyPractice <= 1} onClick={() => setGoalDraft((draft) => ({ ...draft, weeklyPractice: Math.max(1, draft.weeklyPractice - 1) }))}><Minus size={12} /></button>
                    <b>{goalDraft.weeklyPractice}</b>
                    <button type="button" aria-label="Increase weekly practice tests" disabled={goalDraft.weeklyPractice >= 7} onClick={() => setGoalDraft((draft) => ({ ...draft, weeklyPractice: Math.min(7, draft.weeklyPractice + 1) }))}><Plus size={12} /></button>
                  </div></div>
                  <div className="db-goals-editor-actions">
                    <button type="button" className="db-primary" onClick={saveGoals}><Check size={13} aria-hidden="true" /> Save goals</button>
                    <button type="button" className="db-secondary" onClick={() => setEditingGoals(false)}><X size={13} aria-hidden="true" /> Cancel</button>
                  </div>
                </div>
              : <>
                  <div className="db-goal">
                    <div className="db-goal-top"><span>Weekly active days</span><b>{weeklyActiveDays}/{goals.weeklyActiveDays}</b></div>
                    <div className="db-goal-track"><span style={{ width: `${percentOf(weeklyActiveDays, goals.weeklyActiveDays)}%` }} /></div>
                    <small>{weeklyActiveDays >= goals.weeklyActiveDays ? 'Goal reached' : `${goals.weeklyActiveDays - weeklyActiveDays} day${goals.weeklyActiveDays - weeklyActiveDays === 1 ? '' : 's'} to go`}</small>
                  </div>
                  <div className="db-goal">
                    <div className="db-goal-top"><span>Weekly practice tests</span><b>{weeklyPractice}/{goals.weeklyPractice}</b></div>
                    <div className="db-goal-track"><span style={{ width: `${percentOf(weeklyPractice, goals.weeklyPractice)}%` }} /></div>
                    <small>{weeklyPractice >= goals.weeklyPractice ? 'Goal reached' : `${goals.weeklyPractice - weeklyPractice} test${goals.weeklyPractice - weeklyPractice === 1 ? '' : 's'} to go`}</small>
                  </div>
                  <p className="db-panel-note">Saved to your Fieldnotes account. Counts use the same recorded activity as the chart.</p>
                </>}
            {goalStatus && <p className={`db-goal-status is-${goalStatus}`} role="status">{goalStatus === 'saved' ? <><Check size={12} /> Goals saved</> : <>Couldn’t save goals. Try again when your session is ready.</>}</p>}
          </Panel>

          <Panel id="db-departments-title" overline="PROGRESS" title="Learning Progress by Department" className="db-departments-panel" action={
            <button type="button" className="db-panel-link" onClick={() => navigate('/progress')}>Details <ArrowUpRight size={13} aria-hidden="true" /></button>
          }>
            <div className="db-progress-list">
              {departmentRows.map((row, index) => {
                const Icon = row.icon
                return <div className="db-progress-row" key={row.id} style={{ '--i': index } as CSSProperties}>
                  <span className="db-progress-icon"><Icon size={16} strokeWidth={1.7} aria-hidden="true" /></span>
                  <div className="db-progress-copy">
                    <div className="db-progress-line"><b>{row.name}</b><span>{row.completed}/{row.total ?? '—'} {row.unit}</span></div>
                    <div className="db-progress-track" role="progressbar" aria-label={`${row.name} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={row.percent}><span style={{ width: `${row.percent}%` }} /></div>
                    <div className="db-progress-meta"><small>{row.meta}</small><span>{row.percent}%</span></div>
                  </div>
                  <button type="button" className="db-row-action" aria-label={`Continue ${row.name}`} onClick={() => navigate(row.href)}><span>Continue</span><ArrowRight size={13} aria-hidden="true" /></button>
                </div>
              })}
            </div>
          </Panel>

          <Panel id="db-recent-title" overline="HISTORY" title="Recent Learning Activity" className="db-activity-panel" action={
            <button type="button" className="db-panel-link" onClick={() => navigate('/progress')}>View progress <ArrowUpRight size={12} aria-hidden="true" /></button>
          }>
            {activityEvents.length
              ? <div className="db-table-wrap">
                  <table className="db-table">
                    <thead><tr><th>Activity</th><th>Department</th><th>Type</th><th>When</th></tr></thead>
                    <tbody>
                      {activityEvents.slice(0, 8).map((event) => <tr
                        key={event.id}
                        className={event.href ? 'is-clickable' : ''}
                        tabIndex={event.href ? 0 : undefined}
                        onClick={() => event.href && navigate(event.href)}
                        onKeyDown={(keyEvent) => {
                          if (!event.href) return
                          if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
                            keyEvent.preventDefault()
                            navigate(event.href)
                          }
                        }}
                      >
                        <td data-label="Activity">
                          <span className={`db-activity-icon is-${event.type.toLowerCase().replace(/[^a-z0-9]/g, '')}`} aria-hidden="true">
                            {event.type === 'Bookmark' ? <Bookmark size={11} /> : event.type === 'Practice' ? <ClipboardCheck size={11} /> : <GraduationCap size={11} />}
                          </span>
                          <span className="db-activity-title">{event.title}</span>
                        </td>
                        <td data-label="Department">{event.department}</td>
                        <td data-label="Type"><span className="db-badge">{event.type}</span></td>
                        <td data-label="When">{formatDateTime(event.date)}</td>
                      </tr>)}
                    </tbody>
                  </table>
                  <p className="db-panel-note">Only dated records appear here. Question and topic completions don’t store a date yet.</p>
                </div>
              : <EmptyState icon={CalendarDays} title="Nothing recorded yet" description="Bookmarks, practice results and AZ-900 attempts will appear here as you use Fieldnotes." action={<button type="button" className="db-text-action" onClick={() => navigate('/bookmarks')}>Open bookmarks <ArrowRight size={13} aria-hidden="true" /></button>} />}
          </Panel>

          <Panel id="db-achievements-title" overline="MILESTONES" title="Achievements" className="db-achievements-panel" action={
            <span className="db-achievement-count">{achievements.filter((achievement) => achievement.unlocked).length}/{achievements.length}</span>
          }>
            <div className="db-achievements">
              {achievements.map(({ id: achievementId, title, description, unlocked, icon: Icon }) => <div key={achievementId} className={`db-achievement${unlocked ? ' is-unlocked' : ''}`} title={unlocked ? `${title} · Unlocked` : `${title} · ${description}`}>
                <span className="db-achievement-icon">{unlocked ? <Icon size={16} aria-hidden="true" /> : <LockKeyhole size={13} aria-hidden="true" />}</span>
                <span className="db-achievement-copy"><b>{title}</b><small>{unlocked ? 'Unlocked' : description}</small></span>
                {unlocked && <Check size={12} className="db-achievement-check" aria-hidden="true" />}
              </div>)}
            </div>
          </Panel>

          <Panel id="db-continue-title" overline="PICK UP" title="Continue Learning" className="db-continue-panel">
            {continueItems.length
              ? <div className="db-continue-list">
                  {continueItems.map((item, index) => {
                    const Icon = item.icon
                    const progress = departmentRows.find((entry) => entry.id === item.id)?.percent ?? 0
                    return <button type="button" key={item.id} className={`db-continue-item${index === 0 ? ' is-primary' : ''}`} style={{ '--i': index } as CSSProperties} onClick={() => navigate(item.href)}>
                      <span className="db-continue-icon"><Icon size={index === 0 ? 18 : 16} strokeWidth={1.7} aria-hidden="true" /></span>
                      <span className="db-continue-copy">
                        <small>{item.area}</small>
                        <b>{item.topic}</b>
                        <span>{item.detail}</span>
                        <span className="db-continue-track" aria-hidden="true"><i style={{ width: `${progress}%` }} /></span>
                      </span>
                      <span className="db-continue-action">{index === 0 ? 'Continue' : 'Resume'} <ArrowUpRight size={13} aria-hidden="true" /></span>
                    </button>
                  })}
                </div>
              : <EmptyState icon={BookOpen} title="Start your learning journey" description="Choose a department and open your first question or lesson. Your saved position will show up here." action={<div className="db-empty-actions"><button type="button" className="db-text-action" onClick={() => navigate('/linux')}>Linux questions <ArrowRight size={13} aria-hidden="true" /></button><button type="button" className="db-text-action" onClick={() => navigate('/aws')}>AWS Cloud <ArrowRight size={13} aria-hidden="true" /></button><button type="button" className="db-text-action" onClick={() => navigate('/azure')}>Azure <ArrowRight size={13} aria-hidden="true" /></button></div>} />}
            {continueItems.length > 1 && <p className="db-panel-note">Fieldnotes stores one saved position per area. Cross-department recency isn’t tracked yet.</p>}
          </Panel>

          <section className="db-panel db-ai-panel" aria-labelledby="db-ai-title">
            <div className="db-ai-orb db-ai-orb-large" aria-hidden="true"><span className="db-ai-halo" /><span className="db-ai-ring" /><span className="db-ai-core" /></div>
            <span className="db-overline">FIELDNOTES AI</span>
            <h2 id="db-ai-title">Fieldnotes AI Assistant</h2>
            <p className="db-ai-subtitle">Your learning companion</p>
            <p className="db-ai-message">{aiMessage}</p>
            <form className="db-ai-search" onSubmit={(event) => event.preventDefault()}>
              <Search size={14} aria-hidden="true" />
              <input value={aiQuery} onChange={(event) => setAiQuery(event.target.value)} placeholder="Ask a technical question…" aria-label="Search a technical question" />
              {aiQuery
                ? <button type="button" aria-label="Clear question" onClick={() => setAiQuery('')}><X size={13} /></button>
                : <button type="submit" aria-label="Search questions"><Send size={13} /></button>}
            </form>
            {aiQuery.trim() && <div className="db-ai-results">
              {aiSearchResults.length
                ? aiSearchResults.map((result) => <button type="button" key={result.id} onClick={() => navigate(result.href)}>
                    <span><b>{result.title}</b><small>{result.hint}</small></span>
                    <ArrowUpRight size={12} aria-hidden="true" />
                  </button>)
                : <p>No matching question in the Fieldnotes bank.</p>}
            </div>}
            <div className="db-ai-actions">
              <button type="button" className="db-ai-primary" onClick={() => navigate('/tests')}><ClipboardCheck size={14} aria-hidden="true" /> Start practice</button>
              <button type="button" onClick={() => navigate('/bookmarks')}><Bookmark size={14} aria-hidden="true" /> Review bookmarks</button>
              {continueItems.length > 0 && <button type="button" onClick={() => navigate(primaryContinue)}><Sparkles size={14} aria-hidden="true" /> Continue learning</button>}
            </div>
            <p className="db-ai-note">Question search uses the Fieldnotes bank. Conversational AI isn’t connected yet.</p>
          </section>
        </div>
      </div>
    </main>
  </WorkspaceNavigation>
}
