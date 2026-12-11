import React, { useState, useEffect } from 'react';
import { api, exportToCsv } from '../services/api';
import { inventoryEventBus } from '../services/eventBus';

export default function Replenishment({ showToast, onNavigate }) {
  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [approvingTarget, setApprovingTarget] = useState(null);
  const [approvalQuantity, setApprovalQuantity] = useState(0);
  const [approvalRemarks, setApprovalRemarks] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadRecommendations = async () => {
    try {
      setLoading(true);
      const data = await api.getReplenishmentRecommendations();
      setRecommendations(data || []);
      if (data && data.length > 0 && !expandedId) {
        setExpandedId(data[0].productId);
      }
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
    const unsubscribe = inventoryEventBus.subscribe(() => {
      loadRecommendations();
    });
    return unsubscribe;
  }, []);

  const openApproveModal = (rec) => {
    setApprovingTarget(rec);
    setApprovalQuantity(rec.recommendedQuantity);
    setApprovalRemarks(`Approved Reorder: ${rec.recommendedQuantity} units from ${rec.supplierName || 'vendor'}`);
  };

  const handleConfirmRestock = async (e) => {
    e.preventDefault();
    if (!approvingTarget) return;
    try {
      setSubmitting(true);
      await api.approveRestock(
        approvingTarget.productId,
        parseInt(approvalQuantity, 10),
        approvalRemarks
      );
      showToast(
        `Restock Successful! Inwarded ${approvalQuantity} units of ${approvingTarget.productName}.`,
        'success'
      );
      setApprovingTarget(null);
      loadRecommendations();
      // Trigger global synchronization across all components
      inventoryEventBus.emit('stock:updated', { productId: approvingTarget.productId });
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const totalRecommendedCost = recommendations.reduce((sum, r) => sum + (r.estimatedCost || 0), 0);
  const totalRecommendedUnits = recommendations.reduce((sum, r) => sum + (r.recommendedQuantity || 0), 0);

  const handleExport = () => {
    const headers = [
      { label: 'SKU', key: 'sku' },
      { label: 'Product Name', key: 'productName' },
      { label: 'Category', key: 'categoryName' },
      { label: 'Supplier', key: 'supplierName' },
      { label: 'Current Stock', key: 'currentStock' },
      { label: 'Reorder Point', key: 'reorderPoint' },
      { label: 'Recommended Quantity', key: 'recommendedQuantity' },
      { label: 'Unit Price (INR)', key: 'unitPrice' },
      { label: 'Estimated Cost (INR)', key: 'estimatedCost' },
      { label: 'Urgency', key: 'urgencyLevel' },
      { label: 'Causal Reason', key: 'reason' },
    ];
    exportToCsv('Replenishment_Recommendations', headers, recommendations);
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-group">
          <h1>Intelligent Replenishment & Explainable AI (XAI)</h1>
          <p>Automated periodic review base-stock recommendations with causal decision explanations (Module 7 & 8)</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExport}>
            📥 Export Reorder List
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadRecommendations}>
            🔄 Refresh
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-amber">⚡</div>
          <div className="stat-content">
            <span className="stat-label">Active Reorder Items</span>
            <span className="stat-value">{recommendations.length}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-indigo">📦</div>
          <div className="stat-content">
            <span className="stat-label">Total Restock Units</span>
            <span className="stat-value">{totalRecommendedUnits}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-green">₹</div>
          <div className="stat-content">
            <span className="stat-label">Estimated Reorder Cost</span>
            <span className="stat-value">₹{Math.round(totalRecommendedCost).toLocaleString()}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-red">🚨</div>
          <div className="stat-content">
            <span className="stat-label">Critical / High Urgency</span>
            <span className="stat-value" style={{ color: '#ef4444' }}>
              {recommendations.filter((r) => r.urgencyLevel === 'CRITICAL' || r.urgencyLevel === 'HIGH').length}
            </span>
          </div>
        </div>
      </div>

      {/* Recommendations List with Causal XAI */}
      {loading ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
          Generating explainable replenishment recommendations...
        </div>
      ) : recommendations.length === 0 ? (
        <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
          <div style={{ fontSize: '42px', marginBottom: '12px' }}>✅</div>
          <h3 style={{ color: '#10b981', marginBottom: '8px' }}>All Inventory Levels Are Healthy!</h3>
          <p style={{ color: '#64748b' }}>
            No stationery products have breached their safety stock or lead-time demand thresholds.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {recommendations.map((rec) => {
            const isExpanded = expandedId === rec.productId;
            const isCritical = rec.urgencyLevel === 'CRITICAL';
            const isHigh = rec.urgencyLevel === 'HIGH';

            return (
              <div
                key={rec.productId}
                className="card"
                style={{
                  borderLeft: isCritical ? '5px solid #ef4444' : isHigh ? '5px solid #f59e0b' : '5px solid #3b82f6',
                  padding: '20px',
                }}
              >
                <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span
                        style={{
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: isCritical ? '#fee2e2' : isHigh ? '#fef3c7' : '#e0e7ff',
                          color: isCritical ? '#b91c1c' : isHigh ? '#b45309' : '#3730a3',
                        }}
                      >
                        {rec.urgencyLevel} URGENCY
                      </span>
                      <span style={{ fontFamily: 'monospace', fontWeight: 600, color: '#64748b' }}>{rec.sku}</span>
                      <h3 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: '#0f172a' }}>
                        {rec.productName}
                      </h3>
                    </div>
                    <div style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                      Category: <strong>{rec.categoryName}</strong> | Supplier: <strong>{rec.supplierName}</strong> | Lead Time: <strong>{rec.leadTimeDays} days</strong>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '12px', color: '#64748b' }}>Current Stock / Threshold</div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: rec.currentStock <= rec.reorderPoint ? '#ef4444' : '#0f172a' }}>
                        {rec.currentStock} / {rec.reorderPoint} units
                      </div>
                    </div>

                    <div style={{ textAlign: 'right', background: '#f8fafc', padding: '8px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                      <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600 }}>RECOMMENDED ORDER</div>
                      <div style={{ fontSize: '18px', fontWeight: 800, color: '#4f46e5' }}>
                        +{rec.recommendedQuantity} units
                      </div>
                      <div style={{ fontSize: '12px', color: '#059669', fontWeight: 600 }}>
                        ₹{rec.estimatedCost?.toLocaleString()}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        style={{ background: '#059669', borderColor: '#059669', fontWeight: 600 }}
                        onClick={() => openApproveModal(rec)}
                      >
                        ✓ 1-Click Restock
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        style={{ fontSize: '11px', padding: '3px 8px' }}
                        onClick={() => setExpandedId(isExpanded ? null : rec.productId)}
                      >
                        {isExpanded ? 'Hide Causal XAI ▲' : 'Why this qty? (XAI) ▼'}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Algorithmic Reason Bar */}
                <div
                  style={{
                    marginTop: '12px',
                    padding: '8px 12px',
                    background: '#f1f5f9',
                    borderRadius: '6px',
                    fontSize: '13px',
                    color: '#334155',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>💡</span>
                  <span><strong>Decision Context:</strong> {rec.reason}</span>
                </div>

                {/* Explainable AI (XAI) Expanded Breakdown */}
                {isExpanded && rec.causalFactors && (
                  <div
                    style={{
                      marginTop: '14px',
                      padding: '14px',
                      background: '#f8fafc',
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                    }}
                  >
                    <h4 style={{ fontSize: '13px', fontWeight: 700, color: '#334155', marginBottom: '10px' }}>
                      🧠 Explainable AI (XAI) Causal Breakdown Factors:
                    </h4>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                      {rec.causalFactors.map((cf, idx) => (
                        <div
                          key={idx}
                          style={{
                            background: '#ffffff',
                            padding: '10px 12px',
                            borderRadius: '6px',
                            border: '1px solid #cbd5e1',
                          }}
                        >
                          <div style={{ fontSize: '12px', fontWeight: 700, color: '#4f46e5', marginBottom: '2px' }}>
                            {cf.factor}
                          </div>
                          <div style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.4 }}>
                            {cf.detail}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 1-Click Approve Restock Modal */}
      {approvingTarget && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3>⚡ Confirm 1-Click Restock Order</h3>
              <button type="button" className="btn-close" onClick={() => setApprovingTarget(null)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleConfirmRestock}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px' }}>
                <div style={{ background: '#f8fafc', padding: '12px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                  <div style={{ fontWeight: 700, fontSize: '15px', color: '#0f172a' }}>{approvingTarget.productName}</div>
                  <div style={{ fontSize: '12px', color: '#64748b' }}>
                    SKU: {approvingTarget.sku} | Supplier: {approvingTarget.supplierName}
                  </div>
                  <div style={{ fontSize: '13px', color: '#334155', marginTop: '6px' }}>
                    Current Stock: <strong>{approvingTarget.currentStock}</strong> &rarr; New Stock will be:{' '}
                    <strong style={{ color: '#059669' }}>
                      {approvingTarget.currentStock + (parseInt(approvalQuantity, 10) || 0)} units
                    </strong>
                  </div>
                </div>

                <div>
                  <label className="form-label">Replenishment Quantity (Units) *</label>
                  <input
                    type="number"
                    min="1"
                    className="form-input"
                    value={approvalQuantity}
                    onChange={(e) => setApprovalQuantity(e.target.value)}
                    required
                  />
                  <small style={{ color: '#64748b', fontSize: '11px' }}>
                    Total Order Value: ₹{(approvalQuantity * approvingTarget.unitPrice).toFixed(2)}
                  </small>
                </div>

                <div>
                  <label className="form-label">Audit Remarks / Purchase Reference</label>
                  <input
                    type="text"
                    className="form-input"
                    value={approvalRemarks}
                    onChange={(e) => setApprovalRemarks(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ marginTop: '20px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setApprovingTarget(null)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Executing Restock...' : 'Confirm & Inward Stock'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
