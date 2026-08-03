import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Dumbbell,
  ClipboardList,
  Sparkles,
  User,
  LogOut,
  Zap,
} from 'lucide-react';
import { useAuth } from '../../auth/AuthContext';
import './Sidebar.css';

const navItems = [
  { to: '/dashboard',       icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/log-activity',    icon: Dumbbell,        label: 'Log Activity' },
  { to: '/activities',      icon: ClipboardList,   label: 'Activity History' },
  { to: '/recommendations', icon: Sparkles,        label: 'AI Insights' },
  { to: '/profile',         icon: User,            label: 'Profile' },
];

export default function Sidebar() {
  const { user, logout } = useAuth();

  const initials = user
    ? `${user.firstName?.[0] ?? ''}${user.lastName?.[0] ?? ''}`.toUpperCase() || '?'
    : '?';

  const displayName = user
    ? `${user.firstName} ${user.lastName}`.trim() || user.email
    : 'Loading...';

  return (
    <aside className="sidebar">
      {/* Logo */}
      <div className="sidebar-logo">
        <div className="logo-icon">
          <Zap size={20} />
        </div>
        <span className="logo-text">FitAI</span>
      </div>

      {/* Nav */}
      <nav className="sidebar-nav">
        <p className="nav-section-label">Menu</p>
        {navItems.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `nav-item ${isActive ? 'nav-item--active' : ''}`
            }
          >
            <Icon size={18} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      {/* User + Logout */}
      <div className="sidebar-footer">
        {/* User info */}
        <div className="sidebar-user">
          <div className="sidebar-user__avatar">{initials}</div>
          <div className="sidebar-user__info">
            <p className="sidebar-user__name">{displayName}</p>
            <p className="sidebar-user__email">{user?.email ?? ''}</p>
          </div>
        </div>

        <button className="nav-item logout-btn" onClick={logout}>
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
}
