import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { Gauge, Cpu, Sliders, Users as UsersIcon, LogOut } from 'lucide-react';

export default function Layout() {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const initials = user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) ?? '?';

  return (
    <div className="app-layout">
      {/* Sidebar — icon rail */}
      <aside className="sidebar">
        <div className="sidebar-logo">⚡</div>

        <nav className="sidebar-nav">
          <NavLink
            to="/dashboard"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            data-tooltip="Dashboard"
          >
            <Gauge size={20} />
          </NavLink>

          <NavLink
            to="/devices"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            data-tooltip="Dispositivos"
          >
            <Cpu size={20} />
          </NavLink>

          <NavLink
            to="/control"
            className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            data-tooltip="Controle"
          >
            <Sliders size={20} />
          </NavLink>

          {isAdmin && (
            <NavLink
              to="/users"
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              data-tooltip="Usuários"
            >
              <UsersIcon size={20} />
            </NavLink>
          )}
        </nav>

        <div className="sidebar-footer">
          <div style={{ position: 'relative' }}>
            <div className="sidebar-avatar">{initials}</div>
            <div className="sidebar-user-name">
              {user?.name}
              <span>{user?.role}</span>
            </div>
          </div>
          <button className="btn-logout" onClick={handleLogout} title="Sair">
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      {/* Main content */}
      <div className="main-content">
        <div className="page-content">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
