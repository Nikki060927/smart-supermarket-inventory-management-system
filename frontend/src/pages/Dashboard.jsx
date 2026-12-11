import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { inventoryEventBus } from '../services/eventBus';

export default function Dashboard({ onNavigate, showToast }) {
  const [summary, setSummary] = useState({
    totalProducts: 0,
    totalStock: 0,
    lowStockCount: 0,
    outOfStockCount: 0,
    inventoryValue: 0,
  });
  const [lowStockItems, setLowStockItems] = useState([]);
  const [activeEvent, setActiveEvent] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const [sumData, lowData, eventsData] = await Promise.all([
        api.getDashboardSummary(),
        api.getLowStockReport(),
        api.getAcademicEvents(),
      ]);
      setSummary(sumData || {});
      setLowStockItems(lowData || []);
      if (eventsData && eventsData.length > 0) {
        setActiveEvent(eventsData[0]);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
    const unsub = inventoryEventBus.subscribe(() => {
      loadDashboard();
    });
    return unsub;
  }, []);

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-group">
          <h1>Stationery Store Overview</h1>
          <p>Real-time metrics, stock levels, and inventory valuation</p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={loadDashboard}>
          🔄 Refresh
        </button>
      </div>

      {/* KPI Cards Ribbon */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-blue">📦</div>
          <div className="stat-content">
            <span className="stat-label">Total SKUs</span>
            <span className="stat-value">{summary.totalProducts}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-indigo">🔢</div>
          <div className="stat-content">
            <span className="stat-label">Total Stock Units</span>
            <span className="stat-value">{summary.totalStock}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-amber">⚠️</div>
          <div className="stat-content">
            <span className="stat-label">Low Stock Items</span>
            <span className="stat-value">{summary.lowStockCount}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-red">🚫</div>
          <div className="stat-content">
            <span className="stat-label">Out of Stock</span>
            <span className="stat-value">{summary.outOfStockCount}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-green">₹</div>
          <div className="stat-content">
            <span className="stat-label">Inventory Value</span>
            <span className="stat-value">₹{Number(summary.inventoryValue || 0).toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* Event-Aware Decision Support Banner */}
      <div
        className="card"
        style={{
          marginBottom: '20px',
          background: 'linear-gradient(135deg, #1e1b4b, #312e81)',
          color: '#ffffff',
          padding: '18px 22px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <div style={{ maxWidth: '600px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span
              style={{
                background: '#f59e0b',
                color: '#78350f',
                fontWeight: 800,
                fontSize: '11px',
                padding: '2px 8px',
                borderRadius: '4px',
              }}
            >
              EVENT-AWARE INTELLIGENCE
            </span>
            {activeEvent && (
              <span style={{ fontSize: '13px', color: '#cbd5e1' }}>
                Active: <strong>{activeEvent.eventName}</strong> ({activeEvent.demandMultiplier}x surge)
              </span>
            )}
          </div>
          <h3 style={{ fontSize: '17px', fontWeight: 700, margin: '2px 0 4px 0', color: '#ffffff' }}>
            Intelligent Demand Forecasting & Replenishment Support
          </h3>
          <p style={{ fontSize: '13px', color: '#cbd5e1', margin: 0 }}>
            Automated stock-out prediction, XAI replenishment recommendations, and What-If scenario simulations.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#ffffff', color: '#312e81', fontWeight: 700, border: 'none' }}
            onClick={() => onNavigate('forecasting')}
          >
            🔮 Forecasts & Risk
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: '#10b981', color: '#ffffff', fontWeight: 700, border: 'none' }}
            onClick={() => onNavigate('replenishment')}
          >
            ⚡ Intelligent Reorder
          </button>
          <button
            type="button"
            className="btn btn-sm"
            style={{ background: 'rgba(255,255,255,0.15)', color: '#ffffff', fontWeight: 600, border: '1px solid rgba(255,255,255,0.3)' }}
            onClick={() => onNavigate('whatif')}
          >
            🎛️ What-If Simulation
          </button>
        </div>
      </div>

      {/* Urgent Restock Attention Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">🚨 Low Stock Items Requiring Reorder</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              Items at or below reorder threshold. Recommended order quantity is calculated automatically.
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('stock')}>
            + Inward Stock
          </button>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Product Name</th>
                <th>SKU</th>
                <th>Category</th>
                <th>Current Stock</th>
                <th>Reorder Point</th>
                <th>Suggested Reorder</th>
                <th>Bin Location</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {lowStockItems.length === 0 ? (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '30px', color: '#64748b' }}>
                    ✅ All stationery products have sufficient stock levels!
                  </td>
                </tr>
              ) : (
                lowStockItems.map((item) => (
                  <tr key={item.productId}>
                    <td><strong>{item.productName}</strong></td>
                    <td><code>{item.sku}</code></td>
                    <td>{item.categoryName}</td>
                    <td>
                      <span style={{ fontWeight: '700', color: item.quantity === 0 ? '#dc2626' : '#d97706' }}>
                        {item.quantity} units
                      </span>
                    </td>
                    <td>{item.reorderPoint} units</td>
                    <td>
                      <span style={{ fontWeight: '700', color: '#4f46e5' }}>
                        +{(item.reorderPoint * 2) - item.quantity} units
                      </span>
                    </td>
                    <td><span style={{ background: '#f1f5f9', padding: '2px 6px', borderRadius: '4px' }}>{item.binLocation || 'N/A'}</span></td>
                    <td><StatusBadge status={item.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
