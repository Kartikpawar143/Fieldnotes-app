import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowRight, ArrowUp, ArrowUpRight, Check, Cloud, Github, Info, Layers, Network, Route, ShieldCheck, Terminal } from 'lucide-react'
import { HomeVisualShowcase } from './HomeVisualShowcase'
import './home-theme/home.css'

const coursePaths = [
  { number: '01', icon: Terminal, label: 'Linux · systems', title: 'Linux administration and interview preparation', description: 'Build core systems knowledge across 11 topics, then practise with technical questions and a safe terminal simulator.', facts: ['11 topics', '66 questions', 'Command reference'], href: '/linux', action: 'Explore Linux' },
  { number: '02', icon: Cloud, label: 'AWS Cloud · infrastructure', title: 'AWS Cloud architecture and operations', description: 'Study cloud foundations, architecture, security, networking, and operations with diagrams and guided troubleshooting.', facts: ['14 topics', '112 questions', '12 visual diagrams'], href: '/aws', action: 'Explore AWS Cloud' },
  { number: '03', icon: ShieldCheck, label: 'AZ-900 · certification', title: 'Microsoft Azure Fundamentals', description: 'Follow the AZ-900 course through structured sections and original lessons, questions, and timed mock exams.', facts: ['20 sections', '40 lessons', '100 questions'], href: '/azure/az-900', action: 'Open AZ-900 course' },
  { number: '04', icon: Cloud, label: 'Azure · administration', title: 'Azure administration and technical interviews', description: 'Connect Azure services to real administration work through topic guides, visual models, interview practice, and scenarios.', facts: ['14 topics', '84 questions', '8 scenarios'], href: '/azure', action: 'Explore Azure administration' },
]

const departments = [
  { id: '01', type: 'Systems', name: 'Linux Administration', description: 'Understand the operating system beneath modern infrastructure, from processes and permissions to networking and services.', details: ['11 topics', '66 interview questions', 'Commands and terminal practice'], href: '/linux', icon: Terminal },
  { id: '02', type: 'Cloud', name: 'AWS Cloud', description: 'Learn how cloud services fit together, how architecture choices affect reliability, and how to reason through incidents.', details: ['14 topics', '112 interview questions', '12 diagrams · 12 troubleshooting labs'], href: '/aws', icon: Cloud },
  { id: '03', type: 'Cloud', name: 'Microsoft Azure', description: 'Choose between foundational certification study and hands-on administration learning with questions and visual models.', details: ['AZ-900 course', '84 administration questions', '10 diagrams · 8 scenarios'], href: '/azure', icon: ShieldCheck },
]

const processSteps = [
  { number: '01', title: 'Choose a technology', note: 'Start with a system or cloud path.' },
  { number: '02', title: 'Build the model', note: 'Learn concepts with context and examples.' },
  { number: '03', title: 'Trace the architecture', note: 'Follow real services and relationships.' },
  { number: '04', title: 'Practise explaining', note: 'Work through questions and answers.' },
  { number: '05', title: 'Apply your reasoning', note: 'Use troubleshooting labs and scenarios.' },
]

const homeScrollStops = [
  { current: '#hero-section', href: '#departments', destination: 'departments', direction: 'down' },
  { current: '#departments', href: '#learning-paths', destination: 'learning paths', direction: 'down' },
  { current: '#learning-paths', href: '#visual-learning', destination: 'visual learning', direction: 'down' },
  { current: '#visual-learning', href: '#process-title', destination: 'how Fieldnotes works', direction: 'down' },
  { current: '#process-title', href: '#about', destination: 'about Fieldnotes', direction: 'down' },
  { current: '#about', href: '#site-footer', destination: 'the footer', direction: 'down' },
  { current: '#site-footer', href: '#top', destination: 'the top of the page', direction: 'up' },
] as const

const heroLines = {
  first: 'Understand technology.',
  second: 'Think like an engineer.',
}
const typingStepMs = 36
const secondLineDelayMs = heroLines.first.length * typingStepMs + 110
const cursorDelayMs = secondLineDelayMs + heroLines.second.length * typingStepMs

