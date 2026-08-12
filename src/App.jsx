import { useEffect } from 'react';
import { useTelemetryStore, ingestPacket, resetSession } from './telemetry/telemetryStore.js';
import { MockTelemetrySource } from './telemetry/MockTelemetrySource.js';
import Navigation from './components/Navigation.jsx';
import Overview from './views/Overview.jsx';
import TelemetryAnalysis from './views/TelemetryAnalysis.jsx';
import WorkspaceView from './views/WorkspaceView.jsx';
import DiagnosticsView from './views/DiagnosticsView.jsx';
import MapView from './views/MapView.jsx';
import IMUView from './views/IMUView.jsx';
import CameraView from './views/CameraView.jsx';
import SessionsView from './views/SessionsView.jsx';
import ReplayView from './views/ReplayView.jsx';
import SystemView from './views/SystemView.jsx';

const telemetrySource = new MockTelemetrySource();
window.__telemetrySource = telemetrySource;

export default function App() {
  const { activeView, mode } = useTelemetryStore();

  useEffect(() => {
    resetSession();
    telemetrySource.start();

    const unsub = telemetrySource.onPacket(ingestPacket);

    return () => {
      unsub();
      telemetrySource.stop();
    };
  }, []);

  useEffect(() => {
    if (mode === 'PAUSED' && telemetrySource.running) {
      telemetrySource.stop();
    } else if (mode === 'LIVE' && !telemetrySource.running) {
      telemetrySource.start();
    }
  }, [mode]);

  const views = {
    overview:    <Overview />,
    telemetry:   <TelemetryAnalysis />,
    workspace:   <WorkspaceView />,
    diagnostics: <DiagnosticsView />,
    map:         <MapView />,
    imu:         <IMUView />,
    camera:      <CameraView />,
    sessions:    <SessionsView />,
    replay:      <ReplayView />,
    system:      <SystemView />,
  };

  return (
    <div className="app">
      <Navigation />
      <main className="main" style={{ display: 'flex', flexDirection: 'column', overflow: 'hidden', flex: 1, minWidth: 0 }}>
        <div style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
          {views[activeView] ?? <Overview />}
        </div>
      </main>
    </div>
  );
}
