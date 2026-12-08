import { useEffect, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ArrowRight, LoaderCircle, Network } from 'lucide-react'
import { linuxDiagrams } from '../data/linuxDiagrams'
import { getAwsTopics, getAwsVisualDiagrams, getAzureAdminTopics, getAzureVisualDiagrams } from '../lib/api'
import type { AwsTopic, AwsVisualDiagram } from '../types/aws'
import type { AzureAdminTopic } from '../types/azureAdmin'
import type { Az900VisualDiagram } from '../types/azure'

type DiagramNode = { id: string; label: string; x: number; y: number; code?: string; description: string; purpose: string; example: string; related: { title: string; href: string }; services: string[] }
type DiagramGroup = { id: string; title: string; caption: string; x: number; y: number; width: number; height: number; kind?: string }
type DiagramLink = { from: string; to: string; label?: string; kind?: string; sequenceStep?: number | null }
type Preview = { id: string; title: string; summary: string; width: number; height: number; groups: DiagramGroup[]; nodes: DiagramNode[]; links: DiagramLink[] }
type PreviewKey = 'linux' | 'aws' | 'azure'
const tabs: { key: PreviewKey; label: string; destination: string }[] = [
  { key: 'linux', label: 'Linux', destination: '/linux/visual-learning' },
  { key: 'aws', label: 'AWS Cloud', destination: '/aws/visual-learning' },
  { key: 'azure', label: 'Azure', destination: '/azure/visual-learning' },
]

function orderNodes<T extends { id: string }>(nodes: T[], sequence: string[]): T[] {
  const ordered = sequence.map((id) => nodes.find((node) => node.id === id)).filter((node): node is T => Boolean(node))
  return ordered.concat(nodes.filter((node) => !sequence.includes(node.id)))
}

const linuxSource = linuxDiagrams[0]
const linuxPreview: Preview = {
  id: linuxSource.id,
  title: linuxSource.title,
  summary: linuxSource.summary,
  width: 1020,
  height: 360,
  groups: (linuxSource.groups ?? []).map((group) => ({ ...group, kind: 'system-layer' })),
  nodes: orderNodes(linuxSource.nodes, linuxSource.sequence).map((node) => ({ id: node.id, label: node.label, x: node.x, y: node.y, code: node.id.toUpperCase(), description: node.description, purpose: node.purpose, example: node.example, services: node.commands, related: { title: 'Related Linux question', href: '/linux/questions/' + encodeURIComponent(node.questionSlug) } })),
  links: linuxSource.edges.map(([from, to], index) => ({ from, to, label: linuxSource.edgeLabels?.[`${from}->${to}`], kind: 'flow', sequenceStep: index + 1 })),
}

function awsPreview(source: AwsVisualDiagram, topics: AwsTopic[]): Preview {
  return {
    id: source.id,
    title: source.title,
    summary: source.summary,
    width: source.width,
    height: source.height,
    groups: source.groups,
    nodes: orderNodes(source.nodes, source.sequence).map((node) => {
      const topic = topics.find((item) => item.id === node.topic_id)
      return { id: node.id, label: node.label, x: node.x, y: node.y, code: node.code, description: node.description, purpose: node.purpose, example: node.example, services: node.services, related: topic ? { title: topic.name + ' learning path', href: '/aws/topics/' + encodeURIComponent(topic.slug) } : { title: 'AWS learning and questions', href: '/aws' } }
    }),
    links: source.edges.map(({ source: from, target: to, label, kind, sequence_step }) => ({ from, to, label, kind, sequenceStep: sequence_step })),
  }
}

function azurePreview(source: Az900VisualDiagram, topics: AzureAdminTopic[]): Preview {
  return {
    id: source.id,
    title: source.title,
    summary: source.summary,
    width: 1160,
    height: 390,
    groups: source.groups,
    nodes: orderNodes(source.nodes, source.sequence).map((node) => {
      const topic = topics.find((item) => item.id === node.admin_topic_id)
      return { id: node.id, label: node.label, x: node.x, y: node.y, code: node.id.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()), description: node.description, purpose: node.purpose, example: node.example, services: node.services, related: topic ? { title: topic.name + ' topic guide', href: '/azure/topics/' + encodeURIComponent(topic.slug) } : { title: 'Azure visual learning guide', href: '/azure/visual-learning?diagram=' + encodeURIComponent(source.id) } }
    }),
    links: source.edges.map(([from, to], index) => ({ from, to, kind: 'flow', sequenceStep: source.sequence.indexOf(to) > 0 ? source.sequence.indexOf(to) : index === 0 ? 1 : null })),
  }
}

