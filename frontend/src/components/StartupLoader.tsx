import './startup-loader.css'

export const STARTUP_DURATION_MS = 820

export function StartupLoader() {
  return <div className="fn-startup-loader" role="status">
    <span className="fn-startup-sr-only">Starting Fieldnotes</span>
    <div className="fn-startup-card" aria-hidden="true">
      <div className="fn-startup-overline"><span>FIELDNOTES / 01</span><span>SYSTEMS STUDY</span></div>
      <div className="fn-startup-brand">
        <span className="fn-startup-mark"><i /><i /><i /></span>
        <span>fieldnotes<span className="fn-startup-period">.</span></span>
      </div>
      <p className="fn-startup-tagline">Understand technology. Think like an engineer.</p>
      <div className="fn-startup-track"><span /></div>
      <div className="fn-startup-caption"><span>Starting your workspace</span><span>PLEASE WAIT</span></div>
    </div>
  </div>
}
