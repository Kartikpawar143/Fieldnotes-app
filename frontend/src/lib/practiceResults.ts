import type { TestResultResponse } from '../types/departmentTests'
import { readUserData, writeUserData } from './userData'

export interface PracticeResultSummary {
  id: string
  department: string
  departmentName: string
  percentage: number
  correct: number
  total: number
  submittedAt: string
}

const CATEGORY = 'practice-results' as const
const MAX_RESULTS = 50

function isSummary(value: unknown): value is PracticeResultSummary {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return typeof item.id === 'string' && typeof item.department === 'string' && typeof item.departmentName === 'string'
    && typeof item.percentage === 'number' && typeof item.correct === 'number' && typeof item.total === 'number'
    && typeof item.submittedAt === 'string'
}

export function parsePracticeResults(value: unknown): PracticeResultSummary[] {
  return Array.isArray(value) ? value.filter(isSummary) : []
}

export function readPracticeResults(): PracticeResultSummary[] {
  return readUserData(CATEGORY, [], parsePracticeResults)
}

/** Persists a result for the signed-in user. Returns false for guests. */
export function savePracticeResult(result: TestResultResponse): boolean {
  const summary: PracticeResultSummary = {
    id: result.id,
    department: result.department,
    departmentName: result.department_name,
    percentage: result.percentage,
    correct: result.correct,
    total: result.question_count,
    submittedAt: result.submitted_at,
  }
  const current = readPracticeResults().filter((item) => item.id !== summary.id)
  return writeUserData(CATEGORY, [...current, summary].slice(-MAX_RESULTS))
}
