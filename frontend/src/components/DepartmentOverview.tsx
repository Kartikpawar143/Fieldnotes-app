import type { LucideIcon } from 'lucide-react'
import { ArrowDownRight, ArrowRight, ChevronRight } from 'lucide-react'
import type { Navigate } from '../lib/navigation'
import { getContinueLearningPath, type LearningDepartment } from '../lib/learningProgress'
import './department-overview.css'

export interface DepartmentOverviewTopic {
  id: string
  name: string
  description: string
  path: string
  questionCount: number
  levels?: string[]
}

export interface DepartmentOverviewStat { label: string; value: number | string; note: string }
export interface DepartmentOverviewFeature { title: string; description: string; icon: LucideIcon; path: string; action: string }
export interface DepartmentOverviewStep { title: string; description: string; path: string; link: string }

export interface DepartmentOverviewProps {
  department: string
  eyebrow: string
  title: string
  description: string
  learningLevel: string
  audience: string
  objective: string
  icon: LucideIcon
  statistics: DepartmentOverviewStat[]
  topics: DepartmentOverviewTopic[]
  features: DepartmentOverviewFeature[]
  roadmap: DepartmentOverviewStep[]
  workflow: DepartmentOverviewStep[]
  primaryPath: string
  questionPath: string
  finalTitle: string
  finalDescription: string
  navigate: Navigate
  onStartTimedExam?: () => void
  secondaryPath?: { eyebrow: string; title: string; description: string; path: string; action: string; facts?: string[] }
  notice?: string
  progressDepartment?: LearningDepartment
}

