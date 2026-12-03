import { ArrowRight, Bookmark, BookmarkX, Cloud, Server, Shield } from 'lucide-react'
import { WorkspaceNavigation, type WorkspaceGroup } from '../components/WorkspaceNavigation'
import type { Navigate } from '../lib/navigation'
import { toggleQuestionBookmark, useQuestionBookmarks, type QuestionBookmarkDepartment } from '../lib/questionBookmarks'
import { useEffect, useState } from 'react'
import './bookmarks.css'

const departments: { id: QuestionBookmarkDepartment; number: string; name: string; eyebrow: string; icon: typeof Server }[] = [
  { id: 'linux', number: '01', name: 'Linux Administration', eyebrow: 'SYSTEMS', icon: Server },
  { id: 'aws', number: '02', name: 'AWS Cloud', eyebrow: 'CLOUD', icon: Cloud },
  { id: 'azure', number: '03', name: 'Microsoft Azure', eyebrow: 'CLOUD', icon: Shield },
]

export function BookmarksPage({ navigate }: { navigate: Navigate }) {
  const bookmarks = useQuestionBookmarks()
  const requestedDepartment = new URLSearchParams(window.location.search).get('department')
  const [selectedDepartment, setSelectedDepartment] = useState<QuestionBookmarkDepartment>(() => departments.find(({ id }) => id === requestedDepartment)?.id ?? 'linux')
  useEffect(() => {
    setSelectedDepartment(departments.find(({ id }) => id === requestedDepartment)?.id ?? 'linux')
  }, [requestedDepartment])
  const total = bookmarks.length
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
        <div><span className="section-overline">YOUR STUDY LIBRARY</span><h1>{selectedDepartment ? `${departments.find((item) => item.id === selectedDepartment)?.name} bookmarks` : 'Saved questions'}<span>.</span></h1><p>{selectedDepartment ? 'Questions saved in this department.' : 'Choose a department in the sidebar to review its saved questions.'}</p></div>
        <div className="saved-question-total"><strong>{total.toString().padStart(2, '0')}</strong><span>SAVED<br />QUESTIONS</span></div>
      </header>

      <div className="saved-department-list">
        {departments.filter((department) => !selectedDepartment || department.id === selectedDepartment).map((department) => {
          const items = bookmarks.filter((item) => item.department === department.id)
          return <section className="saved-department" key={department.id} aria-labelledby={`saved-${department.id}`}>
            <header><div><span className="section-overline">{department.number} / {department.eyebrow}</span><h2 id={`saved-${department.id}`}>{department.name}</h2></div><span className="saved-department-count">{items.length.toString().padStart(2, '0')} SAVED</span></header>
            {items.length ? <div className="saved-question-list">{items.map((item) => <article className="saved-question-row" key={`${item.department}:${item.questionId}`}>
              <button type="button" className="saved-question-open" onClick={() => navigate(item.href)}>
                <span className="saved-question-topic">{item.topic}</span><strong>{item.question}</strong><span className="saved-question-link">Open question <ArrowRight size={14} /></span>
              </button>
              <button type="button" className="saved-question-remove" aria-label={`Remove bookmark: ${item.question}`} title="Remove bookmark" onClick={() => toggleQuestionBookmark(item)}><BookmarkX size={16} /></button>
            </article>)}</div> : <div className="saved-question-empty"><Bookmark size={15} /><span>No saved questions yet.</span></div>}
          </section>
        })}
      </div>
    </main>
  </WorkspaceNavigation>
}
