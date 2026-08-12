import { useTelemetryStore, eventLog } from '../telemetry/telemetryStore.js';

const MOCK_SESSIONS = [
  { id: '026', date: '12 Aug 2026', time: '21:48', duration: '08:31', samples: 10220, events: 14, runs: 4 },
  { id: '025', date: '12 Aug 2026', time: '20:12', duration: '15:02', samples: 18040, events: 23, runs: 6 },
  { id: '024', date: '11 Aug 2026', time: '19:44', duration: '06:15', samples: 7500, events: 8,  runs: 2 },
  { id: '023', date: '11 Aug 2026', time: '17:30', duration: '22:47', samples: 27340, events: 37, runs: 9 },
  { id: '022', date: '10 Aug 2026', time: '14:15', duration: '11:20', samples: 13600, events: 19, runs: 5 },
];

export default function SessionsView() {
  const { sessionElapsed, runCount, sessionId } = useTelemetryStore();

  const fmtDuration = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
    const sec = Math.floor(s % 60).toString().padStart(2, '0');
    return h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="view-header">
        <span className="view-header__title">Device Sessions & Test Runs</span>
        <span className="view-header__sep" />
        <span className="view-header__meta">History</span>
        <span className="view-header__spacer" />
        <span className="rate-badge">SESSION LOG</span>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {/* Active Session */}
        {sessionElapsed > 0 && (
          <>
            <div className="section-header">ACTIVE DEVICE SESSION</div>
            <div className="session-item" style={{
              borderLeft: '2px solid var(--accent)',
              background: 'var(--bg-elevated)',
            }}>
              <span className="session-item__num" style={{ color: 'var(--accent)' }}>
                #{sessionId}
              </span>
              <div className="session-item__info">
                <div className="session-item__date">12 Aug 2026 — ACTIVE RUN</div>
                <div className="session-item__meta">
                  Runs: {runCount} · Events: {eventLog.length} · Sampling: 20 Hz
                </div>
              </div>
              <span className="session-item__duration" style={{ color: 'var(--status-ok)' }}>
                {fmtDuration(sessionElapsed)}
              </span>
              <div style={{
                display: 'flex', alignItems: 'center', gap: '5px',
                fontFamily: 'var(--text-mono)', fontSize: '9px', color: 'var(--status-ok)',
              }}>
                <span className="status-dot status-dot--ok" style={{ animation: 'pulse-dot 2s ease-in-out infinite' }} />
                ACTIVE
              </div>
            </div>
          </>
        )}

        {/* Historical sessions */}
        <div className="section-header">HISTORICAL RECORDED SESSIONS</div>
        <div className="sessions-list">
          {MOCK_SESSIONS.map(sess => (
            <div key={sess.id} className="session-item">
              <span className="session-item__num">#{sess.id}</span>
              <div className="session-item__info">
                <div className="session-item__date">{sess.date}</div>
                <div className="session-item__meta">
                  {sess.time} · {sess.samples.toLocaleString()} samples · {sess.events} events · {sess.runs} test runs
                </div>
              </div>
              <span className="session-item__duration">{sess.duration}</span>
              <button className="btn btn--sm" style={{ opacity: 0.5, cursor: 'not-allowed' }}>
                Replay Run
              </button>
            </div>
          ))}
        </div>

        <div style={{
          padding: '16px 20px',
          fontFamily: 'var(--text-mono)',
          fontSize: '10px',
          color: 'var(--text-label)',
          lineHeight: '1.7',
          borderTop: '1px solid var(--border)',
        }}>
          Sessions record device runs, event markers, and multi-sensor telemetry for analysis and replay.
        </div>
      </div>
    </div>
  );
}
