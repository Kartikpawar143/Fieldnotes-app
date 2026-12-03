import { useEffect, useMemo, useState } from 'react'
import { BookOpen, Command, Network, Search, Server } from 'lucide-react'
import { LinuxLayout } from '../components/linux/LinuxLayout'
import { DepartmentOverview, type DepartmentOverviewFeature, type DepartmentOverviewStep, type DepartmentOverviewStat, type DepartmentOverviewTopic } from '../components/DepartmentOverview'
import { DepartmentTimedExam, type TimedExamQuestion } from '../components/DepartmentTimedExam'
import { getLinuxCommands, getLinuxQuestions, getLinuxTopics } from '../lib/api'
import type { LinuxQuestion, LinuxTopic } from '../types/linux'
import type { Navigate } from '../lib/navigation'
import { linuxDiagrams } from '../data/linuxDiagrams'

export function LinuxDashboard({ navigate }: { navigate: Navigate }) {
  const [topics, setTopics] = useState<LinuxTopic[]>([])
  const [questions, setQuestions] = useState<LinuxQuestion[]>([])
  const [commandsCount, setCommandsCount] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [practiceExamOpen, setPracticeExamOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getLinuxTopics(controller.signal), getLinuxQuestions({}, controller.signal)])
      .then(([topicData, questionData]) => { setTopics(topicData); setQuestions(questionData) })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load Linux content.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    getLinuxCommands(controller.signal).then((commands) => setCommandsCount(commands.length)).catch(() => { /* The overview remains usable if the optional reference count is unavailable. */ })
    return () => controller.abort()
  }, [])

  const questionCounts = useMemo(() => questions.reduce<Record<string, number>>((counts, question) => {
    counts[question.topic_id] = (counts[question.topic_id] ?? 0) + 1
    return counts
  }, {}), [questions])
  const timedExamQuestions = useMemo<TimedExamQuestion[]>(() => questions.map((question) => ({ id: question.id, topic: question.topic, prompt: question.question, referenceAnswer: question.short_answer, explanation: question.detailed_explanation, example: question.real_world_examples.join(' ') })), [questions])

  const routeFor = (terms: string[], fallback = '/linux/questions') => {
    const match = topics.find((topic) => terms.some((term) => topic.name.toLowerCase().includes(term)))
    return match ? `/linux/topics/${encodeURIComponent(match.slug)}` : fallback
  }
  const overviewTopics: DepartmentOverviewTopic[] = topics.map((topic) => {
    const related = questions.filter((question) => question.topic_id === topic.id)
    return { id: topic.id, name: topic.name, description: topic.description, path: `/linux/topics/${encodeURIComponent(topic.slug)}`, questionCount: questionCounts[topic.id] ?? 0, levels: [...new Set(related.map((question) => question.experience_level))] }
  })
  const statistics: DepartmentOverviewStat[] = [
    { label: 'TOPICS', value: loading ? '—' : topics.length, note: 'system areas' },
    { label: 'INTERVIEW QUESTIONS', value: loading ? '—' : questions.length, note: 'original practice' },
    { label: 'ARCHITECTURE DIAGRAMS', value: linuxDiagrams.length, note: 'interactive models' },
    ...(commandsCount === null ? [] : [{ label: 'COMMAND REFERENCE', value: commandsCount, note: 'documented examples' }]),
  ]
  const features: DepartmentOverviewFeature[] = [
    { title: 'Interview question library', description: 'Browse original questions with explanations, examples, and troubleshooting approaches.', icon: Search, path: '/linux/questions', action: 'Browse questions' },
    { title: 'Architecture diagrams', description: 'Trace how processes, system calls, kernel services, storage, and networks connect.', icon: Network, path: '/linux/visual-learning', action: 'Explore diagrams' },
    { title: 'Command reference', description: 'Look up common Linux commands with a short purpose and a safe example.', icon: Command, path: '/linux/commands', action: 'Open reference' },
    { title: 'Topic field guide', description: 'Study each system area in context before moving into interview practice.', icon: BookOpen, path: routeFor(['fundamentals', 'architecture']), action: 'Start with fundamentals' },
  ]
  const roadmap: DepartmentOverviewStep[] = [
    { title: 'Understand the system', description: 'Start with Linux architecture, boot, and the boundary between user space and kernel space.', path: routeFor(['fundamentals', 'architecture']), link: 'Fundamentals' },
    { title: 'Work with files and identity', description: 'Learn permissions, ownership, users, groups, and delegated access.', path: routeFor(['filesystems', 'permissions']), link: 'Filesystems & permissions' },
    { title: 'Operate services and processes', description: 'Connect process state, signals, systemd units, and resource controls.', path: routeFor(['processes', 'systemd']), link: 'Processes & systemd' },
    { title: 'Trace network and storage paths', description: 'Follow name resolution, SSH, disks, partitions, and logical volumes.', path: routeFor(['networking', 'dns']), link: 'Networking' },
    { title: 'Use the command reference', description: 'Review command purpose and examples as you work through a system task.', path: '/linux/commands', link: 'Command reference' },
    { title: 'Practise explaining a diagnosis', description: 'Answer original questions and build a clear troubleshooting sequence.', path: '/linux/questions', link: 'Interview practice' },
  ]
  const workflow: DepartmentOverviewStep[] = [
    { title: 'Choose a topic', description: 'Pick one system area to understand.', path: routeFor(['fundamentals', 'architecture']), link: 'Choose a topic' },
    { title: 'Study the concepts', description: 'Read the guide and examples.', path: routeFor(['processes', 'systemd']), link: 'Study concepts' },
    { title: 'Trace the architecture', description: 'Inspect the components and boundaries.', path: '/linux/visual-learning', link: 'Open diagrams' },
    { title: 'Attempt questions', description: 'Test recall and reasoning.', path: '/linux/questions', link: 'Try questions' },
    { title: 'Explain the trade-offs', description: 'Use evidence to support your answer.', path: '/linux/questions', link: 'Practise answers' },
    { title: 'Review and revisit', description: 'Use commands and explanations to close gaps.', path: '/linux/commands', link: 'Review commands' },
  ]

  return <LinuxLayout topics={topics} navigate={navigate} practiceAction={() => setPracticeExamOpen(true)}>
    <div className="learn-content">
      <div className="learn-breadcrumb"><span>FIELDNOTES</span><span>/</span><span>LINUX</span><span>/</span><span>OVERVIEW</span></div>
      {error ? <div className="browser-state browser-error" role="alert"><span>{error}</span><button onClick={() => window.location.reload()}>Try again</button></div> : loading ? <div className="browser-state" role="status">Loading Linux learning data…</div> : !topics.length ? <div className="browser-state empty-state" role="status"><b>No Linux topics are available</b><span>The topic guide is currently empty.</span></div> : <DepartmentOverview department="Linux Administration" eyebrow="LINUX / ADMINISTRATION & INTERVIEW PREPARATION" title="Understand Linux from process to network" description="Build the practical foundations for operating a Linux system: how it boots, runs services, handles users and files, and moves traffic." learningLevel="Foundations to production practice" audience="New admins, support engineers, and developers" objective="Inspect a Linux system, explain how its parts interact, and work through common operational questions with evidence." icon={Server} statistics={statistics} topics={overviewTopics} features={features} roadmap={roadmap} workflow={workflow} primaryPath={routeFor(['fundamentals', 'architecture'])} questionPath="/linux/questions" finalTitle="Start with a system you can explain." finalDescription="Choose a Linux topic, connect it to a real system behavior, then practise describing what you would check and why." navigate={navigate} onStartTimedExam={() => setPracticeExamOpen(true)} notice="Command examples are learning references. Check the target system and its documentation before applying commands in production." progressDepartment="linux" />}
      <DepartmentTimedExam department="Linux Administration" questions={timedExamQuestions} loading={loading} open={practiceExamOpen} onClose={() => setPracticeExamOpen(false)} />
      <footer className="learn-footer"><span>FIELDNOTES / LINUX ADMINISTRATION</span><span>Clear thinking compounds.</span></footer>
    </div>
  </LinuxLayout>
}
