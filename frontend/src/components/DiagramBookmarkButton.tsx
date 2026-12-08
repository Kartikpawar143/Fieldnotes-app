import { Bookmark } from 'lucide-react'
import { useRequireAuth } from './auth/AuthGate'
import { toggleDiagramBookmark, useDiagramBookmarkState, type DiagramBookmark, type QuestionBookmarkDepartment } from '../lib/questionBookmarks'
import { useSavedPulse } from '../lib/useSavedPulse'

interface DiagramBookmarkButtonProps {
  department: QuestionBookmarkDepartment
  diagramId: string
  title: string
  topic: string
  href: string
}

export function DiagramBookmarkButton({ department, diagramId, title, topic, href }: DiagramBookmarkButtonProps) {
  const saved = useDiagramBookmarkState(department, diagramId)
  const justSaved = useSavedPulse(saved)
  const { requireAuth } = useRequireAuth()
  const bookmark: DiagramBookmark = { kind: 'diagram', department, diagramId, title, topic, href, savedAt: '' }
  return <button
    type="button"
    className={`question-bookmark-control${saved ? ' is-saved' : ''}${justSaved ? ' is-just-saved' : ''}`}
    aria-pressed={saved}
    aria-label={`${saved ? 'Remove diagram bookmark' : 'Bookmark diagram'}: ${title}`}
    title={saved ? 'Remove diagram bookmark' : 'Bookmark diagram'}
    onClick={() => {
      if (!requireAuth({ action: saved ? 'Removing diagram bookmarks' : 'Bookmarking diagrams' })) return
      toggleDiagramBookmark(bookmark)
    }}
  >
    <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} />
    <span>{saved ? 'Bookmarked' : 'Bookmark diagram'}</span>
  </button>
}
