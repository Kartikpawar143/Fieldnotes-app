import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Bookmark, Check, ChevronDown, Clock3, LoaderCircle, LockKeyhole, RotateCcw, ShieldCheck, Target, Timer, X } from 'lucide-react'
import { getAz900Course, getAz900Questions, submitAz900Test } from '../lib/api'
import { AzureLayout } from '../components/azure/AzureLayout'
import { formatRemainingTime, nextExamSecond, pickAz900Questions, type Az900Attempt, type Az900Progress } from '../lib/azureProgress'
import { readAz900Progress, writeAz900Progress } from '../lib/az900ProgressStore'
import { useRequireAuth } from '../components/auth/AuthGate'
import { USER_DATA_CHANGE_EVENT } from '../lib/userData'
import type { Az900Course, Az900PracticeQuestion, Az900Section, MCQSubmissionResponse } from '../types/azure'
import type { Navigate } from '../lib/navigation'

type Props = { navigate: Navigate; sectionId?: string; lessonId?: string }
type ExamState = { questions: Az900PracticeQuestion[]; answers: Record<string, string[]>; seconds: number; running: boolean; submitting?: boolean; confirm: boolean; result: boolean; grade?: MCQSubmissionResponse; submissionError?: string; attemptSaved?: boolean }

const flatLessons = (course: Az900Course) => course.sections.flatMap((section) => section.lessons.map((lesson) => ({ section, lesson })))
const toggleAnswer = (answers: Record<string, string[]>, question: Az900PracticeQuestion, optionId: string): Record<string, string[]> => {
  const selected = answers[question.id] ?? []
  const next = question.question_type === 'single' ? [optionId] : selected.includes(optionId) ? selected.filter((id) => id !== optionId) : [...selected, optionId]
  return { ...answers, [question.id]: next }
}

