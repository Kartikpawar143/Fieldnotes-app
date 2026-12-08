import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, RotateCcw } from 'lucide-react'
import type { Navigate } from '../lib/navigation'
import { markQuestionCompleted, markTopicCompleted, readLearningProgress, recordQuestionVisit, type LearningDepartment, type LearningProgress } from '../lib/learningProgress'
import { useRequireAuth } from './auth/AuthGate'
import { USER_DATA_CHANGE_EVENT } from '../lib/userData'
import './question-progression.css'

export interface ProgressionTopic { id: string; slug: string; name: string }
export interface ProgressionQuestion { id: string; slug: string; topic_id: string }

export function QuestionProgression({ department, topics, questions, currentSlug, topicPath, questionPath, navigate }: {
  department: LearningDepartment
  topics: ProgressionTopic[]
  questions: ProgressionQuestion[]
  currentSlug: string
  topicPath: (topic: ProgressionTopic) => string
  questionPath: (question: ProgressionQuestion) => string
  navigate: Navigate
}) {
  const [progress, setProgress] = useState<LearningProgress>(() => readLearningProgress())
  const [finished, setFinished] = useState(false)
  const { requireAuth } = useRequireAuth()
  const current = questions.find((question) => question.slug === currentSlug)
  const currentTopic = current ? topics.find((topic) => topic.id === current.topic_id) : undefined
  const topicQuestions = useMemo(() => current ? questions.filter((question) => question.topic_id === current.topic_id) : [], [questions, current])
  const questionIndex = topicQuestions.findIndex((question) => question.slug === currentSlug)
  const departmentProgress = progress.departments[department]
  const isQuestionComplete = current ? departmentProgress?.completedQuestionIds.includes(current.id) ?? false : false
  const isTopicComplete = current ? departmentProgress?.completedTopicIds.includes(current.topic_id) ?? false : false
  const completedInTopic = topicQuestions.filter((question) => departmentProgress?.completedQuestionIds.includes(question.id)).length
  const topicIndex = currentTopic ? topics.findIndex((topic) => topic.id === currentTopic.id) : -1
  const nextTopic = topics.slice(topicIndex + 1).find((topic) => questions.some((question) => question.topic_id === topic.id))
  const nextTopicQuestion = nextTopic ? questions.find((question) => question.topic_id === nextTopic.id) : undefined
  const positionPercent = topicQuestions.length ? ((questionIndex + 1) / topicQuestions.length) * 100 : 0

  useEffect(() => {
    const refresh = () => setProgress(readLearningProgress())
    window.addEventListener(USER_DATA_CHANGE_EVENT, refresh)
    refresh()
    return () => window.removeEventListener(USER_DATA_CHANGE_EVENT, refresh)
  }, [])

  useEffect(() => {
    if (!current) return
    setProgress(recordQuestionVisit(department, current.topic_id, current.id, current.slug))
    setFinished(false)
  }, [department, current?.id, current?.slug, current?.topic_id])

  if (!current || !currentTopic || questionIndex < 0) return null

  const completeQuestion = () => {
    if (!requireAuth({ action: 'Marking questions complete' })) return
    setProgress(markQuestionCompleted(department, current.id))
  }
  const finishTopic = () => {
    if (!requireAuth({ action: 'Marking topics complete' })) return
    setProgress(markTopicCompleted(department, current.topic_id))
    setFinished(true)
  }

  return <section className="question-progression" aria-label="Topic question navigation">
    <div className="question-progression-heading">
      <div><span className="section-overline">TOPIC PROGRESS</span><h2>{currentTopic.name}</h2></div>
      <span className="question-progression-position">Question {questionIndex + 1} of {topicQuestions.length}</span>
    </div>
    <div className="question-progression-track" role="progressbar" aria-label={`${currentTopic.name} question position`} aria-valuemin={0} aria-valuemax={topicQuestions.length} aria-valuenow={questionIndex + 1}>
      <span style={{ width: `${positionPercent}%` }} />
    </div>
    <div className="question-progression-meta"><span>{completedInTopic} of {topicQuestions.length} questions marked complete</span><button type="button" onClick={() => navigate(topicPath(currentTopic))}>Back to Topic <ArrowRight size={14} /></button></div>
    <div className="question-progression-controls">
      <button type="button" className="question-progression-secondary" disabled={questionIndex === 0} onClick={() => navigate(questionPath(topicQuestions[questionIndex - 1]))}><ArrowLeft size={15} /> Previous Question</button>
      {questionIndex < topicQuestions.length - 1
        ? <button type="button" className="button-primary" onClick={() => navigate(questionPath(topicQuestions[questionIndex + 1]))}>Next Question <ArrowRight size={15} /></button>
        : <button type="button" className="button-primary" onClick={finishTopic}>{isTopicComplete ? 'View Topic Completion' : 'Finish Topic'} <Check size={15} /></button>}
    </div>
    <div className="question-completion-action">
      {isQuestionComplete ? <span className="question-completed-label"><CircleCheck size={15} /> Question completed</span> : <button type="button" onClick={completeQuestion}><Check size={14} /> Mark question complete</button>}
    </div>
    {(finished || (isTopicComplete && questionIndex === topicQuestions.length - 1)) && <div className="topic-completion" role="status">
      <div className="topic-completion-mark"><Check size={18} /></div>
      <div className="topic-completion-copy"><span className="section-overline">{nextTopicQuestion ? 'TOPIC COMPLETED' : 'DEPARTMENT COMPLETED'}</span><h3>{nextTopicQuestion ? `${currentTopic.name} complete` : 'You reached the end of this department'}</h3><p>{completedInTopic} of {topicQuestions.length} questions marked complete. You can revisit this topic any time.</p><div className="topic-completion-track" role="progressbar" aria-label="Completed questions in this topic" aria-valuemin={0} aria-valuemax={topicQuestions.length} aria-valuenow={completedInTopic}><span style={{ width: `${topicQuestions.length ? (completedInTopic / topicQuestions.length) * 100 : 0}%` }} /></div></div>
      <div className="topic-completion-actions"><button type="button" className="question-progression-secondary" onClick={() => navigate(topicPath(currentTopic))}><RotateCcw size={14} /> Review Topic</button>{nextTopicQuestion && <button type="button" className="button-primary" onClick={() => navigate(questionPath(nextTopicQuestion))}>Next Topic: {nextTopic?.name} <ArrowRight size={15} /></button>}</div>
    </div>}
  </section>
}
