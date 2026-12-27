import { useMemo, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { createProduct, stockIn } from '../services/api';

function parseCsvLine(line) {
  const result = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function parseCsvText(text) {
  const lines = text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .filter((line) => line.trim().length > 0);

  if (lines.length < 2) return { headers: [], rows: [] };

  const headers = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const rows = lines.slice(1).map((line, index) => {
    const values = parseCsvLine(line);
    const obj = { __row: index + 2 };
    headers.forEach((header, idx) => {
      obj[header] = values[idx] ?? '';
    });
    return obj;
  });

  return { headers, rows };
}

const TEMPLATES = {
  products: {
    filename: 'smart-inventory-products-template.csv',
    content: [
      'name,sku,price,costPrice,reorderLevel,safetyStock,category,supplier,barcode,description',
      'USB-C Docking Station,DOC-USBC-01,7999,5600,12,6,Electronics,Pink City Tech Distributors,8901001000999,Triple display Thunderbolt dock',
      'LED Warehouse Floodlight 100W,LED-WH-100,2499,1650,20,10,Industrial Hardware,Bharat Industrial Hardware,8901004000999,IP66 high bay industrial light',
    ].join('\n'),
  },
  inventory: {
    filename: 'smart-inventory-stockin-template.csv',
    content: [
      'sku,warehouse,rack,quantity,referenceNumber,notes',
      'M101,Jaipur Central Hub,JPR-A1 (Electronics),15,PO-JPR-2026-501,Emergency restock for Jaipur hub',
      'KEY-MECH-02,Bengaluru Tech Depot,BLR-A1 (IT Hardware),20,PO-BLR-2026-502,Replenishing depleted keyboard stock',
    ].join('\n'),
  },
};

export default function CsvImportModal({
  isOpen,
  mode = 'products',
  categories = [],
  suppliers = [],
  products = [],
  warehouses = [],
  racks = [],
  onClose,
  onSuccess,
}) {
  const fileInputRef = useRef(null);
  const [fileName, setFileName] = useState('');
  const [parsedRows, setParsedRows] = useState([]);
  const [error, setError] = useState('');
  const [importing, setImporting] = useState(false);
  const [resultSummary, setResultSummary] = useState(null);

  const isProducts = mode === 'products';

  const validatedRows = useMemo(() => {
    return parsedRows.map((row) => {
      if (isProducts) {
        const name = row.name || '';
        const sku = row.sku || '';
        const price = Number(row.price);
        const categoryMatch = categories.find(
          (c) =>
            String(c.id) === String(row.categoryid || row.category) ||
            c.name?.toLowerCase() === String(row.category || '').toLowerCase()
        );
        const supplierMatch = suppliers.find(
          (s) =>
            String(s.id) === String(row.supplierid || row.supplier) ||
            s.name?.toLowerCase() === String(row.supplier || '').toLowerCase()
        );

        const issues = [];
        if (!name) issues.push('Missing name');
        if (!sku) issues.push('Missing SKU');
        if (!Number.isFinite(price) || price <= 0) issues.push('Invalid price');

        return {
          rowNum: row.__row,
          valid: issues.length === 0,
          issues,
          preview: `${name || '—'} (${sku || '—'}) • ₹${Number.isFinite(price) ? price : '—'}`,
          payload: {
            name,
            sku,
            barcode: row.barcode || undefined,
            description: row.description || '',
            price,
            costPrice: row.costprice ? Number(row.costprice) : null,
            reorderLevel: row.reorderlevel ? Number(row.reorderlevel) : 10,
            safetyStock: row.safetystock ? Number(row.safetystock) : 5,
            categoryId: categoryMatch ? Number(categoryMatch.id) : null,
            supplierId: supplierMatch ? Number(supplierMatch.id) : null,
          },
        };
      }

      // Inventory stock-in mode
      const productMatch = products.find(
        (p) =>
          p.sku?.toLowerCase() === String(row.sku || '').toLowerCase() ||
          String(p.id) === String(row.productid || '')
      );
      const warehouseMatch = warehouses.find(
        (w) =>
          w.name?.toLowerCase() === String(row.warehouse || '').toLowerCase() ||
          String(w.id) === String(row.warehouseid || '')
      );
      const rackMatch = racks.find(
        (r) =>
          (!warehouseMatch || Number(r.warehouseId) === Number(warehouseMatch.id)) &&
          (r.name?.toLowerCase() === String(row.rack || '').toLowerCase() ||
            String(r.id) === String(row.rackid || ''))
      );
      const quantity = Number(row.quantity);

      const issues = [];
      if (!productMatch) issues.push(`SKU/Product not found (${row.sku || row.productid || 'empty'})`);
      if (!warehouseMatch) issues.push(`Warehouse not found (${row.warehouse || row.warehouseid || 'empty'})`);
      if (!Number.isFinite(quantity) || quantity <= 0) issues.push('Invalid quantity');

      return {
        rowNum: row.__row,
        valid: issues.length === 0,
        issues,
        preview: `${productMatch?.name || row.sku || '—'} → ${warehouseMatch?.name || row.warehouse || '—'} (+${Number.isFinite(quantity) ? quantity : '—'})`,
        payload: {
          productId: productMatch ? Number(productMatch.id) : null,
          warehouseId: warehouseMatch ? Number(warehouseMatch.id) : null,
          rackId: rackMatch ? Number(rackMatch.id) : null,
          quantity,
          referenceNumber: row.referencenumber || `CSV-${Date.now()}`,
          notes: row.notes || 'Bulk CSV import',
        },
      };
    });
  }, [parsedRows, isProducts, categories, suppliers, products, warehouses, racks]);

  const validCount = validatedRows.filter((r) => r.valid).length;
  const invalidCount = validatedRows.length - validCount;

  if (!isOpen) return null;

  const resetState = () => {
    setFileName('');
    setParsedRows([]);
    setError('');
    setResultSummary(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetState();
    onClose?.();
  };

  const handleDownloadTemplate = () => {
    const tpl = TEMPLATES[mode] || TEMPLATES.products;
    const blob = new Blob([tpl.content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = tpl.filename;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    setResultSummary(null);
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = String(e.target?.result || '');
        const { rows } = parseCsvText(text);
        if (!rows.length) {
          setError('CSV file has no data rows. Please include a header row and at least one record.');
          setParsedRows([]);
          return;
        }
        setParsedRows(rows);
      } catch {
        setError('Unable to parse CSV file. Please verify the format.');
        setParsedRows([]);
      }
    };
    reader.readAsText(file);
  };

  const handleImport = async () => {
    const toImport = validatedRows.filter((r) => r.valid);
    if (!toImport.length) {
      setError('No valid rows found to import.');
      return;
    }

    setImporting(true);
    setError('');
    let succeeded = 0;
    const failures = [];

    for (const row of toImport) {
      try {
        if (isProducts) {
          await createProduct(row.payload);
        } else {
          await stockIn(row.payload);
        }
        succeeded += 1;
      } catch (err) {
        failures.push(`Row ${row.rowNum}: ${err?.data?.message || err?.message || 'Failed'}`);
      }
    }

    setImporting(false);
    setResultSummary({ succeeded, failed: failures.length, failures });

    if (succeeded > 0) {
      onSuccess?.();
    }
  };

  return (
    <div
      onClick={handleClose}
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        zIndex: 1000,
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '720px',
          maxHeight: '90vh',
          overflowY: 'auto',
          background: '#ffffff',
          borderRadius: '18px',
          padding: '28px',
          boxShadow: '0 24px 60px rgba(15, 23, 42, 0.25)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '42px',
                height: '42px',
                borderRadius: '12px',
                background: '#eef2ff',
                color: '#4f46e5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <FileSpreadsheet size={22} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: '20px', color: '#111827' }}>
                {isProducts ? 'Bulk Import Products (CSV)' : 'Bulk Stock In (CSV)'}
              </h2>
              <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#6b7280' }}>
                Upload an Excel/ERP CSV export to add multiple records in seconds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            style={{ border: 'none', background: 'transparent', color: '#6b7280', cursor: 'pointer', padding: '4px' }}
          >
            <X size={20} />
          </button>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
            padding: '16px',
            borderRadius: '12px',
            border: '1px dashed #c7d2fe',
            background: '#f8fafc',
            marginBottom: '18px',
          }}
        >
          <div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#1f2937' }}>
              {fileName || 'Select a .csv file to upload'}
            </div>
            <div style={{ fontSize: '12.5px', color: '#6b7280', marginTop: '2px' }}>
              {isProducts
                ? 'Required columns: name, sku, price (optional: costPrice, reorderLevel, safetyStock, category, supplier, barcode)'
                : 'Required columns: sku, warehouse, quantity (optional: rack, referenceNumber, notes)'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={handleDownloadTemplate}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Download size={15} /> Template
            </button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => fileInputRef.current?.click()}
              style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <Upload size={15} /> Choose CSV
            </button>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            style={{ display: 'none' }}
          />
        </div>

        {error && (
          <div
            role="alert"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '12px 14px',
              borderRadius: '10px',
              background: '#fef2f2',
              border: '1px solid #fecaca',
              color: '#b91c1c',
              fontSize: '13.5px',
              marginBottom: '16px',
            }}
          >
            <AlertCircle size={16} />
            <span>{error}</span>
          </div>
        )}

        {validatedRows.length > 0 && (
          <div style={{ marginBottom: '18px' }}>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '10px', fontSize: '13px', fontWeight: 600 }}>
              <span style={{ color: '#047857' }}>✓ {validCount} valid row(s)</span>
              {invalidCount > 0 && <span style={{ color: '#b91c1c' }}>✕ {invalidCount} row(s) with issues</span>}
            </div>
            <div style={{ maxHeight: '220px', overflowY: 'auto', border: '1px solid #e5e7eb', borderRadius: '10px' }}>
              <table className="data-table" style={{ margin: 0, fontSize: '13px' }}>
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>Row</th>
                    <th>Preview</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {validatedRows.map((row) => (
                    <tr key={row.rowNum}>
                      <td>#{row.rowNum}</td>
                      <td>{row.preview}</td>
                      <td>
                        {row.valid ? (
                          <span style={{ color: '#047857', fontWeight: 600 }}>Ready</span>
                        ) : (
                          <span style={{ color: '#b91c1c', fontSize: '12px' }}>{row.issues.join(', ')}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {resultSummary && (
          <div
            style={{
              padding: '14px 16px',
              borderRadius: '12px',
              background: resultSummary.failed ? '#fffbeb' : '#ecfdf5',
              border: `1px solid ${resultSummary.failed ? '#fde68a' : '#a7f3d0'}`,
              marginBottom: '18px',
              fontSize: '13.5px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600, color: '#065f46' }}>
              <CheckCircle2 size={16} />
              <span>
                Imported {resultSummary.succeeded} record(s) successfully
                {resultSummary.failed > 0 ? ` (${resultSummary.failed} failed)` : ''}.
              </span>
            </div>
            {resultSummary.failures.length > 0 && (
              <ul style={{ margin: '8px 0 0', paddingLeft: '20px', color: '#92400e', fontSize: '12.5px' }}>
                {resultSummary.failures.slice(0, 5).map((msg, idx) => (
                  <li key={idx}>{msg}</li>
                ))}
              </ul>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button type="button" className="btn btn-secondary" onClick={handleClose}>
            {resultSummary ? 'Done' : 'Cancel'}
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleImport}
            disabled={importing || validCount === 0}
          >
            {importing ? 'Importing...' : `Import ${validCount} Valid Row${validCount === 1 ? '' : 's'}`}
          </button>
        </div>
      </div>
    </div>
  );
}
