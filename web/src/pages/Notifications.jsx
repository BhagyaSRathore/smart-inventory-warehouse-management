import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  Info,
  PackageX,
  RefreshCw,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import {
  deleteNotification,
  getNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from '../services/api';

const emitNotificationsUpdated = () => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('notifications:updated'));
  }
};

const categorizeNotification = (notification) => {
  const type = String(notification.type || 'SYSTEM').toUpperCase();
  const title = String(notification.title || '').toLowerCase();

  if (
    type.includes('OUT_OF_STOCK') ||
    type.includes('LOW_STOCK') ||
    type.includes('INVENTORY') ||
    title.includes('stock')
  ) {
    return 'inventory';
  }
  if (type.includes('ORDER') || title.includes('order')) {
    return 'order';
  }
  return 'system';
};

const getNotificationMeta = (notification) => {
  const type = String(notification.type || 'SYSTEM').toUpperCase();
  const title = String(notification.title || '').toLowerCase();
  const severity = String(notification.severity || '').toLowerCase();

  if (type.includes('OUT_OF_STOCK') || title.includes('out of stock') || severity === 'critical') {
    return {
      icon: PackageX,
      accent: '#dc2626',
      tint: '#fef2f2',
      badgeBg: '#fee2e2',
      badgeColor: '#991b1b',
      label: 'Out of Stock',
      actionLabel: 'View Restock Alerts',
      actionPath: '/restock',
      priority: 3,
    };
  }

  if (type.includes('LOW_STOCK') || title.includes('low stock') || title.includes('critical stock') || severity === 'warning') {
    return {
      icon: AlertTriangle,
      accent: '#d97706',
      tint: '#fffbeb',
      badgeBg: '#fef3c7',
      badgeColor: '#92400e',
      label: 'Low Stock Alert',
      actionLabel: 'Manage Inventory',
      actionPath: '/inventory',
      priority: 2,
    };
  }

  if (type.includes('ORDER')) {
    const isCompleted = title.includes('completed') || title.includes('approved') || severity === 'success';
    return {
      icon: isCompleted ? CheckCircle2 : ShoppingCart,
      accent: isCompleted ? '#16a34a' : '#2563eb',
      tint: isCompleted ? '#f0fdf4' : '#eff6ff',
      badgeBg: isCompleted ? '#dcfce7' : '#dbeafe',
      badgeColor: isCompleted ? '#15803d' : '#1d4ed8',
      label: isCompleted ? 'Order Completed' : 'Order Activity',
      actionLabel: 'View Orders',
      actionPath: '/orders',
      priority: 1,
    };
  }

  return {
    icon: Info,
    accent: '#4f46e5',
    tint: '#eef2ff',
    badgeBg: '#f3f4f6',
    badgeColor: '#374151',
    label: 'System Update',
    actionLabel: 'Open Dashboard',
    actionPath: '/dashboard',
    priority: 0,
  };
};