function edgePath(from: DiagramNode, to: DiagramNode): string {
  const nodeWidth = 166, nodeHeight = 88
  const fromCenter = { x: from.x + nodeWidth / 2, y: from.y + nodeHeight / 2 }
  const toCenter = { x: to.x + nodeWidth / 2, y: to.y + nodeHeight / 2 }
  const dx = toCenter.x - fromCenter.x, dy = toCenter.y - fromCenter.y
  if (Math.abs(dx) >= Math.abs(dy)) {
    const direction = Math.sign(dx) || 1
    const start = { x: fromCenter.x + direction * nodeWidth / 2, y: fromCenter.y }
    const end = { x: toCenter.x - direction * nodeWidth / 2, y: toCenter.y }
    const bend = Math.max(22, Math.abs(end.x - start.x) * 0.38)
    return `M ${start.x} ${start.y} C ${start.x + direction * bend} ${start.y}, ${end.x - direction * bend} ${end.y}, ${end.x} ${end.y}`
  }
  const direction = Math.sign(dy) || 1
  const start = { x: fromCenter.x, y: fromCenter.y + direction * nodeHeight / 2 }
  const end = { x: toCenter.x, y: toCenter.y - direction * nodeHeight / 2 }
  const bend = Math.max(22, Math.abs(end.y - start.y) * 0.38)
  return `M ${start.x} ${start.y} C ${start.x} ${start.y + direction * bend}, ${end.x} ${end.y - direction * bend}, ${end.x} ${end.y}`
}

function wrapLabel(label: string, maxLength = 20): string[] {
  const lines: string[] = []
  let line = ''
  for (const word of label.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (line && next.length > maxLength) { lines.push(line); line = word } else line = next
  }
  if (line) lines.push(line)
  return lines.slice(0, 3)
}

