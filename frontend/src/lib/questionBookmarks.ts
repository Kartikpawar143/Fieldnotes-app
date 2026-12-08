import { readUserData, useUserData, writeUserData } from './userData'

export type QuestionBookmarkDepartment = 'linux' | 'aws' | 'azure'

export interface QuestionBookmark {
  kind?: 'question'
  department: QuestionBookmarkDepartment
  questionId: string
  question: string
  topic: string
  href: string
  savedAt: string
}

export interface DiagramBookmark {
  kind: 'diagram'
  department: QuestionBookmarkDepartment
  diagramId: string
  title: string
  topic: string
  href: string
  savedAt: string
}

export type SavedBookmark = QuestionBookmark | DiagramBookmark

const CATEGORY = 'bookmarks' as const

function isQuestionBookmark(value: unknown): value is QuestionBookmark {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return (item.department === 'linux' || item.department === 'aws' || item.department === 'azure')
    && typeof item.questionId === 'string'
    && typeof item.question === 'string'
    && typeof item.topic === 'string'
    && typeof item.href === 'string' && item.href.startsWith('/')
    && typeof item.savedAt === 'string'
}

function isDiagramBookmark(value: unknown): value is DiagramBookmark {
  if (!value || typeof value !== 'object') return false
  const item = value as Record<string, unknown>
  return item.kind === 'diagram'
    && (item.department === 'linux' || item.department === 'aws' || item.department === 'azure')
    && typeof item.diagramId === 'string'
    && typeof item.title === 'string'
    && typeof item.topic === 'string'
    && typeof item.href === 'string' && item.href.startsWith('/')
    && typeof item.savedAt === 'string'
}

function isSavedBookmark(value: unknown): value is SavedBookmark {
  return isQuestionBookmark(value) || isDiagramBookmark(value)
}

function parseSavedBookmarks(value: unknown): SavedBookmark[] {
  return Array.isArray(value) ? value.filter(isSavedBookmark) : []
}

function readSavedBookmarks(): SavedBookmark[] {
  return readUserData(CATEGORY, [], parseSavedBookmarks)
}

export function readQuestionBookmarks(): QuestionBookmark[] {
  return readSavedBookmarks().filter((item): item is QuestionBookmark => !('kind' in item && item.kind === 'diagram'))
}

export function readDiagramBookmarks(): DiagramBookmark[] {
  return readSavedBookmarks().filter((item): item is DiagramBookmark => 'kind' in item && item.kind === 'diagram')
}

export function isQuestionBookmarked(department: QuestionBookmarkDepartment, questionId: string): boolean {
  return readQuestionBookmarks().some((item) => item.department === department && item.questionId === questionId)
}

export function toggleQuestionBookmark(bookmark: QuestionBookmark): boolean {
  const current = readSavedBookmarks()
  const exists = current.some((item) => !('kind' in item && item.kind === 'diagram') && item.department === bookmark.department && item.questionId === bookmark.questionId)
  const next = exists
    ? current.filter((item) => ('kind' in item && item.kind === 'diagram') || item.department !== bookmark.department || item.questionId !== bookmark.questionId)
    : [{ ...bookmark, savedAt: new Date().toISOString() }, ...current]
  return writeUserData(CATEGORY, next)
}

export function isDiagramBookmarked(department: QuestionBookmarkDepartment, diagramId: string): boolean {
  return readDiagramBookmarks().some((item) => item.department === department && item.diagramId === diagramId)
}

export function toggleDiagramBookmark(bookmark: DiagramBookmark): boolean {
  const current = readSavedBookmarks()
  const exists = current.some((item) => 'kind' in item && item.kind === 'diagram' && item.department === bookmark.department && item.diagramId === bookmark.diagramId)
  const next = exists
    ? current.filter((item) => !('kind' in item && item.kind === 'diagram' && item.department === bookmark.department && item.diagramId === bookmark.diagramId))
    : [{ ...bookmark, savedAt: new Date().toISOString() }, ...current]
  return writeUserData(CATEGORY, next)
}

export function useQuestionBookmarks(): QuestionBookmark[] {
  const [bookmarks] = useUserData<SavedBookmark[]>(CATEGORY, [], parseSavedBookmarks)
  return bookmarks.filter((item): item is QuestionBookmark => !('kind' in item && item.kind === 'diagram'))
}

export function useSavedBookmarks(): SavedBookmark[] {
  const [bookmarks] = useUserData<SavedBookmark[]>(CATEGORY, [], parseSavedBookmarks)
  return bookmarks
}

export function useQuestionBookmarkState(department: QuestionBookmarkDepartment, questionId: string): boolean {
  const bookmarks = useQuestionBookmarks()
  return bookmarks.some((item) => item.department === department && item.questionId === questionId)
}

export function useDiagramBookmarkState(department: QuestionBookmarkDepartment, diagramId: string): boolean {
  const bookmarks = useSavedBookmarks()
  return bookmarks.some((item) => 'kind' in item && item.kind === 'diagram' && item.department === department && item.diagramId === diagramId)
}
