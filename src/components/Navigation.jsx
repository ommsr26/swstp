import { useTelemetryStore } from '../telemetry/telemetryStore.js';

const NAV_ITEMS = [
  { id: 'overview',    label: 'Overview',           icon: '⊞', badge: 'LIVE' },
  { id: 'telemetry',   label: 'Telemetry Analysis', icon: '📈', badge: 'TRACES' },
  { id: 'workspace',   label: 'Custom Workspace',   icon: '⊡', badge: 'CUSTOM' },
  { id: 'diagnostics', label: 'Diagnostics',        icon: '⚡', badge: 'DIAG' },
  { id: 'imu',         label: '3D IMU View',        icon: '⊕' },
  { id: 'map',         label: 'Map / GNSS',         icon: '◉' },
  { id: 'camera',      label: 'Camera',             icon: '⊙', badge: 'STANDBY' },
  { id: 'sessions',    label: 'Sessions',           icon: '≡' },
  { id: 'replay',      label: 'Replay',             icon: '▷' },
  { id: 'system',      label: 'System',             icon: '⊛' },
];

export default function Navigation() {
  const { activeView, setActiveView, sensorStatus, latest, sessionElapsed, mode, sessionId, runCount, activeFaults } = useTelemetryStore();

  const fmtElapsed = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.floor((s % 3600) / 60).toString().padStart(2, '0');
    const sec = (s % 60).toFixed(0).padStart(2, '0');
    return h > 0 ? `${h}:${m}:${sec}` : `${m}:${sec}`;
  };

  const isLive = mode === 'LIVE';

  return (
    <nav className="nav">
      <div className="nav__header">
        <div className="nav__project">IoT Workstation</div>
        <div className="nav__title">Telemetry & Diag</div>
        <div className="nav__mode">
          <span className="nav__mode-dot" style={{
            background: activeFaults.length > 0 ? 'var(--status-warn)' : isLive ? 'var(--status-ok)' : 'var(--status-off)',
            boxShadow: `0 0 6px ${activeFaults.length > 0 ? 'var(--status-warn)' : isLive ? 'var(--status-ok)' : 'transparent'}`,
          }} />
          {activeFaults.length > 0 ? 'FAULTS INJECTED' : isLive ? 'LIVE' : 'PAUSED'}
        </div>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginTop: '6px',
          fontFamily: 'var(--text-mono)',
          fontSize: '9px',
          color: 'var(--text-label)',
          borderTop: '1px solid var(--border)',
          paddingTop: '6px',
        }}>
          <span>SES {sessionId}</span>
          <span>RUN {runCount.toString().padStart(3, '0')}</span>
          <span style={{ color: 'var(--text-primary)' }}>{fmtElapsed(sessionElapsed)}</span>
        </div>
      </div>

      <div className="nav__items">
        <div className="nav__section-label">Engineering Views</div>
        {NAV_ITEMS.map(item => {
          const badge = item.id === 'diagnostics' && activeFaults.length > 0 ? `${activeFaults.length} FAULT`
                      : item.id === 'camera' ? sensorStatus.camera
                      : item.id === 'overview' && isLive ? 'LIVE'
                      : item.badge;
          return (
            <div
              key={item.id}
              className={`nav__item${activeView === item.id ? ' nav__item--active' : ''}`}
              onClick={() => setActiveView(item.id)}
            >
              <span style={{ fontSize: '13px', minWidth: '16px', textAlign: 'center' }}>
                {item.icon}
              </span>
              <span>{item.label}</span>
              {badge && (
                <span className="nav__item-badge" style={
                  item.id === 'diagnostics' && activeFaults.length > 0
                    ? { background: 'var(--status-warn)', color: '#000', fontWeight: 600 }
                    : {}
                }>
                  {badge}
                </span>
              )}
            </div>
          );
        })}
      </div>

      <div className="nav__footer">
        <div className="nav__footer-row">
          <StatusDot status={sensorStatus.gnss} />
          <span>GNSS</span>
          <span style={{ marginLeft: 'auto', color: sensorStatus.gnss === 'FIX' ? 'var(--status-ok)' : 'var(--status-warn)' }}>
            {sensorStatus.gnss}
          </span>
        </div>
        <div className="nav__footer-row">
          <StatusDot status={sensorStatus.imu} />
          <span>IMU</span>
          <span style={{ marginLeft: 'auto', color: sensorStatus.imu === 'ACTIVE' ? 'var(--status-ok)' : 'var(--status-warn)' }}>
            {sensorStatus.imu}
          </span>
        </div>
        {latest && (
          <div className="nav__footer-row" style={{ marginTop: '4px', color: 'var(--text-dim)' }}>
            <span>{latest.system?.battery?.toFixed(0)}% bat</span>
            <span style={{ marginLeft: 'auto' }}>{latest.system?.temperature?.toFixed(0)}°C</span>
          </div>
        )}
      </div>
    </nav>
  );
}

function StatusDot({ status }) {
  const cls = status === 'FIX' || status === 'ACTIVE' || status === 'SYNCED' ? 'ok'
            : status === 'NO_FIX' || status === 'STANDBY' || status === 'WARN' ? 'warn'
            : status === 'OFFLINE' ? 'error'
            : 'off';
  return <span className={`status-dot status-dot--${cls}`} />;
}