export function DepartmentOverview({ department, eyebrow, title, description, learningLevel, audience, objective, icon: DepartmentIcon, statistics, topics, features, roadmap, workflow, primaryPath, questionPath, finalTitle, finalDescription, navigate, onStartTimedExam, secondaryPath, notice, progressDepartment }: DepartmentOverviewProps) {
  const move = (path: string) => navigate(path)
  const questionCount = statistics.find((stat) => stat.label.toLowerCase().includes('question'))?.value
  const continuePath = progressDepartment ? getContinueLearningPath(progressDepartment) : null
  return <div className="department-overview">
    <header className="department-overview-hero">
      <div className="department-overview-copy">
        <div className="department-overview-eyebrow"><span />{eyebrow}</div>
        <h1>{title}<span>.</span></h1>
        <p className="department-overview-lede">{description}</p>
        <div className="department-overview-meta"><span><small>LEVEL</small>{learningLevel}</span><span><small>FOR</small>{audience}</span></div>
        <div className="department-overview-actions"><button className="button-primary" onClick={() => move(primaryPath)}>Start learning <ArrowRight size={15} /></button><button className="department-overview-secondary-action" onClick={() => move(questionPath)}>Explore questions <ArrowDownRight size={15} /></button>{continuePath && <button className="department-overview-secondary-action" onClick={() => move(continuePath)}>Continue learning <ArrowRight size={15} /></button>}</div>
      </div>
      <aside className="department-overview-identity" aria-label={`${department} learning objective`}>
        <div className="department-overview-identity-top"><span>{department.toUpperCase()} / FIELD GUIDE</span><DepartmentIcon size={25} strokeWidth={1.45} /></div>
        <div className="department-overview-identity-rule" /><small>WHAT YOU WILL BE ABLE TO DO</small><p>{objective}</p><span className="department-overview-identity-index">01 — 06</span>
      </aside>
    </header>

    {notice && <div className="department-overview-notice">{notice}</div>}
    {secondaryPath && <section className="department-overview-secondary-path" aria-label={secondaryPath.eyebrow}>
      <div className="department-overview-secondary-mark"><DepartmentIcon size={18} /></div>
      <div className="department-overview-secondary-copy"><span>{secondaryPath.eyebrow}</span><h2>{secondaryPath.title}</h2><p>{secondaryPath.description}</p>{secondaryPath.facts?.length ? <div className="department-overview-facts">{secondaryPath.facts.map((fact) => <span key={fact}>{fact}</span>)}</div> : null}</div>
      <button type="button" onClick={() => move(secondaryPath.path)}>{secondaryPath.action}<ArrowRight size={15} /></button>
    </section>}

    <section className="department-overview-stats" aria-label={`${department} learning resources`}>
      {statistics.map((stat) => <div className="department-overview-stat" key={stat.label}><strong>{stat.value}</strong><span>{stat.label}</span><small>{stat.note}</small></div>)}
    </section>

    <section className="department-overview-section department-overview-topics" id="department-topics">
      <div className="department-overview-section-heading"><div><span>01 / THE SUBJECT</span><h2>What you’ll learn</h2></div><small>{String(topics.length).padStart(2, '0')} TOPICS</small></div>
      <div className="department-overview-topic-list">{topics.map((topic, index) => <button className="department-overview-topic" key={topic.id} type="button" onClick={() => move(topic.path)}>
        <span className="department-overview-topic-number">{String(index + 1).padStart(2, '0')}</span>
        <span className="department-overview-topic-copy"><b>{topic.name}</b><small>{topic.description}</small>{topic.levels?.length ? <em>{topic.levels.join(' · ')}</em> : null}</span>
        <span className="department-overview-topic-count"><b>{topic.questionCount}</b><small>QUESTIONS</small></span><ChevronRight className="department-overview-topic-arrow" size={16} />
      </button>)}</div>
    </section>

    <section className="department-overview-section department-overview-features">
      <div className="department-overview-section-heading"><div><span>02 / THE WORKBENCH</span><h2>Ways to study</h2></div><small>{String(features.length).padStart(2, '0')} RESOURCES</small></div>
      <div className="department-overview-feature-list">{features.map((feature, index) => { const FeatureIcon = feature.icon; return <button type="button" className="department-overview-feature" key={feature.title} onClick={() => move(feature.path)}>
        <span className="department-overview-feature-index">{String(index + 1).padStart(2, '0')}</span><FeatureIcon size={18} strokeWidth={1.6} /><span className="department-overview-feature-copy"><b>{feature.title}</b><small>{feature.description}</small></span><span className="department-overview-feature-action">{feature.action}<ArrowRight size={14} /></span>
      </button>})}</div>
    </section>

    <section className="department-overview-test" aria-labelledby="department-overview-test-title">
      <div className="department-overview-test-copy"><span>03 / CHECK YOUR UNDERSTANDING</span><h2 id="department-overview-test-title">Test your knowledge</h2><p>Take a timed short-answer exam using original questions from this department. Review reference answers when you finish.</p></div>
      <div className="department-overview-test-action"><div className="department-overview-test-count"><strong>{questionCount ?? '—'}</strong><span>QUESTIONS TO PRACTISE</span></div>
        <button type="button" onClick={onStartTimedExam ?? (() => move(questionPath))}>{onStartTimedExam ? 'Start timed practice exam' : 'Open question practice'} <ArrowRight size={15} /></button></div>
    </section>

    <section className="department-overview-section department-overview-roadmap">
      <div className="department-overview-section-heading"><div><span>04 / A SUGGESTED ROUTE</span><h2>Build knowledge in order</h2></div><small>START WITH THE BASICS</small></div>
      <ol className="department-overview-roadmap-list">{roadmap.map((step, index) => <li key={step.title}><button type="button" onClick={() => move(step.path)}><span>{String(index + 1).padStart(2, '0')}</span><b>{step.title}</b><small>{step.description}</small><em>{step.link}<ArrowRight size={13} /></em></button></li>)}</ol>
    </section>

    <section className="department-overview-section department-overview-workflow">
      <div className="department-overview-workflow-intro"><span>05 / HOW TO USE FIELDNOTES</span><h2>Turn a topic into a clear answer.</h2><p>Move through the material actively: connect the concept to a system, then explain the decision you would make.</p></div>
      <ol>{workflow.map((step, index) => <li key={step.title}><span>{String(index + 1).padStart(2, '0')}</span><div><b>{step.title}</b><small>{step.description}</small></div><button type="button" aria-label={step.link} onClick={() => move(step.path)}><ArrowRight size={15} /></button></li>)}</ol>
    </section>

    <section className="department-overview-final-cta"><div><span>{department.toUpperCase()} / BEGIN HERE</span><h2>{finalTitle}</h2><p>{finalDescription}</p></div><div><button className="button-primary" onClick={() => move(primaryPath)}>Start learning <ArrowRight size={15} /></button><button className="department-overview-secondary-action" onClick={() => move(questionPath)}>Browse all questions <ArrowRight size={15} /></button></div></section>
  </div>
}
