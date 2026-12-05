import { ArrowRight, Bookmark, BookmarkX, Cloud, Server, Shield } from 'lucide-react'
import { WorkspaceNavigation, type WorkspaceGroup } from '../components/WorkspaceNavigation'
import { useRequireAuth } from '../components/auth/AuthGate'
import { useAuth } from '../lib/auth-context'
import type { Navigate } from '../lib/navigation'
import { toggleDiagramBookmark, toggleQuestionBookmark, useSavedBookmarks, type QuestionBookmarkDepartment, type SavedBookmark } from '../lib/questionBookmarks'
import { useEffect, useState } from 'react'
import './bookmarks.css'

const departments: { id: QuestionBookmarkDepartment; number: string; name: string; eyebrow: string; icon: typeof Server }[] = [
  { id: 'linux', number: '01', name: 'Linux Administration', eyebrow: 'SYSTEMS', icon: Server },
  { id: 'aws', number: '02', name: 'AWS Cloud', eyebrow: 'CLOUD', icon: Cloud },
  { id: 'azure', number: '03', name: 'Microsoft Azure', eyebrow: 'CLOUD', icon: Shield },
]

export function BookmarksPage({ navigate }: { navigate: Navigate }) {
  const bookmarks = useSavedBookmarks()
  const { user } = useAuth()
  const { requireAuth } = useRequireAuth()
  const requestedDepartment = new URLSearchParams(window.location.search).get('department')
  const [selectedDepartment, setSelectedDepartment] = useState<QuestionBookmarkDepartment>(() => departments.find(({ id }) => id === requestedDepartment)?.id ?? 'linux')
  const [bookmarkView, setBookmarkView] = useState<'questions' | 'diagrams'>('questions')
  useEffect(() => {
    setSelectedDepartment(departments.find(({ id }) => id === requestedDepartment)?.id ?? 'linux')
  }, [requestedDepartment])
  const departmentGroups: WorkspaceGroup[] = [{
    id: 'saved-departments',
    label: 'DEPARTMENTS',
    items: departments.map((department) => ({
      id: `saved-${department.id}`,
      label: department.name,
      icon: department.icon,
      count: bookmarks.filter((bookmark) => bookmark.department === department.id).length,
      active: selectedDepartment === department.id,
      onSelect: () => setSelectedDepartment(department.id),
    })),
  }]

  return <WorkspaceNavigation department="Bookmarks" subtitle="SAVED QUESTIONS" navigate={navigate} groups={departmentGroups} visualPath="" questionsPath="">
    <main className="learn-content saved-questions-page">
      <div className="learn-breadcrumb"><span>FIELDNOTES</span><span>/</span><span>BOOKMARKS</span></div>
      <header className="saved-questions-heading">
        <div><span className="section-overline">YOUR STUDY LIBRARY</span><h1>{selectedDepartment ? `${departments.find((item) => item.id === selectedDepartment)?.name} bookmarks` : 'Saved items'}<span>.</span></h1><p>{selectedDepartment ? 'Switch between saved questions and visual diagrams.' : 'Choose a department in the sidebar to review saved questions and diagrams.'}</p></div>
      </header>

      {!user && <div className="saved-guest-notice">
        <Bookmark size={16} aria-hidden="true" />
        <div><b>Bookmarks need an account.</b><span>Create a free account to save questions and diagrams across devices.</span></div>
        <button type="button" onClick={() => requireAuth({ action: 'Saving bookmarks', next: '/bookmarks' })}>Create account</button>
      </div>}

      <div className="saved-bookmark-types" role="tablist" aria-label="Bookmark type">
        <button type="button" role="tab" aria-selected={bookmarkView === 'questions'} className={bookmarkView === 'questions' ? 'is-active' : ''} onClick={() => setBookmarkView('questions')}><Bookmark size={15} /> Question bookmarks <span>{bookmarks.filter((item) => item.department === selectedDepartment && !isDiagramBookmark(item)).length}</span></button>
        <button type="button" role="tab" aria-selected={bookmarkView === 'diagrams'} className={bookmarkView === 'diagrams' ? 'is-active' : ''} onClick={() => setBookmarkView('diagrams')}><Bookmark size={15} /> Diagram bookmarks <span>{bookmarks.filter((item) => item.department === selectedDepartment && isDiagramBookmark(item)).length}</span></button>
      </div>
      <div className="saved-department-list">
        {departments.filter((department) => !selectedDepartment || department.id === selectedDepartment).map((department) => {
          const items = bookmarks.filter((item) => item.department === department.id && (bookmarkView === 'diagrams' ? isDiagramBookmark(item) : !isDiagramBookmark(item)))
          return <section className="saved-department" key={department.id} aria-labelledby={`saved-${department.id}`}>
            <header><div><span className="section-overline">{department.number} / {department.eyebrow}</span><h2 id={`saved-${department.id}`}>{department.name} · {bookmarkView === 'diagrams' ? 'Diagram bookmarks' : 'Question bookmarks'}</h2></div><span className="saved-department-count">{items.length.toString().padStart(2, '0')} SAVED</span></header>
            {items.length ? <div className="saved-question-list">{items.map((item) => <article className="saved-question-row" key={savedBookmarkKey(item)}>
              <button type="button" className="saved-question-open" onClick={() => navigate(item.href)}>
                <span className="saved-question-topic">{item.topic}{isDiagramBookmark(item) ? ' · VISUAL DIAGRAM' : ''}</span><strong>{isDiagramBookmark(item) ? item.title : item.question}</strong><span className="saved-question-link">{isDiagramBookmark(item) ? 'Open diagram' : 'Open question'} <ArrowRight size={14} /></span>
              </button>
              <button type="button" className="saved-question-remove" aria-label={`Remove bookmark: ${isDiagramBookmark(item) ? item.title : item.question}`} title="Remove bookmark" onClick={() => isDiagramBookmark(item) ? toggleDiagramBookmark(item) : toggleQuestionBookmark(item)}><BookmarkX size={16} /></button>
            </article>)}</div> : <div className="saved-question-empty"><Bookmark size={15} /><span>{bookmarkView === 'diagrams' ? 'No saved diagrams in this department yet.' : 'No saved questions in this department yet.'}</span></div>}
          </section>
        })}
      </div>
    </main>
  </WorkspaceNavigation>
}

function isDiagramBookmark(item: SavedBookmark): item is Extract<SavedBookmark, { kind: 'diagram' }> {
  return 'kind' in item && item.kind === 'diagram'
}

function savedBookmarkKey(item: SavedBookmark): string {
  return isDiagramBookmark(item)
    ? `${item.department}:diagram:${item.diagramId}`
    : `${item.department}:question:${item.questionId}`
}