function TypewriterLine({ text, className, delayMs = 0, cursor = false }: { text: string; className: string; delayMs?: number; cursor?: boolean }) {
  const characters = Array.from(text)
  const [visibleCount, setVisibleCount] = useState(0)

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisibleCount(characters.length)
      return
    }
    const timers = characters.map((_, index) => window.setTimeout(
      () => setVisibleCount((current) => Math.max(current, index + 1)),
      delayMs + index * typingStepMs,
    ))
    return () => timers.forEach(window.clearTimeout)
  }, [text, delayMs])

  return <span className={className} aria-hidden="true">{characters.map((character, index) =>
    <span className={`fn-type-character${index < visibleCount ? ' is-visible' : ''}`} key={`${character}-${index}`}>{character}</span>,
  )}{cursor && <span className="fn-type-caret" style={{ animationDelay: `${cursorDelayMs}ms` }} />}</span>
}

function FieldnotesMark() {
  return <span className="fn-mark" aria-hidden="true"><span /><span /><span /></span>
}

function HomeHeader() {
  const [open, setOpen] = useState(false)
  const [activeSection, setActiveSection] = useState<string | null>(null)
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [open])

  useEffect(() => {
    let frame = 0
    const sectionIds = ['departments', 'learning-paths', 'visual-learning', 'process-title', 'about']
    const sections = sectionIds.map((id) => document.getElementById(id)).filter((section): section is HTMLElement => section instanceof HTMLElement)
    const updateActiveSection = () => {
      frame = 0
      const headerBottom = document.querySelector('.fn-header')?.getBoundingClientRect().bottom ?? 0
      const threshold = headerBottom + 52
      let currentSection: string | null = null
      sections.forEach((section) => {
        if (section.getBoundingClientRect().top <= threshold) currentSection = `#${section.id}`
      })
      setActiveSection((current) => current === currentSection ? current : currentSection)
    }
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updateActiveSection)
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    updateActiveSection()
    return () => {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      if (frame) window.cancelAnimationFrame(frame)
    }
  }, [])

  return <header className="fn-header">
    <div className="fn-header-inner">
      <a href="#top" className="fn-wordmark" aria-label="Fieldnotes home" onClick={close}><FieldnotesMark /><span>fieldnotes<span className="fn-period">.</span></span></a>
      <button className="fn-menu-toggle" type="button" aria-expanded={open} aria-controls="fn-primary-nav" aria-label={open ? 'Close navigation' : 'Open navigation'} onClick={() => setOpen((value) => !value)}>
        <span className={`fn-menu-icon${open ? ' is-open' : ''}`} aria-hidden="true"><span className="fn-menu-bars"><i /><i /></span></span>
      </button>
      {open && <button className="fn-nav-backdrop" type="button" aria-label="Close navigation" onClick={close} />}
      <nav className={'fn-nav' + (open ? ' is-open' : '')} id="fn-primary-nav" aria-label="Main navigation">
        <a href="#departments" aria-label="Departments" aria-current={activeSection === '#departments' ? 'location' : undefined} onClick={close}><Layers size={17} aria-hidden="true" /><span>Departments</span></a>
        <a href="#learning-paths" aria-label="Learning paths" aria-current={activeSection === '#learning-paths' ? 'location' : undefined} onClick={close}><Route size={17} aria-hidden="true" /><span>Learning paths</span></a>
        <a href="#visual-learning" aria-label="Visual learning" aria-current={activeSection === '#visual-learning' ? 'location' : undefined} onClick={close}><Network size={17} aria-hidden="true" /><span>Visual learning</span></a>
        <a href="#about" aria-label="About" aria-current={activeSection === '#about' ? 'location' : undefined} onClick={close}><Info size={17} aria-hidden="true" /><span>About</span></a>
        <a className="fn-nav-action" href="#learning-paths" onClick={close}>Explore learning <ArrowUpRight size={15} /></a>
        <section className="fn-mobile-explore" aria-label="Explore Fieldnotes">
          <div className="fn-mobile-explore-copy">
            <span className="fn-mobile-menu-label">EXPLORE</span>
            <p>Browse learning paths, diagrams, and practical material.</p>
            <a href="/linux" onClick={close}>Start learning <ArrowRight size={14} /></a>
          </div>
        </section>
        <div className="fn-mobile-menu-art" aria-hidden="true">
          <svg viewBox="0 0 300 160" fill="none" preserveAspectRatio="xMidYMid meet">
            <g stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 131 32 115l25 8 31-18 23 8 24-17 23 9 26-19 22 7 27-21 25 9 34-18" strokeOpacity=".18" />
              <path d="M5 145 35 128l25 8 29-17 23 9 25-18 24 10 27-18 22 8 26-21 25 9 34-18" strokeOpacity=".11" />
              <path d="M152 83h25l19-13m-44 31h18l18-12m36-20 18 10" strokeDasharray="2 5" strokeOpacity=".42" />
              <path d="M177 83h10m-10 18h10" strokeOpacity=".25" />
              <path d="m225 27 29 17-29 17-29-17 29-17Z" strokeOpacity=".54" />
              <path d="M196 44v44l29 17 29-17V44m-58 44 29-17 29 17m-29-27v44" strokeOpacity=".43" />
              <path d="m270 91 20 12-20 12-20-12 20-12Z" strokeOpacity=".34" />
              <path d="M250 103v28l20 12 20-12v-28m-40 28 20-12 20 12m-20-28v40" strokeOpacity=".27" />
              <path d="M35 52h118a5 5 0 0 1 5 5v59a5 5 0 0 1-5 5H35a5 5 0 0 1-5-5V57a5 5 0 0 1 5-5Z" fill="#0b1117" fillOpacity=".82" strokeOpacity=".68" />
              <path d="M30 66h128m-116-8h3m6 0h3m6 0h3" strokeOpacity=".42" />
              <path d="m47 82 9 6-9 6m17 0h13" strokeWidth="1.6" strokeOpacity=".84" />
              <path d="M158 84h12l14-10" strokeOpacity=".38" />
            </g>
            <circle cx="177" cy="83" r="2" fill="currentColor" fillOpacity=".7" />
            <circle cx="184" cy="101" r="2" fill="currentColor" fillOpacity=".56" />
            <circle cx="242" cy="69" r="2" fill="currentColor" fillOpacity=".56" />
          </svg>
        </div>
        <div className="fn-mobile-menu-footer">
          <span>v1.0.0</span>
          <a href="https://github.com/Kartikpawar143/Fieldnotes-app" target="_blank" rel="noreferrer"><Github size={13} /> View on GitHub</a>
        </div>
      </nav>
    </div>
  </header>
}

