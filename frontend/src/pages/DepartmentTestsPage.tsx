import { useEffect, useRef, useState } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import { ArrowLeft, ArrowRight, Check, CheckCircle2, ClipboardCheck, Clock3, ListChecks, LoaderCircle, RotateCcw, Send, ShieldCheck } from 'lucide-react'
import { WorkspaceNavigation, type WorkspaceGroup } from '../components/WorkspaceNavigation'
import { useRequireAuth } from '../components/auth/AuthGate'
import { getDepartmentTestAttempt, getDepartmentTestResult, getTestDepartments, startDepartmentTest, submitDepartmentTest } from '../lib/api'
import { useAuth } from '../lib/auth-context'
import { savePracticeResult } from '../lib/practiceResults'
import type { Navigate } from '../lib/navigation'
import type { TestAttemptResponse, TestDepartmentSummary, TestDifficulty, TestResultResponse } from '../types/departmentTests'
import './mcq-tests.css'

type Props = { navigate: Navigate; department?: string; attemptId?: string; resultId?: string }

const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`
const fullCount = (summary: TestDepartmentSummary, difficulty: TestDifficulty, topicId: string) => {
  const counts = topicId ? summary.topics.find((topic) => topic.id === topicId)?.difficulty_counts : summary.difficulty_counts
  if (!counts) return 0
  return difficulty === 'mixed' ? counts.easy + counts.medium + counts.hard : counts[difficulty]
}

export function DepartmentTestsPage({ navigate, department, attemptId, resultId }: Props) {
  const { user } = useAuth()
  const { requireAuth } = useRequireAuth()
  const [departments, setDepartments] = useState<TestDepartmentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [topicId, setTopicId] = useState('')
  const [difficulty, setDifficulty] = useState<TestDifficulty>('mixed')
  const [questionCount, setQuestionCount] = useState(6)
  const [timeLimit, setTimeLimit] = useState('')
  const [attempt, setAttempt] = useState<TestAttemptResponse | null>(null)
  const [result, setResult] = useState<TestResultResponse | null>(null)
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [markedForReview, setMarkedForReview] = useState<string[]>([])
  const [questionIndex, setQuestionIndex] = useState(0)
  const [restoredAttemptId, setRestoredAttemptId] = useState('')
  const [remainingSeconds, setRemainingSeconds] = useState<number | null>(null)
  const [confirmSubmit, setConfirmSubmit] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const submitLock = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    getTestDepartments(controller.signal).then(setDepartments).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load department tests.')
    }).finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!attemptId) return
    const controller = new AbortController()
    getDepartmentTestAttempt(attemptId, controller.signal).then((value) => {
      setAttempt(value)
      setRemainingSeconds(value.remaining_seconds)
      let restored: { answers?: Record<string, string[]>; markedForReview?: string[]; questionIndex?: number } = {}
      try {
        const stored = sessionStorage.getItem(`fieldnotes:test-progress:${attemptId}`)
        if (stored) restored = JSON.parse(stored) as typeof restored
      } catch {
        sessionStorage.removeItem(`fieldnotes:test-progress:${attemptId}`)
      }
      setAnswers(restored.answers ?? {})
      setMarkedForReview(restored.markedForReview ?? [])
      setQuestionIndex(Math.max(0, Math.min(value.question_count - 1, restored.questionIndex ?? 0)))
      setRestoredAttemptId(attemptId)
    }).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to restore this test.')
    })
    return () => controller.abort()
  }, [attemptId])

  useEffect(() => {
    if (!attemptId || restoredAttemptId !== attemptId) return
    sessionStorage.setItem(`fieldnotes:test-progress:${attemptId}`, JSON.stringify({ answers, markedForReview, questionIndex }))
  }, [attemptId, restoredAttemptId, answers, markedForReview, questionIndex])

  useEffect(() => {
    if (!resultId) return
    const controller = new AbortController()
    getDepartmentTestResult(resultId, controller.signal).then(setResult).catch((reason: unknown) => {
      if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load this result.')
    })
    return () => controller.abort()
  }, [resultId])

  useEffect(() => {
    if (result && user) savePracticeResult(result)
  }, [result, user])

  const selectedDepartment = departments.find((item) => item.id === department)
  const availableCount = selectedDepartment ? fullCount(selectedDepartment, difficulty, topicId) : 0
  const groups: WorkspaceGroup[] = [{
    id: 'department-tests', label: 'DEPARTMENT TESTS', items: departments.map((item) => ({
      id: `tests-${item.id}`, label: item.name, icon: ClipboardCheck, href: `/tests/${item.id}`, active: department === item.id,
    })),
  }]

  const start = async () => {
    if (!selectedDepartment || !availableCount) return
    setError('')
    try {
      const next = await startDepartmentTest({
        department: selectedDepartment.id,
        topic_id: topicId || null,
        difficulty,
        question_count: Math.min(questionCount, availableCount),
        time_limit_minutes: timeLimit ? Number(timeLimit) : null,
      })
      navigate(`/tests/exam/${next.id}`)
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Unable to start this test.')
    }
  }

  const submit = async () => {
    if (!attempt || submitLock.current) return
    submitLock.current = true
    setSubmitting(true)
    setError('')
    try {
      await submitDepartmentTest(attempt.id, { answers, marked_for_review: markedForReview })
      sessionStorage.removeItem(`fieldnotes:test-progress:${attempt.id}`)
      navigate(`/tests/results/${attempt.id}`)
    } catch (reason) {
      submitLock.current = false
      setSubmitting(false)
      setError(reason instanceof Error ? reason.message : 'Unable to submit this test.')
    }
  }

  useEffect(() => {
    if (!attempt || remainingSeconds === null || submitting) return
    if (remainingSeconds <= 0) { void submit(); return }
    const interval = window.setInterval(() => setRemainingSeconds((seconds) => seconds === null ? null : Math.max(0, seconds - 1)), 1000)
    return () => window.clearInterval(interval)
  }, [attempt, remainingSeconds, submitting])

  const pageTitle = resultId ? 'TEST RESULTS' : attemptId ? 'TEST IN PROGRESS' : department ? 'TEST CONFIGURATION' : 'DEPARTMENT TESTS'
  const content = resultId
    ? <ResultView result={result} loading={loading && !result} error={error} navigate={navigate} guest={!user} onSaveResult={() => requireAuth({ action: 'Saving practice results', next: `/tests/results/${resultId}` })} />
    : attemptId
      ? <ExamView attempt={attempt} loading={!attempt && !error} error={error} answers={answers} setAnswers={setAnswers} markedForReview={markedForReview} setMarkedForReview={setMarkedForReview} index={questionIndex} setIndex={setQuestionIndex} remainingSeconds={remainingSeconds} confirmSubmit={confirmSubmit} setConfirmSubmit={setConfirmSubmit} submitting={submitting} submit={submit} />
      : department
        ? <ConfigView summary={selectedDepartment} loading={loading} error={error} goBack={() => navigate('/tests')} topicId={topicId} setTopicId={(value) => { setTopicId(value); if (selectedDepartment) setQuestionCount(Math.min(questionCount, fullCount(selectedDepartment, difficulty, value)) || 1) }} difficulty={difficulty} setDifficulty={(value) => { setDifficulty(value); if (selectedDepartment) setQuestionCount(Math.min(questionCount, fullCount(selectedDepartment, value, topicId)) || 1) }} availableCount={availableCount} questionCount={questionCount} setQuestionCount={setQuestionCount} timeLimit={timeLimit} setTimeLimit={setTimeLimit} start={start} />
        : <DepartmentPicker departments={departments} loading={loading} error={error} navigate={navigate} />

  return <WorkspaceNavigation department="MCQ Tests" subtitle="DEPARTMENT ASSESSMENTS" navigate={navigate} groups={groups} visualPath="" questionsPath="/tests">
    <main className="mcq-page">
      <div className="mcq-page-kicker"><span>ASSESSMENT WORKSPACE</span><i />{pageTitle}</div>
      {content}
    </main>
  </WorkspaceNavigation>
}

function DepartmentPicker({ departments, loading, error, navigate }: { departments: TestDepartmentSummary[]; loading: boolean; error: string; navigate: Navigate }) {
  if (loading) return <div className="mcq-state" role="status"><LoaderCircle className="spin" size={18} /> Loading available tests…</div>
  if (error) return <div className="mcq-state mcq-error" role="alert"><b>Tests are unavailable</b><span>{error}</span></div>
  return <>
    <header className="mcq-heading"><div><span className="section-overline">PRACTICE / ASSESSMENT</span><h1>Choose a department<span>.</span></h1><p>Build a focused test from the available administration questions. Your answer key stays hidden until you submit.</p></div><div className="mcq-heading-mark"><ClipboardCheck size={21} /><span>MCQ<br />TESTS</span></div></header>
    <section className="mcq-department-grid" aria-label="Available test departments">{departments.map((item, index) => <article className="mcq-department-card" key={item.id}>
      <div className="mcq-card-top"><span>{String(index + 1).padStart(2, '0')} / {item.id === 'azure' ? 'CLOUD' : item.id.toUpperCase()}</span><span><CheckCircle2 size={14} /> AVAILABLE</span></div>
      <h2>{item.name}</h2><p>{item.description}</p>
      <div className="mcq-card-facts"><div><b>{item.question_count}</b><span>MCQs</span></div><div><b>{item.topic_count}</b><span>TOPICS</span></div><div><b>{item.difficulty_counts.easy + item.difficulty_counts.medium + item.difficulty_counts.hard}</b><span>AVAILABLE</span></div></div>
      <div className="mcq-topic-preview"><span>TEST CATEGORIES</span><p>{item.topics.map((topic) => topic.name).join(' · ')}</p></div>
      <button className="mcq-primary" onClick={() => navigate(`/tests/${item.id}`)}>Configure test <ArrowRight size={15} /></button>
    </article>)}</section>
    <p className="mcq-cert-note"><ShieldCheck size={15} /> Azure administration tests are separate from the AZ-900 certification practice course.</p>
  </>
}

function ConfigView({ summary, loading, error, goBack, topicId, setTopicId, difficulty, setDifficulty, availableCount, questionCount, setQuestionCount, timeLimit, setTimeLimit, start }: {
  summary?: TestDepartmentSummary; loading: boolean; error: string; goBack: () => void; topicId: string; setTopicId: (value: string) => void; difficulty: TestDifficulty; setDifficulty: (value: TestDifficulty) => void; availableCount: number; questionCount: number; setQuestionCount: (value: number) => void; timeLimit: string; setTimeLimit: (value: string) => void; start: () => void
}) {
  if (loading) return <div className="mcq-state" role="status"><LoaderCircle className="spin" size={18} /> Loading test options…</div>
  if (!summary) return <div className="mcq-state mcq-error" role="alert">{error || 'This department has no available test.'}</div>
  const difficultyNames: TestDifficulty[] = ['mixed', 'easy', 'medium', 'hard']
  return <>
    <button className="mcq-back-link" onClick={goBack}><ArrowLeft size={14} /> All departments</button>
    <header className="mcq-heading mcq-config-heading"><div><span className="section-overline">{summary.name.toUpperCase()} / TEST SETUP</span><h1>Set your test conditions<span>.</span></h1><p>{summary.description}</p></div><span className="mcq-count-stamp"><b>{summary.question_count}</b><small>QUESTIONS<br />AVAILABLE</small></span></header>
    <div className="mcq-config-layout"><section className="mcq-config-form" aria-label="Test configuration">
      <label className="mcq-field mcq-category-field"><span>Test category</span><select value={topicId} onChange={(event) => setTopicId(event.target.value)}><option value="">Full department test</option>{summary.topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.name} · {topic.question_count}</option>)}</select><small>Choose a topic or include questions across the whole department.</small></label>
      <label className="mcq-field"><span>Difficulty</span><select value={difficulty} onChange={(event) => setDifficulty(event.target.value as TestDifficulty)}>{difficultyNames.map((level) => <option key={level} value={level} disabled={level !== 'mixed' && fullCount(summary, level, topicId) === 0}>{level === 'mixed' ? 'Mixed difficulty' : `${level[0].toUpperCase()}${level.slice(1)} · ${fullCount(summary, level, topicId)}`}</option>)}</select></label>
      <div className="mcq-field"><span>Questions</span><div className="mcq-count-control"><input aria-label="Number of questions" type="number" min={1} max={availableCount} value={Math.min(questionCount, availableCount || 1)} onChange={(event) => setQuestionCount(Math.max(1, Math.min(availableCount || 1, Number(event.target.value) || 1)))} /><span>of {availableCount} available</span><input aria-label="Question count" type="range" min={1} max={Math.max(1, availableCount)} value={Math.min(questionCount, availableCount || 1)} onChange={(event) => setQuestionCount(Number(event.target.value))} /></div></div>
      <label className="mcq-field"><span>Time limit <small>(optional)</small></span><select value={timeLimit} onChange={(event) => setTimeLimit(event.target.value)}><option value="">No timer</option><option value="15">15 minutes</option><option value="30">30 minutes</option><option value="45">45 minutes</option><option value="60">60 minutes</option></select></label>
      <aside className="mcq-config-summary"><span className="section-overline">TEST SUMMARY</span><div><ListChecks size={16} /><span>{topicId ? summary.topics.find((topic) => topic.id === topicId)?.name : 'All department topics'}</span></div><div><ClipboardCheck size={16} /><span>{Math.min(questionCount, availableCount)} questions · {difficulty === 'mixed' ? 'Mixed difficulty' : `${difficulty[0].toUpperCase()}${difficulty.slice(1)}`}</span></div><div><Clock3 size={16} /><span>{timeLimit ? `${timeLimit} minute timer` : 'Untimed practice'}</span></div><p>Correct answers and explanations appear only after the test is submitted.</p></aside>
      {error && <div className="mcq-inline-error" role="alert">{error}</div>}
      <button className="mcq-primary mcq-start-button" onClick={start} disabled={!availableCount}><span>Start test</span><ArrowRight size={16} /></button>
    </section></div>
  </>
}

function ExamView({ attempt, loading, error, answers, setAnswers, markedForReview, setMarkedForReview, index, setIndex, remainingSeconds, confirmSubmit, setConfirmSubmit, submitting, submit }: {
  attempt: TestAttemptResponse | null; loading: boolean; error: string; answers: Record<string, string[]>; setAnswers: Dispatch<SetStateAction<Record<string, string[]>>>; markedForReview: string[]; setMarkedForReview: Dispatch<SetStateAction<string[]>>; index: number; setIndex: (value: number) => void; remainingSeconds: number | null; confirmSubmit: boolean; setConfirmSubmit: (value: boolean) => void; submitting: boolean; submit: () => Promise<void>
}) {
  if (loading) return <div className="mcq-state" role="status"><LoaderCircle className="spin" size={18} /> Restoring your test…</div>
  if (!attempt) return <div className="mcq-state mcq-error" role="alert">{error || 'This test is no longer available.'}<a href="/tests">Return to tests</a></div>
  const question = attempt.questions[index]
  if (!question) return <div className="mcq-state mcq-error" role="alert">No questions are available for this test.</div>
  const selected = answers[question.id]?.[0]
  const answeredCount = Object.values(answers).filter((value) => value.length > 0).length
  const isMarked = markedForReview.includes(question.id)
  const moveTo = (next: number) => setIndex(Math.max(0, Math.min(attempt.questions.length - 1, next)))
  const toggleMarked = () => setMarkedForReview((current) => current.includes(question.id) ? current.filter((id) => id !== question.id) : [...current, question.id])
  return <>
    <div className="mcq-exam-top"><div><span className="section-overline">{attempt.department_name.toUpperCase()} / EXAMINATION</span><h1>Knowledge check<span>.</span></h1></div>{remainingSeconds !== null && <div className={`mcq-timer${remainingSeconds < 60 ? ' is-urgent' : ''}`} aria-live="polite"><Clock3 size={17} /><span>{formatTime(remainingSeconds)}</span><small>REMAINING</small></div>}</div>
    <div className="mcq-progress-row"><span>QUESTION {String(index + 1).padStart(2, '0')} OF {String(attempt.question_count).padStart(2, '0')}</span><span>{answeredCount} ANSWERED</span></div><div className="mcq-progress-track"><i style={{ width: `${(answeredCount / attempt.question_count) * 100}%` }} /></div>
    <div className="mcq-exam-layout"><section className="mcq-question-panel" aria-live="polite"><div className="mcq-question-meta"><span>{question.topic}</span><span className={`mcq-difficulty difficulty-${question.difficulty}`}>{question.difficulty}</span></div><h2>{question.question}</h2><div className="mcq-answer-options" role="radiogroup" aria-label="Answer options">{question.options.map((option) => <label className={`mcq-answer-option${selected === option.id ? ' is-selected' : ''}`} key={option.id}><input type="radio" name={`answer-${question.id}`} value={option.id} checked={selected === option.id} onChange={() => setAnswers((current) => ({ ...current, [question.id]: [option.id] }))} /><span className="mcq-option-letter">{option.id}</span><span>{option.text}</span>{selected === option.id && <Check size={15} />}</label>)}</div>
      {error && <div className="mcq-inline-error" role="alert">{error}</div>}
      <div className="mcq-question-actions"><button className={`mcq-review-toggle${isMarked ? ' is-marked' : ''}`} onClick={toggleMarked}><span className="mcq-review-dot" />{isMarked ? 'Marked for review' : 'Mark for review'}</button><div><button className="mcq-secondary" onClick={() => moveTo(index - 1)} disabled={index === 0}><ArrowLeft size={14} /> Previous</button>{index < attempt.question_count - 1 ? <button className="mcq-primary" onClick={() => moveTo(index + 1)}>Next <ArrowRight size={14} /></button> : <button className="mcq-primary" onClick={() => setConfirmSubmit(true)}>Submit test <Send size={14} /></button>}</div></div>
    </section><aside className="mcq-question-navigation"><div className="mcq-nav-heading"><b>QUESTION MAP</b><span>{answeredCount}/{attempt.question_count}</span></div><div className="mcq-question-grid">{attempt.questions.map((item, itemIndex) => { const isAnswered = Boolean(answers[item.id]?.length); const isReview = markedForReview.includes(item.id); return <button key={item.id} className={`${itemIndex === index ? 'is-current ' : ''}${isAnswered ? 'is-answered ' : ''}${isReview ? 'is-review' : ''}`} aria-label={`Question ${itemIndex + 1}${isAnswered ? ', answered' : ', unanswered'}${isReview ? ', marked for review' : ''}`} aria-current={itemIndex === index ? 'step' : undefined} onClick={() => moveTo(itemIndex)}>{itemIndex + 1}</button> })}</div><div className="mcq-map-legend"><span><i className="legend-answered" /> Answered</span><span><i className="legend-review" /> Review</span></div><button className="mcq-submit-link" onClick={() => setConfirmSubmit(true)}>Submit test <ArrowRight size={14} /></button></aside></div>
    {confirmSubmit && <div className="mcq-dialog-scrim" role="presentation"><section className="mcq-dialog" role="dialog" aria-modal="true" aria-labelledby="mcq-submit-title"><span className="section-overline">FINAL CHECK</span><h2 id="mcq-submit-title">Submit this test?</h2><p>You have answered {answeredCount} of {attempt.question_count} questions. {attempt.question_count - answeredCount ? `${attempt.question_count - answeredCount} unanswered question${attempt.question_count - answeredCount === 1 ? '' : 's'} will be scored as incorrect.` : 'All questions have an answer.'}</p><div className="mcq-dialog-actions"><button className="mcq-secondary" onClick={() => setConfirmSubmit(false)}>Continue test</button><button className="mcq-primary" disabled={submitting} onClick={() => void submit()}>{submitting ? 'Submitting…' : 'Submit and review'} <ArrowRight size={14} /></button></div></section></div>}
  </>
}

function ResultView({ result, loading, error, navigate, guest, onSaveResult }: { result: TestResultResponse | null; loading: boolean; error: string; navigate: Navigate; guest: boolean; onSaveResult: () => void }) {
  const [showReview, setShowReview] = useState(false)
  const details = useRef<HTMLDivElement>(null)
  if (loading) return <div className="mcq-state" role="status"><LoaderCircle className="spin" size={18} /> Loading your results…</div>
  if (!result) return <div className="mcq-state mcq-error" role="alert">{error || 'This submitted result is unavailable.'}<button className="mcq-primary" onClick={() => navigate('/tests')}>Return to tests</button></div>
  const minutes = Math.floor(result.time_taken_seconds / 60)
  const seconds = result.time_taken_seconds % 60
  return <>
    <header className="mcq-result-heading"><div><span className="section-overline">{result.department_name.toUpperCase()} / COMPLETED</span><h1>Test results<span>.</span></h1><p>Your answers are scored. Review the explanations and topic breakdown below.</p></div><div className="mcq-score-ring"><strong>{result.percentage}<small>%</small></strong><span>OVERALL</span></div></header>
    {guest && <div className="mcq-guest-save" role="status"><span>This result is only available in this browser session.</span><button type="button" className="mcq-primary" onClick={onSaveResult}>Create an account to save it</button></div>}
    <section className="mcq-result-stats"><div><b>{result.correct}</b><span>CORRECT</span></div><div><b>{result.incorrect}</b><span>INCORRECT</span></div><div><b>{result.unanswered}</b><span>UNANSWERED</span></div><div><b>{minutes}:{String(seconds).padStart(2, '0')}</b><span>TIME TAKEN</span></div><div><b>{result.earned_marks}/{result.available_marks}</b><span>SCORE</span></div></section>
    <section className="mcq-topic-results"><div className="mcq-section-title"><div><span className="section-overline">PERFORMANCE BY TOPIC</span><h2>Where you stand</h2></div></div>{result.topic_performance.map((topic) => <div className="mcq-topic-result" key={topic.topic_id}><div><b>{topic.topic}</b><span>{topic.correct}/{topic.total} correct</span></div><div className="mcq-topic-track"><i style={{ width: `${topic.percentage}%` }} /></div><strong>{topic.percentage}%</strong></div>)}</section>
    <div className="mcq-result-actions"><button className="mcq-primary" onClick={() => { setShowReview(true); window.setTimeout(() => details.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30) }}>Review answers <ArrowRight size={14} /></button><button className="mcq-secondary" onClick={() => navigate(`/tests/${result.department}`)}><RotateCcw size={14} /> Retake test</button><button className="mcq-secondary" onClick={() => navigate('/tests')}>All department tests</button></div>
    <div className="mcq-review-list" ref={details} id="mcq-answer-review"><div className="mcq-section-title"><div><span className="section-overline">ANSWER REVIEW</span><h2>Question by question</h2></div><button className="mcq-review-collapse" onClick={() => setShowReview((value) => !value)}>{showReview ? 'Collapse' : 'Show review'}</button></div>{showReview && result.questions.map((question, index) => <article className={`mcq-review-card${question.is_correct ? ' is-correct' : ' is-incorrect'}`} key={question.id}><div className="mcq-review-card-head"><span>QUESTION {String(index + 1).padStart(2, '0')} / {question.topic}</span><b>{question.is_correct ? 'CORRECT' : question.selected_answer ? 'INCORRECT' : 'UNANSWERED'}</b></div><h3>{question.question}</h3><div className="mcq-review-options">{question.options.map((option) => <div key={option.id} className={`${option.id === question.correct_answer ? 'is-correct-option ' : ''}${option.id === question.selected_answer && !question.is_correct ? 'is-wrong-option' : ''}`}><span>{option.id}</span>{option.text}{option.id === question.correct_answer && <Check size={14} />}</div>)}</div><p className="mcq-review-explanation"><b>Explanation</b>{question.explanation}</p></article>)}</div>
  </>
}
