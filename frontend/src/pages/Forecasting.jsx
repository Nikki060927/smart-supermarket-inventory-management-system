import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';
import { inventoryEventBus } from '../services/eventBus';

export default function Forecasting({ showToast, onNavigate }) {
  const [forecasts, setForecasts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [horizon, setHorizon] = useState('7'); // 1, 3, 7, 14, 30
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    try {
      setLoading(true);
      const [fData, catData] = await Promise.all([
        api.getDemandForecasts(selectedCategory),
        api.getCategories(),
      ]);
      setForecasts(fData || []);
      setCategories(catData || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    const unsubscribe = inventoryEventBus.subscribe(() => {
      loadData();
    });
    return unsubscribe;
  }, [selectedCategory]);

  const filteredForecasts = forecasts.filter((f) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      f.productName?.toLowerCase().includes(term) ||
      f.sku?.toLowerCase().includes(term) ||
      f.categoryName?.toLowerCase().includes(term)
    );
  });

  const getHorizonUnits = (item) => {
    switch (horizon) {
      case '1': return item.forecast1Day;
      case '3': return item.forecast3Day;
      case '7': return item.forecast7Day;
      case '14': return item.forecast14Day;
      case '30': return item.forecast30Day;
      default: return item.forecast7Day;
    }
  };

  const getRiskBadge = (level) => {
    switch (level) {
      case 'CRITICAL_DEPLETED':
        return { label: 'CRITICAL (OUT OF STOCK)', bg: '#fee2e2', color: '#b91c1c' };
      case 'HIGH_RISK':
        return { label: 'HIGH RISK (RUNOUT IMMINENT)', bg: '#ffedd5', color: '#c2410c' };
      case 'MODERATE_RISK':
        return { label: 'MODERATE RISK', bg: '#fef3c7', color: '#b45309' };
      case 'SAFE':
      default:
        return { label: 'SAFE BUFFER', bg: '#dcfce7', color: '#15803d' };
    }
  };

  const handleExport = () => {
    const headers = [
      { label: 'SKU', key: 'sku' },
      { label: 'Product Name', key: 'productName' },
      { label: 'Category', key: 'categoryName' },
      { label: 'Current Stock', key: 'currentStock' },
      { label: 'Base Velocity (u/day)', key: 'baseVelocity' },
      { label: 'Active Multiplier', key: 'activeMultiplier' },
      { label: 'Adjusted Demand/Day', key: 'adjustedDailyDemand' },
      { label: `${horizon}-Day Forecast`, key: 'projected' },
      { label: 'Days Remaining (DIR)', key: 'daysOfInventoryRemaining' },
      { label: 'Stock-Out Risk', key: 'riskLevel' },
    ];
    const rows = filteredForecasts.map((f) => ({
      ...f,
      projected: getHorizonUnits(f),
    }));
    exportToCsv(`Demand_Forecast_${horizon}D`, headers, rows);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-group">
          <h1>Event-Aware Demand Forecasting & Risk Assessment</h1>
          <p>Multi-horizon demand projection and stock-out probability models (Module 4 & 6)</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            📥 Export CSV
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadData}>
            🔄 Refresh Forecasts
          </button>
        </div>
      </div>

      {/* Forecasting KPI Ribbon */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-indigo">🔮</div>
          <div className="stat-content">
            <span className="stat-label">Total Projected {horizon}D Units</span>
            <span className="stat-value">
              {Math.round(filteredForecasts.reduce((acc, f) => acc + getHorizonUnits(f), 0))}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-red">⚠️</div>
          <div className="stat-content">
            <span className="stat-label">High-Risk / Depleted SKUs</span>
            <span className="stat-value" style={{ color: '#ef4444' }}>
              {filteredForecasts.filter((f) => f.riskLevel === 'HIGH_RISK' || f.riskLevel === 'CRITICAL_DEPLETED').length}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-amber">📅</div>
          <div className="stat-content">
            <span className="stat-label">Active Academic Surge</span>
            <span className="stat-value" style={{ color: '#f59e0b' }}>
              {forecasts.length > 0 && forecasts[0].activeMultiplier > 1.0
                ? `+${Math.round((forecasts[0].activeMultiplier - 1.0) * 100)}% Surge`
                : 'Baseline (1.0x)'}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-green">🛡️</div>
          <div className="stat-content">
            <span className="stat-label">Safe Buffer SKUs</span>
            <span className="stat-value" style={{ color: '#10b981' }}>
              {filteredForecasts.filter((f) => f.riskLevel === 'SAFE').length}
            </span>
          </div>
        </div>
      </div>

      {/* Control Filters */}
      <div className="card" style={{ marginBottom: '20px', padding: '16px' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
          {/* Horizon Selector */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#475569' }}>Forecast Horizon:</span>
            <div style={{ display: 'flex', gap: '4px' }}>
              {['1', '3', '7', '14', '30'].map((h) => (
                <button
                  key={h}
                  type="button"
                  className={`btn btn-sm ${horizon === h ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setHorizon(h)}
                >
                  {h} Days
                </button>
              ))}
            </div>
          </div>

          {/* Category & Search */}
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flex: 1, maxWidth: '500px' }}>
            <select
              className="form-input"
              style={{ width: '180px' }}
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.categoryId} value={c.categoryId}>
                  {c.categoryName}
                </option>
              ))}
            </select>

            <input
              type="text"
              className="form-input"
              placeholder="Search by product name or SKU..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
      </div>

      {/* Forecast Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Product Demand Trajectory & Stock-Out Exposure</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              Forecast combines historical sales velocity with academic calendar multipliers and supplier lead time (3 days).
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            Calculating event-aware demand forecasts...
          </div>
        ) : filteredForecasts.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No products match the selected criteria.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product Name</th>
                  <th>Current Stock</th>
                  <th>Daily Velocity</th>
                  <th>Event Multiplier</th>
                  <th>{horizon}-Day Demand</th>
                  <th>Lead Time Demand</th>
                  <th>Days Remaining (DIR)</th>
                  <th>Risk Level</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredForecasts.map((item) => {
                  const badge = getRiskBadge(item.riskLevel);
                  const projected = getHorizonUnits(item);
                  return (
                    <tr key={item.productId}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{item.sku}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{item.productName}</div>
                        <div style={{ fontSize: '11px', color: '#64748b' }}>{item.categoryName}</div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: 700,
                            color: item.currentStock <= item.reorderPoint ? '#ef4444' : '#0f172a',
                          }}
                        >
                          {item.currentStock} units
                        </span>
                      </td>
                      <td>{item.baseVelocity} u/d</td>
                      <td>
                        <span style={{ fontWeight: 600, color: item.activeMultiplier > 1 ? '#059669' : '#475569' }}>
                          {item.activeMultiplier}x
                        </span>
                      </td>
                      <td style={{ fontWeight: 700, color: '#4f46e5' }}>{projected} units</td>
                      <td>{item.leadTimeDemand} units</td>
                      <td>
                        <span
                          style={{
                            fontWeight: 600,
                            color: item.daysOfInventoryRemaining < 3 ? '#ef4444' : '#475569',
                          }}
                        >
                          {item.daysOfInventoryRemaining} days
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: badge.bg,
                            color: badge.color,
                          }}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {item.riskLevel !== 'SAFE' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ padding: '4px 10px', fontSize: '12px' }}
                            onClick={() => onNavigate && onNavigate('replenishment')}
                          >
                            ⚡ Reorder
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
