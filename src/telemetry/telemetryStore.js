import { RingBuffer } from './RingBuffer.js';
import { create } from 'zustand';

const LIVE_WINDOW = 1200;

export const EXPECTED_RATES = {
  imu: 20,      // Hz
  gnss: 20,     // Hz
  rtc: 1,       // Hz
  camera: 30,   // FPS
  serial: 20,   // Hz
};

class TelemetryBuffers {
  constructor() {
    this.t          = new RingBuffer(LIVE_WINDOW);
    this.speed      = new RingBuffer(LIVE_WINDOW);
    this.alt        = new RingBuffer(LIVE_WINDOW);
    this.heading    = new RingBuffer(LIVE_WINDOW);
    this.satellites = new RingBuffer(LIVE_WINDOW);
    this.hdop       = new RingBuffer(LIVE_WINDOW);

    // IMU Accel
    this.ax         = new RingBuffer(LIVE_WINDOW);
    this.ay         = new RingBuffer(LIVE_WINDOW);
    this.az         = new RingBuffer(LIVE_WINDOW);
    this.accelMag   = new RingBuffer(LIVE_WINDOW);

    // IMU Gyro
    this.gx         = new RingBuffer(LIVE_WINDOW);
    this.gy         = new RingBuffer(LIVE_WINDOW);
    this.gz         = new RingBuffer(LIVE_WINDOW);

    // IMU Mag
    this.mx         = new RingBuffer(LIVE_WINDOW);
    this.my         = new RingBuffer(LIVE_WINDOW);
    this.mz         = new RingBuffer(LIVE_WINDOW);

    // Orientation
    this.roll       = new RingBuffer(LIVE_WINDOW);
    this.pitch      = new RingBuffer(LIVE_WINDOW);
    this.yaw        = new RingBuffer(LIVE_WINDOW);

    // System / Temp
    this.sysTemp    = new RingBuffer(LIVE_WINDOW);
    this.imuTemp    = new RingBuffer(LIVE_WINDOW);
    this.battery    = new RingBuffer(LIVE_WINDOW);

    this.track = [];
    this.MAX_TRACK = 5000;
    this._listeners = new Set();
  }

  push(packet) {
    const g = packet.gnss || {};
    const imu = packet.imu || {};
    const accel = imu.accel || {};
    const gyro = imu.gyro || {};
    const mag = imu.mag || {};
    const orient = imu.orientation || {};
    const sys = packet.system || {};

    this.t.push(packet.t ?? 0);
    this.speed.push(g.speed ?? 0);
    this.alt.push(g.alt ?? 0);
    this.heading.push(g.heading ?? 0);
    this.satellites.push(g.satellites ?? 0);
    this.hdop.push(g.hdop ?? 0);

    this.ax.push(accel.x ?? 0);
    this.ay.push(accel.y ?? 0);
    this.az.push(accel.z ?? 0);
    this.accelMag.push(imu.accel_magnitude ?? 0);

    this.gx.push(gyro.x ?? 0);
    this.gy.push(gyro.y ?? 0);
    this.gz.push(gyro.z ?? 0);

    this.mx.push(mag.x ?? 0);
    this.my.push(mag.y ?? 0);
    this.mz.push(mag.z ?? 0);

    this.roll.push(orient.roll ?? 0);
    this.pitch.push(orient.pitch ?? 0);
    this.yaw.push(orient.yaw ?? 0);

    this.sysTemp.push(sys.temperature ?? 0);
    this.imuTemp.push(imu.temperature_c ?? 0);
    this.battery.push(sys.battery ?? 0);

    if (g.lat != null && g.lon != null) {
      if (this.track.length === 0 || this.track.length % 5 === 0) {
        this.track.push({ lat: g.lat, lon: g.lon, speed: g.speed ?? 0 });
        if (this.track.length > this.MAX_TRACK) this.track.shift();
      }
    }

    this._notify();
  }

  getChartData(...signals) {
    const t = Array.from(this.t.toArray());
    return [t, ...signals.map(sig => Array.from(this[sig]?.toArray() ?? []))];
  }

