-- Realistic Seed Data for Smart Inventory & Warehouse Management (Jaipur & Pan-India)
-- Run this AFTER running supabase-schema.sql

-- Clear existing data (in correct order due to foreign keys)
DELETE FROM "orderItem";
DELETE FROM "order";
DELETE FROM "stockMovement";
DELETE FROM "inventory";
DELETE FROM "product";
DELETE FROM "rack";
DELETE FROM "warehouse";
DELETE FROM "customer";
DELETE FROM "supplier";
DELETE FROM "category";
DELETE FROM "app_user";
DELETE FROM "notification";
DELETE FROM "prediction";

-- Reset sequences
ALTER SEQUENCE app_user_id_seq RESTART WITH 1;
ALTER SEQUENCE category_id_seq RESTART WITH 1;
ALTER SEQUENCE supplier_id_seq RESTART WITH 1;
ALTER SEQUENCE customer_id_seq RESTART WITH 1;
ALTER SEQUENCE warehouse_id_seq RESTART WITH 1;
ALTER SEQUENCE rack_id_seq RESTART WITH 1;
ALTER SEQUENCE product_id_seq RESTART WITH 1;
ALTER SEQUENCE inventory_id_seq RESTART WITH 1;
ALTER SEQUENCE "stockMovement_id_seq" RESTART WITH 1;
ALTER SEQUENCE order_id_seq RESTART WITH 1;
ALTER SEQUENCE "orderItem_id_seq" RESTART WITH 1;

-- Admin user (password: admin123 - valid bcrypt hash)
INSERT INTO "app_user" ("email", "username", "passwordHash", "name", "role", "phone") VALUES
('admin@inventory.com', 'admin', '$2b$10$H685VIWaP6Fts/1XNdHQ7.WF4NZctOQcL9ZUpf3m1DW2wkoK5I5SK', 'Admin User', 'ADMIN', '+91-98290-12345');

-- Categories
INSERT INTO "category" ("name", "description") VALUES
('Electronics', 'Laptops, monitors, scanners, and IT peripherals'),
('Office Furniture', 'Ergonomic chairs, modular desks, and storage'),
('Packaging & Logistics', 'Corrugated boxes, stretch wraps, and tapes'),
('Industrial Hardware', 'Pallet jacks, safety gear, and racking tools'),
('Stationery & Supplies', 'Office paper, labels, and barcode ribbons');

-- Suppliers (India)
INSERT INTO "supplier" ("name", "email", "phone", "address") VALUES
('Pink City Tech Distributors', 'orders@pinkcitytech.in', '+91-141-2774510', 'G-14, Sitapura IT Park, Jaipur, RJ 302022'),
('Aravalli Office Solutions', 'sales@aravallioffice.in', '+91-141-2338890', 'B-42, Tonk Road, Malviya Nagar, Jaipur, RJ 302017'),
('Rajputana Packaging Co.', 'supply@rajputanapack.in', '+91-79-26584421', 'Plot 18, GIDC Vatva, Ahmedabad, GJ 382445'),
('Bharat Industrial Hardware', 'dispatch@bharathardware.in', '+91-124-4091120', 'Sector 37, Industrial Estate, Gurugram, HR 122001'),
('Deccan Electronics Pvt. Ltd.', 'b2b@deccanelectronics.in', '+91-80-41239988', 'EPIP Zone, Whitefield, Bengaluru, KA 560066');

-- Customers (India)
INSERT INTO "customer" ("name", "email", "phone", "address") VALUES
('Jaipur Retail Mart', 'procurement@jaipurretail.in', '+91-141-2550192', 'MI Road, C-Scheme, Jaipur, RJ 302001'),
('Metro Corporate Spaces', 'buying@metrospaces.in', '+91-11-41008234', 'Block B, Connaught Place, New Delhi, DL 110001'),
('Western Freight Solutions', 'ops@westernfreight.in', '+91-22-67432100', 'MIDC, Andheri East, Mumbai, MH 400093'),
('Silicon Valley Workspaces', 'assets@svworkspaces.in', '+91-80-48902211', '100 Feet Road, Indiranagar, Bengaluru, KA 560038');