const formatTimeAgo = (date) => {
  if (!date) return 'Recently';
  const now = new Date();
  const target = new Date(date);
  if (Number.isNaN(target.getTime())) return 'Recently';
  const diffSec = Math.floor((now - target) / 1000);

  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`;
  return target.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

export default function Notifications() {
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  const loadNotifications = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      const response = await getNotifications();
      const sorted = [...(response || [])].sort(
        (a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0),
      );
      setNotifications(sorted);
      setError('');
    } catch (requestError) {
      setError(requestError.message || 'Unable to load notifications.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      setBusyId(id);
      await markNotificationAsRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      emitNotificationsUpdated();
    } catch (requestError) {
      setError(requestError.message || 'Unable to update notification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      setRefreshing(true);
      await markAllNotificationsAsRead();
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
      emitNotificationsUpdated();
    } catch (requestError) {
      setError(requestError.message || 'Unable to mark notifications as read.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      setBusyId(id);
      await deleteNotification(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      emitNotificationsUpdated();
    } catch (requestError) {
      setError(requestError.message || 'Unable to delete notification.');
    } finally {
      setBusyId(null);
    }
  };

  const handleClearRead = async () => {
    const readItems = notifications.filter((n) => n.read);
    if (!readItems.length) return;
    try {
      setRefreshing(true);
      await Promise.all(readItems.map((item) => deleteNotification(item.id)));
      setNotifications((prev) => prev.filter((n) => !n.read));
      emitNotificationsUpdated();
    } catch (requestError) {
      setError(requestError.message || 'Unable to clear read notifications.');
    } finally {
      setRefreshing(false);
    }
  };

  const stats = useMemo(() => {
    const unread = notifications.filter((n) => !n.read).length;
    const stockAlerts = notifications.filter((n) => categorizeNotification(n) === 'inventory').length;
    const orders = notifications.filter((n) => categorizeNotification(n) === 'order').length;
    const system = notifications.filter((n) => categorizeNotification(n) === 'system').length;
    const readCount = notifications.length - unread;
    return { total: notifications.length, unread, stockAlerts, orders, system, readCount };
  }, [notifications]);

  const filteredNotifications = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return notifications.filter((notif) => {
      if (filter === 'unread' && notif.read) return false;
      if (filter === 'inventory' && categorizeNotification(notif) !== 'inventory') return false;
      if (filter === 'order' && categorizeNotification(notif) !== 'order') return false;
      if (filter === 'system' && categorizeNotification(notif) !== 'system') return false;

      if (q) {
        const hay = `${notif.title || ''} ${notif.message || ''} ${notif.type || ''}`.toLowerCase();
        return hay.includes(q);
      }
      return true;
    });
  }, [notifications, filter, searchTerm]);

  if (loading) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-title">Loading notifications…</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">Notification Center</h1>
          <p className="page-subtitle">
            {stats.unread > 0
              ? `You have ${stats.unread} unread operational alert${stats.unread !== 1 ? 's' : ''} requiring attention.`
              : 'All caught up — no unread alerts across your warehouses.'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => loadNotifications(true)}
            disabled={refreshing}
            style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
          {stats.readCount > 0 && (
            <button
              className="btn btn-secondary"
              type="button"
              onClick={handleClearRead}
              disabled={refreshing}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Trash2 size={15} />
              Clear Read
            </button>
          )}
          {stats.unread > 0 && (
            <button
              className="btn btn-primary"
              type="button"
              onClick={handleMarkAllRead}
              disabled={refreshing}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <CheckCheck size={16} />
              Mark All Read
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
          marginBottom: '22px',
        }}
      >
        {[
          { label: 'Total Alerts', value: stats.total, color: '#2563eb', bg: '#eff6ff' },
          { label: 'Unread', value: stats.unread, color: '#dc2626', bg: '#fef2f2' },
          { label: 'Stock Alerts', value: stats.stockAlerts, color: '#d97706', bg: '#fffbeb' },
          { label: 'Order Updates', value: stats.orders, color: '#059669', bg: '#ecfdf5' },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="card"
            style={{
              padding: '18px 20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              margin: 0,
            }}
          >
            <div>
              <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#6b7280', marginBottom: '4px' }}>
                {kpi.label}
              </div>
              <div style={{ fontSize: '26px', fontWeight: 700, color: '#111827' }}>{kpi.value}</div>
            </div>
            <div
              style={{
                width: '40px',
                height: '40px',
                borderRadius: '10px',
                background: kpi.bg,
                color: kpi.color,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Bell size={18} />
            </div>
          </div>
        ))}
      </div>

      {/* Filter & Search Bar */}
      <div
        className="card"
        style={{
          padding: '14px 18px',
          marginBottom: '18px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px',
        }}
      >
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {[
            { value: 'all', label: 'All', count: stats.total },
            { value: 'unread', label: 'Unread', count: stats.unread },
            { value: 'inventory', label: 'Stock Alerts', count: stats.stockAlerts },
            { value: 'order', label: 'Orders', count: stats.orders },
            { value: 'system', label: 'System', count: stats.system },
          ].map((tab) => {
            const active = filter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => setFilter(tab.value)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '999px',
                  border: active ? '1px solid #2563eb' : '1px solid #e2eaf4',
                  background: active ? '#2563eb' : '#ffffff',
                  color: active ? '#ffffff' : '#4b5563',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                  transition: 'all 0.15s',
                }}
              >
                <span>{tab.label}</span>
                <span
                  style={{
                    fontSize: '11px',
                    padding: '1px 7px',
                    borderRadius: '999px',
                    background: active ? 'rgba(255,255,255,0.2)' : '#f3f4f6',
                    color: active ? '#ffffff' : '#6b7280',
                  }}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ position: 'relative', minWidth: '240px', flex: '1 1 240px', maxWidth: '320px' }}>
          <Search
            size={16}
            style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#9ca3af' }}
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search alerts, SKUs, hubs..."
            style={{
              width: '100%',
              padding: '9px 12px 9px 36px',
              borderRadius: '10px',
              border: '1px solid #e5e7eb',
              fontSize: '13.5px',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: '12px 16px',
            marginBottom: '16px',
            borderRadius: '10px',
            background: '#fef2f2',
            color: '#b91c1c',
            fontSize: '13.5px',
            border: '1px solid #fecaca',
          }}
        >
          {error}
        </div>
      )}

      {/* Notification Feed */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {filteredNotifications.length ? (
          filteredNotifications.map((notification) => {
            const meta = getNotificationMeta(notification);
            const Icon = meta.icon;
            const isBusy = busyId === notification.id;

            return (
              <div
                key={notification.id}
                style={{
                  background: '#ffffff',
                  border: '1px solid #e5e7eb',
                  borderLeft: `4px solid ${notification.read ? '#d1d5db' : meta.accent}`,
                  borderRadius: '14px',
                  padding: '18px 20px',
                  boxShadow: notification.read
                    ? 'none'
                    : '0 4px 14px rgba(15, 23, 42, 0.06)',
                  opacity: notification.read ? 0.8 : 1,
                  display: 'flex',
                  gap: '16px',
                  alignItems: 'flex-start',
                  transition: 'all 0.2s',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '12px',
                    background: meta.tint,
                    color: meta.accent,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Icon size={20} />
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '12px',
                      flexWrap: 'wrap',
                      marginBottom: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span
                        style={{
                          padding: '3px 10px',
                          borderRadius: '999px',
                          fontSize: '11px',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          letterSpacing: '0.04em',
                          background: meta.badgeBg,
                          color: meta.badgeColor,
                        }}
                      >
                        {meta.label}
                      </span>
                      {!notification.read && (
                        <span
                          style={{
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            background: meta.accent,
                            display: 'inline-block',
                          }}
                          title="Unread"
                        />
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        fontSize: '12.5px',
                        color: '#6b7280',
                      }}
                    >
                      <Clock size={13} />
                      <span>{formatTimeAgo(notification.createdAt)}</span>
                    </div>
                  </div>

                  <h4 style={{ margin: '0 0 4px', fontSize: '15.5px', fontWeight: 600, color: '#111827' }}>
                    {notification.title || 'Notification'}
                  </h4>
                  <p style={{ margin: '0 0 14px', fontSize: '13.5px', color: '#4b5563', lineHeight: 1.55 }}>
                    {notification.message || 'No additional details provided.'}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => navigate(meta.actionPath)}
                      style={{ display: 'flex', alignItems: 'center', gap: '5px' }}
                    >
                      {meta.actionLabel}
                      <ArrowRight size={13} />
                    </button>

                    {!notification.read && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(notification.id)}
                        disabled={isBusy}
                        style={{
                          padding: '6px 12px',
                          fontSize: '12.5px',
                          fontWeight: 600,
                          borderRadius: '8px',
                          border: '1px solid #c7d2fe',
                          background: '#eef2ff',
                          color: '#4338ca',
                          cursor: 'pointer',
                        }}
                      >
                        Mark as read
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDelete(notification.id)}
                      disabled={isBusy}
                      style={{
                        padding: '6px 10px',
                        fontSize: '12.5px',
                        fontWeight: 500,
                        borderRadius: '8px',
                        border: '1px solid #e5e7eb',
                        background: '#ffffff',
                        color: '#6b7280',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '5px',
                        marginLeft: 'auto',
                      }}
                    >
                      <Trash2 size={13} />
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="card">
            <div className="empty-state">
              <Bell size={40} style={{ color: '#9ca3af', marginBottom: '12px' }} />
              <div className="empty-state-title">
                {searchTerm
                  ? 'No matching notifications'
                  : filter === 'all'
                    ? 'You are all caught up'
                    : `No ${filter} notifications`}
              </div>
              <div className="empty-state-description">
                {searchTerm
                  ? 'Try clearing your search or switching category tabs.'
                  : 'Stock alerts, order updates, and system events will appear here.'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
