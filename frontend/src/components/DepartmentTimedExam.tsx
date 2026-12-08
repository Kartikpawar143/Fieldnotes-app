import { useEffect, useMemo, useState } from 'react'
import { ArrowRight, Check, Clock3, RotateCcw, Timer, X } from 'lucide-react'
import './department-timed-exam.css'

export interface TimedExamQuestion {
  id: string
  topic: string
  prompt: string
  referenceAnswer: string
  explanation: string
  example?: string
}

interface ExamRun {
  questions: TimedExamQuestion[]
  answers: Record<string, string>
  seconds: number
  result: boolean
}

interface DepartmentTimedExamProps {
  department: string
  questions: TimedExamQuestion[]
  loading: boolean
  open: boolean
  onClose: () => void
}

const formatTime = (seconds: number) => `${Math.floor(seconds / 60).toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}`

function selectQuestions(questions: TimedExamQuestion[], count: number): TimedExamQuestion[] {
  const shuffled = [...questions]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled.slice(0, Math.min(count, shuffled.length))
}

export function DepartmentTimedExam({ department, questions, loading, open, onClose }: DepartmentTimedExamProps) {
  const [questionCount, setQuestionCount] = useState(10)
  const [minutes, setMinutes] = useState(20)
  const [run, setRun] = useState<ExamRun | null>(null)
  const [revealed, setRevealed] = useState<Record<string, boolean>>({})
  const availableCounts = useMemo(() => [5, 10, 20, 30].filter((count) => count <= questions.length), [questions.length])

  useEffect(() => {
    if (!open) { setRun(null); setRevealed({}) }
  }, [open])

  useEffect(() => {
    if (!run || run.result) return
    const timer = window.setInterval(() => setRun((current) => {
      if (!current || current.result) return current
      const seconds = Math.max(0, current.seconds - 1)
      return { ...current, seconds, result: seconds === 0 }
    }), 1000)
    return () => window.clearInterval(timer)
  }, [run?.result])

  if (!open) return null

  const start = () => {
    if (!questions.length) return
    setRevealed({})
    setRun({ questions: selectQuestions(questions, questionCount), answers: {}, seconds: minutes * 60, result: false })
  }
  const finish = () => setRun((current) => current ? { ...current, result: true } : current)
  const answered = run ? Object.values(run.answers).filter((answer) => answer.trim().length > 0).length : 0

  return <div className="department-exam-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !run) onClose() }}>
    <section className="department-exam-dialog" role="dialog" aria-modal="true" aria-labelledby="department-exam-title">
      <header className="department-exam-header"><div><span className="section-overline">{department.toUpperCase()} / ORIGINAL PRACTICE</span><h2 id="department-exam-title">Timed practice exam<span>.</span></h2></div><button type="button" aria-label="Close timed practice exam" onClick={onClose}><X size={18} /></button></header>
      {!run && <div className="department-exam-setup">
        <p>Answer original short-form interview questions before the timer ends. Compare your response with the reference answer and explanation after submission.</p>
        {loading ? <div className="department-exam-loading" role="status">Loading the {department} question library…</div> : questions.length === 0 ? <div className="department-exam-loading" role="status">There are no questions available for this exam yet.</div> : <>
          <div className="department-exam-controls"><label>Questions<select value={questionCount} onChange={(event) => setQuestionCount(Number(event.target.value))}>{(availableCounts.length ? availableCounts : [questions.length]).map((count) => <option key={count} value={count}>{count}</option>)}</select></label><label>Time limit<select value={minutes} onChange={(event) => setMinutes(Number(event.target.value))}>{[15, 20, 30, 45, 60].map((value) => <option key={value} value={value}>{value} minutes</option>)}</select></label></div>
          <div className="department-exam-note"><Clock3 size={15} /><span>Questions come from the existing {department} interview library. This is a short-answer self-review exam; answers are not automatically graded.</span></div>
          <button className="department-exam-primary" type="button" onClick={start}>Start timed exam <ArrowRight size={15} /></button>
        </>}
      </div>}
      {run && !run.result && <>
        <div className="department-exam-running-heading"><span>{answered} / {run.questions.length} answered</span><strong className={run.seconds < 60 ? 'is-urgent' : ''} aria-live="polite"><Timer size={16} />{formatTime(run.seconds)}</strong></div>
        <div className="department-exam-question-list">{run.questions.map((question, index) => <article className="department-exam-question" id={`department-exam-${index}`} key={question.id}><div className="department-exam-question-meta"><span>QUESTION {String(index + 1).padStart(2, '0')} / {run.questions.length}</span><span>{question.topic}</span></div><h3>{question.prompt}</h3><label><span className="sr-only">Your answer to question {index + 1}</span><textarea value={run.answers[question.id] ?? ''} onChange={(event) => setRun((current) => current ? { ...current, answers: { ...current.answers, [question.id]: event.target.value } } : current)} placeholder="Write the key points you would explain…" /></label></article>)}</div>
        <footer className="department-exam-footer"><span>{answered} answered · {run.questions.length - answered} to review</span><button type="button" onClick={finish}>Submit exam <ArrowRight size={15} /></button></footer>
      </>}
      {run?.result && <div className="department-exam-results"><div className="department-exam-result-summary"><span className="department-exam-result-icon"><Check size={18} /></span><div><span className="section-overline">EXAM COMPLETE</span><h3>{answered} of {run.questions.length} answered</h3><p>Review each reference answer and explanation to assess your response.</p></div></div><div className="department-exam-review-list">{run.questions.map((question, index) => <article className="department-exam-review" key={question.id}><div><span>QUESTION {String(index + 1).padStart(2, '0')} / {question.topic}</span><h4>{question.prompt}</h4></div><p className="department-exam-your-answer"><b>Your answer</b>{run.answers[question.id]?.trim() || 'No answer entered.'}</p>{revealed[question.id] && <div className="department-exam-reference"><b>Reference answer</b><p>{question.referenceAnswer}</p><b>Explanation</b><p>{question.explanation}</p>{question.example && <><b>In practice</b><p>{question.example}</p></>}</div>}<button type="button" onClick={() => setRevealed((current) => ({ ...current, [question.id]: !current[question.id] }))}>{revealed[question.id] ? 'Hide review' : 'Review answer'} <ArrowRight size={14} /></button></article>)}</div><div className="department-exam-result-actions"><button type="button" onClick={onClose}>Close</button><button className="department-exam-primary" type="button" onClick={start}><RotateCcw size={14} /> Try another exam</button></div></div>}
    </section>
  </div>
}
