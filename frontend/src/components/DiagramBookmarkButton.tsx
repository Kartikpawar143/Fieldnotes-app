import { Bookmark } from 'lucide-react'
import { toggleDiagramBookmark, useDiagramBookmarkState, type DiagramBookmark, type QuestionBookmarkDepartment } from '../lib/questionBookmarks'

interface DiagramBookmarkButtonProps {
  department: QuestionBookmarkDepartment
  diagramId: string
  title: string
  topic: string
  href: string
}

export function DiagramBookmarkButton({ department, diagramId, title, topic, href }: DiagramBookmarkButtonProps) {
  const saved = useDiagramBookmarkState(department, diagramId)
  const bookmark: DiagramBookmark = { kind: 'diagram', department, diagramId, title, topic, href, savedAt: '' }
  return <button
    type="button"
    className={`question-bookmark-control${saved ? ' is-saved' : ''}`}
    aria-pressed={saved}
    aria-label={`${saved ? 'Remove diagram bookmark' : 'Bookmark diagram'}: ${title}`}
    title={saved ? 'Remove diagram bookmark' : 'Bookmark diagram'}
    onClick={() => toggleDiagramBookmark(bookmark)}
  >
    <Bookmark size={14} fill={saved ? 'currentColor' : 'none'} />
    <span>{saved ? 'Bookmarked' : 'Bookmark diagram'}</span>
  </button>
}
