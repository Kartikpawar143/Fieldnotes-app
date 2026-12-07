import { Bookmark } from 'lucide-react'
import { useRequireAuth } from './auth/AuthGate'
import { toggleQuestionBookmark, useQuestionBookmarkState, type QuestionBookmark, type QuestionBookmarkDepartment } from '../lib/questionBookmarks'
import { useSavedPulse } from '../lib/useSavedPulse'

interface QuestionBookmarkButtonProps extends Omit<QuestionBookmark, 'savedAt'> {
  department: QuestionBookmarkDepartment
  compact?: boolean
}

export function QuestionBookmarkButton({ department, questionId, question, topic, href, compact = false }: QuestionBookmarkButtonProps) {
  const saved = useQuestionBookmarkState(department, questionId)
  const justSaved = useSavedPulse(saved)
  const { requireAuth } = useRequireAuth()
  return <button
    type="button"
    className={`question-bookmark-control${saved ? ' is-saved' : ''}${justSaved ? ' is-just-saved' : ''}${compact ? ' is-compact' : ''}`}
    aria-label={`${saved ? 'Remove bookmark' : 'Bookmark'}: ${question}`}
    aria-pressed={saved}
    title={saved ? 'Remove bookmark' : 'Bookmark question'}
    onClick={() => {
      if (!requireAuth({ action: saved ? 'Removing bookmarks' : 'Bookmarking questions' })) return
      toggleQuestionBookmark({ department, questionId, question, topic, href, savedAt: new Date().toISOString() })
    }}
  >
    <Bookmark size={compact ? 15 : 14} fill={saved ? 'currentColor' : 'none'} />
    {!compact && <span>{saved ? 'Saved' : 'Bookmark question'}</span>}
  </button>
}
