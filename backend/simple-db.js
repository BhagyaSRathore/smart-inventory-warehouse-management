import bcrypt from 'bcrypt';

// In-memory database with realistic Indian multi-warehouse operations data
const db = {
  users: [],
  categories: [],
  suppliers: [],
  customers: [],
  warehouses: [],
  racks: [],
  products: [],
  inventory: [],
  stockMovements: [],
  orders: [],
  orderItems: [],
  purchaseOrders: [],
  purchaseOrderItems: [],
  salesOrders: [],
  salesOrderItems: [],
  notifications: [],
  predictions: [],
};

// Auto-increment IDs
const nextIds = {
  user: 1,
  category: 1,
  supplier: 1,
  customer: 1,
  warehouse: 1,
  rack: 1,
  product: 1,
  inventory: 1,
  stockMovement: 1,
  order: 1,
  orderItem: 1,
  purchaseOrder: 1,
  purchaseOrderItem: 1,
  salesOrder: 1,
  salesOrderItem: 1,
  notification: 1,
  prediction: 1,
};

let initialized = false;

const matchesFilter = (item, filter = {}) =>
  Object.keys(filter).every((key) => {
    const expected = filter[key];
    if (expected === undefined) return true;
    return item[key] === expected;
  });

const createCollection = (collectionKey, idKey, { timestamps = true, updatedOnly = false } = {}) => {
  const getItems = () => db[collectionKey];

  const withTimestamps = (data, isCreate) => {
    const now = new Date().toISOString();
    if (updatedOnly) {
      return { ...data, updatedAt: data.updatedAt || now };
    }
    if (!timestamps) {
      return { ...data };
    }
    if (isCreate) {
      return {
        ...data,
        createdAt: data.createdAt || now,
        updatedAt: data.updatedAt || now,
      };
    }
    return { ...data, updatedAt: now };
  };

  return {
    all: () => Promise.resolve([...getItems()]),
    first: (filter = {}) =>
      Promise.resolve(getItems().find((item) => matchesFilter(item, filter)) || null),
    create: (data = {}) => {
      const record = withTimestamps({ id: nextIds[idKey]++, ...data }, true);
      getItems().push(record);
      return Promise.resolve(record);
    },
    where: (filter = {}) => ({
      all: () => Promise.resolve(getItems().filter((item) => matchesFilter(item, filter))),
      first: () =>
        Promise.resolve(getItems().find((item) => matchesFilter(item, filter)) || null),
      update: (data = {}) => {
        const items = getItems();
        const match = items.find((item) => matchesFilter(item, filter));
        if (!match) return Promise.resolve(null);
        Object.assign(match, withTimestamps(data, false));
        return Promise.resolve(match);
      },
      delete: () => {
        const items = getItems();
        const index = items.findIndex((item) => matchesFilter(item, filter));
        if (index === -1) return Promise.resolve(false);
        items.splice(index, 1);
        return Promise.resolve(true);
      },
    }),
  };
};

