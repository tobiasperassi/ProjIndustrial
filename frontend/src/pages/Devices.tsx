import { useEffect, useState, type FormEvent } from 'react';
import { deviceService, type Device, type CreateDevicePayload } from '../services/deviceService';
import { userService, type User } from '../services/userService';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Edit2, Trash2, Cpu, Signal, SignalZero, Lock, Unlock, Key } from 'lucide-react';

export default function Devices() {
  const [devices, setDevices] = useState<Device[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const { isAdmin } = useAuth();

  const [name, setName] = useState('');
  const [type, setType] = useState('ESP32');
  const [ownerId, setOwnerId] = useState('');

  const loadData = async () => {
    setLoading(true);
    const [devicesData, usersData] = await Promise.all([
      deviceService.findAll(),
      isAdmin ? userService.findAll() : Promise.resolve([]),
    ]);
    setDevices(devicesData);
    setUsers(usersData);
    if (usersData.length > 0 && !ownerId) {
      setOwnerId(usersData[0].id);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setName('');
    setType('ESP32');
    setOwnerId(users[0]?.id ?? '');
    setEditingDevice(null);
  };

  const openCreate = () => {
    resetForm();
    setShowModal(true);
  };

  const openEdit = (device: Device) => {
    setEditingDevice(device);
    setName(device.name);
    setType(device.type);
    setOwnerId(device.ownerId);
    setShowModal(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (editingDevice) {
      await deviceService.update(editingDevice.id, { name, type, ownerId });
    } else {
      const payload: CreateDevicePayload = { name, type, ownerId };
      await deviceService.create(payload);
    }
    setShowModal(false);
    resetForm();
    loadData();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Deseja excluir este dispositivo?')) return;
    await deviceService.remove(id);
    loadData();
  };

  function StatusIcon({ online }: { online: boolean }) {
    return online ? <Signal size={14} /> : <SignalZero size={14} />;
  }

  function LockIconSmall({ locked }: { locked: boolean }) {
    return locked ? <Lock size={14} /> : <Unlock size={14} />;
  }

  if (loading) {
    return (
      <div className="loading-spinner">
        <div className="spinner" />
      </div>
    );
  }

  return (
    <>
      <div className="page-header">
        <div className="flex-row" style={{ alignItems: 'center' }}>
          <div className="page-header-section">
            <h1>Devices</h1>
            <p className="page-header-sub">{devices.length} devices enrolled</p>
          </div>
          <div className="page-header-actions">
            {isAdmin && (
              <button className="btn btn-primary" onClick={openCreate}>
                <Plus size={15} /> Add device
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Type</th>
              <th>Online</th>
              <th>Lock</th>
              <th>Speed</th>
              <th>Owner</th>
              <th>Key</th>
              {isAdmin && <th></th>}
            </tr>
          </thead>
          <tbody>
            {devices.map((device) => (
              <tr key={device.id}>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <Cpu size={15} style={{ color: 'var(--accent-light)', opacity: 0.7 }} />
                    <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{device.name}</span>
                  </div>
                </td>
                <td>
                  <span style={{
                    fontSize: '0.75rem', color: 'var(--text-muted)',
                    fontFamily: 'var(--font-mono)',
                    border: '1px solid var(--border)', borderRadius: 4,
                    padding: '2px 8px',
                  }}>
                    {device.type}
                  </span>
                </td>
                <td>
                  <span className={`badge ${device.status === 'online' ? 'badge-online' : 'badge-offline'}`}>
                    <StatusIcon online={device.status === 'online'} />
                    {device.status}
                  </span>
                </td>
                <td>
                  <span className={`badge ${device.lockStatus ? 'badge-locked' : 'badge-unlocked'}`}>
                    <LockIconSmall locked={device.lockStatus} />
                    {device.lockStatus ? 'Locked' : 'Free'}
                  </span>
                </td>
                <td>
                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 500 }}>
                    {device.speedValue}%
                  </span>
                </td>
                <td style={{ fontSize: '0.85rem' }}>{device.owner?.name ?? '-'}</td>
                <td>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.75rem',
                    padding: '3px 8px',
                    background: 'var(--bg-input)',
                    borderRadius: 4,
                    color: 'var(--text-muted)',
                    border: '1px solid var(--border)',
                    width: 'fit-content',
                  }}>
                    <Key size={11} />
                    {device.deviceKey.slice(0, 10)}…
                  </div>
                </td>
                {isAdmin && (
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button className="btn-icon" onClick={() => openEdit(device)} title="Editar">
                        <Edit2 size={14} />
                      </button>
                      <button
                        className="btn-icon"
                        onClick={() => handleDelete(device.id)}
                        title="Excluir"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">
                {editingDevice ? 'Edit device' : 'New device'}
              </h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Name</label>
                <input
                  className="form-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  placeholder="e.g. ESP Lab Room"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Type</label>
                <select
                  className="form-input form-select"
                  value={type}
                  onChange={(e) => setType(e.target.value)}
                >
                  <option value="ESP32">ESP32</option>
                  <option value="ESP8266">ESP8266</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Owner</label>
                <select
                  className="form-input form-select"
                  value={ownerId}
                  onChange={(e) => setOwnerId(e.target.value)}
                >
                  {users.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn btn-outline" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  {editingDevice ? 'Save' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
