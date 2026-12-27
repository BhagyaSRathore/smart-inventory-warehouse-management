import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Boxes, MapPin, Package, Warehouse as WarehouseIcon } from 'lucide-react';
import { getInventory, getProducts, getWarehouses } from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function Warehouses() {
  const [warehouses, setWarehouses] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const loadWarehouses = async () => {
      try {
        setLoading(true);
        const [warehouseResponse, inventoryResponse, productResponse] = await Promise.all([
          getWarehouses(),
          getInventory(),
          getProducts(),
        ]);
        if (!active) return;
        setWarehouses(warehouseResponse || []);
        setInventory(inventoryResponse || []);
        setProducts(productResponse || []);
        setError('');
      } catch (requestError) {
        if (!active) return;
        setError(requestError.message || 'Unable to load warehouses.');
      } finally {
        if (active) setLoading(false);
      }
    };
    loadWarehouses();
    return () => {
      active = false;
    };
  }, []);

  const productMap = useMemo(
    () => Object.fromEntries(products.map((p) => [p.id, p])),
    [products],
  );

  const warehouseSummaries = useMemo(
    () =>
      warehouses.map((warehouse) => {
        const entries = inventory.filter((e) => Number(e.warehouseId) === Number(warehouse.id));
        const totalUnits = entries.reduce((sum, e) => sum + Number(e.quantity || 0), 0);
        const uniqueProducts = new Set(entries.map((e) => e.productId)).size;
        const lowStockItems = entries.filter((e) => {
          const p = productMap[e.productId];
          return p && Number(e.quantity || 0) <= Number(p.reorderLevel || 0);
        }).length;
        const estimatedCapacity = Math.max(250, Math.ceil((totalUnits + 80) / 50) * 50);
        const utilization = Math.min(100, Math.round((totalUnits / estimatedCapacity) * 100));

        return {
          ...warehouse,
          totalUnits,
          uniqueProducts,
          lowStockItems,
          estimatedCapacity,
          utilization,
          status: lowStockItems > 0 ? 'low_stock' : 'in_stock',
        };
      }),
    [warehouses, inventory, productMap],
  );

  const totals = useMemo(() => {
    const totalUnits = warehouseSummaries.reduce((sum, w) => sum + w.totalUnits, 0);
    const totalLowStock = warehouseSummaries.reduce((sum, w) => sum + w.lowStockItems, 0);
    const totalCapacity = warehouseSummaries.reduce((sum, w) => sum + w.estimatedCapacity, 0);
    return { totalUnits, totalLowStock, totalCapacity, available: Math.max(0, totalCapacity - totalUnits) };
  }, [warehouseSummaries]);

  if (loading) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-title">Loading warehouses…</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-title">Unable to load warehouses</div>
          <div className="empty-state-description">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      {/* KPI Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '16px' }}>
        {[
          { label: 'Total Warehouses', value: warehouses.length, icon: WarehouseIcon, bg: '#eff6ff', color: '#2563eb' },
          { label: 'Total Stock Stored', value: `${totals.totalUnits.toLocaleString()} pcs`, icon: Boxes, bg: '#f0fdf4', color: '#16a34a' },
          { label: 'Estimated Capacity', value: `${totals.totalCapacity.toLocaleString()} pcs`, icon: Package, bg: '#f3f7fc', color: '#172554' },
          { label: 'Low Stock Alerts', value: totals.totalLowStock, icon: AlertTriangle, bg: '#fffbeb', color: '#d97706' },
        ].map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.label} className="card" style={{ padding: '18px 20px', margin: 0, display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderRadius: '14px', border: '1px solid #e2eaf4' }}>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 600, color: '#64748b' }}>{kpi.label}</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#172554', marginTop: '4px' }}>{kpi.value}</div>
              </div>
              <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: kpi.bg, color: kpi.color, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={20} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Warehouse Cards Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '18px' }}>
        {warehouseSummaries.map((warehouse) => (
          <Link
            key={warehouse.id}
            to={`/warehouses/${warehouse.id}`}
            style={{ textDecoration: 'none', color: 'inherit' }}
          >
            <div
              className="card"
              style={{
                padding: '20px',
                margin: 0,
                borderRadius: '16px',
                border: '1px solid #e2eaf4',
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: '16px',
                transition: 'all 0.18s ease',
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '12px',
                        background: '#eaf2fc',
                        color: '#2563eb',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        flexShrink: 0,
                      }}
                    >
                      <WarehouseIcon size={21} />
                    </div>
                    <div>
                      <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700, color: '#172554' }}>{warehouse.name}</h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#64748b', marginTop: '2px' }}>
                        <MapPin size={12} />
                        <span>{warehouse.location || 'Location not set'}</span>
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={warehouse.status} />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '10px', padding: '12px', borderRadius: '12px', background: '#f8fbff', border: '1px solid #e2eaf4' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Stock</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#172554' }}>{warehouse.totalUnits}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>SKUs</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: '#172554' }}>{warehouse.uniqueProducts}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>Alerts</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: warehouse.lowStockItems > 0 ? '#f59e0b' : '#16a34a' }}>
                      {warehouse.lowStockItems}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 600, marginBottom: '6px' }}>
                  <span style={{ color: '#64748b' }}>Utilization</span>
                  <span style={{ color: '#2563eb' }}>{warehouse.utilization}%</span>
                </div>
                <div style={{ height: '7px', borderRadius: '999px', background: '#e2eaf4', overflow: 'hidden' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${warehouse.utilization}%`,
                      borderRadius: '999px',
                      background: warehouse.utilization > 85 ? '#ef4444' : '#2563eb',
                    }}
                  />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