// Initialize with admin user and realistic Jaipur & pan-India warehouse data
export async function initializeDatabase() {
  if (initialized) {
    return;
  }

  const now = new Date().toISOString();
  const daysAgo = (days) => {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString();
  };

  const passwordHash = await bcrypt.hash('admin123', 10);

  db.users.push({
    id: nextIds.user++,
    email: 'admin@inventory.com',
    username: 'admin',
    passwordHash,
    name: 'Admin User',
    role: 'ADMIN',
    phone: '+91-98290-12345',
    fcmToken: null,
    createdAt: daysAgo(90),
    updatedAt: now,
  });

  // Categories (5)
  db.categories.push(
    { id: nextIds.category++, name: 'Electronics', description: 'Laptops, monitors, scanners, and IT peripherals', createdAt: daysAgo(90), updatedAt: now },
    { id: nextIds.category++, name: 'Office Furniture', description: 'Ergonomic chairs, modular desks, and storage', createdAt: daysAgo(90), updatedAt: now },
    { id: nextIds.category++, name: 'Packaging & Logistics', description: 'Corrugated boxes, stretch wraps, and tapes', createdAt: daysAgo(90), updatedAt: now },
    { id: nextIds.category++, name: 'Industrial Hardware', description: 'Pallet jacks, safety gear, and racking tools', createdAt: daysAgo(90), updatedAt: now },
    { id: nextIds.category++, name: 'Stationery & Supplies', description: 'Office paper, labels, and barcode ribbons', createdAt: daysAgo(90), updatedAt: now }
  );

  // Suppliers (5 realistic Indian vendors)
  db.suppliers.push(
    { id: nextIds.supplier++, name: 'Pink City Tech Distributors', email: 'orders@pinkcitytech.in', phone: '+91-141-2774510', address: 'G-14, Sitapura IT Park, Jaipur, RJ 302022', createdAt: daysAgo(85), updatedAt: now },
    { id: nextIds.supplier++, name: 'Aravalli Office Solutions', email: 'sales@aravallioffice.in', phone: '+91-141-2338890', address: 'B-42, Tonk Road, Malviya Nagar, Jaipur, RJ 302017', createdAt: daysAgo(80), updatedAt: now },
    { id: nextIds.supplier++, name: 'Rajputana Packaging Co.', email: 'supply@rajputanapack.in', phone: '+91-79-26584421', address: 'Plot 18, GIDC Vatva, Ahmedabad, GJ 382445', createdAt: daysAgo(75), updatedAt: now },
    { id: nextIds.supplier++, name: 'Bharat Industrial Hardware', email: 'dispatch@bharathardware.in', phone: '+91-124-4091120', address: 'Sector 37, Industrial Estate, Gurugram, HR 122001', createdAt: daysAgo(70), updatedAt: now },
    { id: nextIds.supplier++, name: 'Deccan Electronics Pvt. Ltd.', email: 'b2b@deccanelectronics.in', phone: '+91-80-41239988', address: 'EPIP Zone, Whitefield, Bengaluru, KA 560066', createdAt: daysAgo(65), updatedAt: now }
  );

  // Customers (4 realistic Indian buyers)
  db.customers.push(
    { id: nextIds.customer++, name: 'Jaipur Retail Mart', email: 'procurement@jaipurretail.in', phone: '+91-141-2550192', address: 'MI Road, C-Scheme, Jaipur, RJ 302001', createdAt: daysAgo(60), updatedAt: now },
    { id: nextIds.customer++, name: 'Metro Corporate Spaces', email: 'buying@metrospaces.in', phone: '+91-11-41008234', address: 'Block B, Connaught Place, New Delhi, DL 110001', createdAt: daysAgo(55), updatedAt: now },
    { id: nextIds.customer++, name: 'Western Freight Solutions', email: 'ops@westernfreight.in', phone: '+91-22-67432100', address: 'MIDC, Andheri East, Mumbai, MH 400093', createdAt: daysAgo(50), updatedAt: now },
    { id: nextIds.customer++, name: 'Silicon Valley Workspaces', email: 'assets@svworkspaces.in', phone: '+91-80-48902211', address: '100 Feet Road, Indiranagar, Bengaluru, KA 560038', createdAt: daysAgo(45), updatedAt: now }
  );

  // Warehouses (5 hubs anchored in Jaipur + major Indian logistics corridors)
  db.warehouses.push(
    { id: nextIds.warehouse++, name: 'Jaipur Central Hub', location: 'Sitapura Industrial Area, Jaipur, RJ', createdAt: daysAgo(90), updatedAt: now },
    { id: nextIds.warehouse++, name: 'Jaipur North Depot', location: 'Vishwakarma Industrial Area (VKI), Jaipur, RJ', createdAt: daysAgo(85), updatedAt: now },
    { id: nextIds.warehouse++, name: 'Delhi NCR Fulfillment Center', location: 'Okhla Phase III, New Delhi, DL', createdAt: daysAgo(80), updatedAt: now },
    { id: nextIds.warehouse++, name: 'Mumbai West Logistics Park', location: 'Bhiwandi, Thane, MH', createdAt: daysAgo(75), updatedAt: now },
    { id: nextIds.warehouse++, name: 'Bengaluru Tech Depot', location: 'Whitefield, Bengaluru, KA', createdAt: daysAgo(70), updatedAt: now }
  );

  // Racks (12 zones across all 5 warehouses)
  db.racks.push(
    { id: nextIds.rack++, name: 'JPR-A1 (Electronics)', warehouseId: 1, createdAt: daysAgo(88), updatedAt: now },
    { id: nextIds.rack++, name: 'JPR-A2 (Accessories)', warehouseId: 1, createdAt: daysAgo(88), updatedAt: now },
    { id: nextIds.rack++, name: 'JPR-B1 (Furniture)', warehouseId: 1, createdAt: daysAgo(88), updatedAt: now },
    { id: nextIds.rack++, name: 'VKI-A1 (Bulk Packaging)', warehouseId: 2, createdAt: daysAgo(84), updatedAt: now },
    { id: nextIds.rack++, name: 'VKI-B2 (Heavy Hardware)', warehouseId: 2, createdAt: daysAgo(84), updatedAt: now },
    { id: nextIds.rack++, name: 'DEL-A1 (Fast Moving)', warehouseId: 3, createdAt: daysAgo(79), updatedAt: now },
    { id: nextIds.rack++, name: 'DEL-B1 (Office Supplies)', warehouseId: 3, createdAt: daysAgo(79), updatedAt: now },
    { id: nextIds.rack++, name: 'MUM-A1 (Regional Reserve)', warehouseId: 4, createdAt: daysAgo(74), updatedAt: now },
    { id: nextIds.rack++, name: 'MUM-C2 (Packaging Bay)', warehouseId: 4, createdAt: daysAgo(74), updatedAt: now },
    { id: nextIds.rack++, name: 'BLR-A1 (IT Hardware)', warehouseId: 5, createdAt: daysAgo(69), updatedAt: now },
    { id: nextIds.rack++, name: 'BLR-B1 (Monitors)', warehouseId: 5, createdAt: daysAgo(69), updatedAt: now },
    { id: nextIds.rack++, name: 'BLR-C1 (Returns & QA)', warehouseId: 5, createdAt: daysAgo(69), updatedAt: now }
  );

  // Products (12 realistic SKUs in INR)
  db.products.push(
    { id: nextIds.product++, name: 'Dell Latitude 5440 Laptop', sku: 'LAP-5440', barcode: '8901001000011', description: '14-inch business laptop, i7 13th Gen, 16GB RAM, 512GB SSD', price: 84999, costPrice: 68500, reorderLevel: 10, safetyStock: 5, categoryId: 1, supplierId: 1, imageUrl: null, createdAt: daysAgo(80), updatedAt: now },
    { id: nextIds.product++, name: '27-inch 4K IPS Monitor', sku: 'M101', barcode: '8901001000028', description: 'UltraSharp 4K USB-C commercial display', price: 32999, costPrice: 24500, reorderLevel: 12, safetyStock: 6, categoryId: 1, supplierId: 5, imageUrl: null, createdAt: daysAgo(80), updatedAt: now },
    { id: nextIds.product++, name: 'Handheld Barcode Scanner', sku: 'SCN-2D-01', barcode: '8901001000035', description: 'Wireless 2D QR & barcode scanner for warehouse ops', price: 4299, costPrice: 2850, reorderLevel: 15, safetyStock: 8, categoryId: 1, supplierId: 1, imageUrl: null, createdAt: daysAgo(75), updatedAt: now },
    { id: nextIds.product++, name: 'Wireless Ergonomic Mouse', sku: 'MOU-WL-01', barcode: '8901001000042', description: 'Dual-mode Bluetooth & 2.4GHz mouse', price: 1499, costPrice: 820, reorderLevel: 30, safetyStock: 15, categoryId: 1, supplierId: 1, imageUrl: null, createdAt: daysAgo(75), updatedAt: now },
    { id: nextIds.product++, name: 'Mechanical Office Keyboard', sku: 'KEY-MECH-02', barcode: '8901001000059', description: 'Compact low-profile mechanical keyboard', price: 4999, costPrice: 3100, reorderLevel: 18, safetyStock: 8, categoryId: 1, supplierId: 5, imageUrl: null, createdAt: daysAgo(70), updatedAt: now },
    { id: nextIds.product++, name: 'Ergonomic Mesh Chair', sku: 'CHR-ERG-01', barcode: '8901002000018', description: 'Adjustable lumbar support high-back executive chair', price: 14500, costPrice: 9800, reorderLevel: 10, safetyStock: 5, categoryId: 2, supplierId: 2, imageUrl: null, createdAt: daysAgo(70), updatedAt: now },
    { id: nextIds.product++, name: 'Height-Adjustable Standing Desk', sku: 'DSK-STD-01', barcode: '8901002000025', description: 'Dual-motor electric desk frame with laminate top', price: 28999, costPrice: 20500, reorderLevel: 6, safetyStock: 3, categoryId: 2, supplierId: 2, imageUrl: null, createdAt: daysAgo(68), updatedAt: now },
    { id: nextIds.product++, name: '5-Ply Corrugated Box (Pack of 50)', sku: 'PKG-BOX-50', barcode: '8901003000015', description: 'Heavy-duty export grade shipping cartons 18x14x12"', price: 2750, costPrice: 1850, reorderLevel: 40, safetyStock: 20, categoryId: 3, supplierId: 3, imageUrl: null, createdAt: daysAgo(65), updatedAt: now },
    { id: nextIds.product++, name: 'Stretch Wrap Film Roll (2kg)', sku: 'PKG-WRP-02', barcode: '8901003000022', description: 'Industrial pallet wrapping film, 23 micron', price: 540, costPrice: 360, reorderLevel: 60, safetyStock: 30, categoryId: 3, supplierId: 3, imageUrl: null, createdAt: daysAgo(65), updatedAt: now },
    { id: nextIds.product++, name: 'Hydraulic Hand Pallet Jack (2.5T)', sku: 'IND-PJ-25', barcode: '8901004000012', description: '2500 kg capacity nylon wheel pallet truck', price: 21500, costPrice: 15900, reorderLevel: 4, safetyStock: 2, categoryId: 4, supplierId: 4, imageUrl: null, createdAt: daysAgo(60), updatedAt: now },
    { id: nextIds.product++, name: 'Industrial Safety Helmet (ISI)', sku: 'IND-HLM-01', barcode: '8901004000029', description: 'Ratchet suspension yellow HDPE safety helmet', price: 320, costPrice: 175, reorderLevel: 50, safetyStock: 25, categoryId: 4, supplierId: 4, imageUrl: null, createdAt: daysAgo(60), updatedAt: now },
    { id: nextIds.product++, name: 'A4 Copier Paper 75 GSM (Box of 10)', sku: 'STA-A4-10', barcode: '8901005000019', description: '5000 sheets total per master carton', price: 2450, costPrice: 1920, reorderLevel: 25, safetyStock: 12, categoryId: 5, supplierId: 2, imageUrl: null, createdAt: daysAgo(58), updatedAt: now }
  );

  // Inventory across Jaipur, Delhi, Mumbai, and Bengaluru (mix of healthy, low, critical, out-of-stock)
  db.inventory.push(
    { id: nextIds.inventory++, productId: 1, warehouseId: 1, rackId: 1, quantity: 22, updatedAt: daysAgo(1) },
    { id: nextIds.inventory++, productId: 1, warehouseId: 3, rackId: 6, quantity: 14, updatedAt: daysAgo(2) },
    { id: nextIds.inventory++, productId: 1, warehouseId: 5, rackId: 10, quantity: 9, updatedAt: daysAgo(3) },
    { id: nextIds.inventory++, productId: 2, warehouseId: 1, rackId: 1, quantity: 3, updatedAt: now },       // Critical! M101
    { id: nextIds.inventory++, productId: 2, warehouseId: 5, rackId: 11, quantity: 2, updatedAt: daysAgo(1) }, // Total M101 = 5 (<= safety stock 6)
    { id: nextIds.inventory++, productId: 3, warehouseId: 1, rackId: 2, quantity: 8, updatedAt: daysAgo(1) },  // Low stock
    { id: nextIds.inventory++, productId: 3, warehouseId: 4, rackId: 8, quantity: 4, updatedAt: daysAgo(2) },  // Total = 12 (<= reorder 15)
    { id: nextIds.inventory++, productId: 4, warehouseId: 1, rackId: 2, quantity: 45, updatedAt: daysAgo(2) },
    { id: nextIds.inventory++, productId: 4, warehouseId: 3, rackId: 6, quantity: 32, updatedAt: daysAgo(3) },
    { id: nextIds.inventory++, productId: 5, warehouseId: 5, rackId: 10, quantity: 0, updatedAt: now },      // Out of stock!
    { id: nextIds.inventory++, productId: 6, warehouseId: 1, rackId: 3, quantity: 18, updatedAt: daysAgo(2) },
    { id: nextIds.inventory++, productId: 6, warehouseId: 3, rackId: 7, quantity: 11, updatedAt: daysAgo(4) },
    { id: nextIds.inventory++, productId: 7, warehouseId: 1, rackId: 3, quantity: 5, updatedAt: daysAgo(1) },  // Low stock (<= reorder 6)
    { id: nextIds.inventory++, productId: 8, warehouseId: 2, rackId: 4, quantity: 95, updatedAt: daysAgo(1) },
    { id: nextIds.inventory++, productId: 8, warehouseId: 4, rackId: 9, quantity: 60, updatedAt: daysAgo(2) },
    { id: nextIds.inventory++, productId: 9, warehouseId: 2, rackId: 4, quantity: 38, updatedAt: daysAgo(1) }, // Low stock (<= reorder 60)
    { id: nextIds.inventory++, productId: 10, warehouseId: 2, rackId: 5, quantity: 6, updatedAt: daysAgo(5) },
    { id: nextIds.inventory++, productId: 10, warehouseId: 4, rackId: 8, quantity: 3, updatedAt: daysAgo(4) },
    { id: nextIds.inventory++, productId: 11, warehouseId: 2, rackId: 5, quantity: 120, updatedAt: daysAgo(2) },
    { id: nextIds.inventory++, productId: 12, warehouseId: 1, rackId: 3, quantity: 40, updatedAt: daysAgo(1) },
    { id: nextIds.inventory++, productId: 12, warehouseId: 3, rackId: 7, quantity: 28, updatedAt: daysAgo(3) }
  );

  // Stock Movements (16 movements spanning last 30 days)
  db.stockMovements.push(
    { id: nextIds.stockMovement++, productId: 1, warehouseId: 1, rackId: 1, quantity: 30, type: 'IN', referenceNumber: 'PO-JPR-2026-101', notes: 'Received batch at Sitapura Hub', performedBy: 1, createdAt: daysAgo(26) },
    { id: nextIds.stockMovement++, productId: 1, warehouseId: 1, rackId: 1, quantity: 8, type: 'OUT', referenceNumber: 'SO-JPR-2026-201', notes: 'Dispatched to Jaipur Retail Mart', performedBy: 1, createdAt: daysAgo(18) },
    { id: nextIds.stockMovement++, productId: 2, warehouseId: 1, rackId: 1, quantity: 18, type: 'IN', referenceNumber: 'PO-JPR-2026-102', notes: '4K monitors from Deccan Electronics', performedBy: 1, createdAt: daysAgo(22) },
    { id: nextIds.stockMovement++, productId: 2, warehouseId: 1, rackId: 1, quantity: 15, type: 'OUT', referenceNumber: 'SO-DEL-2026-202', notes: 'Bulk order for Metro Corporate Spaces', performedBy: 1, createdAt: daysAgo(6) },
    { id: nextIds.stockMovement++, productId: 2, warehouseId: 5, rackId: 11, quantity: 7, type: 'OUT', referenceNumber: 'SO-BLR-2026-203', notes: 'Whitefield enterprise rollout', performedBy: 1, createdAt: daysAgo(2) },
    { id: nextIds.stockMovement++, productId: 3, warehouseId: 1, rackId: 2, quantity: 20, type: 'IN', referenceNumber: 'PO-JPR-2026-103', notes: 'New scanner stock', performedBy: 1, createdAt: daysAgo(19) },
    { id: nextIds.stockMovement++, productId: 3, warehouseId: 1, rackId: 2, quantity: 12, type: 'OUT', referenceNumber: 'SO-JPR-2026-204', notes: 'Internal Jaipur hub rollout', performedBy: 1, createdAt: daysAgo(7) },
    { id: nextIds.stockMovement++, productId: 4, warehouseId: 3, rackId: 6, quantity: 50, type: 'IN', referenceNumber: 'PO-DEL-2026-104', notes: 'Okhla replenishment', performedBy: 1, createdAt: daysAgo(15) },
    { id: nextIds.stockMovement++, productId: 4, warehouseId: 3, rackId: 6, quantity: 18, type: 'OUT', referenceNumber: 'SO-DEL-2026-205', notes: 'Corporate workstation kit', performedBy: 1, createdAt: daysAgo(5) },
    { id: nextIds.stockMovement++, productId: 5, warehouseId: 5, rackId: 10, quantity: 10, type: 'OUT', referenceNumber: 'SO-BLR-2026-206', notes: 'Stock depleted - Indiranagar order', performedBy: 1, createdAt: daysAgo(1) },
    { id: nextIds.stockMovement++, productId: 6, warehouseId: 1, rackId: 3, quantity: 25, type: 'IN', referenceNumber: 'PO-JPR-2026-105', notes: 'Furniture shipment from Aravalli', performedBy: 1, createdAt: daysAgo(14) },
    { id: nextIds.stockMovement++, productId: 7, warehouseId: 1, rackId: 3, quantity: 4, type: 'OUT', referenceNumber: 'SO-JPR-2026-207', notes: 'Standing desks for C-Scheme office', performedBy: 1, createdAt: daysAgo(3) },
    { id: nextIds.stockMovement++, productId: 8, warehouseId: 2, rackId: 4, quantity: 120, type: 'IN', referenceNumber: 'PO-VKI-2026-106', notes: 'Packaging boxes from Ahmedabad', performedBy: 1, createdAt: daysAgo(12) },
    { id: nextIds.stockMovement++, productId: 9, warehouseId: 2, rackId: 4, quantity: 42, type: 'OUT', referenceNumber: 'SO-MUM-2026-208', notes: 'Dispatched to Bhiwandi hub', performedBy: 1, createdAt: daysAgo(4) },
    { id: nextIds.stockMovement++, productId: 11, warehouseId: 2, rackId: 5, quantity: 150, type: 'IN', referenceNumber: 'PO-VKI-2026-107', notes: 'Annual safety gear stock', performedBy: 1, createdAt: daysAgo(10) },
    { id: nextIds.stockMovement++, productId: 12, warehouseId: 1, rackId: 3, quantity: 15, type: 'OUT', referenceNumber: 'SO-JPR-2026-209', notes: 'Routine office dispatch', performedBy: 1, createdAt: daysAgo(1) }
  );

  // Unified Orders & Items
  db.orders.push(
    { id: nextIds.order++, orderNumber: 'ORD-JPR-2026-001', status: 'pending', createdAt: daysAgo(2), updatedAt: daysAgo(2) },
    { id: nextIds.order++, orderNumber: 'ORD-DEL-2026-002', status: 'confirmed', createdAt: daysAgo(4), updatedAt: daysAgo(3) },
    { id: nextIds.order++, orderNumber: 'ORD-MUM-2026-003', status: 'completed', createdAt: daysAgo(8), updatedAt: daysAgo(6) },
    { id: nextIds.order++, orderNumber: 'ORD-BLR-2026-004', status: 'pending', createdAt: daysAgo(1), updatedAt: daysAgo(1) }
  );
  db.orderItems.push(
    { id: nextIds.orderItem++, orderId: 1, productId: 2, quantity: 8 },
    { id: nextIds.orderItem++, orderId: 1, productId: 3, quantity: 10 },
    { id: nextIds.orderItem++, orderId: 2, productId: 1, quantity: 5 },
    { id: nextIds.orderItem++, orderId: 3, productId: 8, quantity: 20 },
    { id: nextIds.orderItem++, orderId: 4, productId: 5, quantity: 15 }
  );

  // Purchase Orders
  db.purchaseOrders.push(
    { id: nextIds.purchaseOrder++, poNumber: 'PO-JPR-2026-301', supplierId: 5, warehouseId: 1, status: 'PENDING', totalAmount: 367500, createdAt: daysAgo(1), updatedAt: now },
    { id: nextIds.purchaseOrder++, poNumber: 'PO-VKI-2026-302', supplierId: 3, warehouseId: 2, status: 'ORDERED', totalAmount: 18000, createdAt: daysAgo(3), updatedAt: daysAgo(2) }
  );
  db.purchaseOrderItems.push(
    { id: nextIds.purchaseOrderItem++, purchaseOrderId: 1, productId: 2, quantity: 15, unitPrice: 24500 },
    { id: nextIds.purchaseOrderItem++, purchaseOrderId: 2, productId: 9, quantity: 50, unitPrice: 360 }
  );

  // Sales Orders
  db.salesOrders.push(
    { id: nextIds.salesOrder++, soNumber: 'SO-JPR-2026-401', customerId: 1, warehouseId: 1, status: 'CONFIRMED', totalAmount: 254997, createdAt: daysAgo(2), updatedAt: daysAgo(1) },
    { id: nextIds.salesOrder++, soNumber: 'SO-DEL-2026-402', customerId: 2, warehouseId: 3, status: 'PENDING', totalAmount: 159500, createdAt: daysAgo(1), updatedAt: now }
  );
  db.salesOrderItems.push(
    { id: nextIds.salesOrderItem++, salesOrderId: 1, productId: 1, quantity: 3, unitPrice: 84999 },
    { id: nextIds.salesOrderItem++, salesOrderId: 2, productId: 6, quantity: 11, unitPrice: 14500 }
  );

  // Notifications
  db.notifications.push(
    { id: nextIds.notification++, type: 'LOW_STOCK', title: 'Critical Stock: 27-inch 4K IPS Monitor (M101)', message: 'Only 3 units at Jaipur Central Hub (Sitapura) and 2 at Bengaluru Tech Depot. Reorder level is 12.', read: false, createdAt: daysAgo(1) },
    { id: nextIds.notification++, type: 'OUT_OF_STOCK', title: 'Out of Stock: Mechanical Office Keyboard (KEY-MECH-02)', message: 'Zero units remaining at Bengaluru Tech Depot (Whitefield). Immediate replenishment required.', read: false, createdAt: now },
    { id: nextIds.notification++, type: 'LOW_STOCK', title: 'Low Stock: Stretch Wrap Film Roll (PKG-WRP-02)', message: '38 rolls left at Jaipur North Depot (VKI). Reorder threshold is 60 rolls.', read: false, createdAt: daysAgo(1) },
    { id: nextIds.notification++, type: 'ORDER', title: 'New Purchase Order: PO-JPR-2026-301', message: 'Pending restock of 15× 4K monitors for Jaipur Central Hub from Deccan Electronics.', read: true, createdAt: daysAgo(2) }
  );

  initialized = true;
  console.log('✅ In-memory database initialized with Jaipur & pan-India warehouse data');
}

// Complete ORM-like interface matching controller & service calls
export const simpleDb = {
  User: createCollection('users', 'user'),
  Category: createCollection('categories', 'category'),
  Supplier: createCollection('suppliers', 'supplier'),
  Customer: createCollection('customers', 'customer'),
  Warehouse: createCollection('warehouses', 'warehouse'),
  Rack: createCollection('racks', 'rack'),
  Product: createCollection('products', 'product'),
  Inventory: createCollection('inventory', 'inventory', { updatedOnly: true }),
  StockMovement: createCollection('stockMovements', 'stockMovement', { timestamps: false }),
  Order: createCollection('orders', 'order'),
  OrderItem: createCollection('orderItems', 'orderItem', { timestamps: false }),
  PurchaseOrder: createCollection('purchaseOrders', 'purchaseOrder'),
  PurchaseOrderItem: createCollection('purchaseOrderItems', 'purchaseOrderItem', { timestamps: false }),
  SalesOrder: createCollection('salesOrders', 'salesOrder'),
  SalesOrderItem: createCollection('salesOrderItems', 'salesOrderItem', { timestamps: false }),
  Notification: createCollection('notifications', 'notification', { timestamps: false }),
  Prediction: createCollection('predictions', 'prediction', { timestamps: false }),
};
