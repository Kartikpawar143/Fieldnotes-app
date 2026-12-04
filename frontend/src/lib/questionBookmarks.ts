import { useEffect, useState } from 'react'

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

const STORAGE_KEY = 'fieldnotes.question-bookmarks.v1'
const CHANGE_EVENT = 'fieldnotes:question-bookmarks-change'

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

function readSavedBookmarks(): SavedBookmark[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(raw) ? raw.filter(isSavedBookmark) : []
  } catch { return [] }
}

export function readQuestionBookmarks(): QuestionBookmark[] {
  return readSavedBookmarks().filter((item): item is QuestionBookmark => !('kind' in item && item.kind === 'diagram'))
}

export function readDiagramBookmarks(): DiagramBookmark[] {
  return readSavedBookmarks().filter((item): item is DiagramBookmark => 'kind' in item && item.kind === 'diagram')
}

function announceChange(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function isQuestionBookmarked(department: QuestionBookmarkDepartment, questionId: string): boolean {
  return readQuestionBookmarks().some((item) => item.department === department && item.questionId === questionId)
}

export function toggleQuestionBookmark(bookmark: QuestionBookmark): void {
  const current = readSavedBookmarks()
  const exists = current.some((item) => !('kind' in item && item.kind === 'diagram') && item.department === bookmark.department && item.questionId === bookmark.questionId)
  const next = exists
    ? current.filter((item) => ('kind' in item && item.kind === 'diagram') || item.department !== bookmark.department || item.questionId !== bookmark.questionId)
    : [{ ...bookmark, savedAt: new Date().toISOString() }, ...current]
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* Keep question navigation usable when storage is blocked. */ }
  announceChange()
}

export function isDiagramBookmarked(department: QuestionBookmarkDepartment, diagramId: string): boolean {
  return readDiagramBookmarks().some((item) => item.department === department && item.diagramId === diagramId)
}

export function toggleDiagramBookmark(bookmark: DiagramBookmark): void {
  const current = readSavedBookmarks()
  const exists = current.some((item) => 'kind' in item && item.kind === 'diagram' && item.department === bookmark.department && item.diagramId === bookmark.diagramId)
  const next = exists
    ? current.filter((item) => !('kind' in item && item.kind === 'diagram' && item.department === bookmark.department && item.diagramId === bookmark.diagramId))
    : [{ ...bookmark, savedAt: new Date().toISOString() }, ...current]
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* Keep diagram navigation usable when storage is blocked. */ }
  announceChange()
}

export function useQuestionBookmarks(): QuestionBookmark[] {
  const [bookmarks, setBookmarks] = useState<QuestionBookmark[]>(readQuestionBookmarks)
  useEffect(() => {
    const refresh = () => setBookmarks(readQuestionBookmarks())
    window.addEventListener(CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  return bookmarks
}

export function useSavedBookmarks(): SavedBookmark[] {
  const [bookmarks, setBookmarks] = useState<SavedBookmark[]>(readSavedBookmarks)
  useEffect(() => {
    const refresh = () => setBookmarks(readSavedBookmarks())
    window.addEventListener(CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [])
  return bookmarks
}

export function useQuestionBookmarkState(department: QuestionBookmarkDepartment, questionId: string): boolean {
  const [saved, setSaved] = useState(() => isQuestionBookmarked(department, questionId))
  useEffect(() => {
    const refresh = () => setSaved(isQuestionBookmarked(department, questionId))
    window.addEventListener(CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [department, questionId])
  return saved
}

export function useDiagramBookmarkState(department: QuestionBookmarkDepartment, diagramId: string): boolean {
  const [saved, setSaved] = useState(() => isDiagramBookmarked(department, diagramId))
  useEffect(() => {
    const refresh = () => setSaved(isDiagramBookmarked(department, diagramId))
    refresh()
    window.addEventListener(CHANGE_EVENT, refresh)
    window.addEventListener('storage', refresh)
    return () => {
      window.removeEventListener(CHANGE_EVENT, refresh)
      window.removeEventListener('storage', refresh)
    }
  }, [department, diagramId])
  return saved
}