function useScrollReveals() {
  const pageRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const page = pageRef.current
    if (!page) return

    let typingTimer: number | undefined
    const finishHeroTyping = () => {
      page.classList.add('fn-type-complete')
      if (typingTimer !== undefined) window.clearTimeout(typingTimer)
    }
    typingTimer = window.setTimeout(finishHeroTyping, cursorDelayMs + 180)
    const cleanupTyping = () => {
      if (typingTimer !== undefined) window.clearTimeout(typingTimer)
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
      finishHeroTyping()
      return cleanupTyping
    }

    const revealItems = page.querySelectorAll<HTMLElement>('[data-scroll-reveal]')
    if (!revealItems.length) return cleanupTyping

    page.classList.add('fn-scroll-ready')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return
        entry.target.setAttribute('data-visible', '')
        observer.unobserve(entry.target)
      })
    }, { threshold: 0.12, rootMargin: '0px' })

    revealItems.forEach((item) => observer.observe(item))
    return () => {
      observer.disconnect()
      cleanupTyping()
    }
  }, [])

  return pageRef
}

function SectionHeading({ number, label, title, description, headingId }: { number: string; label: string; title: string; description?: string; headingId?: string }) {
  return <div className="fn-section-head" data-scroll-reveal>
    <div><div className="fn-section-meta"><span>{number}</span><p className="fn-eyebrow">{label}</p></div><h2 id={headingId}>{title}</h2></div>
    {description && <p className="fn-section-description">{description}</p>}
  </div>
}

