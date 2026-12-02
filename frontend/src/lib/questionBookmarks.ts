import { useEffect, useState } from 'react'

export type QuestionBookmarkDepartment = 'linux' | 'aws' | 'azure'

export interface QuestionBookmark {
  department: QuestionBookmarkDepartment
  questionId: string
  question: string
  topic: string
  href: string
  savedAt: string
}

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

export function readQuestionBookmarks(): QuestionBookmark[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '[]')
    if (!Array.isArray(raw)) return []
    return raw.filter(isQuestionBookmark)
  } catch { return [] }
}

function announceChange(): void {
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

export function isQuestionBookmarked(department: QuestionBookmarkDepartment, questionId: string): boolean {
  return readQuestionBookmarks().some((item) => item.department === department && item.questionId === questionId)
}

export function toggleQuestionBookmark(bookmark: QuestionBookmark): void {
  const current = readQuestionBookmarks()
  const exists = current.some((item) => item.department === bookmark.department && item.questionId === bookmark.questionId)
  const next = exists
    ? current.filter((item) => item.department !== bookmark.department || item.questionId !== bookmark.questionId)
    : [{ ...bookmark, savedAt: new Date().toISOString() }, ...current]
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)) } catch { /* Keep question navigation usable when storage is blocked. */ }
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
