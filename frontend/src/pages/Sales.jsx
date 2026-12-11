import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import ExportCsvButton from '../components/ExportCsvButton';
import { inventoryEventBus } from '../services/eventBus';

export default function Sales({ showToast }) {
  const [products, setProducts] = useState([]);
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(true);

  // Selector Form State
  const [selectedProductId, setSelectedProductId] = useState('');
  const [quantityToAdd, setQuantityToAdd] = useState(1);
  const [error, setError] = useState('');

  // Cart / Multi-Item Bill State
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('Walk-in Customer');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMode, setPaymentMode] = useState('Cash');

  // Receipt Modal State
  const [activeReceipt, setActiveReceipt] = useState(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const [prods, sls] = await Promise.all([
        api.getProducts(),
        api.getSalesHistory(),
      ]);
      setProducts(prods || []);
      setSales(sls || []);
      if (prods && prods.length > 0 && !selectedProductId) {
        const available = prods.find((p) => p.quantity > 0) || prods[0];
        setSelectedProductId(available.productId);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const selectedProduct = products.find((p) => String(p.productId) === String(selectedProductId));
  const availableStock = selectedProduct ? selectedProduct.quantity : 0;
  const currentInCart = cart.find((item) => item.productId === Number(selectedProductId));
  const effectiveAvailable = availableStock - (currentInCart ? currentInCart.quantity : 0);
  const numToAdd = parseInt(quantityToAdd, 10) || 0;
  const isAddStockInsufficient = numToAdd > effectiveAvailable;

  // Add Item to Bill Cart
  const handleAddToCart = (e) => {
    e.preventDefault();
    setError('');

    if (!selectedProduct) {
      setError('Please choose a stationery item to add.');
      return;
    }
    if (numToAdd <= 0) {
      setError('Quantity to add must be at least 1.');
      return;
    }
    if (numToAdd > effectiveAvailable) {
      setError(`Cannot add ${numToAdd} units. Only ${effectiveAvailable} additional units available in stock.`);
      return;
    }

    setCart((prevCart) => {
      const existingIdx = prevCart.findIndex((item) => item.productId === selectedProduct.productId);
      if (existingIdx >= 0) {
        const updated = [...prevCart];
        const newQty = updated[existingIdx].quantity + numToAdd;
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: newQty,
          lineTotal: Math.round(newQty * updated[existingIdx].unitPrice * 100) / 100,
        };
        return updated;
      } else {
        return [
          ...prevCart,
          {
            productId: selectedProduct.productId,
            productName: selectedProduct.productName,
            sku: selectedProduct.sku,
            unitPrice: Number(selectedProduct.unitPrice),
            quantity: numToAdd,
            maxStock: selectedProduct.quantity,
            lineTotal: Math.round(numToAdd * Number(selectedProduct.unitPrice) * 100) / 100,
          },
        ];
      }
    });

    setQuantityToAdd(1);
    showToast(`Added ${numToAdd}x ${selectedProduct.productName} to bill`, 'success');
  };

  // Update item quantity inside cart
  const updateCartQty = (productId, newQty) => {
    setError('');
    const qty = parseInt(newQty, 10);
    if (isNaN(qty) || qty <= 0) return;

    setCart((prevCart) =>
      prevCart.map((item) => {
        if (item.productId === productId) {
          if (qty > item.maxStock) {
            setError(`Stock limit reached for ${item.productName} (Max: ${item.maxStock})`);
            return item;
          }
          return {
            ...item,
            quantity: qty,
            lineTotal: Math.round(qty * item.unitPrice * 100) / 100,
          };
        }
        return item;
      })
    );
  };

  // Remove item from cart
  const removeFromCart = (productId) => {
    setCart((prevCart) => prevCart.filter((item) => item.productId !== productId));
  };

  // Clear entire cart
  const clearCart = () => {
    if (cart.length > 0 && window.confirm('Are you sure you want to clear all items from the current bill?')) {
      setCart([]);
      setError('');
    }
  };

  // Cart Calculations
  const billTotalAmount = cart.reduce((sum, item) => sum + item.lineTotal, 0);
  const totalBillUnits = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Complete Multi-Item Sale
  const handleCompleteSale = async () => {
    setError('');
    if (cart.length === 0) {
      setError('Please add at least one item to the bill before completing the sale.');
      return;
    }

    try {
      const itemsPayload = cart.map((item) => ({
        productId: item.productId,
        quantitySold: item.quantity,
      }));

      const result = await api.recordBatchSale(itemsPayload, customerName, paymentMode);

      showToast(`Bill #${result.billNumber} generated successfully! Total: ₹${result.totalAmount.toFixed(2)}`, 'success');

      // Populate Receipt for modal display and printing
      setActiveReceipt({
        billNumber: result.billNumber,
        saleDate: result.saleDate || new Date().toLocaleString(),
        customerName: result.customerName || customerName,
        customerPhone: customerPhone,
        paymentMode: result.paymentMode || paymentMode,
        items: result.sales && result.sales.length > 0 ? result.sales : cart,
        totalAmount: result.totalAmount || billTotalAmount,
        totalUnits: result.totalItems || totalBillUnits,
      });

      // Clear current cart and reload inventory counts
      setCart([]);
      loadData();
      inventoryEventBus.emit('sale:recorded', { items: itemsPayload });
    } catch (err) {
      setError(err.message);
      showToast(err.message, 'error');
    }
  };

  // Print Receipt Trigger
  const handlePrintReceipt = () => {
    window.print();
  };

  // View past bill from history
  const handleViewHistoricalReceipt = (saleRecord) => {
    setActiveReceipt({
      billNumber: `REC-${saleRecord.saleId}`,
      saleDate: saleRecord.saleDate,
      customerName: 'Customer',
      customerPhone: '',
      paymentMode: 'Cash / Verified',
      items: [
        {
          productId: saleRecord.productId,
          productName: saleRecord.productName,
          quantity: saleRecord.quantitySold,
          quantitySold: saleRecord.quantitySold,
          unitPrice: saleRecord.unitPrice,
          totalAmount: saleRecord.totalAmount,
          lineTotal: saleRecord.totalAmount,
        },
      ],
      totalAmount: saleRecord.totalAmount,
      totalUnits: saleRecord.quantitySold,
    });
  };

  const csvHeaders = [
    { label: 'Receipt ID', key: 'saleId' },
    { label: 'Product Name', key: 'productName' },
    { label: 'Quantity Sold', key: 'quantitySold' },
    { label: 'Unit Price (INR)', key: 'unitPrice' },
    { label: 'Total Amount (INR)', key: 'totalAmount' },
    { label: 'Sale Date', key: 'saleDate' },
  ];

  return (
    <div className="page-container">
      {/* Page Header */}
      <div className="page-header no-print">
        <div className="page-title-group">
          <h1>Point of Sale (POS) & Multiple Item Billing</h1>
          <p>Create multi-item customer invoices with automated inventory deductions and instant printable receipts</p>
        </div>
      </div>

      {error && (
        <div className="no-print" style={{ padding: '12px 16px', background: '#fee2e2', color: '#b91c1c', borderRadius: '8px', marginBottom: '16px', fontSize: '13px', border: '1px solid #f87171' }}>
          ⚠️ {error}
        </div>
      )}

      {/* POS Two-Column Workspace */}
      <div className="no-print" style={{ display: 'grid', gridTemplateColumns: 'minmax(320px, 1fr) minmax(420px, 1.4fr)', gap: '20px', marginBottom: '24px' }}>
        
        {/* Left Column: Product Selection & Customer Info */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          
          {/* Add Item Card */}
          <div className="card" style={{ height: 'fit-content' }}>
            <div className="card-header">
              <h3 className="card-title">🛍️ Select Stationery Item</h3>
            </div>

            <form onSubmit={handleAddToCart}>
              <div className="form-group" style={{ marginBottom: '14px' }}>
                <label className="form-label">Stationery Product *</label>
                <select
                  className="form-input"
                  value={selectedProductId}
                  onChange={(e) => setSelectedProductId(e.target.value)}
                  required
                >
                  <option value="">-- Choose Item to Sell --</option>
                  {products.map((p) => (
                    <option key={p.productId} value={p.productId} disabled={p.quantity === 0}>
                      {p.productName} ({p.sku}) — ₹{Number(p.unitPrice).toFixed(2)} [{p.quantity} in stock]{p.quantity === 0 ? ' [OUT OF STOCK]' : ''}
                    </option>
                  ))}
                </select>
              </div>

              {selectedProduct && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                  <div className="form-group">
                    <label className="form-label">Unit Rate</label>
                    <input
                      type="text"
                      className="form-input"
                      value={`₹${Number(selectedProduct.unitPrice).toFixed(2)}`}
                      disabled
                      style={{ background: '#f8fafc', fontWeight: '600', color: '#4f46e5' }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Available on Shelf</label>
                    <input
                      type="text"
                      className="form-input"
                      value={`${effectiveAvailable} units`}
                      disabled
                      style={{
                        background: '#f8fafc',
                        fontWeight: '600',
                        color: effectiveAvailable <= 0 ? '#dc2626' : effectiveAvailable <= 10 ? '#d97706' : '#16a34a',
                      }}
                    />
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '14px', alignItems: 'flex-end', marginBottom: '16px' }}>
                <div className="form-group">
                  <label className="form-label">Quantity to Add *</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minWidth: '46px', minHeight: '48px', padding: '0', fontSize: '22px', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      onClick={() => setQuantityToAdd((q) => Math.max(1, q - 1))}
                      disabled={numToAdd <= 1}
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      max={effectiveAvailable > 0 ? effectiveAvailable : 1}
                      className="form-input"
                      style={{ textAlign: 'center', fontWeight: '700', fontSize: '18px', width: '76px', minHeight: '48px' }}
                      value={quantityToAdd}
                      onChange={(e) => setQuantityToAdd(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      disabled={effectiveAvailable <= 0}
                    />
                    <button
                      type="button"
                      className="btn btn-secondary"
                      style={{ minWidth: '46px', minHeight: '48px', padding: '0', fontSize: '22px', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                      onClick={() => setQuantityToAdd((q) => Math.min(effectiveAvailable, q + 1))}
                      disabled={numToAdd >= effectiveAvailable}
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="btn btn-primary"
                  style={{ minHeight: '48px', padding: '12px 24px', fontSize: '16px', fontWeight: '700', whiteSpace: 'nowrap' }}
                  disabled={effectiveAvailable <= 0 || isAddStockInsufficient}
                >
                  ➕ Add to Bill
                </button>
              </div>

              {selectedProduct && effectiveAvailable > 0 && (
                <div style={{ fontSize: '14px', color: '#64748b' }}>
                  Shelf Bin: <strong>{selectedProduct.binLocation || 'Main Aisle'}</strong> | Subtotal: <strong>₹{((Number(selectedProduct.unitPrice) || 0) * numToAdd).toFixed(2)}</strong>
                </div>
              )}
            </form>
          </div>

          {/* Customer & Payment Meta Card */}
          <div className="card" style={{ height: 'fit-content' }}>
            <div className="card-header" style={{ paddingBottom: '10px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: '600', color: '#334155' }}>👤 Bill &amp; Customer Details</h4>
            </div>
            <div className="form-grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div className="form-group">
                <label className="form-label">Customer Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Rahul Sharma"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Contact / Phone</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. 9876543210"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                />
              </div>
              <div className="form-group col-span-2">
                <label className="form-label">Payment Method</label>
                <select
                  className="form-input"
                  value={paymentMode}
                  onChange={(e) => setPaymentMode(e.target.value)}
                >
                  <option value="Cash">💵 Cash</option>
                  <option value="UPI / QR Code">📱 UPI / QR Code</option>
                  <option value="Debit / Credit Card">💳 Debit / Credit Card</option>
                </select>
              </div>
            </div>
          </div>

        </div>

        {/* Right Column: Multi-Item Current Bill Register */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
          <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h3 className="card-title">🧾 Current Bill Register</h3>
              <p style={{ fontSize: '14px', color: '#64748b', marginTop: '2px' }}>
                {cart.length} distinct item{cart.length === 1 ? '' : 's'} in cart
              </p>
            </div>
            {cart.length > 0 && (
              <button
                type="button"
                className="btn btn-secondary"
                style={{ padding: '8px 18px', minHeight: '40px', fontSize: '14px', fontWeight: '600', color: '#ef4444' }}
                onClick={clearCart}
              >
                🗑️ Clear Bill
              </button>
            )}
          </div>

          {/* Cart Table Container */}
          <div style={{ flex: 1, overflowY: 'auto', minHeight: '220px', maxHeight: '420px', border: '1px solid #f1f5f9', borderRadius: '10px', marginBottom: '18px' }}>
            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '52px 20px', color: '#94a3b8' }}>
                <div style={{ fontSize: '48px', marginBottom: '10px' }}>🛒</div>
                <div style={{ fontWeight: '700', color: '#475569', fontSize: '17px' }}>Current Bill is Empty</div>
                <div style={{ fontSize: '14.5px', marginTop: '6px' }}>
                  Select stationery products on the left and click "Add to Bill"
                </div>
              </div>
            ) : (
              <table className="data-table" style={{ margin: 0 }}>
                <thead>
                  <tr>
                    <th>Item &amp; SKU</th>
                    <th style={{ textAlign: 'right' }}>Price</th>
                    <th style={{ textAlign: 'center' }}>Qty</th>
                    <th style={{ textAlign: 'right' }}>Total</th>
                    <th style={{ textAlign: 'center', width: '48px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {cart.map((item) => (
                    <tr key={item.productId}>
                      <td>
                        <div style={{ fontWeight: '700', color: '#0f172a', fontSize: '15.5px' }}>{item.productName}</div>
                        <span style={{ fontSize: '13px', color: '#64748b' }}>SKU: {item.sku}</span>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap', fontSize: '15px' }}>
                        ₹{item.unitPrice.toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ minWidth: '34px', minHeight: '34px', padding: 0, fontSize: '18px', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => updateCartQty(item.productId, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            -
                          </button>
                          <span style={{ fontWeight: '700', minWidth: '28px', textAlign: 'center', fontSize: '16px' }}>
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            className="btn btn-secondary"
                            style={{ minWidth: '34px', minHeight: '34px', padding: 0, fontSize: '18px', fontWeight: 'bold', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                            onClick={() => updateCartQty(item.productId, item.quantity + 1)}
                            disabled={item.quantity >= item.maxStock}
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td style={{ textAlign: 'right', fontWeight: '700', color: '#0f172a', whiteSpace: 'nowrap', fontSize: '15.5px' }}>
                        ₹{item.lineTotal.toFixed(2)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.productId)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#ef4444',
                            cursor: 'pointer',
                            fontSize: '20px',
                            padding: '6px 8px',
                            lineHeight: 1,
                          }}
                          title="Remove item from bill"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Bill Summary Banner */}
          <div style={{
            padding: '18px 24px',
            background: 'linear-gradient(135deg, #f8fafc 0%, #edf2f7 100%)',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}>
            <div>
              <div style={{ fontSize: '14.5px', color: '#475569' }}>
                Total Items: <strong>{cart.length}</strong> | Total Units: <strong>{totalBillUnits}</strong>
              </div>
              <div style={{ fontSize: '13.5px', color: '#64748b', marginTop: '4px' }}>
                Payment: <strong style={{ color: '#0f172a' }}>{paymentMode}</strong> | Customer: <strong style={{ color: '#0f172a' }}>{customerName || 'Walk-in'}</strong>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '12px', textTransform: 'uppercase', color: '#64748b', letterSpacing: '0.5px', fontWeight: '700' }}>
                Net Payable Amount
              </span>
              <div style={{ fontSize: '32px', fontWeight: '800', color: '#4f46e5', lineHeight: 1.1 }}>
                ₹{billTotalAmount.toFixed(2)}
              </div>
            </div>
          </div>

          {/* Checkout Action Button */}
          <button
            type="button"
            className="btn btn-primary"
            style={{
              marginTop: '18px',
              padding: '16px 28px',
              minHeight: '56px',
              fontSize: '18px',
              fontWeight: '800',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px',
              width: '100%',
              boxSizing: 'border-box',
            }}
            disabled={cart.length === 0}
            onClick={handleCompleteSale}
          >
            💳 Complete Sale &amp; Print Bill (₹{billTotalAmount.toFixed(2)})
          </button>
        </div>

      </div>

      {/* Sales History Log */}
      <div className="card no-print">
        <div className="card-header">
          <div>
            <h3 className="card-title">🧾 Point of Sale (POS) Billing History</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              Chronological log of completed customer sales with price, quantity, total bill values, and printable receipts
            </p>
          </div>
          <ExportCsvButton filename="sales_history" headers={csvHeaders} data={sales} />
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Receipt ID</th>
                <th>Item Purchased</th>
                <th>Qty Sold</th>
                <th>Unit Price</th>
                <th>Total Bill</th>
                <th>Timestamp</th>
                <th style={{ textAlign: 'center' }}>Receipt</th>
              </tr>
            </thead>
            <tbody>
              {sales.length === 0 ? (
                <tr>
                  <td colSpan="7" className="empty-state">No sales transactions recorded yet.</td>
                </tr>
              ) : (
                sales.map((s) => (
                  <tr key={s.saleId}>
                    <td><strong>#{s.saleId}</strong></td>
                    <td>{s.productName}</td>
                    <td><span style={{ fontWeight: '700' }}>{s.quantitySold} units</span></td>
                    <td>₹{Number(s.unitPrice).toFixed(2)}</td>
                    <td><strong style={{ color: '#15803d' }}>₹{Number(s.totalAmount).toFixed(2)}</strong></td>
                    <td style={{ fontSize: '12px', color: '#64748b' }}>{s.saleDate}</td>
                    <td style={{ textAlign: 'center' }}>
                      <button
                        type="button"
                        className="btn btn-secondary"
                        style={{ padding: '8px 16px', minHeight: '38px', fontSize: '14px', fontWeight: '600' }}
                        onClick={() => handleViewHistoricalReceipt(s)}
                      >
                        🖨️ Print
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================= */}
      {/* PROFESSIONAL BILL RECEIPT PRINT MODAL */}
      {/* ========================================================= */}
      {activeReceipt && (
        <div
          className="receipt-modal-backdrop"
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveReceipt(null);
          }}
        >
          <div
            style={{
              backgroundColor: '#ffffff',
              borderRadius: '12px',
              maxWidth: '480px',
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              maxHeight: '90vh',
            }}
          >
            {/* Modal Actions Bar (Hidden on Print) */}
            <div
              className="no-print"
              style={{
                padding: '14px 20px',
                background: '#0f172a',
                color: '#ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: '600', fontSize: '16px' }}>
                <span>🖨️</span> Customer Tax Invoice
              </div>
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                <button
                  type="button"
                  className="btn btn-primary"
                  style={{ padding: '8px 20px', minHeight: '40px', fontSize: '14.5px', fontWeight: '700' }}
                  onClick={handlePrintReceipt}
                >
                  Print Bill
                </button>
                <button
                  type="button"
                  style={{ background: 'transparent', border: 'none', color: '#94a3b8', fontSize: '24px', cursor: 'pointer', lineHeight: 1, padding: '4px 8px' }}
                  onClick={() => setActiveReceipt(null)}
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Printable Receipt Paper */}
            <div
              className="printable-receipt"
              style={{
                padding: '30px',
                overflowY: 'auto',
                backgroundColor: '#ffffff',
                color: '#0f172a',
                fontFamily: "'Courier New', Courier, monospace, monospace",
                fontSize: '13px',
                lineHeight: 1.4,
              }}
            >
              {/* Store Branding Header */}
              <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '800', letterSpacing: '1px', margin: 0, textTransform: 'uppercase' }}>
                  SMART STATIONERY STORE
                </h2>
                <div style={{ fontSize: '12px', color: '#475569', marginTop: '4px' }}>
                  Academic POS &amp; Retail Stationery Center
                </div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  Main Campus Blvd, Block-A | Ph: +91 98765 43210
                </div>
                <div style={{ fontSize: '11px', color: '#64748b' }}>
                  GSTIN / REG: 36AAACS1234F1Z5
                </div>
              </div>

              {/* Receipt Dotted Divider */}
              <div style={{ borderTop: '1px dashed #94a3b8', margin: '12px 0' }}></div>

              {/* Invoice Meta */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', fontSize: '12px' }}>
                <div><strong>Invoice No:</strong> {activeReceipt.billNumber}</div>
                <div style={{ textAlign: 'right' }}><strong>Date:</strong> {activeReceipt.saleDate}</div>
                <div><strong>Customer:</strong> {activeReceipt.customerName}</div>
                <div style={{ textAlign: 'right' }}><strong>Pay Mode:</strong> {activeReceipt.paymentMode}</div>
                {activeReceipt.customerPhone && (
                  <div><strong>Phone:</strong> {activeReceipt.customerPhone}</div>
                )}
              </div>

              {/* Receipt Dotted Divider */}
              <div style={{ borderTop: '1px dashed #94a3b8', margin: '12px 0' }}></div>

              {/* Line Items Table */}
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', margin: '8px 0' }}>
                <thead>
                  <tr style={{ borderBottom: '1px dashed #94a3b8', textAlign: 'left' }}>
                    <th style={{ padding: '6px 2px' }}>Item</th>
                    <th style={{ padding: '6px 2px', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '6px 2px', textAlign: 'right' }}>Rate</th>
                    <th style={{ padding: '6px 2px', textAlign: 'right' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {activeReceipt.items.map((it, idx) => {
                    const name = it.productName || 'Stationery Item';
                    const qty = it.quantity || it.quantitySold || 1;
                    const price = it.unitPrice || 0;
                    const total = it.lineTotal || it.totalAmount || (qty * price);
                    return (
                      <tr key={idx} style={{ borderBottom: '1px dotted #e2e8f0' }}>
                        <td style={{ padding: '6px 2px' }}>
                          <div>{name}</div>
                        </td>
                        <td style={{ padding: '6px 2px', textAlign: 'center' }}>{qty}</td>
                        <td style={{ padding: '6px 2px', textAlign: 'right' }}>₹{Number(price).toFixed(2)}</td>
                        <td style={{ padding: '6px 2px', textAlign: 'right', fontWeight: 'bold' }}>
                          ₹{Number(total).toFixed(2)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* Receipt Dotted Divider */}
              <div style={{ borderTop: '1px dashed #94a3b8', margin: '12px 0' }}></div>

              {/* Grand Total Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span>Total Items:</span>
                  <span>{activeReceipt.items.length} ({activeReceipt.totalUnits || activeReceipt.items.reduce((s, i) => s + (i.quantity || i.quantitySold || 1), 0)} units)</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '16px', fontWeight: '800', marginTop: '6px' }}>
                  <span>GRAND TOTAL:</span>
                  <span>₹{Number(activeReceipt.totalAmount).toFixed(2)}</span>
                </div>
              </div>

              {/* Receipt Dotted Divider */}
              <div style={{ borderTop: '1px dashed #94a3b8', margin: '14px 0' }}></div>

              {/* Footer Greetings & Attribution */}
              <div style={{ textAlign: 'center', fontSize: '11px', color: '#475569' }}>
                <div>Goods once sold can be exchanged within 3 days with receipt.</div>
                <div style={{ fontWeight: 'bold', margin: '6px 0' }}>*** THANK YOU FOR SHOPPING! VISIT AGAIN ***</div>
                <div style={{ fontSize: '10px', color: '#94a3b8' }}>
                  Academic Project SOP-COLLEGE-FSD-2026 | Team: Nikhila V &amp; Zaid Basha
                </div>
              </div>

            </div>

            {/* Modal Bottom Close Button (Hidden on Print) */}
            <div
              className="no-print"
              style={{
                padding: '16px 24px',
                background: '#f8fafc',
                borderTop: '1px solid #e2e8f0',
                display: 'flex',
                justifyContent: 'flex-end',
                gap: '12px',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                style={{ minHeight: '46px', padding: '10px 22px', fontSize: '15.5px' }}
                onClick={() => setActiveReceipt(null)}
              >
                Close
              </button>
              <button
                type="button"
                className="btn btn-primary"
                style={{ minHeight: '46px', padding: '10px 22px', fontSize: '15.5px', fontWeight: '700' }}
                onClick={handlePrintReceipt}
              >
                🖨️ Print Receipt
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
