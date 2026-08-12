export default function ReplayView() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="view-header">
        <span className="view-header__title">Replay</span>
        <span className="view-header__sep" />
        <span className="view-header__meta">Session Playback</span>
        <span className="view-header__spacer" />
        <span className="rate-badge">PHASE 6</span>
      </div>

      <div className="replay-empty">
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none"
             stroke="currentColor" strokeWidth="1" style={{ color: 'var(--text-dim)', opacity: 0.5 }}>
          <circle cx="12" cy="12" r="10"/>
          <polygon points="10 8 16 12 10 16 10 8"/>
        </svg>

        <div style={{ textAlign: 'center' }}>
          <div style={{ color: 'var(--text-secondary)', marginBottom: '6px' }}>
            Replay not yet implemented
          </div>
          <div style={{ color: 'var(--text-label)', fontSize: '10px', lineHeight: '1.7' }}>
            Planned for Phase 6 — requires session recording (Phase 5)
            <br />
            Architecture is already replay-ready:
            <br />
            <span style={{ fontFamily: 'var(--text-mono)' }}>ReplayTelemetrySource → TelemetrySource</span>
          </div>
        </div>

        <div style={{
          border: '1px solid var(--border)',
          padding: '12px 20px',
          fontFamily: 'var(--text-mono)',
          fontSize: '10px',
          color: 'var(--text-label)',
          lineHeight: '1.8',
          textAlign: 'left',
          marginTop: '16px',
        }}>
          <div style={{ color: 'var(--text-secondary)', marginBottom: '8px' }}>
            Planned features:
          </div>
          ▷ Session selection<br />
          ▷ Playback timeline with scrubbing<br />
          ▷ Play / Pause / Speed control<br />
          ▷ Synchronized telemetry charts<br />
          ▷ GNSS path replay on map<br />
          ▷ Camera playback sync (if recorded)
        </div>
      </div>
    </div>
  );
}
