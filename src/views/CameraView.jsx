import { useTelemetryStore } from '../telemetry/telemetryStore.js';

export default function CameraView() {
  const { sensorStatus } = useTelemetryStore();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div className="view-header">
        <span className="view-header__title">Camera</span>
        <span className="view-header__sep" />
        <div className="live-indicator" style={{ color: 'var(--status-warn)' }}>
          <span className="status-dot status-dot--warn" />
          STANDBY
        </div>
        <span className="view-header__spacer" />
        <span className="rate-badge">INTEGRATION PENDING</span>
      </div>

      <div className="camera-layout" style={{ flex: 1 }}>
        {/* Feed area */}
        <div className="camera-feed-area">
          <div className="camera-placeholder">
            <div className="camera-placeholder__frame">
              {/* Camera icon */}
              <svg width="40" height="40" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="1" className="camera-placeholder__icon">
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/>
                <circle cx="12" cy="13" r="4"/>
              </svg>
              <div className="camera-placeholder__text">CAMERA FEED</div>
              <div className="camera-placeholder__sub">
                INTEGRATION PENDING
              </div>
            </div>

            <div style={{
              fontFamily: 'var(--text-mono)',
              fontSize: '10px',
              color: 'var(--text-label)',
              textAlign: 'center',
              maxWidth: '360px',
              lineHeight: '1.6',
            }}>
              Camera hardware interface not yet configured.
              <br />
              This view will host the live camera feed once the
              camera module type and interface (USB / CSI / IP / RTSP / MJPEG)
              have been established.
            </div>
          </div>

          {/* Telemetry overlay placeholder (top-left) */}
          <div style={{
            position: 'absolute',
            top: '16px',
            left: '16px',
            background: 'rgba(7,9,13,0.7)',
            border: '1px solid var(--border-mid)',
            padding: '8px 12px',
            fontFamily: 'var(--text-mono)',
            fontSize: '10px',
            color: 'var(--text-secondary)',
          }}>
            <div style={{ fontSize: '9px', letterSpacing: '0.1em', color: 'var(--text-label)', marginBottom: '6px' }}>
              TELEMETRY OVERLAY
            </div>
            <div style={{ color: 'var(--text-dim)' }}>Speed, position, heading overlay</div>
            <div style={{ color: 'var(--text-dim)' }}>will appear here when integrated</div>
          </div>

          {/* REC indicator placeholder */}
          <div style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontFamily: 'var(--text-mono)',
            fontSize: '10px',
            color: 'var(--text-dim)',
          }}>
            <span style={{
              width: '8px', height: '8px', borderRadius: '50%',
              background: 'var(--status-off)',
            }} />
            REC
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ borderLeft: '1px solid var(--border)', background: 'var(--bg-panel)', overflowY: 'auto' }}>
          <div className="section-header">CAMERA STATUS</div>

          {[
            { label: 'Connection', value: 'NOT CONNECTED', warn: true },
            { label: 'Interface',  value: 'UNKNOWN' },
            { label: 'Resolution', value: 'UNKNOWN' },
            { label: 'FPS',        value: 'UNKNOWN' },
            { label: 'Recording',  value: 'INACTIVE' },
          ].map(({ label, value, warn }) => (
            <div key={label} style={{
              display: 'flex',
              flexDirection: 'column',
              padding: '8px 14px',
              borderBottom: '1px solid var(--border)',
            }}>
              <span style={{ fontFamily: 'var(--text-mono)', fontSize: '9px',
                             color: 'var(--text-label)', textTransform: 'uppercase',
                             letterSpacing: '0.1em', marginBottom: '3px' }}>
                {label}
              </span>
              <span style={{ fontFamily: 'var(--text-mono)', fontSize: '11px',
                             color: warn ? 'var(--status-warn)' : 'var(--text-dim)' }}>
                {value}
              </span>
            </div>
          ))}

          <div style={{ padding: '12px 14px' }}>
            <div style={{
              fontFamily: 'var(--text-mono)',
              fontSize: '9px',
              color: 'var(--text-label)',
              lineHeight: '1.7',
            }}>
              Camera integration will be<br />
              implemented once hardware<br />
              interface is confirmed.
              <br /><br />
              Supported interfaces to add:
              <br />
              • USB / OpenCV
              <br />
              • RTSP stream
              <br />
              • MJPEG over HTTP
              <br />
              • WebRTC
              <br />
              • ESP32-CAM
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
