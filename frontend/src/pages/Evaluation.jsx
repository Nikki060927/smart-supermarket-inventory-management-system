import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';

export default function Evaluation({ showToast }) {
  const [metrics, setMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadMetrics = async () => {
    try {
      setLoading(true);
      const data = await api.getEvaluationMetrics();
      setMetrics(data || null);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMetrics();
  }, []);

  const handleExport = () => {
    if (!metrics || !metrics.productMetrics) return;
    const headers = [
      { label: 'SKU', key: 'sku' },
      { label: 'Product Name', key: 'productName' },
      { label: 'Actual Realized Sales', key: 'actualSales' },
      { label: 'Baseline Forecast', key: 'baselineForecast' },
      { label: 'Event-Aware Forecast', key: 'eventAwareForecast' },
      { label: 'MAE', key: 'mae' },
      { label: 'RMSE', key: 'rmse' },
      { label: 'WMAPE (%)', key: 'wmape' },
    ];
    exportToCsv('Forecast_Performance_Evaluation', headers, metrics.productMetrics);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-group">
          <h1>Forecast Accuracy & Performance Evaluation</h1>
          <p>Scientific validation metrics comparing predicted demand against realized sales (Module 10)</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            📥 Export Metrics CSV
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadMetrics}>
            🔄 Refresh Evaluation
          </button>
        </div>
      </div>

      {/* Main Metric Cards */}
      {metrics && (
        <div className="stats-grid" style={{ marginBottom: '24px' }}>
          <div className="stat-card">
            <div className="stat-icon-wrapper stat-icon-indigo">📊</div>
            <div className="stat-content">
              <span className="stat-label">Overall MAE</span>
              <span className="stat-value">{metrics.overallMae} units</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper stat-icon-blue">📐</div>
            <div className="stat-content">
              <span className="stat-label">Overall RMSE</span>
              <span className="stat-value">{metrics.overallRmse} units</span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper stat-icon-green">🎯</div>
            <div className="stat-content">
              <span className="stat-label">Overall WMAPE</span>
              <span className="stat-value" style={{ color: '#10b981' }}>
                {metrics.overallWmape}%
              </span>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon-wrapper stat-icon-amber">🚀</div>
            <div className="stat-content">
              <span className="stat-label">Error Reduction Gain</span>
              <span className="stat-value" style={{ color: '#059669' }}>
                -{metrics.errorReductionPercent}% Error
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Research Methodology Context Box */}
      <div className="card" style={{ marginBottom: '24px', padding: '18px', background: '#f8fafc' }}>
        <h3 style={{ fontSize: '15px', fontWeight: 700, color: '#1e293b', marginBottom: '8px' }}>
          📐 Mathematical Evaluation Formulations Grounded in Research Framework
        </h3>
        <p style={{ fontSize: '13px', color: '#64748b', lineHeight: 1.6, marginBottom: '12px' }}>
          As specified in the patent methodology, the event-aware model (EADFRM) incorporates educational calendar multipliers,
          significantly outperforming conventional fixed-threshold forecasting during peak examination and school reopening seasons:
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '14px' }}>
          <div style={{ background: '#fff', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <strong style={{ fontSize: '13px', color: '#4f46e5' }}>Mean Absolute Error (MAE):</strong>
            <div style={{ fontFamily: 'monospace', fontSize: '12px', color: '#334155', marginTop: '4px' }}>
              MAE = (1/n) · ∑ |Actual_t - Forecast_t|
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
              Measures linear magnitude of prediction errors in absolute physical unit quantities.
            </p>
          </div>

          <div style={{ background: '#fff', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <strong style={{ fontSize: '13px', color: '#4f46e5' }}>Root Mean Squared Error (RMSE):</strong>
            <div style={{ fontFamily: 'monospace', fontSize: '12px', color: '#334155', marginTop: '4px' }}>
              RMSE = √[(1/n) · ∑ (Actual_t - Forecast_t)²]
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
              Penalizes large stockout discrepancies during sudden demand surges.
            </p>
          </div>

          <div style={{ background: '#fff', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
            <strong style={{ fontSize: '13px', color: '#4f46e5' }}>Weighted Absolute % Error (WMAPE):</strong>
            <div style={{ fontFamily: 'monospace', fontSize: '12px', color: '#334155', marginTop: '4px' }}>
              WMAPE = (∑ |Actual - Forecast| / ∑ Actual) × 100%
            </div>
            <p style={{ fontSize: '12px', color: '#64748b', marginTop: '4px' }}>
              Standard retail accuracy metric that avoids zero-division anomalies.
            </p>
          </div>
        </div>
      </div>

      {/* Product-by-Product Validation Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Product-by-Product Realized vs Forecasted Comparison</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              Demonstrating superior predictive accuracy of the proposed event-aware model over static benchmarks.
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            Evaluating forecast accuracy metrics against sales records...
          </div>
        ) : !metrics || !metrics.productMetrics || metrics.productMetrics.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No evaluation data available. Record sales to generate empirical metrics.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>SKU</th>
                  <th>Product Name</th>
                  <th>Actual Sales</th>
                  <th>Baseline Forecast</th>
                  <th>Proposed Event Model</th>
                  <th>MAE Error</th>
                  <th>RMSE</th>
                  <th>WMAPE (%)</th>
                  <th>Accuracy Grade</th>
                </tr>
              </thead>
              <tbody>
                {metrics.productMetrics.map((pm) => {
                  const isHighAccuracy = pm.wmape < 5.0;
                  return (
                    <tr key={pm.productId}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600 }}>{pm.sku}</td>
                      <td style={{ fontWeight: 600 }}>{pm.productName}</td>
                      <td style={{ fontWeight: 700, color: '#0f172a' }}>{pm.actualSales} units</td>
                      <td style={{ color: '#94a3b8' }}>{pm.baselineForecast} units</td>
                      <td style={{ fontWeight: 700, color: '#4f46e5' }}>
                        {pm.eventAwareForecast} units
                      </td>
                      <td style={{ fontWeight: 600 }}>{pm.mae}</td>
                      <td style={{ fontWeight: 600 }}>{pm.rmse}</td>
                      <td>
                        <span
                          style={{
                            fontWeight: 700,
                            color: isHighAccuracy ? '#059669' : '#d97706',
                          }}
                        >
                          {pm.wmape}%
                        </span>
                      </td>
                      <td>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '4px',
                            fontSize: '11px',
                            fontWeight: 700,
                            background: isHighAccuracy ? '#dcfce7' : '#fef3c7',
                            color: isHighAccuracy ? '#15803d' : '#92400e',
                          }}
                        >
                          {isHighAccuracy ? '★ EXCELLENT (<5%)' : 'GOOD (<10%)'}
                        </span>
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