function HomeScrollCue() {
  const [activeStop, setActiveStop] = useState(0)
  const [isDocked, setIsDocked] = useState(false)
  const [isFooterVisible, setIsFooterVisible] = useState(false)

  useEffect(() => {
    let frame = 0
    const updatePosition = () => {
      frame = 0
      const headerBottom = document.querySelector('.fn-header')?.getBoundingClientRect().bottom ?? 0
      const threshold = headerBottom + 48
      let nextStop = 0

      homeScrollStops.forEach((stop, index) => {
        const element = document.querySelector(stop.current)
        if (element && element.getBoundingClientRect().top <= threshold) nextStop = index
      })

      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        nextStop = homeScrollStops.length - 1
      }

      setActiveStop((current) => current === nextStop ? current : nextStop)
      const shouldDock = window.scrollY > 24
      setIsDocked((current) => current === shouldDock ? current : shouldDock)
    }
    const scheduleUpdate = () => {
      if (!frame) frame = window.requestAnimationFrame(updatePosition)
    }

    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    updatePosition()

    const footer = document.querySelector<HTMLElement>('#site-footer')
    const footerObserver = footer && 'IntersectionObserver' in window
      ? new IntersectionObserver(([entry]) => setIsFooterVisible(entry.isIntersecting), { rootMargin: '0px 0px 144px 0px' })
      : undefined
    if (footer) footerObserver?.observe(footer)

    return () => {
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      if (frame) window.cancelAnimationFrame(frame)
      footerObserver?.disconnect()
    }
  }, [])

  if (isFooterVisible) return null

  const stop = homeScrollStops[activeStop]
  const isUp = stop.direction === 'up'
  return <a
    className={`fn-scroll-cue${isDocked ? ' is-docked' : ''}${isUp ? ' is-up' : ''}`}
    href={stop.href}
    aria-label={isUp ? 'Back to the top of the homepage' : `Scroll down to ${stop.destination}`}
    onClick={() => setIsDocked(true)}
  >
    <span className="fn-scroll-cue-label" aria-hidden="true">{isUp ? 'Back to top' : activeStop === 0 ? 'Scroll to explore' : 'Next section'}</span>
    <span className="fn-scroll-cue-icon" aria-hidden="true">{isUp ? <ArrowUp size={15} strokeWidth={1.8} /> : <ArrowDown size={15} strokeWidth={1.8} />}</span>
  </a>
}