-- Warehouses (Jaipur & Pan-India Hubs)
INSERT INTO "warehouse" ("name", "location") VALUES
('Jaipur Central Hub', 'Sitapura Industrial Area, Jaipur, RJ'),
('Jaipur North Depot', 'Vishwakarma Industrial Area (VKI), Jaipur, RJ'),
('Delhi NCR Fulfillment Center', 'Okhla Phase III, New Delhi, DL'),
('Mumbai West Logistics Park', 'Bhiwandi, Thane, MH'),
('Bengaluru Tech Depot', 'Whitefield, Bengaluru, KA');

-- Racks
INSERT INTO "rack" ("name", "warehouseId") VALUES
('JPR-A1 (Electronics)', 1),
('JPR-A2 (Accessories)', 1),
('JPR-B1 (Furniture)', 1),
('VKI-A1 (Bulk Packaging)', 2),
('VKI-B2 (Heavy Hardware)', 2),
('DEL-A1 (Fast Moving)', 3),
('DEL-B1 (Office Supplies)', 3),
('MUM-A1 (Regional Reserve)', 4),
('MUM-C2 (Packaging Bay)', 4),
('BLR-A1 (IT Hardware)', 5),
('BLR-B1 (Monitors)', 5),
('BLR-C1 (Returns & QA)', 5);

-- Products
INSERT INTO "product" ("name", "sku", "description", "categoryId", "supplierId", "price", "reorderLevel", "safetyStock", "barcode") VALUES
('Dell Latitude 5440 Laptop', 'LAP-5440', '14-inch business laptop, i7 13th Gen, 16GB RAM, 512GB SSD', 1, 1, 84999.00, 10, 5, '8901001000011'),
('27-inch 4K IPS Monitor', 'M101', 'UltraSharp 4K USB-C commercial display', 1, 5, 32999.00, 12, 6, '8901001000028'),
('Handheld Barcode Scanner', 'SCN-2D-01', 'Wireless 2D QR & barcode scanner for warehouse ops', 1, 1, 4299.00, 15, 8, '8901001000035'),
('Wireless Ergonomic Mouse', 'MOU-WL-01', 'Dual-mode Bluetooth & 2.4GHz mouse', 1, 1, 1499.00, 30, 15, '8901001000042'),
('Mechanical Office Keyboard', 'KEY-MECH-02', 'Compact low-profile mechanical keyboard', 1, 5, 4999.00, 18, 8, '8901001000059'),
('Ergonomic Mesh Chair', 'CHR-ERG-01', 'Adjustable lumbar support high-back executive chair', 2, 2, 14500.00, 10, 5, '8901002000018'),
('Height-Adjustable Standing Desk', 'DSK-STD-01', 'Dual-motor electric desk frame with laminate top', 2, 2, 28999.00, 6, 3, '8901002000025'),
('5-Ply Corrugated Box (Pack of 50)', 'PKG-BOX-50', 'Heavy-duty export grade shipping cartons 18x14x12"', 3, 3, 2750.00, 40, 20, '8901003000015'),
('Stretch Wrap Film Roll (2kg)', 'PKG-WRP-02', 'Industrial pallet wrapping film, 23 micron', 3, 3, 540.00, 60, 30, '8901003000022'),
('Hydraulic Hand Pallet Jack (2.5T)', 'IND-PJ-25', '2500 kg capacity nylon wheel pallet truck', 4, 4, 21500.00, 4, 2, '8901004000012'),
('Industrial Safety Helmet (ISI)', 'IND-HLM-01', 'Ratchet suspension yellow HDPE safety helmet', 4, 4, 320.00, 50, 25, '8901004000029'),
('A4 Copier Paper 75 GSM (Box of 10)', 'STA-A4-10', '5000 sheets total per master carton', 5, 2, 2450.00, 25, 12, '8901005000019');

