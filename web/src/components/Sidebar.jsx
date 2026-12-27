import { NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowRightLeft,
  Bell,
  BellRing,
  Bot,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Package,
  PackageCheck,
  Settings,
  ShoppingCart,
  TrendingUp,
  User,
  Users,
  Warehouse,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import './Sidebar.css';

export default function Sidebar({ isOpen = false, onClose }) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const displayName = user?.name || user?.username || user?.email || 'Warehouse Manager';
  const initials = displayName.charAt(0).toUpperCase();
  const roleLabel = String(user?.role || 'WAREHOUSE_MANAGER').replace(/_/g, ' ');

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleNavClick = () => {
    if (onClose) onClose();
  };

  const navClass = ({ isActive }) => (isActive ? 'nav-item active' : 'nav-item');

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="sidebar-header">
        <NavLink to="/dashboard" className="sidebar-logo" onClick={handleNavClick}>
          <div className="sidebar-logo-icon">
            <PackageCheck size={22} />
          </div>
          <div className="sidebar-logo-text">
            <h2>SmartInventory</h2>
            <p>Warehouse Manager</p>
          </div>
        </NavLink>
        <button
          type="button"
          className="sidebar-close-btn"
          onClick={onClose}
          aria-label="Close navigation menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section">
          <div className="nav-section-title">Overview</div>
          <NavLink to="/dashboard" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><LayoutDashboard size={18} /></span>
            <span>Dashboard</span>
          </NavLink>
          <NavLink to="/products" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><Package size={18} /></span>
            <span>Products</span>
          </NavLink>
          <NavLink to="/inventory" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><ClipboardList size={18} /></span>
            <span>Inventory</span>
          </NavLink>
          <NavLink to="/warehouses" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><Warehouse size={18} /></span>
            <span>Warehouses</span>
          </NavLink>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">Operations</div>
          <NavLink to="/suppliers" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><Users size={18} /></span>
            <span>Suppliers</span>
          </NavLink>
          <NavLink to="/orders" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><ShoppingCart size={18} /></span>
            <span>Orders</span>
          </NavLink>
          <NavLink to="/stock-movements" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><ArrowRightLeft size={18} /></span>
            <span>Stock Movements</span>
          </NavLink>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">Intelligence</div>
          <NavLink to="/ai-assistant" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><Bot size={18} /></span>
            <span>AI Assistant</span>
          </NavLink>
          <NavLink to="/predictions" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><TrendingUp size={18} /></span>
            <span>Demand Prediction</span>
          </NavLink>
          <NavLink to="/restock" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><BellRing size={18} /></span>
            <span>Restock Alerts</span>
          </NavLink>
        </div>

        <div className="nav-section">
          <div className="nav-section-title">System</div>
          <NavLink to="/notifications" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><Bell size={18} /></span>
            <span>Notifications</span>
          </NavLink>
          <NavLink to="/settings" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><Settings size={18} /></span>
            <span>Settings</span>
          </NavLink>
          <NavLink to="/profile" className={navClass} onClick={handleNavClick}>
            <span className="nav-icon"><User size={18} /></span>
            <span>Manager Profile</span>
          </NavLink>
        </div>
      </nav>

      <div className="sidebar-footer">
        <NavLink to="/profile" className="user-menu" onClick={handleNavClick}>
          <div className="user-avatar">
            {user?.imageUrl ? (
              <img
                src={user.imageUrl}
                alt={displayName}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            ) : (
              initials
            )}
          </div>
          <div className="user-info">
            <div className="user-name">{displayName}</div>
            <div className="user-role">{roleLabel}</div>
          </div>
        </NavLink>
        <button type="button" className="logout-button" onClick={handleLogout}>
          <LogOut size={15} />
          <span>Sign out</span>
        </button>
      </div>
    </aside>
  );
}
