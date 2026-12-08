import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { ArrowUpRight, Compass, HelpCircle, Layers3, Search, X } from 'lucide-react'
import type { Navigate } from '../../lib/navigation'

export interface SearchEntry {
  id: string
  label: string
  hint: string
  href: string
  kind: 'page' | 'topic' | 'question'
}

const KIND_ICON = { page: Compass, topic: Layers3, question: HelpCircle } as const
const KIND_LABEL = { page: 'Page', topic: 'Topic', question: 'Question' } as const

export function DashboardSearch({ entries, navigate }: { entries: SearchEntry[]; navigate: Navigate }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const pool = needle
      ? entries.filter((entry) => `${entry.label} ${entry.hint}`.toLowerCase().includes(needle))
      : entries.filter((entry) => entry.kind === 'page')
    return pool.slice(0, 9)
  }, [entries, query])

  useEffect(() => {
    const onShortcut = (event: globalThis.KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      inputRef.current?.focus()
      setOpen(true)
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open])

  useEffect(() => { setActive(0) }, [query])

  const choose = (href: string) => {
    setOpen(false)
    setQuery('')
    inputRef.current?.blur()
    navigate(href)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      setActive((index) => matches.length ? (index + 1) % matches.length : 0)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setActive((index) => matches.length ? (index - 1 + matches.length) % matches.length : 0)
    } else if (event.key === 'Enter') {
      const match = matches[active]
      if (match) {
        event.preventDefault()
        choose(match.href)
      }
    } else if (event.key === 'Escape') {
      setOpen(false)
      inputRef.current?.blur()
    } else if (event.key === 'Tab') {
      setOpen(false)
    }
  }

  return <div className="db-search" ref={rootRef}>
    <Search className="db-search-icon" size={16} strokeWidth={1.9} aria-hidden="true" />
    <input
      ref={inputRef}
      type="search"
      value={query}
      placeholder="Search topics, questions, pages…"
      aria-label="Search Fieldnotes"
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={open}
      aria-controls="db-search-results"
      aria-activedescendant={open && matches[active] ? `db-search-${matches[active]!.id}` : undefined}
      autoComplete="off"
      spellCheck={false}
      onChange={(event) => { setQuery(event.target.value); setOpen(true) }}
      onFocus={() => setOpen(true)}
      onKeyDown={onKeyDown}
    />
    {query
      ? <button type="button" className="db-search-clear" aria-label="Clear search" onClick={() => { setQuery(''); inputRef.current?.focus() }}><X size={13} /></button>
      : <kbd className="db-search-kbd" aria-hidden="true">/</kbd>}

    {open && <div className="db-search-results" id="db-search-results" role="listbox" aria-label="Search results">
      <div className="db-search-heading">
        <span>{query.trim() ? `Results for “${query.trim()}”` : 'Quick links'}</span>
        <small>{matches.length}</small>
      </div>
      {matches.length ? matches.map((entry, index) => {
        const Icon = KIND_ICON[entry.kind]
        return <button
          key={entry.id}
          id={`db-search-${entry.id}`}
          type="button"
          role="option"
          aria-selected={index === active}
          className={`db-search-result${index === active ? ' is-active' : ''}`}
          onMouseEnter={() => setActive(index)}
          onClick={() => choose(entry.href)}
        >
          <span className="db-search-kind"><Icon size={14} aria-hidden="true" /></span>
          <span className="db-search-copy"><b>{entry.label}</b><small>{entry.hint}</small></span>
          <span className="db-search-type">{KIND_LABEL[entry.kind]}</span>
          <ArrowUpRight className="db-search-open" size={13} aria-hidden="true" />
        </button>
      }) : <div className="db-search-empty">No matches. Try a topic, question, or page name.</div>}
      <div className="db-search-foot">
        <span><kbd>↑</kbd><kbd>↓</kbd> move</span>
        <span><kbd>Enter</kbd> open</span>
        <span><kbd>Esc</kbd> close</span>
      </div>
    </div>}
  </div>
}
