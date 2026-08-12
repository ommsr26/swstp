import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Polyline, CircleMarker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTelemetryStore, buffers } from '../telemetry/telemetryStore.js';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: null, iconUrl: null, shadowUrl: null,
});

function speedColor(speed) {
  if (speed < 30)  return '#2dc653';   // low speed: green
  if (speed < 60)  return '#4cc9f0';   // moderate: cyan
  if (speed < 90)  return '#f48c06';   // high: amber
  return '#f72585';                     // maximum: magenta
}

function buildSegments(track) {
  if (track.length < 2) return [];
  const segs = [];
  for (let i = 0; i < track.length - 1; i++) {
    const a = track[i];
    const b = track[i + 1];
    segs.push({
      positions: [[a.lat, a.lon], [b.lat, b.lon]],
      color: speedColor(a.speed),
    });
  }
  return segs;
}

function MapFollower({ position, follow }) {
  const map = useMap();
  const prevPos = useRef(null);
  useEffect(() => {
    if (follow && position && map) {
      if (!prevPos.current) {
        map.setView(position, 16, { animate: false });
      } else {
        map.panTo(position, { animate: true, duration: 0.5 });
      }
      prevPos.current = position;
    }
  }, [position, follow, map]);
  return null;
}

function GnssCell({ label, value, unit }) {
  return (
    <div style={{ padding: '8px 14px', borderBottom: '1px solid var(--border)' }}>
      <div style={{ fontFamily: 'var(--text-mono)', fontSize: '9px', color: 'var(--text-label)',
                    textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '3px' }}>
        {label}
      </div>
      <div style={{ fontFamily: 'var(--text-mono)', fontSize: '11px', fontWeight: 500,
                    color: '#52b788', display: 'flex', alignItems: 'baseline', gap: '3px' }}>
        {value ?? '—'}
        {unit && <span style={{ fontSize: '9px', color: 'var(--text-label)' }}>{unit}</span>}
      </div>
    </div>
  );
}

export default function MapView() {
  const { latest, sensorStatus } = useTelemetryStore();
  const [track, setTrack] = useState([]);
  const [segments, setSegments] = useState([]);
  const [follow, setFollow] = useState(true);

  const g = latest?.gnss;
  const position = g ? [g.lat, g.lon] : null;

  useEffect(() => {
    const unsub = buffers.subscribe((b) => {
      if (b.track.length > 0) {
        const t = [...b.track];
        setTrack(t);
        setSegments(buildSegments(t));
      }
    });
    return unsub;
  }, []);

  const fmtCoord = (v, d = 6) => v != null ? v.toFixed(d) : '—';
  const fmtNum   = (v, d = 1) => v != null ? v.toFixed(d) : '—';

  const initialCenter = [51.5005, -0.118];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {/* Header */}
      <div className="view-header">
        <span className="view-header__title">Map / GNSS Trajectory</span>
        <span className="view-header__sep" />
        <div className={`live-indicator live-indicator--${sensorStatus.gnss === 'FIX' ? 'ok' : 'warn'}`}>
          <span className={`status-dot status-dot--${sensorStatus.gnss === 'FIX' ? 'ok' : 'warn'}`} />
          {sensorStatus.gnss}
        </div>
        <span className="view-header__spacer" />
        <button
          className={`btn btn--sm${follow ? ' btn--active' : ''}`}
          onClick={() => setFollow(f => !f)}
        >
          {follow ? '⊙ Following Device' : '◎ Free Pan'}
        </button>
      </div>

      <div className="map-layout" style={{ flex: 1 }}>
        {/* Map Container */}
        <div className="map-container">
          <MapContainer
            center={initialCenter}
            zoom={16}
            style={{ width: '100%', height: '100%' }}
            zoomControl={true}
            attributionControl={true}
          >
            <TileLayer
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
              attribution='&copy; <a href="https://carto.com/">CARTO</a>'
              maxZoom={19}
            />

            {/* Speed-encoded historical trajectory */}
            {segments.map((seg, i) => (
              <Polyline
                key={i}
                positions={seg.positions}
                pathOptions={{ color: seg.color, weight: 3, opacity: 0.7 }}
              />
            ))}

            {/* Current Device Position */}
            {position && (
              <CircleMarker
                center={position}
                radius={8}
                pathOptions={{
                  color: '#00b4d8',
                  fillColor: '#00b4d8',
                  fillOpacity: 0.9,
                  weight: 2,
                }}
              />
            )}

            {/* Heading Vector Marker */}
            {position && g?.heading != null && (
              <CircleMarker
                center={[
                  position[0] + Math.cos((g.heading - 90) * Math.PI / 180) * 0.00008,
                  position[1] + Math.sin((g.heading - 90) * Math.PI / 180) * 0.00013,
                ]}
                radius={3}
                pathOptions={{ color: '#00b4d8', fillColor: '#00d4ff', fillOpacity: 1, weight: 1 }}
              />
            )}

            <MapFollower position={position} follow={follow} />
          </MapContainer>

          {/* Speed Legend Overlay */}
          <div style={{
            position: 'absolute',
            bottom: '32px',
            left: '12px',
            zIndex: 1000,
            background: 'rgba(7,9,13,0.85)',
            border: '1px solid var(--border-mid)',
            padding: '8px 10px',
            fontFamily: 'var(--text-mono)',
            fontSize: '9px',
          }}>
            <div style={{ color: 'var(--text-label)', marginBottom: '6px', letterSpacing: '0.1em' }}>
              TRAJECTORY SPEED ENCODING
            </div>
            {[
              { color: '#2dc653', label: '< 30 km/h' },
              { color: '#4cc9f0', label: '30–60 km/h' },
              { color: '#f48c06', label: '60–90 km/h' },
              { color: '#f72585', label: '> 90 km/h' },
            ].map(({ color, label }) => (
              <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '3px' }}>
                <span style={{ width: '16px', height: '2px', background: color, display: 'inline-block' }} />
                <span style={{ color: 'var(--text-secondary)' }}>{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div className="map-sidebar">
          <div className="section-header">GEOGRAPHIC POSITION</div>
          <GnssCell label="Latitude"   value={fmtCoord(g?.lat)}  />
          <GnssCell label="Longitude"  value={fmtCoord(g?.lon)}  />
          <GnssCell label="Altitude"   value={fmtNum(g?.alt)}    unit="m" />

          <div className="section-header">KINEMATICS</div>
          <GnssCell label="Ground Speed" value={fmtNum(g?.speed)}   unit="km/h" />
          <GnssCell label="Heading"      value={fmtNum(g?.heading)} unit="°" />

          <div className="section-header">GNSS SIGNAL QUALITY</div>
          <GnssCell label="Fix State"  value={g?.fix ?? '—'}        />
          <GnssCell label="Satellites" value={g?.satellites ?? '—'} />
          <GnssCell label="HDOP"       value={fmtNum(g?.hdop, 2)}   />

          <div className="section-header">TRAJECTORY DATA</div>
          <GnssCell label="Recorded Points" value={track.length} />
        </div>
      </div>
    </div>
  );
}
