import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowLeft, BookOpen, Check, ChevronRight, Cloud, LoaderCircle, Network, Search, Wrench, X } from 'lucide-react'
import { AwsLayout } from '../components/aws/AwsLayout'
import { DepartmentOverview, type DepartmentOverviewFeature, type DepartmentOverviewStep, type DepartmentOverviewStat, type DepartmentOverviewTopic } from '../components/DepartmentOverview'
import { DepartmentTimedExam, type TimedExamQuestion } from '../components/DepartmentTimedExam'
import { QuestionBookmarkButton } from '../components/QuestionBookmarkButton'
import { QuestionProgression } from '../components/QuestionProgression'
import { getAwsQuestion, getAwsQuestions, getAwsTopics, getAwsTroubleshootingLabs, getAwsVisualDiagrams } from '../lib/api'
import type { AwsDifficulty, AwsQuestion, AwsTopic } from '../types/aws'
import type { Navigate } from '../lib/navigation'

type AwsView = 'overview' | 'topic' | 'questions' | 'question'
const difficultyLevels: AwsDifficulty[] = ['beginner', 'intermediate', 'advanced']

export function AwsPage({ navigate, view, slug, topicFilter }: { navigate: Navigate; view: AwsView; slug?: string; topicFilter?: string }) {
  const [topics, setTopics] = useState<AwsTopic[]>([])
  const [questions, setQuestions] = useState<AwsQuestion[]>([])
  const [diagramCount, setDiagramCount] = useState<number | null>(null)
  const [labCount, setLabCount] = useState<number | null>(null)
  const [question, setQuestion] = useState<AwsQuestion | null>(null)
  const [query, setQuery] = useState('')
  const [topicId, setTopicId] = useState(topicFilter ?? '')
  const [difficulty, setDifficulty] = useState<AwsDifficulty | ''>('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [practiceExamOpen, setPracticeExamOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getAwsTopics(controller.signal), getAwsQuestions({}, controller.signal)])
      .then(([topicData, questionData]) => { setTopics(topicData); setQuestions(questionData) })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load AWS learning content.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (view !== 'overview') return
    const controller = new AbortController()
    getAwsVisualDiagrams(controller.signal).then((items) => setDiagramCount(items.length)).catch(() => { /* Keep optional overview counts non-blocking. */ })
    getAwsTroubleshootingLabs(controller.signal).then((items) => setLabCount(items.length)).catch(() => { /* Keep optional overview counts non-blocking. */ })
    return () => controller.abort()
  }, [view])

  useEffect(() => {
    if (view !== 'question' || !slug) { setQuestion(null); return }
    const controller = new AbortController()
    setLoading(true); setError('')
    getAwsQuestion(slug, controller.signal).then(setQuestion)
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load this AWS question.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [view, slug])

  useEffect(() => setTopicId(topicFilter ?? ''), [topicFilter])

  const activeTopic = view === 'topic' ? topics.find((item) => item.slug === slug || item.id === slug) : undefined
  const selectedTopic = topics.find((item) => item.id === topicId || item.slug === topicId)
  const visibleQuestions = useMemo(() => questions.filter((item) =>
    (!selectedTopic || item.topic_id === selectedTopic.id)
    && (!activeTopic || item.topic_id === activeTopic.id)
    && (!difficulty || item.difficulty === difficulty)
    && (!query.trim() || `${item.question} ${item.short_answer} ${item.detailed_explanation} ${item.real_world_example} ${item.topic} ${item.services.join(' ')} ${item.common_mistakes.join(' ')} ${item.interview_tips.join(' ')}`.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()))),
  [questions, selectedTopic, activeTopic, difficulty, query])
  const topicQuestionCount = (id: string) => questions.filter((item) => item.topic_id === id).length
  const timedExamQuestions = useMemo<TimedExamQuestion[]>(() => questions.map((item) => ({ id: item.id, topic: item.topic, prompt: item.question, referenceAnswer: item.short_answer, explanation: item.detailed_explanation, example: item.real_world_example })), [questions])
  const topicName = (id: string) => topics.find((item) => item.id === id)?.name ?? id
  const routeFor = (terms: string[], fallback = '/aws/questions') => {
    const match = topics.find((topic) => terms.some((term) => topic.name.toLowerCase().includes(term)))
    return match ? `/aws/topics/${encodeURIComponent(match.slug)}` : fallback
  }
  const overviewTopics: DepartmentOverviewTopic[] = topics.map((topic) => {
    const levels = [...new Set(questions.filter((item) => item.topic_id === topic.id).map((item) => item.difficulty))]
    return { id: topic.id, name: topic.name, description: topic.description, path: `/aws/topics/${encodeURIComponent(topic.slug)}`, questionCount: topicQuestionCount(topic.id), levels }
  })
  const overviewStatistics: DepartmentOverviewStat[] = [
    { label: 'TOPICS', value: topics.length, note: 'cloud service areas' },
    { label: 'INTERVIEW QUESTIONS', value: questions.length, note: 'original practice' },
    { label: 'ARCHITECTURE DIAGRAMS', value: diagramCount ?? '—', note: 'service relationships' },
    { label: 'TROUBLESHOOTING LABS', value: labCount ?? '—', note: 'simulated scenarios' },
  ]
  const overviewFeatures: DepartmentOverviewFeature[] = [
    { title: 'Service and architecture diagrams', description: 'Inspect request paths, boundaries, permissions, and dependencies across AWS designs.', icon: Network, path: '/aws/visual-learning', action: 'Explore diagrams' },
    { title: 'Guided troubleshooting labs', description: 'Review simulated evidence and reason through safe diagnosis and remediation.', icon: Wrench, path: '/aws/troubleshooting', action: 'Open labs' },
    { title: 'Interview question library', description: 'Browse original questions with explanations, common mistakes, and interview tips.', icon: Search, path: '/aws/questions', action: 'Browse questions' },
    { title: 'Topic field guide', description: 'Move from service fundamentals into identity, networking, compute, and operations.', icon: BookOpen, path: routeFor(['fundamentals', 'global infrastructure']), action: 'Start with fundamentals' },
  ]
  const overviewRoadmap: DepartmentOverviewStep[] = [
    { title: 'Set the cloud context', description: 'Start with accounts, Regions, Availability Zones, and shared responsibility.', path: routeFor(['fundamentals', 'global infrastructure']), link: 'AWS fundamentals' },
    { title: 'Understand identity and access', description: 'Learn how policies, roles, and trust relationships control access.', path: routeFor(['iam', 'roles', 'security']), link: 'IAM & security' },
    { title: 'Trace a network path', description: 'Follow traffic through VPCs, subnets, routes, and security groups.', path: routeFor(['vpc', 'subnets']), link: 'VPC networking' },
    { title: 'Connect services into a design', description: 'Relate compute, storage, databases, and managed services.', path: '/aws/visual-learning', link: 'Architecture diagrams' },
    { title: 'Practise service reasoning', description: 'Use original questions to explain design choices and trade-offs.', path: '/aws/questions', link: 'Interview questions' },
    { title: 'Diagnose a simulated incident', description: 'Inspect evidence, form a cause, and outline a safe recovery plan.', path: '/aws/troubleshooting', link: 'Troubleshooting labs' },
  ]
  const overviewWorkflow: DepartmentOverviewStep[] = [
    { title: 'Choose a topic', description: 'Focus on one AWS service area.', path: routeFor(['fundamentals', 'global infrastructure']), link: 'Choose a topic' },
    { title: 'Study the service model', description: 'Read what it does and where it fits.', path: routeFor(['iam', 'roles']), link: 'Study a topic' },
    { title: 'Inspect a design', description: 'Trace how services exchange traffic and permissions.', path: '/aws/visual-learning', link: 'Explore a diagram' },
    { title: 'Attempt interview questions', description: 'Check recall and explain the choice.', path: '/aws/questions', link: 'Try questions' },
    { title: 'Practise a diagnosis', description: 'Use simulated evidence to reason through an incident.', path: '/aws/troubleshooting', link: 'Open a lab' },
    { title: 'Review your explanation', description: 'Return to the service boundaries and trade-offs.', path: '/aws/questions', link: 'Review answers' },
  ]

  return <AwsLayout topics={topics} activeTopic={activeTopic?.id ?? (view === 'question' ? question?.topic_id : undefined)} activeItem={view === 'questions' || view === 'question' ? 'questions' : 'overview'} navigate={navigate} practiceAction={() => setPracticeExamOpen(true)}>
    <div className="learn-content aws-content">
      <div className="learn-breadcrumb" aria-label="Breadcrumb"><button onClick={() => navigate('/')}>FIELDNOTES</button><ChevronRight size={12} /><button onClick={() => navigate('/aws')}>AWS CLOUD</button>{view !== 'overview' && <><ChevronRight size={12} /><span>{view === 'topic' ? activeTopic?.name.toUpperCase() ?? 'TOPIC' : view === 'question' ? 'QUESTION DETAIL' : 'QUESTION LIBRARY'}</span></>}</div>
      {!loading && view === 'question' && question && <div className="question-detail-actions"><QuestionBookmarkButton department="aws" questionId={question.id} question={question.question} topic={topicName(question.topic_id)} href={`/aws/questions/${encodeURIComponent(question.slug)}`} /></div>}
      {loading && <div className="browser-state" role="status"><LoaderCircle size={17} className="spin" /> Loading AWS content…</div>}
      {!loading && error && <div className="browser-state browser-error" role="alert"><b>AWS content is unavailable</b><span>{error}</span><button onClick={() => window.location.reload()}>Try again</button></div>}

      {!loading && !error && view === 'overview' && <>
        {topics.length ? <DepartmentOverview department="AWS Cloud" eyebrow="AWS / CLOUD SYSTEMS & INTERVIEW PREPARATION" title="Understand how cloud services fit together" description="Build practical knowledge of AWS identity, networking, compute, storage, and operations. Learn how service choices affect security, reliability, and cost." learningLevel="Cloud foundations to architecture practice" audience="Cloud learners, developers, and operations engineers" objective="Trace a request through AWS services, explain the security and reliability boundaries, and justify an appropriate design." icon={Cloud} statistics={overviewStatistics} topics={overviewTopics} features={overviewFeatures} roadmap={overviewRoadmap} workflow={overviewWorkflow} primaryPath={routeFor(['fundamentals', 'global infrastructure'])} questionPath="/aws/questions" finalTitle="Start with the AWS fundamentals." finalDescription="Build a service model first, then use diagrams, questions, and simulated troubleshooting to explain a complete cloud design." navigate={navigate} onStartTimedExam={() => setPracticeExamOpen(true)} notice="Fieldnotes provides educational content and simulated labs. It does not connect to AWS accounts or perform AWS operations." progressDepartment="aws" /> : <div className="browser-state empty-state"><b>No AWS topics are available</b></div>}
      </>}

      {!loading && !error && view === 'topic' && <>
        {activeTopic ? <><button className="back-to-questions" onClick={() => navigate('/aws')}><ArrowLeft size={14} /> Back to AWS topics</button><header className="topic-detail-heading"><div className="eyebrow"><span className="eyebrow-line" /> AWS CLOUD / TOPIC GUIDE</div><h1>{activeTopic.name}<span>.</span></h1><p>{activeTopic.description}</p><div className="topic-question-total"><strong>{topicQuestionCount(activeTopic.id)}</strong><span>QUESTIONS IN THIS TOPIC</span></div></header><section className="topic-question-section"><div className="list-section-heading"><div><span className="section-overline">PRACTICE &amp; PREPARE</span><h2>Questions in this topic</h2></div><span className="section-count">{topicQuestionCount(activeTopic.id)} QUESTIONS</span></div>{topicQuestionCount(activeTopic.id) ? <div className="question-list">{questions.filter((item) => item.topic_id === activeTopic.id).map((item) => <button className="question-row" key={item.id} onClick={() => navigate(`/aws/questions/${encodeURIComponent(item.slug)}`)}><div className="question-row-main"><div className="question-row-meta"><span>{item.topic}</span><span className="meta-divider">/</span><span>AWS CLOUD</span></div><h3>{item.question}</h3><p>{item.short_answer}</p></div><div className="question-row-end"><span className={`difficulty-badge difficulty-${item.difficulty}`}>{item.difficulty}</span><ChevronRight size={17} /></div></button>)}</div> : <div className="browser-state empty-state"><b>No questions in this topic yet</b><span>This topic is ready for AWS interview content.</span><button onClick={() => navigate(`/aws/questions?topic=${encodeURIComponent(activeTopic.id)}`)}>Open question library</button></div>}</section></> : <div className="browser-state empty-state"><b>Topic not found</b><button onClick={() => navigate('/aws')}>Browse AWS topics</button></div>}
      </>}

      {!loading && !error && view === 'questions' && <>
        <section className="dashboard-heading question-bank-heading"><div><div className="eyebrow"><span className="eyebrow-line" /> AWS CLOUD / QUESTION BANK</div><h1>Browse AWS questions<span>.</span></h1><p>Search and filter original AWS interview questions by topic and difficulty.</p></div><div className="question-total"><strong>{questions.length}</strong><span>QUESTIONS<br />IN THE LIBRARY</span></div></section>
        {questions.length > 0 ? <section className="question-browser"><div className="list-section-heading"><div><span className="section-overline">SEARCH &amp; FILTER</span><h2>Interview questions</h2></div><span className="section-count">{visibleQuestions.length} RESULTS</span></div><div className="question-controls"><label className="search-field"><Search size={16} /><span className="sr-only">Search AWS interview questions</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search questions, answers, services, or concepts…" />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={14} /></button>}</label><label className="filter-label"><span className="sr-only">Filter by topic</span><select value={selectedTopic?.id ?? ''} onChange={(event) => { setTopicId(event.target.value); navigate(event.target.value ? `/aws/questions?topic=${encodeURIComponent(event.target.value)}` : '/aws/questions') }}><option value="">All topics</option>{topics.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label><label className="filter-label"><span className="sr-only">Filter by difficulty</span><select value={difficulty} onChange={(event) => setDifficulty(event.target.value as AwsDifficulty | '')}><option value="">All levels</option>{difficultyLevels.map((level) => <option key={level} value={level}>{level}</option>)}</select></label></div>
          {visibleQuestions.length ? <div className="question-list">{visibleQuestions.map((item) => <button className="question-row" key={item.id} onClick={() => navigate(`/aws/questions/${encodeURIComponent(item.slug)}`)}><div className="question-row-main"><div className="question-row-meta"><span>{item.topic}</span><span className="meta-divider">/</span><span>AWS CLOUD</span></div><h3>{item.question}</h3><p>{item.short_answer}</p></div><div className="question-row-end"><span className={`difficulty-badge difficulty-${item.difficulty}`}>{item.difficulty}</span><ChevronRight size={17} /></div></button>)}</div> : <div className="browser-state empty-state"><Search size={20} /><b>No matching questions</b><span>Try another search or clear a filter.</span><button onClick={() => { setQuery(''); setTopicId(''); setDifficulty(''); navigate('/aws/questions') }}>Clear filters</button></div>}</section> : <div className="browser-state empty-state"><BookOpen size={20} /><b>The AWS question library is ready</b><span>No questions match this view. Try another search or filter.</span><button onClick={() => navigate('/aws')}>Return to AWS overview</button></div>}
      </>}

      {!loading && !error && view === 'question' && <>{question ? <><button className="back-to-questions" onClick={() => navigate(`/aws/topics/${encodeURIComponent(question.topic_id)}`)}><ArrowLeft size={14} /> Back to {topicName(question.topic_id)}</button><article className="question-detail"><header className="detail-heading"><div className="detail-meta"><span>AWS CLOUD</span><span className="meta-divider">/</span><span>{topicName(question.topic_id)}</span><span className={`difficulty-badge difficulty-${question.difficulty}`}>{question.difficulty}</span></div><h1>{question.question}</h1><div className="detail-submeta"><span>Original interview preparation</span><span>{question.id.toUpperCase()}</span></div></header><section className="answer-summary"><div className="answer-label"><Check size={14} /> THE SHORT ANSWER</div><p>{question.short_answer}</p></section><DetailSection number="01" title="Technical explanation"><div className="prose-block"><p>{question.detailed_explanation}</p></div></DetailSection><DetailSection number="02" title="AWS services"><ul className="detail-bullets">{question.services.map((service) => <li key={service}>{service}</li>)}</ul></DetailSection><DetailSection number="03" title="Real-world example"><div className="prose-block"><p>{question.real_world_example}</p></div></DetailSection><DetailSection number="04" title="Troubleshooting approach"><ol className="detail-steps">{question.troubleshooting_steps.map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, '0')}</span><p>{step}</p></li>)}</ol></DetailSection><DetailSection number="05" title="Common mistakes"><ul className="detail-bullets">{question.common_mistakes.map((mistake) => <li key={mistake}>{mistake}</li>)}</ul></DetailSection><DetailSection number="06" title="Cost considerations"><div className="prose-block"><p>{question.cost_considerations}</p></div></DetailSection><DetailSection number="07" title="Interview tips"><ul className="detail-bullets">{question.interview_tips.map((tip) => <li key={tip}>{tip}</li>)}</ul></DetailSection><section className="followup-section"><div className="section-overline">KEEP GOING / FOLLOW-UP QUESTIONS</div>{question.follow_up_questions.map((item, index) => <div className="followup-row" key={item}><span>{String(index + 1).padStart(2, '0')}</span><p>{item}</p></div>)}</section><DetailSection number="08" title="Official references"><ul className="detail-bullets">{question.documentation_links.map((link) => <li key={link}><a href={link} target="_blank" rel="noreferrer">{new URL(link).hostname} documentation</a></li>)}</ul></DetailSection><section className="followup-section"><div className="section-overline">RELATED QUESTIONS</div><div className="question-list">{question.related_question_ids.map((id) => questions.find((item) => item.id === id)).filter((item): item is AwsQuestion => Boolean(item)).map((item) => <button className="question-row" key={item.id} onClick={() => navigate(`/aws/questions/${encodeURIComponent(item.slug)}`)}><div className="question-row-main"><div className="question-row-meta"><span>{item.topic}</span><span className="meta-divider">/</span><span>{item.difficulty}</span></div><h3>{item.question}</h3></div><ChevronRight size={17} /></button>)}</div></section></article></> : <div className="browser-state empty-state"><b>Question not found</b><button onClick={() => navigate('/aws/questions')}>Browse AWS questions</button></div>}</>}
      {!loading && !error && view === 'question' && question && <QuestionProgression department="aws" topics={[...topics].sort((a, b) => a.order - b.order).map((topic) => ({ id: topic.id, slug: topic.slug, name: topic.name }))} questions={questions} currentSlug={question.slug} topicPath={(topic) => `/aws/topics/${encodeURIComponent(topic.slug)}`} questionPath={(item) => `/aws/questions/${encodeURIComponent(item.slug)}`} navigate={navigate} />}
      <DepartmentTimedExam department="AWS Cloud" questions={timedExamQuestions} loading={loading} open={practiceExamOpen} onClose={() => setPracticeExamOpen(false)} />
      <footer className="learn-footer"><span>FIELDNOTES / AWS CLOUD</span><span>Static learning content · No AWS account required</span></footer>
    </div>
  </AwsLayout>
}

function DetailSection({ number, title, children }: { number: string; title: string; children: ReactNode }) {
  return <section className="detail-section"><div className="detail-section-title"><span>{number}</span><h2>{title}</h2></div>{children}</section>
}
