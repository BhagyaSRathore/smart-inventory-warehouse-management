import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  CheckCircle2,
  Mail,
  Phone,
  Save,
  Settings,
  Shield,
  ShieldCheck,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { fetchCurrentUser, updateCurrentUser } from '../services/api';

const PREFS_KEY = 'smart_inventory_notification_prefs';

const ROLE_PERMISSIONS = {
  ADMIN: [
    'Full access to all warehouses & inventory',
    'Manage purchase orders, sales orders & suppliers',
    'AI Assistant & demand forecasting analytics',
    'Manage user accounts & role assignments',
  ],
  WAREHOUSE_MANAGER: [
    'Manage products, racks & multi-warehouse stock',
    'Execute stock-in, stock-out & transfers',
    'Access AI Assistant & restock predictions',
    'Process purchase and sales orders',
  ],
  STAFF: [
    'View products, stock levels & warehouse layouts',
    'Record stock-in and stock-out operations',
    'View low-stock notifications & alerts',
  ],
};

export default function Profile() {
  const { user: authUser, isClerkEnabled } = useAuth();
  const [formData, setFormData] = useState({
    name: authUser?.name || '',
    email: authUser?.email || '',
    phone: authUser?.phone || '',
    role: authUser?.role || 'WAREHOUSE_MANAGER',
  });
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(PREFS_KEY);
      return saved
        ? JSON.parse(saved)
        : { lowStockAlerts: true, orderUpdates: true, dailySummary: false };
    } catch {
      return { lowStockAlerts: true, orderUpdates: true, dailySummary: false };
    }
  });
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const user = await fetchCurrentUser();
        if (user) {
          setFormData({
            name: user.name || authUser?.name || '',
            email: user.email || authUser?.email || '',
            phone: user.phone || authUser?.phone || '',
            role: user.role || authUser?.role || 'WAREHOUSE_MANAGER',
          });
        }
      } catch {
        if (authUser) {
          setFormData({
            name: authUser.name || '',
            email: authUser.email || '',
            phone: authUser.phone || '',
            role: authUser.role || 'WAREHOUSE_MANAGER',
          });
        }
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, [authUser]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setMessage('');
    setError('');
  };

  const handleTogglePref = (key) => {
    setPrefs((prev) => {
      const updated = { ...prev, [key]: !prev[key] };
      localStorage.setItem(PREFS_KEY, JSON.stringify(updated));
      return updated;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setIsSubmitting(true);
      setMessage('');
      setError('');

      const response = await updateCurrentUser({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
      });

      const updatedUser = response?.user;
      if (updatedUser) {
        const merged = {
          ...authUser,
          ...updatedUser,
        };
        setFormData({
          name: merged.name || '',
          email: merged.email || '',
          phone: merged.phone || '',
          role: merged.role || '',
        });
        localStorage.setItem('user', JSON.stringify(merged));
        window.dispatchEvent(new CustomEvent('auth:login', { detail: merged }));
      }
      setMessage('Profile updated successfully.');
    } catch (requestError) {
      setError(requestError.message || 'Unable to update profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const roleKey = String(formData.role || 'WAREHOUSE_MANAGER').toUpperCase();
  const permissions = ROLE_PERMISSIONS[roleKey] || ROLE_PERMISSIONS.STAFF;
  const displayInitial = (formData.name || formData.email || 'U').charAt(0).toUpperCase();

  if (loading) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-title">Loading profile…</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '1080px' }}>
      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 className="page-title">My Profile</h1>
          <p className="page-subtitle">Manage your personal details, role permissions, and alert preferences</p>
        </div>
        <Link to="/settings" className="btn btn-secondary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Settings size={15} />
          Workspace Settings
        </Link>
      </div>

      {/* Hero Banner Card */}
      <div
        className="card"
        style={{
          padding: 0,
          overflow: 'hidden',
          marginBottom: '24px',
        }}
      >
        <div
          style={{
            height: '110px',
            background: 'linear-gradient(135deg, #172554 0%, #1d4ed8 60%, #3b82f6 100%)',
          }}
        />
        <div
          style={{
            padding: '0 28px 24px',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px',
            marginTop: '-40px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: '18px', flexWrap: 'wrap' }}>
            {authUser?.imageUrl ? (
              <img
                src={authUser.imageUrl}
                alt={formData.name || 'Profile'}
                style={{
                  width: '84px',
                  height: '84px',
                  borderRadius: '20px',
                  objectFit: 'cover',
                  border: '4px solid #ffffff',
                  boxShadow: '0 8px 20px rgba(15, 23, 42, 0.14)',
                }}
              />
            ) : (
              <div
                style={{
                  width: '84px',
                  height: '84px',
                  borderRadius: '20px',
                  background: 'linear-gradient(135deg, #2563eb 0%, #3b82f6 100%)',
                  color: '#ffffff',
                  fontSize: '32px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '4px solid #ffffff',
                  boxShadow: '0 8px 20px rgba(15, 23, 42, 0.14)',
                }}
              >
                {displayInitial}
              </div>
            )}

            <div style={{ paddingBottom: '4px' }}>
              <h2 style={{ margin: 0, fontSize: '22px', fontWeight: 700, color: '#111827' }}>
                {formData.name || 'Warehouse User'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '14px', color: '#6b7280' }}>{formData.email}</p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', paddingBottom: '6px' }}>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 700,
                background: '#eaf2fc',
                color: '#2563eb',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <Shield size={13} />
              {roleKey.replace(/_/g, ' ')}
            </span>
            <span
              style={{
                padding: '6px 12px',
                borderRadius: '999px',
                fontSize: '12px',
                fontWeight: 600,
                background: '#ecfdf5',
                color: '#047857',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              <ShieldCheck size={13} />
              {isClerkEnabled ? 'Secured by Clerk' : 'Active Session'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {/* Left: Personal Info Form */}
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ margin: '0 0 4px', fontSize: '17px', color: '#111827' }}>Account Information</h3>
          <p style={{ margin: '0 0 20px', fontSize: '13.5px', color: '#6b7280' }}>
            Keep your operational contact details up to date.
          </p>

          <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '16px' }}>
            <label style={{ display: 'grid', gap: '6px', fontSize: '13.5px', fontWeight: 600, color: '#374151' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <User size={15} color="#4f46e5" /> Full Name
              </span>
              <input
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Enter your full name"
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '6px', fontSize: '13.5px', fontWeight: 600, color: '#374151' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Mail size={15} color="#4f46e5" /> Email Address
              </span>
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@company.in"
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '6px', fontSize: '13.5px', fontWeight: 600, color: '#374151' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Phone size={15} color="#4f46e5" /> Phone Number
              </span>
              <input
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+91-98290-XXXXX"
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #d1d5db',
                  fontSize: '14px',
                  outline: 'none',
                }}
              />
            </label>

            <label style={{ display: 'grid', gap: '6px', fontSize: '13.5px', fontWeight: 600, color: '#374151' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Shield size={15} color="#4f46e5" /> Assigned Role
              </span>
              <input
                value={roleKey.replace(/_/g, ' ')}
                readOnly
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  border: '1px solid #e5e7eb',
                  background: '#f9fafb',
                  color: '#6b7280',
                  fontSize: '14px',
                }}
              />
            </label>

            {message && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '11px 14px',
                  borderRadius: '10px',
                  background: '#ecfdf5',
                  color: '#047857',
                  border: '1px solid #a7f3d0',
                  fontSize: '13.5px',
                  fontWeight: 500,
                }}
              >
                <CheckCircle2 size={16} />
                <span>{message}</span>
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  padding: '11px 14px',
                  borderRadius: '10px',
                  background: '#fef2f2',
                  color: '#b91c1c',
                  border: '1px solid #fecaca',
                  fontSize: '13.5px',
                }}
              >
                {error}
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '4px' }}>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={isSubmitting}
                style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
              >
                <Save size={16} />
                {isSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* Right: Role Permissions & Alert Preferences */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '17px', color: '#111827', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <ShieldCheck size={18} color="#4f46e5" /> Role Permissions
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#6b7280' }}>
              Capabilities enabled for <strong>{roleKey.replace(/_/g, ' ')}</strong>.
            </p>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '10px' }}>
              {permissions.map((perm) => (
                <li
                  key={perm}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    fontSize: '13.5px',
                    color: '#374151',
                  }}
                >
                  <CheckCircle2 size={16} color="#059669" />
                  <span>{perm}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card" style={{ padding: '24px' }}>
            <h3 style={{ margin: '0 0 4px', fontSize: '17px', color: '#111827', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Bell size={18} color="#4f46e5" /> Alert Preferences
            </h3>
            <p style={{ margin: '0 0 16px', fontSize: '13px', color: '#6b7280' }}>
              Choose which operational notifications you want highlighted.
            </p>
            <div style={{ display: 'grid', gap: '12px' }}>
              {[
                { key: 'lowStockAlerts', title: 'Low & Critical Stock Alerts', desc: 'Instant warning when SKUs drop below reorder level' },
                { key: 'orderUpdates', title: 'Order Activity Updates', desc: 'Purchase & sales order status changes' },
                { key: 'dailySummary', title: 'Daily Warehouse Digest', desc: 'Summary of stock movements across hubs' },
              ].map((item) => (
                <label
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '12px',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    border: '1px solid #e5e7eb',
                    cursor: 'pointer',
                  }}
                >
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600, color: '#111827' }}>{item.title}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[item.key])}
                    onChange={() => handleTogglePref(item.key)}
                    style={{ width: '18px', height: '18px', accentColor: '#4f46e5', cursor: 'pointer' }}
                  />
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
