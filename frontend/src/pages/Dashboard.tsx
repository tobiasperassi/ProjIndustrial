import { useEffect, useState } from 'react';
import { useSocket } from '../hooks/useSocket';
import { deviceService, type Device } from '../services/deviceService';
import { Signal, SignalZero, Cpu, Thermometer, Wind, Gauge as GaugeIcon, Wifi, WifiOff, Lock, Unlock } from 'lucide-react';

export default function Dashboard() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(true);
  const { lastTelemetry, lastStatus, connected } = useSocket();

  const [telemetryMap, setTelemetryMap] = useState<
    Record<string, { temperature?: number; speed?: number; pressure?: number; espStatus?: boolean; lockStatus?: boolean }>
  >({});

  useEffect(() => {
    deviceService.findAll().then((data) => {
      setDevices(data);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    if (lastTelemetry) {
      setTelemetryMap((prev) => ({
        ...prev,
        [lastTelemetry.deviceId]: {
          temperature: lastTelemetry.temperature,
          speed: lastTelemetry.speed,
          pressure: lastTelemetry.pressure,
          espStatus: lastTelemetry.espStatus,
          lockStatus: lastTelemetry.lockStatus,
        },
      }));
    }
  }, [lastTelemetry]);

  useEffect(() => {
    if (lastStatus) {
      setDevices((prev) =>
        prev.map((d) =>
          d.id === lastStatus.deviceId
            ? { ...d, status: lastStatus.status as Device['status'] }
            : d,
        ),
      );
    }
  }, [lastStatus]);

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  const totalDevices = devices.length;
  const onlineCount = devices.filter((d) => d.status === 'online').length;
  const offlineCount = totalDevices - onlineCount;

  return (
    <>
      <div className="page-header">
        <div className="flex-row" style={{ alignItems: 'center' }}>
          <div className="page-header-section">
            <h1>Overview</h1>
            <p className="page-header-sub">Fleet status at a glance</p>
          </div>
          <span
            className={`badge ${connected ? 'badge-online' : 'badge-offline'}`}
          >
            <span className="badge-dot" />
            {connected ? 'Live' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Fleet summary */}
      <div className="grid-dashboard" style={{ gridTemplateColumns: 'repeat(3, 1fr)', marginBottom: 40 }}>
        <div className="card" style={{ borderTop: '2px solid var(--accent)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
            <div>
              <p className="card-title" style={{ marginBottom: 8 }}>Fleet</p>
              <div className="card-value">{totalDevices}</div>
            </div>
            <Cpu size={28} style={{ color: 'var(--accent-light)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="card" style={{ borderTop: '2px solid var(--status-online)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
            <div>
              <p className="card-title" style={{ marginBottom: 8 }}>Connected</p>
              <div className="card-value" style={{ color: 'var(--status-online)' }}>
                {onlineCount}
              </div>
            </div>
            <Signal size={28} style={{ color: 'var(--status-online)', opacity: 0.6 }} />
          </div>
        </div>

        <div className="card" style={{ borderTop: '2px solid var(--status-offline)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, justifyContent: 'space-between' }}>
            <div>
              <p className="card-title" style={{ marginBottom: 8 }}>Offline</p>
              <div className="card-value" style={{ color: 'var(--status-offline)' }}>
                {offlineCount}
              </div>
            </div>
            <SignalZero size={28} style={{ color: 'var(--status-offline)', opacity: 0.6 }} />
          </div>
        </div>
      </div>

      {/* Device sensors */}
      {devices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Cpu size={48} strokeWidth={1} /></div>
          <div className="empty-state-text">No devices provisioned yet</div>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 32 }}>
          {devices.map((device) => {
            const t = telemetryMap[device.id];
            return (
              <div key={device.id}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div style={{
                    width: 3, height: 22, borderRadius: 2,
                    background: device.status === 'online' ? 'var(--status-online)' : 'var(--text-muted)',
                  }} />
                  <span style={{ fontSize: '0.95rem', fontWeight: 700, letterSpacing: '-0.02em' }}>{device.name}</span>
                  <span className={`badge ${device.status === 'online' ? 'badge-online' : 'badge-offline'}`}>
                    <span className="badge-dot" />
                    {device.status}
                  </span>
                  <span style={{
                    fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)',
                    padding: '2px 8px', border: '1px solid var(--border)', borderRadius: 4,
                  }}>
                    {device.type}
                  </span>
                </div>

                <div className="grid-dashboard" style={{ gridTemplateColumns: 'repeat(5, 1fr)' }}>
                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <Thermometer size={14} style={{ color: '#f87171' }} />
                      <span className="card-title">Temp</span>
                    </div>
                    <div className="card-value">
                      {t?.temperature?.toFixed(1) ?? '--'}
                      <span className="card-unit">°C</span>
                    </div>
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <Wind size={14} style={{ color: '#60a5fa' }} />
                      <span className="card-title">Speed</span>
                    </div>
                    <div className="card-value">
                      {t?.speed?.toFixed(0) ?? '--'}
                      <span className="card-unit">%</span>
                    </div>
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      <GaugeIcon size={14} style={{ color: '#a78bfa' }} />
                      <span className="card-title">Pressure</span>
                    </div>
                    <div className="card-value">
                      {t?.pressure?.toFixed(1) ?? '--'}
                      <span className="card-unit">bar</span>
                    </div>
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      {t?.espStatus ? (
                        <Wifi size={14} style={{ color: '#4ade80' }} />
                      ) : (
                        <WifiOff size={14} style={{ color: '#52525b' }} />
                      )}
                      <span className="card-title">ESP</span>
                    </div>
                    <div className="card-value" style={{ fontSize: '1.15rem' }}>
                      <span className={`badge ${t?.espStatus ? 'badge-online' : 'badge-offline'}`}>
                        <span className="badge-dot" />
                        {t?.espStatus ? 'ON' : 'OFF'}
                      </span>
                    </div>
                  </div>

                  <div className="card">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
                      {t?.lockStatus ? (
                        <Lock size={14} style={{ color: '#fbbf24' }} />
                      ) : (
                        <Unlock size={14} style={{ color: '#4ade80' }} />
                      )}
                      <span className="card-title">Lock</span>
                    </div>
                    <div className="card-value" style={{ fontSize: '1.05rem' }}>
                      <span className={`badge ${t?.lockStatus ? 'badge-locked' : 'badge-unlocked'}`}>
                        {t?.lockStatus ? 'Locked' : 'Unlocked'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