  subscribe(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  _notify() {
    this._listeners.forEach(fn => fn(this));
  }

  clear() {
    Object.values(this).forEach(v => v instanceof RingBuffer && v.clear());
    this.track = [];
    this._notify();
  }
}

export const buffers = new TelemetryBuffers();
export const eventLog = [];

// Diagnostic State & Data Quality Metrics
let _lastSeq = null;
let _totalPackets = 0;
let _lostPackets = 0;
let _invalidPackets = 0;
let _lastPacketTime = Date.now();
let _jitterSum = 0;
let _sampleCount = 0;

// Dynamic rolling PPS tracker
let _ppsWindowCount = 0;
let _lastPpsCalcTime = Date.now();
let _currentActualHz = 20.0;

export const useTelemetryStore = create((set) => ({
  mode: 'LIVE',
  setMode: (mode) => set({ mode }),

  sessionId: '027',
  sessionStart: null,
  sessionElapsed: 0,
  runCount: 1,

  latest: null,

  sensorStatus: {
    gnss: 'WAITING',
    imu: 'WAITING',
    rtc: 'WAITING',
    camera: 'STANDBY',
    serial: 'LIVE',
  },

  dataQuality: {
    expectedHz: EXPECTED_RATES.imu,
    actualHz: EXPECTED_RATES.imu,
    packetLossPct: 0.0,
    jitterMs: 1.2,
    lastUpdateMs: 0,
    totalPackets: 0,
    lostPackets: 0,
    invalidPackets: 0,
  },

  activeFaults: [],

  cursorT: null,
  cursorValues: null,
  setCursor: (t, values) => set({ cursorT: t, cursorValues: values }),
  clearCursor: () => set({ cursorT: null, cursorValues: null }),

  activeView: 'overview',
  setActiveView: (view) => set({ activeView: view }),
}));

let _sessionStart = null;

export function ingestPacket(packet) {
  const now = Date.now();
  if (!_sessionStart && packet?.ts) {
    _sessionStart = packet.ts;
  }

  // Sequence & Loss Tracking
  if (packet?.sequence != null) {
    if (_lastSeq != null && packet.sequence > _lastSeq + 1) {
      _lostPackets += (packet.sequence - _lastSeq - 1);
    }
    _lastSeq = packet.sequence;
  }
  _totalPackets++;
  _ppsWindowCount++;

  // Calculate actual Hz every 1 second
  if (now - _lastPpsCalcTime >= 1000) {
    const elapsedSec = (now - _lastPpsCalcTime) / 1000;
    _currentActualHz = parseFloat((_ppsWindowCount / elapsedSec).toFixed(1));
    _ppsWindowCount = 0;
    _lastPpsCalcTime = now;
  }

  // Jitter calculation
  const delta = now - _lastPacketTime;
  _lastPacketTime = now;
  const expectedDelta = 1000 / EXPECTED_RATES.imu;
  const jitter = Math.abs(delta - expectedDelta);
  _jitterSum += jitter;
  _sampleCount++;

  // Validation
  if (!packet?.gnss || !packet?.imu) {
    _invalidPackets++;
  }

  buffers.push(packet);

  if (packet?.events?.length) {
    packet.events.forEach(type => {
      eventLog.push({ t: packet.t, ts: packet.ts, type });
    });
  }

  if (!ingestPacket._lastUpdate || now - ingestPacket._lastUpdate > 100) {
    ingestPacket._lastUpdate = now;

    const g = packet?.gnss || {};
    const imu = packet?.imu || {};
    const rtc = packet?.rtc || {};

    const activeFaults = packet?.diagnostics?.activeFaults || [];

    const gnssStatus = activeFaults.includes('GNSS_NO_FIX') ? 'NO_FIX'
      : g.fix === 'FIX_3D' ? 'FIX'
      : g.fix === 'FIX_2D' ? 'NO_FIX' : 'OFFLINE';

    const imuStatus = activeFaults.includes('IMU_DISCONNECT') ? 'OFFLINE'
      : activeFaults.includes('GYRO_BIAS') || activeFaults.includes('SENSOR_NOISE') ? 'WARN'
      : imu.valid ? 'ACTIVE' : 'OFFLINE';

    const rtcStatus = activeFaults.includes('RTC_DRIFT') ? 'DRIFT'
      : rtc.synced ? 'SYNCED' : 'OFFLINE';

    const lossPct = _totalPackets > 0 ? ((_lostPackets / (_totalPackets + _lostPackets)) * 100).toFixed(1) : 0;
    const avgJitter = _sampleCount > 0 ? (_jitterSum / _sampleCount).toFixed(1) : 1.2;

    // Defensive lastUpdateMs calculation (guarantee numeric, never NaN)
    const dataAgeMs = (packet && typeof packet.ts === 'number') ? Math.max(0, Math.round(now - packet.ts)) : 0;

    useTelemetryStore.setState({
      latest: packet,
      sessionElapsed: packet?.t ?? 0,
      runCount: packet?.system?.runCount ?? 1,
      activeFaults,
      sensorStatus: {
        gnss: gnssStatus,
        imu: imuStatus,
        rtc: rtcStatus,
        camera: 'STANDBY',
        serial: 'LIVE',
      },
      dataQuality: {
        expectedHz: EXPECTED_RATES.imu,
        actualHz: _currentActualHz,
        packetLossPct: parseFloat(lossPct),
        jitterMs: parseFloat(avgJitter),
        lastUpdateMs: dataAgeMs,
        totalPackets: _totalPackets,
        lostPackets: _lostPackets,
        invalidPackets: _invalidPackets,
      },
    });
  }
}

export function resetSession() {
  _sessionStart = null;
  _lastSeq = null;
  _totalPackets = 0;
  _lostPackets = 0;
  _invalidPackets = 0;
  _jitterSum = 0;
  _sampleCount = 0;
  _ppsWindowCount = 0;
  _lastPpsCalcTime = Date.now();
  _currentActualHz = EXPECTED_RATES.imu;
  ingestPacket._lastUpdate = null;
  buffers.clear();
  eventLog.length = 0;
  useTelemetryStore.setState({
    sessionStart: null,
    sessionElapsed: 0,
    runCount: 1,
    latest: null,
    cursorT: null,
    cursorValues: null,
    activeFaults: [],
    sensorStatus: {
      gnss: 'WAITING', imu: 'WAITING', rtc: 'WAITING',
      camera: 'STANDBY', serial: 'LIVE',
    },
    dataQuality: {
      expectedHz: EXPECTED_RATES.imu,
      actualHz: EXPECTED_RATES.imu,
      packetLossPct: 0.0,
      jitterMs: 1.2,
      lastUpdateMs: 0,
      totalPackets: 0,
      lostPackets: 0,
      invalidPackets: 0,
    },
  });
}