function DiagramIllustration({ preview, selectedId, onSelect }: { preview: Preview; selectedId: string; onSelect: (id: string) => void }) {
  const width = preview.width
  const height = preview.height
  const positionById = new Map(preview.nodes.map((node) => [node.id, node]))
  const prefix = 'fn-architecture-' + preview.id.replace(/[^a-zA-Z0-9_-]/g, '-')
  const relatedNodeIds = new Set(preview.links.filter((link) => link.from === selectedId || link.to === selectedId).flatMap((link) => [link.from, link.to]))
  return <div className="fn-diagram-illustration" role="group" aria-label="Interactive architecture diagram">
    <svg viewBox={`0 0 ${width} ${height}`} role="group" aria-label={`${preview.title}, select an architecture component to inspect it`}>
      <defs>{(['traffic', 'authorization', 'control', 'event', 'replication', 'monitoring', 'recovery', 'containment', 'flow'] as const).map((kind) => <marker key={kind} id={`${prefix}-arrow-${kind}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M 0 0 L 10 5 L 0 10 z" className={`fn-architecture-arrow kind-${kind}`} /></marker>)}</defs>
      <g className="fn-architecture-groups" aria-hidden="true">{preview.groups.map((group) => <g key={group.id} className={`fn-architecture-boundary kind-${group.kind ?? 'default'}`}>
        <rect x={group.x} y={group.y} width={group.width} height={group.height} rx="10" />
        {group.kind === 'availability-zone'
          ? <text className="fn-architecture-boundary-caption" x={group.x + 14} y={group.y + 25}>{group.caption}</text>
          : <text className="fn-architecture-boundary-title" x={group.x + 14} y={group.y + 22}>{group.title}</text>}
      </g>)}</g>
      <g className="fn-architecture-links" aria-hidden="true">{preview.links.map((link, index) => {
        const from = positionById.get(link.from), to = positionById.get(link.to)
        if (!from || !to) return null
        const path = edgePath(from, to)
        const active = link.from === selectedId || link.to === selectedId
        const sequence = link.sequenceStep != null
        return <g key={`${link.from}-${link.to}-${index}`} className={`fn-architecture-link kind-${link.kind ?? 'flow'}${active ? ' is-related' : ''}`}>
          <path d={path} markerEnd={`url(#${prefix}-arrow-${link.kind ?? 'flow'})`} />
          {sequence && <><path d={path} className="fn-architecture-flow" /><circle className="fn-architecture-pulse" r="5"><animateMotion dur="4.8s" begin={`${index * .25}s`} repeatCount="indefinite" path={path} /></circle></>}
          <title>{link.label ?? `${from.label} connects to ${to.label}`}</title>
        </g>
      })}</g>
      {preview.nodes.map((node, index) => {
        const selectedNode = selectedId === node.id
        const connectedNode = relatedNodeIds.has(node.id) && !selectedNode
        const labelLines = wrapLabel(node.label, 16).slice(0, 2)
        if (labelLines.length === 2 && wrapLabel(node.label, 16).length > 2) labelLines[1] = labelLines[1].slice(0, 14) + '…'
        const code = (node.code ?? node.id).toUpperCase().slice(0, 10)
        const meta = node.services[0] ?? node.id.replace(/-/g, ' ')
        return <g key={node.id} className={`fn-architecture-node${selectedNode ? ' is-selected' : ''}${connectedNode ? ' is-related' : ''}`} transform={`translate(${node.x} ${node.y})`} role="button" tabIndex={0} aria-label={`Select ${node.label} to view its explanation`} aria-pressed={selectedNode} onClick={() => onSelect(node.id)} onKeyDown={(event: ReactKeyboardEvent<SVGGElement>) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onSelect(node.id) } }}>
          <title>{node.label} — select to view purpose and example</title>
          <rect className="fn-architecture-node-shell" width="166" height="88" rx="8" />
          <rect className="fn-architecture-node-code" x="10" y="11" width="39" height="22" rx="4" />
          <text className="fn-architecture-node-code-text" x="29.5" y="26" textAnchor="middle">{code}</text>
          <text className="fn-architecture-node-index" x="154" y="26" textAnchor="end">{String(index + 1).padStart(2, '0')}</text>
          <path className="fn-architecture-node-rule" d="M 10 38 H 156" />
          <text className="fn-architecture-node-label" x="10" y={labelLines.length > 1 ? 53 : 56}>{labelLines.map((line, lineIndex) => <tspan key={lineIndex} x="10" dy={lineIndex === 0 ? 0 : 14}>{line}</tspan>)}</text>
          <text className="fn-architecture-node-meta" x="12" y="79">{meta.length > 25 ? meta.slice(0, 23) + '…' : meta}</text>
        </g>
      })}
    </svg>
  </div>
}

