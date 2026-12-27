import { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Bell, LogOut, Menu, Search, Settings } from 'lucide-react';
import { UserButton } from '@clerk/react';
import { useAuth } from '../context/AuthContext';
import {
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/api';
import './Topbar.css';

const ROUTE_META = {
  '/dashboard': { title: 'Inventory Management Dashboard', crumb: 'Home / Dashboard' },
  '/products': { title: 'Products Management', crumb: 'Home / Products' },
  '/inventory': { title: 'Inventory Overview', crumb: 'Home / Inventory' },
  '/warehouses': { title: 'Warehouse Management', crumb: 'Home / Warehouses' },
  '/suppliers': { title: 'Supplier Management', crumb: 'Home / Suppliers' },
  '/orders': { title: 'Order Management', crumb: 'Home / Orders' },
  '/stock-movements': { title: 'Stock Movements', crumb: 'Home / Stock Movements' },
  '/ai-assistant': { title: 'AI Inventory Assistant', crumb: 'Home / AI Assistant' },
  '/predictions': { title: 'Demand Prediction', crumb: 'Home / Predictions' },
  '/restock': { title: 'Restock Recommendations', crumb: 'Home / Restock' },
  '/notifications': { title: 'Notification Center', crumb: 'Home / Notifications' },
  '/settings': { title: 'System Settings', crumb: 'Home / Settings' },
  '/profile': { title: 'Manager Profile', crumb: 'Home / Profile' },
};

function getRouteMeta(pathname) {
  if (ROUTE_META[pathname]) return ROUTE_META[pathname];
  if (pathname.startsWith('/products/')) return { title: 'Product Details', crumb: 'Home / Products / Details' };
  if (pathname.startsWith('/warehouses/')) return { title: 'Warehouse Details', crumb: 'Home / Warehouses / Details' };
  return { title: 'SmartInventory', crumb: 'Home' };
}

export default function Topbar({ onMenuClick }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, isClerkEnabled } = useAuth();

  const [notifications, setNotifications] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentUser, setCurrentUser] = useState(user || {});

  useEffect(() => {
    setCurrentUser(user || {});
  }, [user]);

  useEffect(() => {
    const refreshUser = () => {
      try {
        const savedUser = localStorage.getItem('user');
        if (savedUser) setCurrentUser(JSON.parse(savedUser));
      } catch {
        // ignore
      }
    };
    window.addEventListener('auth:login', refreshUser);
    window.addEventListener('storage', refreshUser);
    return () => {
      window.removeEventListener('auth:login', refreshUser);
      window.removeEventListener('storage', refreshUser);
    };
  }, []);

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        const response = await getNotifications();
        setNotifications(response || []);
      } catch {
        setNotifications([]);
      }
    };
    loadNotifications();
    window.addEventListener('notifications:updated', loadNotifications);
    return () => window.removeEventListener('notifications:updated', loadNotifications);
  }, []);

  const meta = getRouteMeta(location.pathname);
  const displayName = currentUser?.name || currentUser?.username || currentUser?.email || 'Warehouse Manager';
  const initials = displayName.charAt(0).toUpperCase();
  const userRole = String(currentUser?.role || 'WAREHOUSE_MANAGER').replace(/_/g, ' ');
  const unreadCount = useMemo(() => notifications.filter((item) => !item.read).length, [notifications]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate('/products');
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const handleMarkAllRead = async () => {
    try {
      setLoading(true);
      await markAllNotificationsAsRead();
      const updated = await getNotifications();
      setNotifications(updated || []);
      window.dispatchEvent(new CustomEvent('notifications:updated'));
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notificationId) => {
    try {
      await markNotificationAsRead(notificationId);
      const updated = await getNotifications();
      setNotifications(updated || []);
      window.dispatchEvent(new CustomEvent('notifications:updated'));
    } catch {
      // ignore
    }
    setMenuOpen(false);
    navigate('/notifications');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="menu-button"
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="topbar-page-title">{meta.title}</h1>
          <p className="topbar-breadcrumb">{meta.crumb}</p>
        </div>
      </div>

      <div className="topbar-right">
        <form className="topbar-search" onSubmit={handleSearchSubmit}>
          <span className="search-icon">
            <Search size={16} />
          </span>
          <input
            type="search"
            className="search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search products, SKUs..."
          />
        </form>

        <div className="notification-dropdown-wrapper">
          <button
            className="icon-button"
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label="Notifications"
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span className="icon-button-badge">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {menuOpen && (
            <div className="notification-dropdown">
              <div className="notification-header">
                <strong>Notifications</strong>
                <button
                  type="button"
                  className="link-button"
                  onClick={handleMarkAllRead}
                  disabled={loading || unreadCount === 0}
                >
                  Mark all read
                </button>
              </div>
              <div className="notification-list">
                {notifications.length ? (
                  notifications.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={`notification-item ${item.read ? 'read' : 'unread'}`}
                      onClick={() => handleNotificationClick(item.id)}
                    >
                      <div className="notification-title-row">
                        <span className="notification-type">
                          {String(item.type || 'SYSTEM').replace(/_/g, ' ')}
                        </span>
                        {!item.read && <span className="notification-dot" />}
                      </div>
                      <div className="notification-message">{item.title}</div>
                      <div className="notification-meta">
                        {item.createdAt ? new Date(item.createdAt).toLocaleString('en-IN') : 'Recent'}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="notification-empty">No notifications</div>
                )}
              </div>
              <button
                type="button"
                className="notification-view-all"
                onClick={() => {
                  setMenuOpen(false);
                  navigate('/notifications');
                }}
              >
                View all notifications
              </button>
            </div>
          )}
        </div>

        <button
          className="icon-button"
          type="button"
          onClick={() => navigate('/settings')}
          aria-label="Settings"
        >
          <Settings size={18} />
        </button>

        {!isClerkEnabled && (
          <button
            className="icon-button"
            type="button"
            onClick={handleLogout}
            title="Logout"
            aria-label="Logout"
          >
            <LogOut size={17} />
          </button>
        )}

        <div className="topbar-divider" />

        {isClerkEnabled ? (
          <div className="user-profile" style={{ cursor: 'default' }}>
            <UserButton afterSignOutUrl="/login" />
            <div className="user-info">
              <div className="user-name">{displayName}</div>
              <div className="user-role">{userRole}</div>
            </div>
          </div>
        ) : (
          <button type="button" className="user-profile" onClick={() => navigate('/profile')}>
            <div className="user-avatar">{initials}</div>
            <div className="user-info">
              <div className="user-name">{displayName}</div>
              <div className="user-role">{userRole}</div>
            </div>
          </button>
        )}
      </div>
    </header>
  );
}
