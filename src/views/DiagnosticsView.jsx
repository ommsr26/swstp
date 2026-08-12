import React, { useState } from 'react';
import { useTelemetryStore, EXPECTED_RATES } from '../telemetry/telemetryStore.js';

export default function DiagnosticsView() {
  const { latest, sensorStatus, dataQuality, activeFaults } = useTelemetryStore();
  const [activeTab, setActiveTab] = useState('health');
  const [testResults, setTestResults] = useState(null);
  const [isTesting, setIsTesting] = useState(false);

  const g = latest?.gnss;
  const imu = latest?.imu;

  const runSelfTest = (targetSensor) => {
    setIsTesting(true);
    setTestResults({ sensor: targetSensor, status: 'RUNNING', steps: [] });

    const tests = {
      IMU: [
        { name: '1. I2C Bus Communication', pass: !activeFaults.includes('IMU_DISCONNECT') },
        { name: '2. Device ID Register (WHO_AM_I = 0x71)', pass: !activeFaults.includes('IMU_DISCONNECT') },
        { name: '3. Accelerometer Self-Test Trigger', pass: !activeFaults.includes('IMU_DISCONNECT') },
        { name: '4. Gyroscope Zero-Rate Bias Check', pass: !activeFaults.includes('GYRO_BIAS') },
        { name: '5. Magnetometer Communication (AK8963)', pass: !activeFaults.includes('IMU_DISCONNECT') },
        { name: '6. Die Temperature Sensor Response', pass: true },
        { name: '7. Noise Floor Evaluation', pass: !activeFaults.includes('SENSOR_NOISE') },
      ],
      GNSS: [
        { name: '1. UART Serial Baud Rate Synchronization (115200)', pass: true },
        { name: '2. NMEA Sentence Checksum Verification', pass: true },
        { name: '3. Satellite Signal Lock Count (>= 7)', pass: !activeFaults.includes('GNSS_NO_FIX') },
        { name: '4. Horizontal Dilution of Precision (HDOP < 2.0)', pass: !activeFaults.includes('GNSS_NO_FIX') },
        { name: '5. Time-to-First-Fix (TTFF) Baseline', pass: !activeFaults.includes('GNSS_NO_FIX') },
      ],
      RTC: [
        { name: '1. DS3231 I2C Address Verification (0x68)', pass: true },
        { name: '2. Monotonic Epoch Clock Advance', pass: !activeFaults.includes('RTC_DRIFT') },
        { name: '3. Internal TCXO Temperature Compensation', pass: true },
      ],
      COMMS: [
        { name: '1. Packet Sequence Counter Continuity', pass: dataQuality.packetLossPct < 10 },
        { name: '2. Transport Packet Loss (< 5.0%)', pass: dataQuality.packetLossPct < 5 },
        { name: '3. Transport Jitter (< 5.0 ms)', pass: dataQuality.jitterMs < 5 },
        { name: '4. Payload JSON CRC Validity', pass: dataQuality.invalidPackets === 0 },
      ],
    };

    const targetSteps = tests[targetSensor] || [];
    let currentStep = 0;

    const interval = setInterval(() => {
      if (currentStep < targetSteps.length) {
        const step = targetSteps[currentStep];
        setTestResults((prev) => ({
          ...prev,
          steps: [...prev.steps, step],
        }));
        currentStep++;
      } else {
        clearInterval(interval);
        const allPass = targetSteps.every((s) => s.pass);
        setTestResults((prev) => ({
          ...prev,
          status: allPass ? 'PASS' : 'FAIL',
        }));
        setIsTesting(false);
      }
    }, 350);
  };

  const toggleFault = (faultId) => {
    const telemetrySource = window.__telemetrySource;
    if (telemetrySource && typeof telemetrySource.toggleFault === 'function') {
      telemetrySource.toggleFault(faultId);
    }
  };

  // Safe data age string formatting (guarantee never NaN)
  const formatDataAge = (ageMs) => {
    if (ageMs == null || isNaN(ageMs)) return '—';
    if (ageMs < 1) return '<1 ms';
    return `${ageMs} ms`;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header Bar */}
      <div className="view-header">
        <span className="view-header__title">Hardware Diagnostics & Sensor Quality</span>
        <span className="view-header__sep" />
        <div className={`live-indicator live-indicator--${activeFaults.length > 0 ? 'warn' : 'ok'}`}>
          <span className={`status-dot status-dot--${activeFaults.length > 0 ? 'warn' : 'ok'}`} />
          {activeFaults.length > 0 ? `${activeFaults.length} FAULT(S) INJECTED` : 'SIMULATED SYSTEMS HEALTHY'}
        </div>
        <span className="view-header__spacer" />
        <div className="tabs">
          <div className={`tab${activeTab === 'health' ? ' tab--active' : ''}`} onClick={() => setActiveTab('health')}>
            Sensor Health & Data Quality
          </div>
          <div className={`tab${activeTab === 'tests' ? ' tab--active' : ''}`} onClick={() => setActiveTab('tests')}>
            Sensor Self-Tests
          </div>
          <div className={`tab${activeTab === 'faults' ? ' tab--active' : ''}`} onClick={() => setActiveTab('faults')}>
            Fault Injection Testing
          </div>
          <div className={`tab${activeTab === 'contract' ? ' tab--active' : ''}`} onClick={() => setActiveTab('contract')}>
            Hardware Contract
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '16px', background: 'var(--bg-base)' }}>

        {/* ── TAB 1: SENSOR HEALTH & DATA QUALITY METRICS ───────── */}
        {activeTab === 'health' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

            <div className="section-header">SENSOR HARDWARE HEALTH STATUS [SIMULATED]</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>

              {/* IMU Card */}
              <div className="panel" style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span className="panel__title">IMU (MPU-9250 REFERENCE)</span>
                  <span className={`status-text--${sensorStatus.imu === 'ACTIVE' ? 'ok' : 'warn'}`}>
                    ● {sensorStatus.imu}
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--text-mono)', fontSize: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>Update Rate: <span style={{ color: 'var(--text-primary)' }}>{dataQuality.actualHz} Hz ({EXPECTED_RATES.imu} Hz expected)</span></div>
                  <div>Data Age: <span style={{ color: 'var(--text-primary)' }}>{formatDataAge(dataQuality.lastUpdateMs)}</span></div>
                  <div>Magnitude: <span style={{ color: 'var(--text-primary)' }}>{imu?.accel_magnitude?.toFixed(2) ?? '—'} m/s²</span></div>
                  <div>Validity: <span style={{ color: imu?.valid ? 'var(--status-ok)' : 'var(--status-error)' }}>{imu?.valid ? 'VALID ✓' : 'INVALID ✕'}</span></div>
                </div>
              </div>

              {/* GNSS Card */}
              <div className="panel" style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span className="panel__title">GNSS / GPS RECEIVER</span>
                  <span className={`status-text--${sensorStatus.gnss === 'FIX' ? 'ok' : 'warn'}`}>
                    ● {sensorStatus.gnss}
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--text-mono)', fontSize: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>Satellites: <span style={{ color: g?.satellites >= 7 ? 'var(--status-ok)' : 'var(--status-warn)' }}>{g?.satellites ?? '—'} sats</span></div>
                  <div>HDOP: <span style={{ color: 'var(--text-primary)' }}>{g?.hdop?.toFixed(2) ?? '—'}</span></div>
                  <div>Coordinates: <span style={{ color: 'var(--text-primary)' }}>{g?.lat ? `${g.lat.toFixed(4)}, ${g.lon.toFixed(4)}` : '—'}</span></div>
                  <div>Validity: <span style={{ color: g?.valid ? 'var(--status-ok)' : 'var(--status-warn)' }}>{g?.valid ? 'FIX LOCK ✓' : 'NO FIX ✕'}</span></div>
                </div>
              </div>

              {/* RTC Card */}
              <div className="panel" style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span className="panel__title">RTC TIMING</span>
                  <span className={`status-text--${sensorStatus.rtc === 'SYNCED' ? 'ok' : 'warn'}`}>
                    ● {sensorStatus.rtc}
                  </span>
                </div>
                <div style={{ fontFamily: 'var(--text-mono)', fontSize: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>Sync Status: <span style={{ color: sensorStatus.rtc === 'SYNCED' ? 'var(--status-ok)' : 'var(--status-warn)' }}>{sensorStatus.rtc}</span></div>
                  <div>Timestamp: <span style={{ color: 'var(--text-primary)' }}>{latest?.rtc?.iso ? latest.rtc.iso.slice(11, 23) : '—'}</span></div>
                  <div>Epoch: <span style={{ color: 'var(--text-primary)' }}>{latest?.rtc?.epoch ?? '—'}</span></div>
                  <div>Status: <span style={{ color: 'var(--status-ok)' }}>MONOTONIC ✓</span></div>
                </div>
              </div>

              {/* Camera Card */}
              <div className="panel" style={{ padding: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span className="panel__title">CAMERA MODULE</span>
                  <span className="status-text--warn">● {sensorStatus.camera}</span>
                </div>
                <div style={{ fontFamily: 'var(--text-mono)', fontSize: '10px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div>Interface: <span style={{ color: 'var(--text-dim)' }}>PENDING CONFIGURATION</span></div>
                  <div>Frame Rate: <span style={{ color: 'var(--text-dim)' }}>0 FPS</span></div>
                  <div>Status: <span style={{ color: 'var(--status-warn)' }}>NOT CONNECTED</span></div>
                </div>
              </div>
            </div>

            {/* Telemetry Data Quality Panel */}
            <div className="section-header">TELEMETRY DATA QUALITY & TRANSPORT METRICS</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px' }}>
              <div className="panel" style={{ padding: '12px' }}>
                <div className="metric__label">EXPECTED RATE</div>
                <div className="metric__value metric__value--md" style={{ color: 'var(--text-primary)', marginTop: '4px' }}>
                  {EXPECTED_RATES.imu} Hz
                </div>
              </div>

              <div className="panel" style={{ padding: '12px' }}>
                <div className="metric__label">ACTUAL RATE</div>
                <div className="metric__value metric__value--md" style={{ color: 'var(--status-ok)', marginTop: '4px' }}>
                  {dataQuality.actualHz} Hz
                </div>
              </div>

              <div className="panel" style={{ padding: '12px' }}>
                <div className="metric__label">PACKET LOSS</div>
                <div className="metric__value metric__value--md" style={{ color: dataQuality.packetLossPct > 2 ? 'var(--status-error)' : 'var(--status-ok)', marginTop: '4px' }}>
                  {dataQuality.packetLossPct}%
                </div>
                <div style={{ fontSize: '9px', color: 'var(--text-label)', marginTop: '2px' }}>{dataQuality.lostPackets} dropped</div>
              </div>

              <div className="panel" style={{ padding: '12px' }}>
                <div className="metric__label">JITTER</div>
                <div className="metric__value metric__value--md" style={{ color: dataQuality.jitterMs > 4 ? 'var(--status-warn)' : 'var(--text-primary)', marginTop: '4px' }}>
                  {dataQuality.jitterMs} ms
                </div>
              </div>

              <div className="panel" style={{ padding: '12px' }}>
                <div className="metric__label">TOTAL PACKETS</div>
                <div className="metric__value metric__value--md" style={{ color: 'var(--text-primary)', marginTop: '4px' }}>
                  {dataQuality.totalPackets.toLocaleString()}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 2: INTERACTIVE SENSOR SELF-TESTS ────────────────── */}
        {activeTab === 'tests' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="section-header">INTERACTIVE SENSOR SELF-TEST SUITE [SIMULATED]</div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button className="btn" disabled={isTesting} onClick={() => runSelfTest('IMU')}>
                [ TEST IMU ]
              </button>
              <button className="btn" disabled={isTesting} onClick={() => runSelfTest('GNSS')}>
                [ TEST GNSS ]
              </button>
              <button className="btn" disabled={isTesting} onClick={() => runSelfTest('RTC')}>
                [ TEST RTC ]
              </button>
              <button className="btn" disabled={isTesting} onClick={() => runSelfTest('COMMS')}>
                [ TEST COMMS ]
              </button>
            </div>

            {testResults && (
              <div className="panel" style={{ padding: '16px', maxWidth: '600px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', borderBottom: '1px solid var(--border)', paddingBottom: '8px' }}>
                  <span style={{ fontFamily: 'var(--text-mono)', fontSize: '12px', fontWeight: 600 }}>
                    {testResults.sensor} SELF-TEST DIAGNOSTIC RESULTS
                  </span>
                  <span className={`status-text--${testResults.status === 'PASS' ? 'ok' : testResults.status === 'RUNNING' ? 'warn' : 'error'}`} style={{ fontFamily: 'var(--text-mono)', fontWeight: 600 }}>
                    {testResults.status}
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {testResults.steps.map((step, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--text-mono)', fontSize: '11px', padding: '4px 0', borderBottom: '1px solid var(--border-mid)' }}>
                      <span>{step.name}</span>
                      <span style={{ color: step.pass ? 'var(--status-ok)' : 'var(--status-error)', fontWeight: 600 }}>
                        {step.pass ? '✓ PASS' : '✕ FAIL'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── TAB 3: FAULT INJECTION TESTING ─────────────────────── */}
        {activeTab === 'faults' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div className="section-header">LIVE SENSOR FAULT INJECTION (HARDWARE DIAGNOSTIC VALIDATION)</div>
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)', fontFamily: 'var(--text-mono)' }}>
              Inject faults into simulated telemetry to verify the workstation correctly detects, surfaces, and recovers from hardware failures in real-time.
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '12px' }}>
              <div className="panel" style={{ padding: '14px' }}>
                <div className="panel__title" style={{ marginBottom: '10px' }}>IMU SENSOR FAULTS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('IMU_DISCONNECT')} onChange={() => toggleFault('IMU_DISCONNECT')} />
                    <span>IMU Disconnect (I2C Bus Error)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('GYRO_BIAS')} onChange={() => toggleFault('GYRO_BIAS')} />
                    <span>Gyroscope Bias (+4.5 °/s drift)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('SENSOR_NOISE')} onChange={() => toggleFault('SENSOR_NOISE')} />
                    <span>High Noise Floor (10x Vibration Noise)</span>
                  </label>
                </div>
              </div>

              <div className="panel" style={{ padding: '14px' }}>
                <div className="panel__title" style={{ marginBottom: '10px' }}>GNSS & RTC FAULTS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('GNSS_NO_FIX')} onChange={() => toggleFault('GNSS_NO_FIX')} />
                    <span>GNSS Loss of Fix (Tunnel / Obstruction)</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('RTC_DRIFT')} onChange={() => toggleFault('RTC_DRIFT')} />
                    <span>RTC Clock Sync Loss</span>
                  </label>
                </div>
              </div>

              <div className="panel" style={{ padding: '14px' }}>
                <div className="panel__title" style={{ marginBottom: '10px' }}>TRANSPORT & PACKET LOSS</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('PACKET_LOSS_5')} onChange={() => toggleFault('PACKET_LOSS_5')} />
                    <span>5% Packet Loss</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('PACKET_LOSS_20')} onChange={() => toggleFault('PACKET_LOSS_20')} />
                    <span>20% Packet Loss</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontFamily: 'var(--text-mono)', fontSize: '11px' }}>
                    <input type="checkbox" checked={activeFaults.includes('STALE_PACKET')} onChange={() => toggleFault('STALE_PACKET')} />
                    <span>Stale Packet Freeze</span>
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── TAB 4: TELEMETRY CONTRACT REFERENCE ────────────────── */}
        {activeTab === 'contract' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="section-header">TELEMETRY HARDWARE SPECIFICATION CONTRACT (docs/TELEMETRY_CONTRACT.md)</div>
            <div className="panel" style={{ padding: '16px', fontFamily: 'var(--text-mono)', fontSize: '11px', background: 'var(--bg-panel-2)' }}>
              <pre style={{ whiteSpace: 'pre-wrap', color: 'var(--text-primary)' }}>{`{
  "type": "telemetry",
  "sequence": 12345,
  "timestamp": 1723481234123,
  "gnss": {
    "lat": 51.5005, "lon": -0.1180, "alt": 28.5,
    "speed": 64.2, "heading": 182.4, "satellites": 12, "hdop": 0.85, "fix": "FIX_3D"
  },
  "imu": {
    "accel": { "x": 0.12, "y": -0.04, "z": 9.78 },
    "gyro": { "x": 0.02, "y": 0.14, "z": -0.01 },
    "mag": { "x": 31.2, "y": -8.4, "z": 42.7 },
    "orientation": { "roll": 1.2, "pitch": -2.4, "yaw": 182.4 },
    "quaternion": { "w": 0.998, "x": 0.010, "y": -0.021, "z": 0.032 },
    "accel_magnitude": 9.78
  }
}`}</pre>
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
