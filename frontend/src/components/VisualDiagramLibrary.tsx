import { ArrowUpRight, Network } from 'lucide-react'
import './visual-diagram-library.css'

export interface VisualDiagramListItem {
  id: string
  order: number
  title: string
  summary: string
  topic: string
}

export function VisualDiagramLibrary({ department, items, onChoose, showCount = true }: { department: string; items: VisualDiagramListItem[]; onChoose: (id: string) => void; showCount?: boolean }) {
  return <section className="visual-diagram-library" aria-labelledby="visual-library-title">
    <header className="visual-diagram-library-heading">
      <div><span className="section-overline">{department.toUpperCase()} / DIAGRAM LIBRARY</span><h2 id="visual-library-title">Choose a system to explore<span>.</span></h2><p>Select a diagram topic to open its interactive architecture and component guide.</p></div>
      {showCount && <span className="visual-diagram-library-count">{String(items.length).padStart(2, '0')} DIAGRAMS</span>}
    </header>
    {items.length ? <div className="visual-diagram-library-list">{items.map((item, index) => <button className="visual-diagram-library-item" type="button" key={item.id} onClick={() => onChoose(item.id)}>
      <span className="visual-diagram-library-icon"><Network size={18} strokeWidth={1.6} /></span>
      <span className="visual-diagram-library-copy"><span className="visual-diagram-library-meta">{String(item.order || index + 1).padStart(2, '0')} / {item.topic}</span><strong>{item.title}</strong><span className="visual-diagram-library-summary">{item.summary}</span></span>
      <span className="visual-diagram-library-open" aria-hidden="true"><ArrowUpRight size={17} /></span>
    </button>)}</div> : <p className="visual-diagram-library-empty">No diagrams are available for this department yet.</p>}
  </section>
}