-- Inventory
INSERT INTO "inventory" ("productId", "warehouseId", "rackId", "quantity") VALUES
(1, 1, 1, 22),
(1, 3, 6, 14),
(1, 5, 10, 9),
(2, 1, 1, 3),
(2, 5, 11, 2),
(3, 1, 2, 8),
(3, 4, 8, 4),
(4, 1, 2, 45),
(4, 3, 6, 32),
(5, 5, 10, 0),
(6, 1, 3, 18),
(6, 3, 7, 11),
(7, 1, 3, 5),
(8, 2, 4, 95),
(8, 4, 9, 60),
(9, 2, 4, 38),
(10, 2, 5, 6),
(10, 4, 8, 3),
(11, 2, 5, 120),
(12, 1, 3, 40),
(12, 3, 7, 28);

-- Stock Movements
INSERT INTO "stockMovement" ("productId", "warehouseId", "rackId", "quantity", "type", "referenceNumber", "notes", "performedBy") VALUES
(1, 1, 1, 30, 'IN', 'PO-JPR-2026-101', 'Received batch at Sitapura Hub', 1),
(1, 1, 1, 8, 'OUT', 'SO-JPR-2026-201', 'Dispatched to Jaipur Retail Mart', 1),
(2, 1, 1, 18, 'IN', 'PO-JPR-2026-102', '4K monitors from Deccan Electronics', 1),
(2, 1, 1, 15, 'OUT', 'SO-DEL-2026-202', 'Bulk order for Metro Corporate Spaces', 1),
(2, 5, 11, 7, 'OUT', 'SO-BLR-2026-203', 'Whitefield enterprise rollout', 1),
(3, 1, 2, 20, 'IN', 'PO-JPR-2026-103', 'New scanner stock', 1),
(3, 1, 2, 12, 'OUT', 'SO-JPR-2026-204', 'Internal Jaipur hub rollout', 1),
(4, 3, 6, 50, 'IN', 'PO-DEL-2026-104', 'Okhla replenishment', 1),
(4, 3, 6, 18, 'OUT', 'SO-DEL-2026-205', 'Corporate workstation kit', 1),
(5, 5, 10, 10, 'OUT', 'SO-BLR-2026-206', 'Stock depleted - Indiranagar order', 1),
(6, 1, 3, 25, 'IN', 'PO-JPR-2026-105', 'Furniture shipment from Aravalli', 1),
(7, 1, 3, 4, 'OUT', 'SO-JPR-2026-207', 'Standing desks for C-Scheme office', 1),
(8, 2, 4, 120, 'IN', 'PO-VKI-2026-106', 'Packaging boxes from Ahmedabad', 1),
(9, 2, 4, 42, 'OUT', 'SO-MUM-2026-208', 'Dispatched to Bhiwandi hub', 1),
(11, 2, 5, 150, 'IN', 'PO-VKI-2026-107', 'Annual safety gear stock', 1),
(12, 1, 3, 15, 'OUT', 'SO-JPR-2026-209', 'Routine office dispatch', 1);

-- Orders
INSERT INTO "order" ("orderNumber", "status") VALUES
('ORD-JPR-2026-001', 'pending'),
('ORD-DEL-2026-002', 'confirmed'),
('ORD-MUM-2026-003', 'completed'),
('ORD-BLR-2026-004', 'pending');

INSERT INTO "orderItem" ("orderId", "productId", "quantity") VALUES
(1, 2, 8),
(1, 3, 10),
(2, 1, 5),
(3, 8, 20),
(4, 5, 15);

SELECT 'Jaipur & pan-India seed data inserted successfully!' AS message,
       'Login with: admin@inventory.com / admin123' AS credentials;