export function FieldnotesHomePage() {
  const pageRef = useScrollReveals()
  return <div className="home-platform" id="top" ref={pageRef}>
    <div className="fn-site-video-layer" aria-hidden="true"><video className="fn-site-video" autoPlay muted loop playsInline preload="metadata"><source src="/videos/motionsites-background-9c9750ac.mp4" type="video/mp4" /></video><div className="fn-site-video-overlay" /></div>
    <a className="fn-skip-link" href="#main-content">Skip to content</a>
    <HomeHeader />
    <main id="main-content">
      <section className="fn-hero" id="hero-section">
        <div className="fn-container fn-hero-grid">
          <div className="fn-hero-copy fn-hero-copy-centered">
            <p className="fn-eyebrow fn-hero-eyebrow"><span className="fn-eyebrow-mark" aria-hidden="true" />Fieldnotes / Technical learning</p>
            <h1 aria-label={`${heroLines.first} ${heroLines.second}`}><TypewriterLine text={heroLines.first} className="fn-hero-line" /><TypewriterLine text={heroLines.second} className="fn-hero-line-emphasis" delayMs={secondLineDelayMs} cursor /></h1>
            <p className="fn-hero-lead">Study real systems through clear concepts, architecture diagrams, and practical interview work.</p>
            <div className="fn-hero-actions"><a className="fn-button-primary" href="#learning-paths">Explore learning <ArrowRight size={16} /></a><a className="fn-button-secondary" href="#visual-learning">Explore visual learning <ArrowDown size={15} /></a></div>
            <p className="fn-hero-note"><Check size={15} /> Linux, AWS Cloud, and Microsoft Azure learning paths</p>
          </div>
        </div>
      </section>
      <HomeScrollCue />

      <section className="fn-departments fn-container" id="departments" aria-labelledby="departments-title">
        <SectionHeading number="01" label="Department directory" title="Start with a system worth understanding." description="Three technical areas. Four focused paths. Start wherever your work or curiosity leads." headingId="departments-title" />
        <div className="fn-department-gallery">
          {departments.map(({ id, type, name, description, details, href }, index) => <a className={`fn-department-card fn-department-card-${index + 1}`} href={href} key={id}>
            <span className="fn-department-art" aria-hidden="true">
              {index === 0 ? <svg viewBox="0 0 440 280"><defs><linearGradient id="server-metal" x2="1" y2="1"><stop stopColor="#b3eaf2" stopOpacity=".8"/><stop offset="1" stopColor="#427180" stopOpacity=".18"/></linearGradient></defs><ellipse cx="223" cy="238" rx="142" ry="18" fill="#071016"/><g stroke="url(#server-metal)" strokeWidth="2" fill="#10202a"><path d="M125 66 249 28l88 48-126 42z"/><path d="M125 66v145l86 49V118z"/><path d="M211 118v142l126-65V76z"/><path d="m125 108 86 49 126-65M125 151l86 50 126-66" fill="none"/><path d="m150 80 56 31v31l-56-32zM150 127l56 32v30l-56-32zM150 173l56 32v30l-56-32z" fill="#0a141b"/><g fill="#8ad6a2" stroke="none"><circle cx="164" cy="101" r="3"/><circle cx="164" cy="149" r="3"/><circle cx="164" cy="195" r="3"/></g><path d="m230 130 82-42M230 145l82-42M230 160l82-42" stroke="#719eaa" opacity=".55"/></g></svg> : index === 1 ? <svg viewBox="0 0 440 280"><ellipse cx="220" cy="235" rx="150" ry="17" fill="#071016"/><g fill="none" stroke="#82d5e7"><path d="M90 160 185 85 305 125 220 205zM185 85v86l120-46M90 160v-56l95-66M220 205v-80" opacity=".55"/><path d="M134 137 185 111l66 22-53 31z" strokeWidth="2"/><path d="M118 168 220 220 328 166" opacity=".4"/></g><g fill="#142833" stroke="#9edce8" strokeWidth="1.5"><path d="m175 68 34-20 32 18-34 21z"/><path d="M175 68v42l32 19V87z"/><path d="M207 87v42l34-19V66z"/><path d="m273 128 29-17 28 16-29 18z"/><path d="M273 128v34l28 17v-34z"/><path d="M301 145v34l29-17v-35z"/></g><g fill="#b6edf5"><circle cx="90" cy="104" r="4"/><circle cx="328" cy="166" r="4"/><circle cx="185" cy="85" r="4"/></g><path d="M103 103q42-48 79-18m121 40q28 5 25 41" fill="none" stroke="#d7b77c" strokeDasharray="3 7"/></svg> : <svg viewBox="0 0 440 280"><ellipse cx="220" cy="236" rx="148" ry="17" fill="#071016"/><g fill="none" stroke="#79cfe2" strokeWidth="2"><path d="M91 157 173 94l91 31 83-45M91 157l91 46 82-78 88 36M173 94v63l91 46v-78M264 125l83-45v81l-83 42"/><path d="m116 158 57-43 61 22-58 43z" fill="#142833"/><path d="M176 114v46l58 31v-54zM234 137v54l58-31v-46z" fill="#0e1d26"/></g><g stroke="#b1eaf2" fill="#172a34"><path d="m302 77 25-15 26 15-26 15z"/><path d="M302 77v36l25 14V92z"/><path d="M327 92v35l26-14V77z"/></g><g fill="#d9ba80"><circle cx="91" cy="157" r="4"/><circle cx="347" cy="80" r="4"/><circle cx="264" cy="125" r="4"/></g><path d="M91 157q39-63 82-63m91 31q39-28 83-51" stroke="#b6edf5" fill="none" strokeDasharray="2 8"/></svg>}
            </span>
            <span className="fn-department-card-top"><span>{id} / {type}</span></span>
            <span className="fn-department-card-arrow" aria-hidden="true"><ArrowUpRight size={19}/></span>
            <span className="fn-department-card-copy"><strong>{name}</strong><span>{description}</span><small>{details.join('  ·  ')}</small></span>
          </a>)}
        </div>
      </section>

      <section className="fn-pathways fn-container" id="learning-paths" aria-labelledby="paths-title">
        <SectionHeading number="02" label="Learning paths" title="Follow the question you came with." description="Each path connects study, diagrams, and practice in the place where they belong." headingId="paths-title" />
        <div className="fn-pathway-list">
          {coursePaths.map(({ number, icon: Icon, label, title, description, facts, href, action }) => <article className="fn-pathway-row" data-scroll-reveal key={number}>
            <div className="fn-pathway-marker" aria-hidden="true"><Icon size={21} strokeWidth={1.5} /><span>{number}</span></div>
            <div className="fn-pathway-copy"><p className="fn-overline">{label}</p><h3>{title}</h3><p>{description}</p><ul>{facts.map((fact) => <li key={fact}>{fact}</li>)}</ul></div>
            <a className="fn-pathway-link" href={href}>{action} <ArrowRight size={15} /></a>
          </article>)}
        </div>
      </section>

      <HomeVisualShowcase />

      <section className="fn-process fn-container" aria-labelledby="process-title">
        <SectionHeading number="04" label="How Fieldnotes works" title="Build understanding in a useful order." description="Move from the concept to the system, then explain what you have learned." headingId="process-title" />
        <ol className="fn-process-list">
          {processSteps.map((step, index) => <li className="fn-process-step" data-scroll-reveal style={{ transitionDelay: `${index * 65}ms` }} key={step.number}><span className="fn-step-number">{step.number}</span><div><h3>{step.title}</h3><p>{step.note}</p></div></li>)}
        </ol>
      </section>

      <section className="fn-about fn-container" id="about" aria-labelledby="about-title">
        <div className="fn-about-copy" data-scroll-reveal><h2 id="about-title">Knowledge you can use when the question changes.</h2><p>Technical work asks you to connect details, explain trade-offs, and make a decision with the evidence at hand. Fieldnotes brings those habits into the way you study.</p><a className="fn-inline-link" href="#learning-paths">Find your learning path <ArrowRight size={15} /></a></div>
        <ul className="fn-strength-list">
          <li data-scroll-reveal><span>01</span><div><h3>Explanations with context</h3><p>Understand why a service or concept matters in a working system.</p></div></li>
          <li data-scroll-reveal><span>02</span><div><h3>Architecture you can inspect</h3><p>Trace relationships through interactive visual models.</p></div></li>
          <li data-scroll-reveal><span>03</span><div><h3>Practice that builds judgment</h3><p>Use interview questions and troubleshooting work to explain your reasoning.</p></div></li>
          <li data-scroll-reveal><span>04</span><div><h3>Structured study</h3><p>Move through topic guides, lessons, and review at your own pace.</p></div></li>
        </ul>
      </section>
    </main>

    <footer className="fn-footer" id="site-footer">
      <div className="fn-container fn-footer-main">
        <div className="fn-footer-brand"><a className="fn-wordmark" href="#top"><FieldnotesMark /><span>fieldnotes<span className="fn-period">.</span></span></a><p>Thoughtful preparation for technical work.</p></div>
        <div className="fn-footer-col"><h2>Departments</h2><a href="/linux">Linux Administration</a><a href="/aws">AWS Cloud</a><a href="/azure">Azure Administration</a></div>
        <div className="fn-footer-col"><h2>Learning resources</h2><a href="/linux/visual-learning">Linux visual learning</a><a href="/aws/visual-learning">AWS visual learning</a><a href="/azure/visual-learning">Azure visual learning</a><a href="/azure/az-900">AZ-900 course</a></div>
        <div className="fn-footer-col"><h2>About</h2><a href="#about">The Fieldnotes approach</a><a href="#learning-paths">Explore learning paths</a></div>
      </div>
      <div className="fn-container fn-footer-base"><span>© 2026 Fieldnotes</span><span className="fn-footer-credit" data-scroll-reveal>Created by Kartik Pawar</span><a href="#top">Back to top ↑</a></div>
    </footer>
  </div>
}