export function Az900Page({ navigate, sectionId, lessonId }: Props) {
  const [course, setCourse] = useState<Az900Course | null>(null)
  const [questions, setQuestions] = useState<Az900PracticeQuestion[]>([])
  const [error, setError] = useState('')
  const [progress, setProgress] = useState<Az900Progress>(() => readAz900Progress())
  const { requireAuth } = useRequireAuth()
  const [quizOpen, setQuizOpen] = useState(false)
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string[]>>({})
  const [quizSubmitted, setQuizSubmitted] = useState(false)
  const [quizGrade, setQuizGrade] = useState<MCQSubmissionResponse | null>(null)
  const [quizError, setQuizError] = useState('')
  const [quizSubmitting, setQuizSubmitting] = useState(false)
  const [examCount, setExamCount] = useState(20)
  const [examMinutes, setExamMinutes] = useState(30)
  const [exam, setExam] = useState<ExamState | null>(null)
  const [examSetupOpen, setExamSetupOpen] = useState(false)
  const examViewRef = useRef<HTMLElement | null>(null)
  const lessonHeadingRef = useRef<HTMLDivElement | null>(null)
  const scrollLessonIntoViewRef = useRef(false)

  useEffect(() => {
    const controller = new AbortController()
    Promise.all([getAz900Course(controller.signal), getAz900Questions(undefined, controller.signal)])
      .then(([courseData, questionData]) => { setCourse(courseData); setQuestions(questionData) })
      .catch((reason: unknown) => { if (!controller.signal.aborted) setError(reason instanceof Error ? reason.message : 'Unable to load AZ-900 course content.') })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    const refresh = () => setProgress(readAz900Progress())
    window.addEventListener(USER_DATA_CHANGE_EVENT, refresh)
    refresh()
    return () => window.removeEventListener(USER_DATA_CHANGE_EVENT, refresh)
  }, [])

  const progressRef = useRef(progress)
  progressRef.current = progress
  const updateProgress = (updater: (value: Az900Progress) => Az900Progress): boolean => {
    const next = updater(progressRef.current)
    if (!writeAz900Progress(next)) return false
    progressRef.current = next
    setProgress(next)
    return true
  }

  useEffect(() => {
    if (!exam?.running) return
    const scrollToExam = () => examViewRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
    const frame = window.requestAnimationFrame(scrollToExam)
    return () => window.cancelAnimationFrame(frame)
  }, [exam?.running])

  const lessons = useMemo(() => course ? flatLessons(course) : [], [course])
  const firstIncompleteSectionIndex = course ? course.sections.findIndex((section) => !section.lessons.every((lesson) => progress.completedLessonIds.includes(lesson.id))) : -1
  const unlockedSectionIds = useMemo(() => {
    if (!course) return new Set<string>()
    return new Set(course.sections.slice(0, firstIncompleteSectionIndex < 0 ? course.sections.length : firstIncompleteSectionIndex + 1).map((section) => section.id))
  }, [course, firstIncompleteSectionIndex])
  const currentIndex = sectionId && lessonId ? lessons.findIndex(({ section, lesson }) => section.id === sectionId && lesson.id === lessonId) : -1
  const current = currentIndex >= 0 ? lessons[currentIndex] : null

  useEffect(() => {
    if (!current || !scrollLessonIntoViewRef.current) return
    scrollLessonIntoViewRef.current = false
    const frame = window.requestAnimationFrame(() => {
      lessonHeadingRef.current?.scrollIntoView({
        behavior: 'auto',
        block: 'start',
      })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [current?.section.id, current?.lesson.id])
  const sectionQuestions = current ? questions.filter((question) => question.section_id === current.section.id) : []
  const examQuestions = exam?.questions ?? []
  const examScore = exam?.grade ?? null

  useEffect(() => {
    if (!exam?.running) return
    const timerId = window.setInterval(() => setExam((value) => {
      if (!value?.running) return value
      const seconds = nextExamSecond(value.seconds)
      if (seconds === 0) return { ...value, seconds, running: false, confirm: false }
      return { ...value, seconds }
    }), 1000)
    return () => window.clearInterval(timerId)
  }, [exam?.running])

  useEffect(() => {
    if (exam && !exam.running && exam.seconds === 0 && !exam.grade && !exam.submissionError) void submitExam(exam)
  }, [exam?.seconds, exam?.running])

  useEffect(() => {
    if (!exam?.result || exam.attemptSaved || !examScore) return
    const attempt: Az900Attempt = { id: `mock-${Date.now()}`, kind: 'mock', date: new Date().toISOString(), correct: examScore.correct, total: examScore.total, percentage: examScore.percentage, sectionIds: [...new Set(exam.questions.map((question) => question.section_id))] }
    updateProgress((value) => value.attempts.some((item) => item.id === attempt.id) ? value : { ...value, attempts: [...value.attempts, attempt].slice(-50) })
    setExam((value) => value?.result ? { ...value, attemptSaved: true } : value)
  }, [exam?.result, exam?.attemptSaved, examScore?.percentage])

  const openLesson = (section: Az900Section, lessonIdToOpen: string) => {
    setQuizOpen(false); setQuizAnswers({}); setQuizSubmitted(false); setQuizGrade(null); setQuizError(''); setExam(null)
    scrollLessonIntoViewRef.current = true
    const targetPath = `/azure/az-900/${encodeURIComponent(section.id)}/${encodeURIComponent(lessonIdToOpen)}`
    if (window.location.pathname === targetPath) {
      scrollLessonIntoViewRef.current = false
      lessonHeadingRef.current?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        block: 'start',
      })
    } else {
      navigate(targetPath)
    }
    updateProgress((value) => ({ ...value, resume: { sectionId: section.id, lessonId: lessonIdToOpen } }))
  }

  const openOverview = () => { setExam(null); setQuizOpen(false); navigate('/azure/az-900') }
  const openExamSetup = () => { setExam(null); setExamCount(20); setExamMinutes(30); setExamSetupOpen(true) }

  const toggleId = (field: 'completedLessonIds' | 'bookmarkedLessonIds', id: string) => {
    if (!requireAuth({ action: field === 'bookmarkedLessonIds' ? 'Bookmarking AZ-900 lessons' : 'Saving AZ-900 lesson progress' })) return
    updateProgress((value) => ({ ...value, [field]: value[field].includes(id) ? value[field].filter((item) => item !== id) : [...value[field], id] }))
  }

  const submitQuiz = async () => {
    if (!current || !sectionQuestions.length || quizSubmitting) return
    setQuizSubmitting(true)
    try {
      setQuizError('')
      const grade = await submitAz900Test(sectionQuestions.map((question) => question.id), quizAnswers)
      setQuizGrade(grade)
      setQuizSubmitted(true)
      const attempt: Az900Attempt = { id: `quiz-${Date.now()}`, kind: 'quiz', date: new Date().toISOString(), correct: grade.correct, total: grade.total, percentage: grade.percentage, sectionIds: [current.section.id] }
      updateProgress((value) => ({ ...value, attempts: [...value.attempts, attempt].slice(-50) }))
    } catch (reason) {
      setQuizError(reason instanceof Error ? reason.message : 'Unable to submit this knowledge check.')
    } finally {
      setQuizSubmitting(false)
    }
  }

  const startExam = () => {
    setExam({ questions: pickAz900Questions(questions, examCount), answers: {}, seconds: examMinutes * 60, running: true, confirm: false, result: false })
  }

  const submitExam = async (attempt: ExamState | null = exam) => {
    if (!attempt || attempt.grade) return
    setExam((value) => value ? { ...value, running: false, submitting: true, confirm: false, submissionError: undefined } : value)
    try {
      const grade = await submitAz900Test(attempt.questions.map((question) => question.id), attempt.answers)
      setExam((value) => value ? { ...value, grade, result: true, running: false, submitting: false, confirm: false, submissionError: undefined } : value)
    } catch (reason) {
      setExam((value) => value ? { ...value, running: false, submitting: false, confirm: false, submissionError: reason instanceof Error ? reason.message : 'Unable to submit this exam.' } : value)
    }
  }

  if (error) return <div className="learn-app"><main className="learn-main"><div className="learn-content"><div className="browser-state browser-error" role="alert"><b>Course content is unavailable</b><span>{error}</span><button className="button-primary" onClick={() => window.location.reload()}>Try again</button><a href="/">Return to Fieldnotes</a></div></div></main></div>
  if (!course) return <div className="learn-app"><main className="learn-main"><div className="learn-content"><div className="browser-state" role="status"><LoaderCircle size={17} className="spin" /> Loading AZ-900 learning content…</div></div></main></div>

  const totalLessons = lessons.length
  const completedCount = progress.completedLessonIds.filter((id) => lessons.some(({ lesson }) => lesson.id === id)).length
  const percentageDone = totalLessons ? Math.round(completedCount / totalLessons * 100) : 0
  const resumeTarget = progress.resume ? lessons.find(({ section, lesson }) => section.id === progress.resume?.sectionId && lesson.id === progress.resume?.lessonId) : undefined
  const nextLesson = currentIndex >= 0 ? lessons[currentIndex + 1] : undefined
  const currentLessonComplete = current ? progress.completedLessonIds.includes(current.lesson.id) : false
  const currentTopicComplete = current ? current.section.lessons.every((lesson) => progress.completedLessonIds.includes(lesson.id)) : false
  const canOpenNextLesson = Boolean(nextLesson && currentLessonComplete && (nextLesson.section.id === current?.section.id || currentTopicComplete))

  return <AzureLayout sections={course.sections} activeSectionId={current?.section.id} navigate={navigate} openSection={(section) => openLesson(section, section.lessons[0].id)} openOverview={openOverview} openExam={openExamSetup}>
      <div className="learn-content az900-content">
        <div className="learn-breadcrumb"><button onClick={openOverview}>AZ-900</button><span>/</span><span>{current ? current.section.title.toUpperCase() : exam?.result ? 'PRACTICE RESULTS' : exam?.running ? 'TIMED PRACTICE EXAM' : 'COURSE OVERVIEW'}</span></div>

        {exam && <section ref={examViewRef} className="az900-exam-view">
          {!exam.result ? <>
          <div className="dashboard-heading"><div><div className="eyebrow"><Timer size={14} /> ORIGINAL PRACTICE MATERIAL</div><h1>Timed practice exam<span>.</span></h1><p>Questions are original Fieldnotes study material, not actual Microsoft exam questions.</p></div>{exam.running && <div className={`az900-timer ${exam.seconds < 60 ? 'urgent' : ''}`} aria-live="polite"><Clock3 size={16} /><span>{formatRemainingTime(exam.seconds)}</span></div>}</div>
            {!exam.running && exam.submissionError && <div className="az900-notice" role="alert">{exam.submissionError} <button type="button" onClick={() => void submitExam(exam)}>Retry submission</button></div>}
            {!exam.running && exam.submitting && <div className="az900-notice" role="status">Submitting answers for review…</div>}
            <div className="az900-exam-layout">
              <div className="az900-exam-questions">{examQuestions.map((question, index) => <article className="az900-exam-question" id={`exam-${index}`} key={question.id}>
                <div className="az900-question-heading"><span>QUESTION {index + 1} / {examQuestions.length}</span><small>{question.topic}</small></div>
                <h2>{question.question}</h2>
                {question.question_type === 'multiple' && <p className="az900-question-instruction">Select all correct answers</p>}
                <div className="az900-options">{question.options.map((option) => { const selected = exam.answers[question.id] ?? []; return <label key={option.id}><input type={question.question_type === 'multiple' ? 'checkbox' : 'radio'} name={question.id} checked={selected.includes(option.id)} disabled={!exam.running} onChange={() => setExam((value) => value ? { ...value, answers: toggleAnswer(value.answers, question, option.id) } : value)} /><span>{option.id}</span>{option.text}</label> })}</div>
              </article>)}</div>
              <aside className="az900-question-map"><b>QUESTION NAVIGATION</b><div>{examQuestions.map((question, index) => { const answered = (exam.answers[question.id] ?? []).length > 0; return <button key={question.id} aria-label={`Go to question ${index + 1}${answered ? ', answered' : ', unanswered'}`} className={answered ? 'answered' : ''} onClick={() => document.getElementById(`exam-${index}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>{index + 1}</button> })}</div><small>{Object.values(exam.answers).filter((answers) => answers.length > 0).length} answered · {exam.questions.length - Object.values(exam.answers).filter((answers) => answers.length > 0).length} unanswered</small>{exam.running && <button className="button-primary az900-submit" onClick={() => setExam((value) => value ? { ...value, confirm: true } : value)}>Submit exam</button>}</aside>
            </div>
            {exam.confirm && <div className="az900-modal-backdrop" role="presentation"><section className="az900-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="az900-confirm-title"><button aria-label="Close confirmation" onClick={() => setExam((value) => value ? { ...value, confirm: false } : value)}><X size={17} /></button><h2 id="az900-confirm-title">Submit this practice exam?</h2><p>{exam.questions.length - Object.values(exam.answers).filter((answers) => answers.length > 0).length} question(s) are unanswered. You can still return to them after submission in the review.</p><div className="dashboard-actions"><button onClick={() => setExam((value) => value ? { ...value, confirm: false } : value)}>Keep working</button><button onClick={() => void submitExam(exam)}>Submit and review</button></div></section></div>}
            </> : <ExamResults score={examScore!} course={course} onRestart={() => { setExam(null) }} />}
        </section>}

        {!exam && current && <section className="az900-lesson-view">
          <Az900TopicPicker sections={course.sections} unlockedSectionIds={unlockedSectionIds} completedLessonIds={progress.completedLessonIds} activeSectionId={current.section.id} activeLessonId={current.lesson.id} onOpenLesson={openLesson} />
          <div ref={lessonHeadingRef} className="dashboard-heading az900-lesson-heading"><div><div className="eyebrow">SECTION {String(current.section.number).padStart(2, '0')} / {current.section.domain.toUpperCase()}</div><h1>{current.lesson.title}<span>.</span></h1><p>{current.section.objective_note}</p></div><div className="question-total"><strong>{String(current.section.number).padStart(2, '0')}</strong><span>OF 20<br />SECTIONS</span></div></div>
          <div className="az900-lesson-toolbar"><span><Clock3 size={14} /> About {Math.ceil(current.section.estimated_minutes / current.section.lessons.length)} min</span><button onClick={() => setQuizOpen((value) => !value)}><Target size={14} /> {quizOpen ? 'Close knowledge check' : 'Knowledge check'}</button><button className={progress.bookmarkedLessonIds.includes(current.lesson.id) ? 'saved' : ''} onClick={() => toggleId('bookmarkedLessonIds', current.lesson.id)}><Bookmark size={14} fill={progress.bookmarkedLessonIds.includes(current.lesson.id) ? 'currentColor' : 'none'} /> {progress.bookmarkedLessonIds.includes(current.lesson.id) ? 'Bookmarked' : 'Bookmark'}</button></div>
          <article className="az900-lesson-card"><div className="az900-overline">LESSON NOTES</div><p>{current.lesson.notes}</p><div className="az900-example"><b>IN PRACTICE</b><p>{current.lesson.example}</p></div><a className="az900-learn-more" href={current.lesson.learn_more} target="_blank" rel="noreferrer">Explore the related Microsoft Learn material <ArrowRight size={14} /></a></article>
          <section className="az900-objectives"><div><span className="az900-overline">LEARNING OBJECTIVES</span><ul>{current.section.objectives.map((item) => <li key={item}>{item}</li>)}</ul></div><div><span className="az900-overline">KEY TERMINOLOGY</span><div className="az900-tags">{current.section.terminology.map((term) => <span key={term}>{term}</span>)}</div></div><div><span className="az900-overline">REVISION NOTE</span><p>{current.section.revision_notes[0]}</p></div></section>
          {quizOpen && <section className="az900-quiz"><div className="az900-quiz-title"><div><span className="section-overline">SECTION {String(current.section.number).padStart(2, '0')} KNOWLEDGE CHECK</span><h2>Check your understanding</h2></div><span>{sectionQuestions.length} ORIGINAL QUESTIONS</span></div>{sectionQuestions.map((question, index) => { const grade = quizGrade?.results.find((item) => item.id === question.id); const selected = quizAnswers[question.id] ?? []; return <article className="az900-quiz-question" key={question.id}><b>{index + 1}. {question.question}</b>{question.question_type === 'multiple' && <p className="az900-question-instruction">Select all correct answers</p>}<div className="az900-options">{question.options.map((option) => <label key={option.id} className={grade ? grade.correct_answers.includes(option.id) ? 'correct' : selected.includes(option.id) ? 'incorrect' : '' : ''}><input type={question.question_type === 'multiple' ? 'checkbox' : 'radio'} name={`quiz-${question.id}`} checked={selected.includes(option.id)} disabled={quizSubmitted} onChange={() => setQuizAnswers((value) => toggleAnswer(value, question, option.id))} /><span>{option.id}</span>{option.text}</label>)}</div>{grade && <p className="az900-explanation">{grade.is_correct ? 'Correct. ' : selected.length ? 'Review this concept. ' : 'Not answered. '}{grade.explanation}</p>}</article>})}{!quizSubmitted ? <button className="button-primary" onClick={() => void submitQuiz()} disabled={quizSubmitting}>{quizSubmitting ? 'Submitting…' : 'Submit knowledge check'}</button> : <div className="az900-quiz-result" role="status"><Check size={16} /> Score: {quizGrade?.earned_marks ?? 0} / {quizGrade?.available_marks ?? 0} marks · {quizGrade?.correct ?? 0} / {sectionQuestions.length} correct <button onClick={() => { setQuizAnswers({}); setQuizSubmitted(false); setQuizGrade(null); setQuizError('') }}><RotateCcw size={13} /> Try again</button></div>}</section>}
          <div className="az900-lesson-nav"><button disabled={currentIndex <= 0} onClick={() => currentIndex > 0 && openLesson(lessons[currentIndex - 1].section, lessons[currentIndex - 1].lesson.id)}><ArrowLeft size={15} /><span><small>PREVIOUS LESSON</small>{lessons[currentIndex - 1]?.lesson.title ?? 'Course start'}</span></button><button className="az900-complete-button" onClick={() => toggleId('completedLessonIds', current.lesson.id)}>{currentLessonComplete ? <><Check size={15} /> Completed</> : <>Mark lesson complete <Check size={15} /></>}</button><button disabled={!canOpenNextLesson} title={!currentLessonComplete ? 'Complete this lesson to continue.' : nextLesson && nextLesson.section.id !== current.section.id && !currentTopicComplete ? 'Complete all lessons in this topic to unlock the next topic.' : undefined} onClick={() => canOpenNextLesson && nextLesson && openLesson(nextLesson.section, nextLesson.lesson.id)}><span><small>{nextLesson && nextLesson.section.id !== current.section.id ? 'NEXT TOPIC' : 'NEXT LESSON'}</small>{nextLesson?.lesson.title ?? 'Course complete'}</span><ArrowRight size={15} /></button></div>
        </section>}

        {!exam && !current && <section className="az900-overview">
          <div className="dashboard-heading"><div><div className="eyebrow"><ShieldCheck size={14} /> AZURE FUNDAMENTALS / INDEPENDENT STUDY</div><h1>Build your AZ-900<br /><span>foundation.</span></h1><p>{course.description}</p></div><div className="question-total"><strong>{percentageDone}%</strong><span>COURSE<br />COMPLETE</span></div></div>
          <div className="az900-domain-grid">{course.exam_domains.map((domain) => <article key={domain.name}><span>MEASURED DOMAIN</span><b>{domain.name}</b><small>{domain.weight} of exam content</small></article>)}</div>
          <div className="az900-overview-actions"><div className="az900-progress-summary"><span>COURSE PROGRESS</span><b>{percentageDone}% <small>· {completedCount}/{totalLessons} lessons</small></b><div className="az900-progress-track"><i style={{ width: `${percentageDone}%` }} /></div></div>{resumeTarget && <button className="button-primary" onClick={() => openLesson(resumeTarget.section, resumeTarget.lesson.id)}>Resume learning <ArrowRight size={15} /></button>}<button className="button-primary secondary" onClick={openExamSetup}>Start a timed practice exam <Timer size={15} /></button></div>
          <div className="az900-overview-sections"><div className="list-section-heading"><div><span className="section-overline">THE LEARNING PATH</span><h2>{course.sections.length} sections, one clear path<span>.</span></h2></div><span className="section-count">{totalLessons} LESSONS · ABOUT {Math.round(course.sections.reduce((sum, section) => sum + section.estimated_minutes, 0) / 60)} HOURS</span></div><Az900TopicPicker sections={course.sections} unlockedSectionIds={unlockedSectionIds} completedLessonIds={progress.completedLessonIds} onOpenLesson={openLesson} /></div>
          {progress.bookmarkedLessonIds.length > 0 && <section className="az900-bookmarks" id="az900-bookmarks"><span className="section-overline">SAVED FOR REVIEW</span><div>{lessons.filter(({ lesson }) => progress.bookmarkedLessonIds.includes(lesson.id)).map(({ section, lesson }) => <button key={lesson.id} onClick={() => openLesson(section, lesson.id)}><Bookmark size={13} fill="currentColor" /> {lesson.title}<small>{section.title}</small></button>)}</div></section>}
          {progress.attempts.length > 0 && <section className="az900-history" id="az900-history"><span className="section-overline">RECENT QUIZ HISTORY</span><div>{[...progress.attempts].reverse().slice(0, 8).map((attempt) => <article key={attempt.id}><span>{attempt.kind === 'mock' ? 'MOCK EXAM' : course.sections.find((section) => section.id === attempt.sectionIds[0])?.title}</span><b>{attempt.correct}/{attempt.total} · {attempt.percentage}%</b><small>{new Date(attempt.date).toLocaleDateString()}</small></article>)}</div></section>}
        </section>}
    {examSetupOpen && <div className="az900-modal-backdrop" role="presentation"><section className="az900-confirm-modal" role="dialog" aria-modal="true" aria-labelledby="az900-start-title"><button aria-label="Close exam setup" onClick={() => setExamSetupOpen(false)}><X size={17} /></button><h2 id="az900-start-title">Configure your practice exam</h2><p>All questions are original practice material and are not actual Microsoft exam questions.</p><div className="az900-setup-controls"><label>Questions<select value={examCount} onChange={(event) => setExamCount(Number(event.target.value))}>{[10,20,50,100].map((number) => <option key={number} value={number}>{number}</option>)}</select></label><label>Time<select value={examMinutes} onChange={(event) => setExamMinutes(Number(event.target.value))}>{[15,30,45,60].map((number) => <option key={number} value={number}>{number} min</option>)}</select></label></div><div className="dashboard-actions"><button onClick={() => setExamSetupOpen(false)}>Cancel</button><button onClick={() => { setExamSetupOpen(false); startExam() }}>Start exam</button></div></section></div>}
      {quizError && <div className="az900-notice" role="alert">{quizError}</div>}
      <footer className="learn-footer"><span>FIELDNOTES / AZ-900</span><span>Independent study · Original practice material</span><a href={course.official_study_guide} target="_blank" rel="noreferrer">Microsoft Learn study guide</a></footer>
      </div>
  </AzureLayout>
}

function ExamResults({ score, course, onRestart }: { score: MCQSubmissionResponse; course: Az900Course; onRestart: () => void }) {
  const recommendations = [...new Set(score.results.filter((result) => !result.is_correct).map((result) => result.section_id))]
  return <div className="az900-results"><div className="eyebrow"><Check size={14} /> PRACTICE ATTEMPT COMPLETE</div><h1>Review your results<span>.</span></h1><div className="az900-result-score"><b>{score.percentage}%</b><div><strong>{score.correct} correct · {score.incorrect} incorrect · {score.skipped} skipped</strong><span>{score.earned_marks} / {score.available_marks} marks · {score.total} original practice questions</span></div></div><div className="az900-result-actions"><button className="button-primary" onClick={onRestart}><ArrowLeft size={14} /> Course overview</button><div><b>Recommended revision</b>{recommendations.length ? recommendations.map((id) => { const section = course.sections.find((item) => item.id === id)!; return <span key={id}>{String(section.number).padStart(2,'0')} · {section.title}</span> }) : <span>No missed topics. Continue reviewing across domains.</span>}</div></div><div className="az900-result-list">{score.results.map((result, index) => { const selected = result.options.filter((option) => result.selected_answers.includes(option.id)).map((option) => option.text); const correctAnswers = result.options.filter((option) => result.correct_answers.includes(option.id)).map((option) => option.text); return <article key={result.id} className={result.is_correct ? 'is-correct' : 'is-wrong'}><div><span>QUESTION {index + 1} · {result.is_correct ? 'CORRECT' : result.selected_answers.length === 0 ? 'SKIPPED' : 'INCORRECT'}</span><small>{result.topic}</small></div><h2>{result.question}</h2><p><b>Your answer:</b> {selected.length ? selected.join(', ') : 'Skipped'}</p><p><b>Correct answer{correctAnswers.length > 1 ? 's' : ''}:</b> {correctAnswers.join(', ')}</p><p className="az900-explanation">{result.explanation}</p></article> })}</div></div>
}

function Az900TopicPicker({ sections, unlockedSectionIds, completedLessonIds, activeSectionId, activeLessonId, onOpenLesson }: {
  sections: Az900Section[]
  unlockedSectionIds: Set<string>
  completedLessonIds: string[]
  activeSectionId?: string
  activeLessonId?: string
  onOpenLesson: (section: Az900Section, lessonId: string) => void
}) {
  const [expandedSectionId, setExpandedSectionId] = useState(activeSectionId)
  useEffect(() => {
    if (activeSectionId && unlockedSectionIds.has(activeSectionId)) setExpandedSectionId(activeSectionId)
  }, [activeSectionId, unlockedSectionIds])

  return <nav className="az900-topic-picker" aria-label="AZ-900 course topics">
    <div className="az900-topic-picker-heading"><span className="section-overline">COURSE TOPICS</span><span>{sections.length} AVAILABLE</span></div>
    {sections.map((section) => {
      const sectionCompleted = section.lessons.filter((lesson) => completedLessonIds.includes(lesson.id)).length
      const locked = !unlockedSectionIds.has(section.id)
      const expanded = section.id === expandedSectionId
      return <div className={`az900-topic-option${locked ? ' is-locked' : ''}${expanded ? ' is-open' : ''}`} key={section.id}>
        <button type="button" className="az900-topic-option-trigger" aria-expanded={expanded} onClick={() => setExpandedSectionId((current) => current === section.id ? undefined : section.id)}><span className="az900-topic-option-number">{String(section.number).padStart(2, '0')}</span><span className="az900-topic-option-title"><strong>{section.title}</strong><small>{locked ? 'Lessons unlock after you complete the previous topic' : `${section.lessons.length} lessons · ${section.domain}`}</small></span><span className="az900-topic-option-progress">{sectionCompleted}/{section.lessons.length}</span>{locked ? <LockKeyhole size={14} /> : <ChevronDown size={15} />}</button>
        {expanded && <div className="az900-topic-option-lessons">{section.lessons.map((lesson, index) => {
          const completed = completedLessonIds.includes(lesson.id)
          const active = activeLessonId === lesson.id
          return <button type="button" key={lesson.id} disabled={locked} title={locked ? 'Complete the previous topic to unlock this lesson.' : undefined} className={`${completed ? 'is-complete' : ''}${active ? ' is-active' : ''}`} aria-current={active ? 'page' : undefined} onClick={() => onOpenLesson(section, lesson.id)}><span>{locked ? <LockKeyhole size={12} /> : completed ? <Check size={13} /> : String(index + 1).padStart(2, '0')}</span><span>{lesson.title}</span>{locked ? <LockKeyhole size={12} /> : <ArrowRight size={13} />}</button>
        })}</div>}
      </div>
    })}
    <p className="az900-topic-picker-note">Complete every lesson in a topic to unlock the next topic.</p>
  </nav>
}
