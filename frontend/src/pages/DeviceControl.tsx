import { useEffect, useState } from 'react';
import { deviceService, type Device, type TelemetryData } from '../services/deviceService';
import { useSocket } from '../hooks/useSocket';
import { Thermometer, Wind, Gauge as GaugeIcon, Wifi, WifiOff, Lock, Unlock, ChevronDown } from 'lucide-react';

export default function DeviceControl() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [speedValue, setSpeedValue] = useState(0);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const { lastTelemetry } = useSocket();

  useEffect(() => {
    deviceService.findAll().then((data) => {
      setDevices(data);
      if (data.length > 0) {
        setSelectedDevice(data[0]);
      }
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (selectedDevice) {
      deviceService.getLatestTelemetry(selectedDevice.id).then((data) => {
        setTelemetry(data);
        setSpeedValue(selectedDevice.speedValue);
      });
    }
  }, [selectedDevice]);

  useEffect(() => {
    if (lastTelemetry && selectedDevice && lastTelemetry.deviceId === selectedDevice.id) {
      setTelemetry((prev) => ({
        ...prev,
        id: prev?.id ?? '',
        deviceId: selectedDevice.id,
        recordedAt: lastTelemetry.recordedAt ?? new Date().toISOString(),
        temperature: lastTelemetry.temperature ?? prev?.temperature ?? null,
        speed: lastTelemetry.speed ?? prev?.speed ?? null,
        pressure: lastTelemetry.pressure ?? prev?.pressure ?? null,
        espStatus: lastTelemetry.espStatus ?? prev?.espStatus ?? false,
        lockStatus: lastTelemetry.lockStatus ?? prev?.lockStatus ?? true,
      }));
    }
  }, [lastTelemetry, selectedDevice]);

  const sendCommand = async (commandType: string, payload?: Record<string, unknown>) => {
    if (!selectedDevice) return;
    setSending(true);
    try {
      await deviceService.sendCommand(selectedDevice.id, commandType, payload);
      const updated = await deviceService.findOne(selectedDevice.id);
      setSelectedDevice(updated);
    } catch (err) {
      console.error('Erro ao enviar comando:', err);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  if (devices.length === 0) {
    return (
      <div className="empty-state">
        <div className="empty-state-text">No devices provisioned</div>
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="flex-row" style={{ alignItems: 'center' }}>
          <div className="page-header-section">
            <h1>Device control</h1>
            <p className="page-header-sub">Send commands &amp; read sensors</p>
          </div>
          <div style={{ position: 'relative' }}>
            <select
              className="form-input"
              style={{ width: 220, appearance: 'none', paddingRight: 36 }}
              value={selectedDevice?.id ?? ''}
              onChange={(e) => {
                const d = devices.find((d) => d.id === e.target.value);
                if (d) setSelectedDevice(d);
              }}
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} — {d.type}
                </option>
              ))}
            </select>
            <ChevronDown size={16}
              style={{
                position: 'absolute', right: 12, top: '50%',
                transform: 'translateY(-50%)',
                color: 'var(--text-muted)',
                pointerEvents: 'none',
              }}
            />
          </div>
        </div>
      </div>

      {/* Telemetry cards */}
      <div className="grid-dashboard" style={{ marginBottom: 32 }}>
        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Thermometer size={16} style={{ color: '#f87171' }} />
            <span className="card-title">Temperature</span>
          </div>
          <div className="card-value">
            {telemetry?.temperature?.toFixed(1) ?? '--'}
            <span className="card-unit"> °C</span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Wind size={16} style={{ color: '#60a5fa' }} />
            <span className="card-title">Speed</span>
          </div>
          <div className="card-value">
            {telemetry?.speed?.toFixed(0) ?? '--'}
            <span className="card-unit"> %</span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <GaugeIcon size={16} style={{ color: '#a78bfa' }} />
            <span className="card-title">Pressure</span>
          </div>
          <div className="card-value">
            {telemetry?.pressure?.toFixed(1) ?? '--'}
            <span className="card-unit"> bar</span>
          </div>
        </div>

        <div className="card">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            {telemetry?.espStatus ? (
              <Wifi size={16} style={{ color: '#4ade80' }} />
            ) : (
              <WifiOff size={16} style={{ color: '#52525b' }} />
            )}
            <span className="card-title">ESP Status</span>
          </div>
          <div className="card-value" style={{ fontSize: '1.1rem' }}>
            <span className={`badge ${telemetry?.espStatus ? 'badge-online' : 'badge-offline'}`}>
              <span className="badge-dot" />
              {telemetry?.espStatus ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="control-panel">
        {/* Lock */}
        <div className="control-section">
          <div className="control-section-title">Lock mechanism</div>

          <div style={{ textAlign: 'center', marginBottom: 24 }}>
            <div className={`badge ${selectedDevice?.lockStatus ? 'badge-locked' : 'badge-unlocked'}`}
              style={{ fontSize: '0.8rem', padding: '8px 20px' }}>
              {selectedDevice?.lockStatus ? <Lock size={14} /> : <Unlock size={14} />}
              {selectedDevice?.lockStatus ? 'Locked' : 'Unlocked'}
            </div>
          </div>

          <div className="control-buttons">
            <button
              className={`control-btn lock ${selectedDevice?.lockStatus ? 'active' : ''}`}
              onClick={() => sendCommand('SET_LOCK', { lock: true })}
              disabled={sending}
            >
              <Lock size={16} /> Lock
            </button>
            <button
              className={`control-btn unlock ${!selectedDevice?.lockStatus ? 'active' : ''}`}
              onClick={() => sendCommand('SET_LOCK', { lock: false })}
              disabled={sending}
            >
              <Unlock size={16} /> Unlock
            </button>
          </div>
        </div>

        {/* Speed */}
        <div className="control-section">
          <div className="control-section-title">Speed setpoint</div>

          <div className="speed-control">
            <div className="speed-display">
              <span className="speed-value">{speedValue}</span>
              <span className="speed-unit">%</span>
            </div>

            <input
              type="range"
              min="0"
              max="100"
              value={speedValue}
              onChange={(e) => setSpeedValue(parseInt(e.target.value, 10))}
              className="speed-slider"
            />

            <div className="speed-labels">
              <span>0%</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>

            <button
              className="btn btn-primary speed-apply"
              onClick={() => sendCommand('SET_SPEED', { speed: speedValue })}
              disabled={sending}
            >
              {sending ? 'Sending...' : 'Apply speed'}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
