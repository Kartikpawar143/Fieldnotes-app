export type LearningDepartment = 'linux' | 'aws' | 'azure'

export interface DepartmentLearningProgress {
  visitedQuestionIds: string[]
  completedQuestionIds: string[]
  completedTopicIds: string[]
  currentTopicId: string | null
  lastQuestionSlug: string | null
}

export interface LearningProgress {
  departments: Partial<Record<LearningDepartment, DepartmentLearningProgress>>
}

const STORAGE_KEY = 'fieldnotes.learning-progress.v1'

const emptyDepartmentProgress = (): DepartmentLearningProgress => ({
  visitedQuestionIds: [],
  completedQuestionIds: [],
  completedTopicIds: [],
  currentTopicId: null,
  lastQuestionSlug: null,
})

function parseDepartmentProgress(value: unknown): DepartmentLearningProgress {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return emptyDepartmentProgress()
  const data = value as Record<string, unknown>
  const stringList = (field: unknown) => Array.isArray(field) ? [...new Set(field.filter((item): item is string => typeof item === 'string'))] : []
  return {
    visitedQuestionIds: stringList(data.visitedQuestionIds),
    completedQuestionIds: stringList(data.completedQuestionIds),
    completedTopicIds: stringList(data.completedTopicIds),
    currentTopicId: typeof data.currentTopicId === 'string' ? data.currentTopicId : null,
    lastQuestionSlug: typeof data.lastQuestionSlug === 'string' ? data.lastQuestionSlug : null,
  }
}

export function readLearningProgress(): LearningProgress {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}')
    if (!raw || typeof raw !== 'object' || Array.isArray(raw) || !('departments' in raw)) return { departments: {} }
    const departments = (raw as { departments: unknown }).departments
    if (!departments || typeof departments !== 'object' || Array.isArray(departments)) return { departments: {} }
    const records = departments as Partial<Record<LearningDepartment, unknown>>
    return { departments: {
      ...(records.linux ? { linux: parseDepartmentProgress(records.linux) } : {}),
      ...(records.aws ? { aws: parseDepartmentProgress(records.aws) } : {}),
      ...(records.azure ? { azure: parseDepartmentProgress(records.azure) } : {}),
    } }
  } catch {
    return { departments: {} }
  }
}

function writeDepartmentProgress(department: LearningDepartment, update: (current: DepartmentLearningProgress) => DepartmentLearningProgress): LearningProgress {
  const progress = readLearningProgress()
  const updated: LearningProgress = {
    departments: {
      ...progress.departments,
      [department]: update({ ...emptyDepartmentProgress(), ...progress.departments[department] }),
    },
  }
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated)) } catch { /* Continue without persistence when storage is unavailable. */ }
  return updated
}

export function recordQuestionVisit(department: LearningDepartment, topicId: string, questionId: string, slug: string): LearningProgress {
  return writeDepartmentProgress(department, (current) => ({
    ...current,
    visitedQuestionIds: current.visitedQuestionIds.includes(questionId) ? current.visitedQuestionIds : [...current.visitedQuestionIds, questionId],
    currentTopicId: topicId,
    lastQuestionSlug: slug,
  }))
}

export function markQuestionCompleted(department: LearningDepartment, questionId: string): LearningProgress {
  return writeDepartmentProgress(department, (current) => ({
    ...current,
    completedQuestionIds: current.completedQuestionIds.includes(questionId) ? current.completedQuestionIds : [...current.completedQuestionIds, questionId],
  }))
}

export function markTopicCompleted(department: LearningDepartment, topicId: string): LearningProgress {
  return writeDepartmentProgress(department, (current) => ({
    ...current,
    completedTopicIds: current.completedTopicIds.includes(topicId) ? current.completedTopicIds : [...current.completedTopicIds, topicId],
  }))
}

export function getContinueLearningPath(department: LearningDepartment): string | null {
  const slug = readLearningProgress().departments[department]?.lastQuestionSlug
  return slug ? `/${department}/questions/${encodeURIComponent(slug)}` : null
}
