import bcrypt from 'bcrypt';

// In-memory database - simple and fast!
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

// Initialize with admin user and sample operational data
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
    phone: '1234567890',
    fcmToken: null,
    createdAt: now,
    updatedAt: now,
  });

  // Categories
  db.categories.push(
    { id: nextIds.category++, name: 'Electronics', description: 'Electronic devices and accessories', createdAt: now, updatedAt: now },
    { id: nextIds.category++, name: 'Furniture', description: 'Office furniture', createdAt: now, updatedAt: now },
    { id: nextIds.category++, name: 'Stationery', description: 'Office supplies', createdAt: now, updatedAt: now }
  );

  // Suppliers
  db.suppliers.push(
    { id: nextIds.supplier++, name: 'Tech Supplies Inc', email: 'contact@techsupplies.com', phone: '555-0100', address: '123 Business St, San Jose, CA', createdAt: now, updatedAt: now },
    { id: nextIds.supplier++, name: 'Office World', email: 'sales@officeworld.com', phone: '555-0200', address: '456 Market Ave, New York, NY', createdAt: now, updatedAt: now }
  );

  // Customers
  db.customers.push(
    { id: nextIds.customer++, name: 'Acme Retail', email: 'orders@acmeretail.com', phone: '555-0300', address: '789 Commerce Rd, Chicago, IL', createdAt: now, updatedAt: now },
    { id: nextIds.customer++, name: 'Northwind Offices', email: 'buying@northwind.com', phone: '555-0400', address: '321 Harbor Blvd, Seattle, WA', createdAt: now, updatedAt: now }
  );

  // Warehouses
  db.warehouses.push(
    { id: nextIds.warehouse++, name: 'Main Warehouse', location: 'New York, NY', createdAt: now, updatedAt: now },
    { id: nextIds.warehouse++, name: 'West Coast Warehouse', location: 'Los Angeles, CA', createdAt: now, updatedAt: now }
  );

  // Racks
  db.racks.push(
    { id: nextIds.rack++, name: 'Rack A1', warehouseId: 1, createdAt: now, updatedAt: now },
    { id: nextIds.rack++, name: 'Rack B1', warehouseId: 1, createdAt: now, updatedAt: now },
    { id: nextIds.rack++, name: 'Rack A1', warehouseId: 2, createdAt: now, updatedAt: now }
  );

  // Products
  db.products.push(
    { id: nextIds.product++, name: 'Dell XPS 15 Laptop', sku: 'LAP-001', barcode: '123456789', description: 'Business laptop', price: 1299.99, costPrice: 950.0, reorderLevel: 10, safetyStock: 5, categoryId: 1, supplierId: 1, imageUrl: null, createdAt: now, updatedAt: now },
    { id: nextIds.product++, name: '27-inch 4K Monitor', sku: 'M101', barcode: '234567890', description: 'UltraSharp 4K display', price: 399.99, costPrice: 280.0, reorderLevel: 10, safetyStock: 5, categoryId: 1, supplierId: 1, imageUrl: null, createdAt: now, updatedAt: now },
    { id: nextIds.product++, name: 'Wireless Mouse', sku: 'MOU-001', barcode: '345678901', description: 'Ergonomic wireless mouse', price: 29.99, costPrice: 14.0, reorderLevel: 20, safetyStock: 10, categoryId: 1, supplierId: 1, imageUrl: null, createdAt: now, updatedAt: now },
    { id: nextIds.product++, name: 'Ergonomic Office Chair', sku: 'CHR-001', barcode: '456789012', description: 'Mesh lumbar support chair', price: 299.99, costPrice: 180.0, reorderLevel: 8, safetyStock: 4, categoryId: 2, supplierId: 2, imageUrl: null, createdAt: now, updatedAt: now }
  );

  // Inventory
  db.inventory.push(
    { id: nextIds.inventory++, productId: 1, warehouseId: 1, rackId: 1, quantity: 25, updatedAt: now },
    { id: nextIds.inventory++, productId: 1, warehouseId: 2, rackId: 3, quantity: 10, updatedAt: now },
    { id: nextIds.inventory++, productId: 2, warehouseId: 1, rackId: 1, quantity: 3, updatedAt: now }, // Low stock!
    { id: nextIds.inventory++, productId: 3, warehouseId: 1, rackId: 2, quantity: 14, updatedAt: now }, // Below reorder level!
    { id: nextIds.inventory++, productId: 4, warehouseId: 2, rackId: 3, quantity: 18, updatedAt: now }
  );

  // Stock Movements
  db.stockMovements.push(
    { id: nextIds.stockMovement++, productId: 1, warehouseId: 1, rackId: 1, quantity: 30, type: 'IN', referenceNumber: 'PO-2026-001', notes: 'Initial laptop shipment', performedBy: 1, createdAt: daysAgo(10) },
    { id: nextIds.stockMovement++, productId: 1, warehouseId: 1, rackId: 1, quantity: 5, type: 'OUT', referenceNumber: 'SO-2026-001', notes: 'Fulfilled customer order', performedBy: 1, createdAt: daysAgo(4) },
    { id: nextIds.stockMovement++, productId: 2, warehouseId: 1, rackId: 1, quantity: 12, type: 'IN', referenceNumber: 'PO-2026-002', notes: 'Initial monitor batch', performedBy: 1, createdAt: daysAgo(12) },
    { id: nextIds.stockMovement++, productId: 2, warehouseId: 1, rackId: 1, quantity: 9, type: 'OUT', referenceNumber: 'SO-2026-002', notes: 'High monitor demand', performedBy: 1, createdAt: daysAgo(2) },
    { id: nextIds.stockMovement++, productId: 3, warehouseId: 1, rackId: 2, quantity: 6, type: 'OUT', referenceNumber: 'SO-2026-003', notes: 'Retail dispatch', performedBy: 1, createdAt: daysAgo(1) }
  );

  // Sample Orders & Items
  db.orders.push(
    { id: nextIds.order++, orderNumber: 'ORD-2026-001', status: 'pending', createdAt: daysAgo(2), updatedAt: daysAgo(2) },
    { id: nextIds.order++, orderNumber: 'ORD-2026-002', status: 'completed', createdAt: daysAgo(5), updatedAt: daysAgo(3) }
  );
  db.orderItems.push(
    { id: nextIds.orderItem++, orderId: 1, productId: 2, quantity: 5 },
    { id: nextIds.orderItem++, orderId: 2, productId: 1, quantity: 2 }
  );

  // Sample Purchase & Sales Orders
  db.purchaseOrders.push(
    { id: nextIds.purchaseOrder++, poNumber: 'PO-2026-001', supplierId: 1, warehouseId: 1, status: 'PENDING', totalAmount: 2800.0, createdAt: daysAgo(2), updatedAt: daysAgo(2) }
  );
  db.purchaseOrderItems.push(
    { id: nextIds.purchaseOrderItem++, purchaseOrderId: 1, productId: 2, quantity: 10, unitPrice: 280.0 }
  );

  db.salesOrders.push(
    { id: nextIds.salesOrder++, soNumber: 'SO-2026-001', customerId: 1, warehouseId: 1, status: 'CONFIRMED', totalAmount: 1999.95, createdAt: daysAgo(1), updatedAt: daysAgo(1) }
  );
  db.salesOrderItems.push(
    { id: nextIds.salesOrderItem++, salesOrderId: 1, productId: 2, quantity: 5, unitPrice: 399.99 }
  );

  // Sample Notifications
  db.notifications.push(
    { id: nextIds.notification++, type: 'LOW_STOCK', title: 'Low Stock: 27-inch 4K Monitor (M101)', message: 'Only 3 units remaining in Main Warehouse (reorder level: 10).', read: false, createdAt: daysAgo(1) },
    { id: nextIds.notification++, type: 'LOW_STOCK', title: 'Low Stock: Wireless Mouse (MOU-001)', message: 'Only 14 units remaining in Main Warehouse (reorder level: 20).', read: false, createdAt: now }
  );

  initialized = true;
  console.log('✅ In-memory database initialized with admin user and sample data');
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
