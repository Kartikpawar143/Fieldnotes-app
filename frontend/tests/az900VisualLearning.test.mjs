import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import ts from 'typescript'

const jsonUrl = new URL('../../backend/app/content/azure/az900_visual_diagrams.json', import.meta.url)
const courseUrl = new URL('../../backend/app/content/azure/az900_course.json', import.meta.url)
const questionsUrl = new URL('../../backend/app/content/azure/az900_questions.json', import.meta.url)
const diagrams = JSON.parse(await readFile(jsonUrl, 'utf8'))
const course = JSON.parse(await readFile(courseUrl, 'utf8'))
const questions = JSON.parse(await readFile(questionsUrl, 'utf8'))
const helperSource = await readFile(new URL('../src/lib/azureVisualLearning.ts', import.meta.url), 'utf8')
const helperCompiled = ts.transpileModule(helperSource, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ES2022 } }).outputText
const helpers = await import(`data:text/javascript;base64,${Buffer.from(helperCompiled).toString('base64')}`)

test('ten AZ-900 diagrams have meaningful nodes and references to existing lessons and questions', () => {
  assert.equal(diagrams.length, 10)
  assert.equal(diagrams.reduce((total, diagram) => total + diagram.nodes.length, 0), 56)
  const questionIds = new Set(questions.map((question) => question.id))
  const sectionIds = new Set(course.sections.map((section) => section.id))
  for (const diagram of diagrams) {
    assert.ok(diagram.nodes.length >= 5)
    assert.ok(diagram.groups.length >= 2)
    assert.ok(diagram.edges.some(([source]) => diagram.edges.filter(([candidate]) => candidate === source).length > 1))
    assert.ok(diagram.quiz_question_ids.length >= 2)
    assert.ok(diagram.quiz_question_ids.every((id) => questionIds.has(id)))
    for (const node of diagram.nodes) {
      assert.ok(node.description && node.purpose && node.example && node.services.length)
      assert.ok(sectionIds.has(node.section_id))
      assert.ok(node.question_ids.every((id) => questionIds.has(id)))
    }
  }
})

test('the Azure diagram workflows have animated sequences', () => {
  const byId = Object.fromEntries(diagrams.map((diagram) => [diagram.id, diagram]))
  assert.deepEqual(byId['resource-hierarchy'].sequence, ['management-group', 'subscription', 'resource-group', 'resource'])
  for (const id of ['azure-networking', 'identity-access', 'monitoring-observability']) assert.ok(byId[id].sequence.length >= 4)
})

test('diagram node references and quizzes reuse the AZ-900 question bank', () => {
  const diagram = diagrams.find((item) => item.id === 'global-infrastructure')
  const quiz = helpers.getDiagramQuestions(diagram, questions)
  const nodeQuestions = helpers.getNodeQuestions(diagram, diagram.nodes[0].id, questions)
  assert.deepEqual(quiz.map((question) => question.id), diagram.quiz_question_ids)
  assert.deepEqual(nodeQuestions.map((question) => question.id), diagram.nodes[0].question_ids)
  assert.ok(quiz.every((question) => question.options.length > 1 && ['single', 'multiple'].includes(question.question_type)))
  assert.ok(quiz.every((question) => Array.isArray(question.correct_answers)))
})

test('Azure visual learning is part of administration and keeps diagram interaction controls', async () => {
  const [app, page, layout, home, az900] = await Promise.all([
    readFile(new URL('../src/App.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/AzureVisualLearningPage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/azure/AzureAdministrationLayout.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/FieldnotesHomePage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/components/azure/AzureLayout.tsx', import.meta.url), 'utf8'),
  ])
  assert.ok(app.includes("pathname === '/azure/visual-learning'"))
  assert.ok(app.includes("get('diagram')"))
  assert.ok(page.includes("event.key === 'Enter' || event.key === ' '"))
  assert.ok(page.includes('aria-pressed='))
  for (const control of ['timelineRef.current?.play()', 'timelineRef.current?.pause()', 'timelineRef.current?.restart()', 'timelineRef.current?.reset()']) assert.ok(page.includes(control))
  assert.ok(page.includes("prefers-reduced-motion: reduce"))
  assert.ok(layout.includes('aria-expanded={menuOpen}'))
  assert.ok(layout.includes('AZURE DIAGRAMS'))
  assert.ok(layout.includes('/azure/visual-learning?diagram='))
  assert.ok(home.includes('/azure/visual-learning'))
  assert.ok(!az900.includes('Visual learning'))
})

test('homepage presents all six learning paths in the gallery and keeps visual learning routes', async () => {
  const [home, galleryData, visual] = await Promise.all([
    readFile(new URL('../src/pages/FieldnotesHomePage.tsx', import.meta.url), 'utf8'),
    readFile(new URL('../src/data/learningPaths.ts', import.meta.url), 'utf8'),
    readFile(new URL('../src/pages/HomeVisualShowcase.tsx', import.meta.url), 'utf8'),
  ])
  assert.ok(home.includes('title="Explore Your Learning Paths"'))
  assert.ok(home.includes("Discover the technologies, infrastructure, and practical skills you'll need for your next technical interview."))
  for (const item of [
    "image: '/images/learning-paths/linux.webp', text: 'Linux Administration'",
    "image: '/images/learning-paths/aws.webp', text: 'AWS Cloud'",
    "image: '/images/learning-paths/azure.webp', text: 'Microsoft Azure'",
    "image: '/images/learning-paths/az900.webp', text: 'Azure AZ-900'",
    "image: '/images/learning-paths/devops.webp', text: 'DevOps Engineering'",
    "image: '/images/learning-paths/kubernetes.webp', text: 'Containers & Kubernetes'",
  ]) assert.ok(galleryData.includes(item))
  for (const route of ["destination: '/linux/visual-learning'", "destination: '/aws/visual-learning'", "destination: '/azure/visual-learning'"]) assert.ok(visual.includes(route))
})
