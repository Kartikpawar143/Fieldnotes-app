import './startup-loader.css'

export function StartupLoader({ exiting }: { exiting: boolean }) {
  return <main className={`startup-loader${exiting ? ' is-exiting' : ''}`} role="status" aria-label="Loading Fieldnotes">
    <div className="startup-loader__content">
      <div className="startup-loader__brand" aria-label="Fieldnotes">
        <span className="startup-loader__mark" aria-hidden="true"><i /><i /><i /></span>
        <span>fieldnotes<span className="startup-loader__period">.</span></span>
      </div>
      <p className="startup-loader__caption">TECHNICAL LEARNING WORKSPACE</p>
      <div className="startup-loader__rule" aria-hidden="true"><span /></div>
      <p className="startup-loader__message">Preparing your workspace</p>
      <div className="startup-loader__track" role="progressbar" aria-label="Starting Fieldnotes" aria-valuemin={0} aria-valuemax={100}>
        <span />
      </div>
    </div>
    <span className="startup-loader__index" aria-hidden="true">FIELDNOTES / READYING SYSTEMS</span>
  </main>
}
