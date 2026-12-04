import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import ts from 'typescript'

const source = await readFile(new URL('../src/lib/azureProgress.ts', import.meta.url), 'utf8')
const compiled = ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText
const progress = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
const course = JSON.parse(await readFile(new URL('../../backend/app/content/azure/az900_course.json', import.meta.url), 'utf8'))
const questions = JSON.parse(await readFile(new URL('../../backend/app/content/azure/az900_questions.json', import.meta.url), 'utf8'))

test('course data provides navigable sections and lessons with the required learning notes', () => {
  assert.equal(course.sections.length, 20)
  assert.equal(course.sections.reduce((count, section) => count + section.lessons.length, 0), 40)
  assert.ok(course.sections.every((section) => section.objectives.length && section.terminology.length && section.revision_notes.length))
  assert.equal(course.sections[0].lessons[0].id, 'az900-introduction-lesson-1')
})

test('AZ-900 questions use the validated single/multiple-answer schema', () => {
  assert.equal(questions.length, 101)
  assert.ok(questions.every((item) => item.options.length >= 2 && item.correct_answers.length > 0 && item.explanation && item.tags.length && item.department && item.topic && item.marks > 0))
  assert.ok(questions.some((item) => item.question_type === 'single'))
  assert.ok(questions.some((item) => item.question_type === 'multiple' && item.correct_answers.length > 1))
})

test('progress parsing safely resets malformed and outdated browser data', () => {
  assert.deepEqual(progress.parseAz900Progress('{broken'), progress.emptyAz900Progress())
  assert.deepEqual(progress.parseAz900Progress('{"version":0}'), progress.emptyAz900Progress())
})

test('progress parsing keeps valid completion, bookmark, resume, and quiz history fields', () => {
  const saved = { version: 1, completedLessonIds: ['lesson-a', 7], bookmarkedLessonIds: ['lesson-b'], resume: { sectionId: 'sec', lessonId: 'lesson-a' }, attempts: [{ id: 'a1', kind: 'quiz', date: '2026-10-29', correct: 4, total: 5, percentage: 80, sectionIds: ['sec'] }, { id: 'bad' }] }
  const parsed = progress.parseAz900Progress(JSON.stringify(saved))
  assert.deepEqual(parsed.completedLessonIds, ['lesson-a'])
  assert.deepEqual(parsed.bookmarkedLessonIds, ['lesson-b'])
  assert.deepEqual(parsed.resume, saved.resume)
  assert.equal(parsed.attempts.length, 1)
})

test('browser progress storage round-trips bookmarks and tolerates unavailable storage', () => {
  const values = new Map()
  globalThis.window = { localStorage: { getItem: (key) => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) } }
  const saved = { ...progress.emptyAz900Progress(), bookmarkedLessonIds: ['lesson-x'], completedLessonIds: ['lesson-y'] }
  progress.writeAz900Progress(saved)
  assert.deepEqual(progress.readAz900Progress().bookmarkedLessonIds, ['lesson-x'])
  globalThis.window.localStorage.setItem = () => { throw new Error('storage disabled') }
  assert.doesNotThrow(() => progress.writeAz900Progress(saved))
  globalThis.window.localStorage.getItem = () => { throw new Error('storage disabled') }
  assert.deepEqual(progress.readAz900Progress(), progress.emptyAz900Progress())
})

test('question picker honors bounds and timer formatting handles expiry', () => {
  assert.equal(progress.pickAz900Questions(questions, 12, () => 0.5).length, 12)
  assert.equal(progress.pickAz900Questions(questions, 500).length, 101)
  assert.equal(progress.formatRemainingTime(3661), '61:01')
  assert.equal(progress.formatRemainingTime(-2), '00:00')
  assert.equal(progress.nextExamSecond(2), 1)
  assert.equal(progress.nextExamSecond(1), 0)
  assert.equal(progress.nextExamSecond(0), 0)
})

test('lesson navigation, knowledge check, submission confirmation, and review are exposed on the course route', async () => {
  const [app, page, azureLayout, linuxLayout, styles, azureTopNavigation] = await Promise.all([
    readFile(new URL('../src/App.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/Az900Page.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/azure/AzureLayout.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/linux/LinuxLayout.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/styles.css', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/azure/AzureTopNavigation.tsx', import.meta.url), 'utf8'),
  ])
  assert.match(app, /az900Match = pathname\.match/)
  assert.match(app, /pathname === '\/azure\/az-900'/)
  assert.match(page, /Previous|PREVIOUS/)
  assert.match(page, /Knowledge check/)
  assert.match(page, /Submit exam/)
  assert.match(page, /role="dialog"/)
  assert.match(page, /Recommended revision/)
  assert.match(page, /Az900TopicPicker/)
  assert.match(page, /canOpenNextLesson/)
  assert.doesNotMatch(page, /RELATED SECTIONS/)
  assert.match(azureLayout, /az900-course-frame/)
  assert.doesNotMatch(azureLayout, /learn-menu-toggle|az900-course-sidebar/)
  assert.match(azureTopNavigation, /path: '\/azure\/visual-learning'/)
  assert.ok(styles.includes('.az900-topic-picker'))
  assert.ok(styles.includes('height:calc(100dvh - 64px)'))
  assert.ok(styles.includes('overflow-y:auto;overflow-x:hidden;overscroll-behavior:contain'))
  for (const sharedClass of ['learn-app', 'learn-header', 'learn-frame']) {
    assert.ok(azureLayout.includes(sharedClass) && linuxLayout.includes(sharedClass), `${sharedClass} should be shared with the Linux learning layout`)
  }
})