export function HomeVisualShowcase() {
  const [selected, setSelected] = useState<PreviewKey>('linux')
  const [selectedNodeId, setSelectedNodeId] = useState('')
  const [previews, setPreviews] = useState<Partial<Record<PreviewKey, Preview>>>({ linux: linuxPreview })
  const [loading, setLoading] = useState<Partial<Record<PreviewKey, boolean>>>({ aws: true, azure: true })

  useEffect(() => {
    const controller = new AbortController()
    Promise.allSettled([getAwsVisualDiagrams(controller.signal), getAwsTopics(controller.signal)]).then(([diagramResult, topicResult]) => {
      if (controller.signal.aborted) return
      if (diagramResult.status === 'fulfilled') {
        const first = [...diagramResult.value].sort((a, b) => a.order - b.order)[0]
        if (first) setPreviews((current) => ({ ...current, aws: awsPreview(first, topicResult.status === 'fulfilled' ? topicResult.value : []) }))
      }
      setLoading((current) => ({ ...current, aws: false }))
    })
    Promise.allSettled([getAzureVisualDiagrams(controller.signal), getAzureAdminTopics(controller.signal)]).then(([diagramResult, topicResult]) => {
      if (controller.signal.aborted) return
      if (diagramResult.status === 'fulfilled') {
        const diagrams = [...diagramResult.value].sort((a, b) => a.order - b.order)
        const featured = diagrams.find((diagram) => diagram.id === 'azure-networking') ?? diagrams[0]
        if (featured) setPreviews((current) => ({ ...current, azure: azurePreview(featured, topicResult.status === 'fulfilled' ? topicResult.value : []) }))
      }
      setLoading((current) => ({ ...current, azure: false }))
    })
    return () => controller.abort()
  }, [])

  const activePreview = previews[selected]
  const activeTab = tabs.find((tab) => tab.key === selected) ?? tabs[0]
  const activeNode = activePreview?.nodes.find((node) => node.id === selectedNodeId) ?? activePreview?.nodes[0]
  const detailServices = useMemo(() => activeNode?.services.filter(Boolean).slice(0, 3) ?? [], [activeNode])
  const selectTab = (key: PreviewKey) => { setSelected(key); setSelectedNodeId('') }

  return <section className="fn-visual section-wrap" id="visual-learning" aria-labelledby="visual-title">
    <div className="fn-section-head fn-visual-head" data-scroll-reveal>
      <div><div className="fn-section-meta"><span>03</span><p className="fn-eyebrow">Visual learning</p></div><h2 id="visual-title">See how the system fits together.</h2></div>
      <p>Explore real architecture models from the learning paths, with each connection tied to a technical concept.</p>
    </div>
    <div className="fn-visual-layout">
      <div className="fn-visual-intro" data-scroll-reveal>
        <span className="fn-visual-icon"><Network size={18} strokeWidth={1.7} /></span>
        <h3>Follow the relationships, not just the labels.</h3>
        <p>Move through a real diagram one connection at a time. Each preview comes from its department’s existing visual-learning content.</p>
        <a className="fn-inline-link" href={activeTab.destination}>Open {activeTab.label} visual learning <ArrowRight size={15} /></a>
      </div>
      <div className="fn-diagram-panel" data-scroll-reveal>
        <div className="fn-diagram-toolbar">
        <div className="fn-diagram-caption"><span>Model / 01</span><span>Architecture view</span></div>
          <div className="fn-diagram-tabs" role="group" aria-label="Choose a visual learning model">
            {tabs.map((tab) => <button key={tab.key} type="button" aria-pressed={selected === tab.key} onClick={() => selectTab(tab.key)}><span>{tab.label}</span></button>)}
          </div>
        </div>
        <div className="fn-diagram-content" key={selected + '-' + (activePreview?.id ?? 'loading')} id="fn-diagram-content" aria-label={activeTab.label + ' architecture model'}>
          {activePreview && activeNode ? <>
            <div className="fn-diagram-title"><div><p className="fn-overline">{activeTab.label} diagram</p><h3>{activePreview.title}</h3></div><span>{String(activePreview.nodes.length).padStart(2, '0')} nodes</span></div>
            <p className="fn-diagram-summary">{activePreview.summary}</p>
            <DiagramIllustration preview={activePreview} selectedId={activeNode.id} onSelect={setSelectedNodeId} />
            <div className="fn-diagram-detail" key={activeNode.id} aria-live="polite">
              <div className="fn-diagram-detail-item"><span>COMPONENT / {String(activePreview.nodes.findIndex((node) => node.id === activeNode.id) + 1).padStart(2, '0')}</span><h4>{activeNode.label}</h4><p>{activeNode.description}</p></div>
              <div className="fn-diagram-detail-item"><span>PURPOSE</span><p>{activeNode.purpose}</p></div>
              <div className="fn-diagram-detail-item"><span>IN PRACTICE</span><p>{activeNode.example}</p></div>
              <div className="fn-diagram-detail-item fn-related-learning"><span>RELATED LEARNING</span><div className="fn-diagram-service-tags">{detailServices.map((service) => <small key={service}>{service}</small>)}</div><a href={activeNode.related.href}>{activeNode.related.title} <ArrowRight size={13} /></a></div>
            </div>
          </> : <div className="fn-diagram-loading" role="status"><LoaderCircle size={16} className={loading[selected] ? 'fn-spin' : undefined} />{loading[selected] ? 'Loading ' + activeTab.label + ' model…' : 'This model is temporarily unavailable.'}</div>}
          <div className="fn-diagram-footer"><span><i /> From the learning library</span><a href={activeTab.destination}>Open full diagram <ArrowRight size={14} /></a></div>
        </div>
      </div>
    </div>
  </section>
}
