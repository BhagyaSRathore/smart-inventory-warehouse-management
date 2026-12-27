import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  Bell,
  Boxes,
  ChevronRight,
  ClipboardList,
  Package,
  PackageX,
  ScanLine,
  ShoppingCart,
  Sparkles,
  TrendingUp,
  Warehouse,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';
import {
  getCategories,
  getDashboard,
  getInventory,
  getNotifications,
  getProducts,
  getStockMovements,
  getWarehouses,
} from '../services/api';

const defaultSummary = {
  totalProducts: 0,
  totalWarehouses: 0,
  totalStock: 0,
  lowStockCount: 0,
  outOfStockCount: 0,
  pendingOrders: 0,
  totalOrders: 0,
};

export default function Dashboard() {
  const { user } = useAuth();
  const [dashboard, setDashboard] = useState(defaultSummary);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [movements, setMovements] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        setLoading(true);
        const [
          dashboardRes,
          productsRes,
          categoriesRes,
          inventoryRes,
          warehousesRes,
          movementsRes,
          notificationsRes,
        ] = await Promise.all([
          getDashboard(),
          getProducts(),
          getCategories().catch(() => []),
          getInventory(),
          getWarehouses(),
          getStockMovements().catch(() => []),
          getNotifications().catch(() => []),
        ]);

        setDashboard(dashboardRes?.summary || defaultSummary);
        setProducts(productsRes || []);
        setCategories(categoriesRes || []);
        setInventory(inventoryRes || []);
        setWarehouses(warehousesRes || []);
        setMovements(movementsRes || []);
        setNotifications(notificationsRes || []);
        setError('');
      } catch (requestError) {
        setError(requestError.message || 'Unable to load dashboard data.');
      } finally {
        setLoading(false);
      }
    };

    loadDashboard();
  }, []);

  const categoryMap = useMemo(
    () => Object.fromEntries(categories.map((c) => [c.id, c.name])),
    [categories],
  );
  const warehouseMap = useMemo(
    () => Object.fromEntries(warehouses.map((w) => [w.id, w.name])),
    [warehouses],
  );

  const enrichedProducts = useMemo(() => {
    return products.map((product) => {
      const entries = inventory.filter((e) => Number(e.productId) === Number(product.id));
      const totalQuantity = entries.reduce((sum, e) => sum + Number(e.quantity || 0), 0);
      const topEntry = [...entries].sort((a, b) => Number(b.quantity || 0) - Number(a.quantity || 0))[0];

      let status = 'in_stock';
      if (totalQuantity === 0) status = 'out_of_stock';
      else if (totalQuantity <= Number(product.reorderLevel || 0)) status = 'low_stock';

      return {
        ...product,
        totalQuantity,
        stockValue: totalQuantity * Number(product.price || 0),
        categoryName: categoryMap[product.categoryId] || 'General',
        primaryWarehouse: topEntry ? warehouseMap[topEntry.warehouseId] || 'Unassigned' : 'Unassigned',
        status,
      };
    });
  }, [products, inventory, categoryMap, warehouseMap]);

  const totalInventoryValue = useMemo(
    () => enrichedProducts.reduce((sum, p) => sum + p.stockValue, 0),
    [enrichedProducts],
  );

  const criticalItems = useMemo(
    () => enrichedProducts.filter((p) => p.status === 'low_stock' || p.status === 'out_of_stock'),
    [enrichedProducts],
  );

  const highestStockProduct = useMemo(
    () => [...enrichedProducts].sort((a, b) => b.totalQuantity - a.totalQuantity)[0] || null,
    [enrichedProducts],
  );

  const lowStockRate = enrichedProducts.length
    ? Math.round((criticalItems.length / enrichedProducts.length) * 100)
    : 0;

  const movementTrend = useMemo(() => {
    const grouped = new Map();
    movements.forEach((m) => {
      const dateObj = new Date(m.createdAt || Date.now());
      if (Number.isNaN(dateObj.getTime())) return;
      const key = dateObj.toISOString().slice(0, 10);
      const label = dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
      const prev = grouped.get(key) || { key, date: label, stockIn: 0, stockOut: 0 };
      if (String(m.type).toUpperCase() === 'IN') prev.stockIn += Number(m.quantity || 0);
      else prev.stockOut += Number(m.quantity || 0);
      grouped.set(key, prev);
    });
    return Array.from(grouped.values())
      .sort((a, b) => a.key.localeCompare(b.key))
      .slice(-8);
  }, [movements]);

  const warehouseChartData = useMemo(
    () =>
      warehouses.map((w) => {
        const stock = inventory
          .filter((e) => Number(e.warehouseId) === Number(w.id))
          .reduce((sum, e) => sum + Number(e.quantity || 0), 0);
        return {
          name: w.name.replace(/ Warehouse| Fulfillment Center| Logistics Park| Depot/gi, ''),
          stock,
        };
      }),
    [warehouses, inventory],
  );

  const unreadAlerts = notifications.filter((n) => !n.read).slice(0, 2);
  const managerName = user?.name || user?.username || 'Warehouse Manager';
  const managerRole = String(user?.role || 'WAREHOUSE_MANAGER').replace(/_/g, ' ');
  const managerInitials = managerName.charAt(0).toUpperCase();

  if (loading) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-title">Loading dashboard analytics…</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-title">Unable to load dashboard</div>
          <div className="empty-state-description">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* Main 2-Column Enterprise Layout matching reference image */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) 310px',
          gap: '20px',
          alignItems: 'start',
        }}
        className="dashboard-grid"
      >
        {/* LEFT / CENTER COLUMN */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
          {/* Stock Overview Strip */}
          <div
            className="card"
            style={{
              padding: '18px 20px',
              margin: 0,
              borderRadius: '16px',
              border: '1px solid #e2eaf4',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#172554' }}>
                Stock Overview
              </h3>
              <Link to="/inventory" style={{ fontSize: '12.5px', fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                Open Inventory →
              </Link>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                gap: '12px',
              }}
            >
              {[
                { label: 'Total Stock', value: `${(dashboard.totalStock || 0).toLocaleString()} pcs`, icon: Boxes, bg: '#eff6ff', color: '#2563eb' },
                { label: 'Low Stock Items', value: `${dashboard.lowStockCount || 0} SKUs`, icon: AlertTriangle, bg: '#fffbeb', color: '#d97706' },
                { label: 'Out of Stock', value: `${dashboard.outOfStockCount || 0} SKUs`, icon: PackageX, bg: '#fef2f2', color: '#ef4444' },
                { label: 'Pending Orders', value: `${dashboard.pendingOrders || 0} Orders`, icon: ShoppingCart, bg: '#f0fdf4', color: '#16a34a' },
                { label: 'Products', value: `${dashboard.totalProducts || enrichedProducts.length} Items`, icon: Package, bg: '#eff6ff', color: '#3b82f6' },
                { label: 'Warehouses', value: `${dashboard.totalWarehouses || warehouses.length} Hubs`, icon: Warehouse, bg: '#f1f5f9', color: '#172554' },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div
                    key={stat.label}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '11px',
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: stat.bg,
                      border: '1px solid #e2eaf4',
                    }}
                  >
                    <div
                      style={{
                        width: '36px',
                        height: '36px',
                        borderRadius: '10px',
                        background: '#ffffff',
                        color: stat.color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                        boxShadow: '0 2px 6px rgba(23,37,84,0.06)',
                      }}
                    >
                      <Icon size={18} />
                    </div>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '11px', fontWeight: 600, color: '#64748b' }}>{stat.label}</div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: '#172554', whiteSpace: 'nowrap' }}>
                        {stat.value}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Inventory Analytics Card (Trend Chart + Value Callout) */}
          <div
            className="card"
            style={{
              padding: '20px',
              margin: 0,
              borderRadius: '16px',
              border: '1px solid #e2eaf4',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#172554' }}>
                  Inventory Analytics
                </h3>
                <p style={{ margin: '2px 0 0', fontSize: '12.5px', color: '#64748b' }}>
                  Stock In vs Stock Out trend from live warehouse movements
                </p>
              </div>
              <div style={{ display: 'flex', gap: '14px', fontSize: '12px', fontWeight: 600 }}>
                <span style={{ color: '#2563eb' }}>● Stock In</span>
                <span style={{ color: '#f59e0b' }}>● Stock Out</span>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 200px', gap: '20px', alignItems: 'center' }} className="analytics-inner">
              <div style={{ width: '100%', height: 220 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={movementTrend}>
                    <defs>
                      <linearGradient id="stockInGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="stockOutGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.22} />
                        <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2eaf4" />
                    <XAxis dataKey="date" stroke="#64748b" style={{ fontSize: '11px' }} />
                    <YAxis stroke="#64748b" style={{ fontSize: '11px' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#ffffff',
                        border: '1px solid #e2eaf4',
                        borderRadius: '10px',
                        fontSize: '12.5px',
                      }}
                    />
                    <Area type="monotone" dataKey="stockIn" name="Stock In" stroke="#2563eb" strokeWidth={2.5} fill="url(#stockInGrad)" />
                    <Area type="monotone" dataKey="stockOut" name="Stock Out" stroke="#f59e0b" strokeWidth={2.5} fill="url(#stockOutGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <div style={{ padding: '14px', borderRadius: '12px', background: '#f3f7fc', border: '1px solid #e2eaf4' }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Total Inventory Value</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: '#172554', marginTop: '4px' }}>
                    ₹{totalInventoryValue.toLocaleString('en-IN')}
                  </div>
                </div>
                <div style={{ padding: '14px', borderRadius: '12px', background: lowStockRate > 25 ? '#fef2f2' : '#f0fdf4', border: '1px solid #e2eaf4' }}>
                  <div style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 600 }}>Low / Out-of-Stock Rate</div>
                  <div style={{ fontSize: '20px', fontWeight: 800, color: lowStockRate > 25 ? '#ef4444' : '#16a34a', marginTop: '4px' }}>
                    {lowStockRate}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Inventory Report Table */}
          <div
            className="card"
            style={{
              padding: '20px',
              margin: 0,
              borderRadius: '16px',
              border: '1px solid #e2eaf4',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#172554' }}>
                Inventory Report
              </h3>
              <Link to="/products" style={{ fontSize: '12.5px', fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                See All <ArrowRight size={13} style={{ display: 'inline', verticalAlign: 'middle' }} />
              </Link>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Primary Warehouse</th>
                    <th>Stock</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {enrichedProducts.slice(0, 6).map((product) => (
                    <tr key={product.id}>
                      <td>
                        <Link to={`/products/${product.id}`} className="link" style={{ fontWeight: 600, color: '#172554' }}>
                          {product.name}
                        </Link>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{product.sku}</div>
                      </td>
                      <td style={{ color: '#475569' }}>{product.categoryName}</td>
                      <td style={{ color: '#475569' }}>{product.primaryWarehouse}</td>
                      <td><strong>{product.totalQuantity}</strong> pcs</td>
                      <td><StatusBadge status={product.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Warehouse Performance Chart */}
          <div
            className="card"
            style={{
              padding: '20px',
              margin: 0,
              borderRadius: '16px',
              border: '1px solid #e2eaf4',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <h3 style={{ margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#172554' }}>
                Warehouse Stock Distribution
              </h3>
              <Link to="/warehouses" style={{ fontSize: '12.5px', fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                View Hubs →
              </Link>
            </div>
            <div style={{ width: '100%', height: 220 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={warehouseChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2eaf4" />
                  <XAxis dataKey="name" stroke="#64748b" style={{ fontSize: '11.5px' }} />
                  <YAxis stroke="#64748b" style={{ fontSize: '11.5px' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      border: '1px solid #e2eaf4',
                      borderRadius: '10px',
                      fontSize: '12.5px',
                    }}
                  />
                  <Bar dataKey="stock" name="Units" fill="#2563eb" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* RIGHT PANEL (Manager Profile + Notifications + Highlights) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {/* Manager Profile Card */}
          <div
            className="card"
            style={{
              padding: '20px',
              margin: 0,
              borderRadius: '16px',
              border: '1px solid #e2eaf4',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '62px',
                height: '62px',
                borderRadius: '16px',
                background: 'linear-gradient(135deg, #2563eb, #3b82f6)',
                color: '#ffffff',
                fontSize: '24px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
                overflow: 'hidden',
                boxShadow: '0 8px 18px rgba(37, 99, 235, 0.22)',
              }}
            >
              {user?.imageUrl ? (
                <img src={user.imageUrl} alt={managerName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                managerInitials
              )}
            </div>
            <div style={{ fontSize: '12px', color: '#64748b' }}>Hi, welcome back</div>
            <h3 style={{ margin: '2px 0 2px', fontSize: '16px', fontWeight: 700, color: '#172554' }}>{managerName}</h3>
            <div style={{ fontSize: '12px', color: '#2563eb', fontWeight: 600, marginBottom: '14px' }}>{managerRole}</div>
            <Link
              to="/profile"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                padding: '7px 14px',
                borderRadius: '999px',
                background: '#eaf2fc',
                color: '#2563eb',
                fontSize: '12.5px',
                fontWeight: 600,
                textDecoration: 'none',
              }}
            >
              Manage Profile <ChevronRight size={14} />
            </Link>
          </div>

          {/* Notifications / Auto-Reorder Alert Card */}
          <div
            className="card"
            style={{
              padding: '18px',
              margin: 0,
              borderRadius: '16px',
              border: '1px solid #e2eaf4',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <h4 style={{ margin: 0, fontSize: '14.5px', fontWeight: 700, color: '#172554', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Bell size={15} color="#2563eb" /> Notifications
              </h4>
              <Link to="/notifications" style={{ fontSize: '11.5px', fontWeight: 600, color: '#2563eb', textDecoration: 'none' }}>
                View all
              </Link>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {unreadAlerts.length ? (
                unreadAlerts.map((alert) => (
                  <div
                    key={alert.id}
                    style={{
                      padding: '12px',
                      borderRadius: '12px',
                      background: '#f8fbff',
                      border: '1px solid #e2eaf4',
                    }}
                  >
                    <div style={{ fontSize: '11px', fontWeight: 700, color: '#ef4444', textTransform: 'uppercase', marginBottom: '3px' }}>
                      {String(alert.type || 'ALERT').replace(/_/g, ' ')}
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 600, color: '#172554', marginBottom: '4px' }}>
                      {alert.title}
                    </div>
                    <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '8px', lineHeight: 1.4 }}>
                      {alert.message}
                    </div>
                    <Link
                      to="/restock"
                      style={{
                        display: 'inline-block',
                        padding: '5px 12px',
                        borderRadius: '8px',
                        background: '#16a34a',
                        color: '#ffffff',
                        fontSize: '11.5px',
                        fontWeight: 600,
                        textDecoration: 'none',
                      }}
                    >
                      Review Restock
                    </Link>
                  </div>
                ))
              ) : (
                <div style={{ fontSize: '12.5px', color: '#64748b', padding: '8px 0' }}>
                  All caught up — no unread alerts.
                </div>
              )}
            </div>
          </div>

          {/* Attention / Highest Stock Highlights Card */}
          <div
            className="card"
            style={{
              padding: '18px',
              margin: 0,
              borderRadius: '16px',
              border: '1px solid #e2eaf4',
            }}
          >
            <h4 style={{ margin: '0 0 12px', fontSize: '14.5px', fontWeight: 700, color: '#172554' }}>
              Stock Highlights
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {criticalItems.slice(0, 2).map((item) => (
                <Link
                  key={item.id}
                  to={`/products/${item.id}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: '#fef2f2',
                    border: '1px solid #fee2e2',
                    textDecoration: 'none',
                    color: '#172554',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </div>
                    <div style={{ fontSize: '11px', color: '#64748b' }}>{item.primaryWarehouse}</div>
                  </div>
                  <span style={{ fontSize: '11px', fontWeight: 700, color: '#ef4444', background: '#ffffff', padding: '3px 8px', borderRadius: '999px' }}>
                    {item.totalQuantity} pcs
                  </span>
                </Link>
              ))}
              {highestStockProduct && (
                <Link
                  to={`/products/${highestStockProduct.id}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '10px 12px',
                    borderRadius: '10px',
                    background: '#eff6ff',
                    border: '1px solid #dbeafe',
                    textDecoration: 'none',
                    color: '#172554',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: '10.5px', fontWeight: 700, color: '#2563eb', textTransform: 'uppercase' }}>
                      Highest Stock
                    </div>
                    <div style={{ fontSize: '12.5px', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {highestStockProduct.name}
                    </div>
                  </div>
                  <span style={{ fontSize: '11.5px', fontWeight: 700, color: '#2563eb' }}>
                    {highestStockProduct.totalQuantity} pcs
                  </span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Capability Quick-Link Strip (matching reference image) */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
          gap: '14px',
        }}
      >
        {[
          { to: '/inventory', icon: ScanLine, title: 'Quick Stock Ops', desc: 'Stock in, out, transfer & adjust inventory.' },
          { to: '/restock', icon: AlertTriangle, title: 'Restock Alerts', desc: 'Spot low & out-of-stock SKUs early.' },
          { to: '/predictions', icon: TrendingUp, title: 'Demand Forecasts', desc: 'Review upcoming stock requirements.' },
          { to: '/stock-movements', icon: ArrowRightLeft, title: 'Movement History', desc: 'Audit every inward & outward transfer.' },
          { to: '/ai-assistant', icon: Sparkles, title: 'AI Assistant', desc: 'Ask live questions about your warehouses.' },
        ].map((tile) => {
          const Icon = tile.icon;
          return (
            <Link
              key={tile.title}
              to={tile.to}
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '12px',
                padding: '14px 16px',
                borderRadius: '14px',
                background: '#ffffff',
                border: '1px solid #e2eaf4',
                textDecoration: 'none',
                color: '#172554',
                boxShadow: '0 2px 6px rgba(23,37,84,0.03)',
              }}
            >
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: '#eaf2fc',
                  color: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                <Icon size={17} />
              </div>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '2px' }}>{tile.title}</div>
                <div style={{ fontSize: '11.5px', color: '#64748b', lineHeight: 1.4 }}>{tile.desc}</div>
              </div>
            </Link>
          );
        })}
      </div>

      <style>{`
        @media (max-width: 1200px) {
          .dashboard-grid {
            grid-template-columns: 1fr !important;
          }
        }
        @media (max-width: 720px) {
          .analytics-inner {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
}
