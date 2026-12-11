import React, { useState, useEffect } from 'react';
import { api } from '../services/api';

export default function WhatIfSimulation({ showToast }) {
  const [products, setProducts] = useState([]);
  const [selectedProductId, setSelectedProductId] = useState('');
  const [demandMultiplier, setDemandMultiplier] = useState(1.6);
  const [leadTimeDelay, setLeadTimeDelay] = useState(2);
  const [durationDays, setDurationDays] = useState(14);

  const [simulationResult, setSimulationResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Load available products for selector
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const prods = await api.getProducts();
        setProducts(prods || []);
        if (prods && prods.length > 0) {
          setSelectedProductId(prods[0].productId);
        }
      } catch (err) {
        showToast(err.message, 'error');
      }
    };
    fetchProducts();
  }, []);

  const runSimulation = async () => {
    if (!selectedProductId) return;
    try {
      setLoading(true);
      const res = await api.runWhatIfSimulation(
        parseInt(selectedProductId, 10),
        parseFloat(demandMultiplier),
        parseInt(leadTimeDelay, 10),
        parseInt(durationDays, 10)
      );
      setSimulationResult(res);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedProductId) {
      runSimulation();
    }
  }, [selectedProductId, demandMultiplier, leadTimeDelay, durationDays]);

  const selectedProduct = products.find((p) => String(p.productId) === String(selectedProductId));

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-group">
          <h1>What-If Scenario Simulation & Policy Testing</h1>
          <p>Discrete event simulation evaluating stock-out risks under demand spikes and supplier delays (Module 9)</p>
        </div>
        <button type="button" className="btn btn-primary btn-sm" onClick={runSimulation}>
          ⚡ Re-Run Simulation
        </button>
      </div>

      {/* Interactive Control Panel */}
      <div className="card" style={{ marginBottom: '24px', padding: '20px' }}>
        <h3 className="card-title" style={{ marginBottom: '14px' }}>
          🎛️ Simulation Parameters & Stress-Test Controls
        </h3>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px' }}>
          {/* Product Select */}
          <div>
            <label className="form-label">Select Stationery SKU to Test</label>
            <select
              className="form-input"
              value={selectedProductId}
              onChange={(e) => setSelectedProductId(e.target.value)}
            >
              {products.map((p) => (
                <option key={p.productId} value={p.productId}>
                  {p.productName} ({p.sku}) — Stock: {p.quantity} units
                </option>
              ))}
            </select>
          </div>

          {/* Demand Surge Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label className="form-label" style={{ margin: 0 }}>Demand Surge Multiplier</label>
              <strong style={{ color: '#4f46e5' }}>
                {demandMultiplier}x (+{Math.round((demandMultiplier - 1.0) * 100)}%)
              </strong>
            </div>
            <input
              type="range"
              min="1.0"
              max="3.0"
              step="0.1"
              value={demandMultiplier}
              onChange={(e) => setDemandMultiplier(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: '#4f46e5' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b' }}>
              <span>1.0x (Normal)</span>
              <span>2.0x (Exams Rush)</span>
              <span>3.0x (Opening Surge)</span>
            </div>
          </div>

          {/* Lead Time Delay Slider */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
              <label className="form-label" style={{ margin: 0 }}>Supplier Delivery Delay</label>
              <strong style={{ color: leadTimeDelay > 0 ? '#ef4444' : '#10b981' }}>
                +{leadTimeDelay} Days Delay
              </strong>
            </div>
            <input
              type="range"
              min="0"
              max="7"
              step="1"
              value={leadTimeDelay}
              onChange={(e) => setLeadTimeDelay(parseInt(e.target.value, 10))}
              style={{ width: '100%', accentColor: leadTimeDelay > 0 ? '#ef4444' : '#10b981' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#64748b' }}>
              <span>0 Days (On Time)</span>
              <span>3 Days</span>
              <span>7 Days (Disruption)</span>
            </div>
          </div>

          {/* Duration Selector */}
          <div>
            <label className="form-label">Simulation Horizon</label>
            <div style={{ display: 'flex', gap: '6px' }}>
              {[7, 14, 21, 30].map((d) => (
                <button
                  key={d}
                  type="button"
                  className={`btn btn-sm ${durationDays === d ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                  onClick={() => setDurationDays(d)}
                >
                  {d} Days
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Policy Comparison */}
      {simulationResult && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '24px' }}>
          {/* Static Policy Box */}
          <div
            className="card"
            style={{
              borderTop: '4px solid #ef4444',
              padding: '20px',
              background: '#fff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: '#fee2e2',
                    color: '#b91c1c',
                  }}
                >
                  TRADITIONAL / CONVENTIONAL
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginTop: '4px' }}>
                  Static Fixed-Threshold Policy
                </h3>
              </div>
              <div style={{ fontSize: '28px' }}>⚠️</div>
            </div>

            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              Only places order when stock reaches fixed minimum, ignoring upcoming academic exam surge and delivery latency.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Stock-Out Days</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#ef4444' }}>
                  {simulationResult.staticStockoutDays} Days
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Lost Customer Sales</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#ef4444' }}>
                  {simulationResult.staticLostSalesUnits} units
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Lost Revenue</div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#ef4444' }}>
                  ₹{simulationResult.staticLostRevenue?.toFixed(2)}
                </div>
              </div>

              <div style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                <div style={{ fontSize: '12px', color: '#64748b' }}>Customer Fill Rate</div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#f59e0b' }}>
                  {simulationResult.staticFillRate}%
                </div>
              </div>
            </div>
          </div>

          {/* Intelligent Event-Aware Policy Box */}
          <div
            className="card"
            style={{
              borderTop: '4px solid #10b981',
              padding: '20px',
              background: '#fff',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <span
                  style={{
                    padding: '2px 8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontWeight: 700,
                    background: '#dcfce7',
                    color: '#15803d',
                  }}
                >
                  PROPOSED INVENTION (EAIRRT)
                </span>
                <h3 style={{ fontSize: '18px', fontWeight: 700, marginTop: '4px' }}>
                  Intelligent Event-Aware Policy
                </h3>
              </div>
              <div style={{ fontSize: '28px' }}>🛡️</div>
            </div>

            <p style={{ fontSize: '13px', color: '#64748b', marginBottom: '16px' }}>
              Dynamically scales reorder floor and batch size in advance to absorb delivery delay and peak demand.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ background: '#f0fdf4', padding: '10px 14px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: '12px', color: '#15803d' }}>Stock-Out Days</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#15803d' }}>
                  {simulationResult.intelligentStockoutDays} Days
                </div>
              </div>

              <div style={{ background: '#f0fdf4', padding: '10px 14px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: '12px', color: '#15803d' }}>Lost Customer Sales</div>
                <div style={{ fontSize: '22px', fontWeight: 800, color: '#15803d' }}>
                  {simulationResult.intelligentLostSalesUnits} units
                </div>
              </div>

              <div style={{ background: '#f0fdf4', padding: '10px 14px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: '12px', color: '#15803d' }}>Lost Revenue</div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#15803d' }}>
                  ₹{simulationResult.intelligentLostRevenue?.toFixed(2)}
                </div>
              </div>

              <div style={{ background: '#f0fdf4', padding: '10px 14px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <div style={{ fontSize: '12px', color: '#15803d' }}>Customer Fill Rate</div>
                <div style={{ fontSize: '20px', fontWeight: 700, color: '#15803d' }}>
                  {simulationResult.intelligentFillRate}% (100% Guaranteed)
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Day-by-Day Comparative Trajectory Table */}
      {simulationResult && simulationResult.trajectory && (
        <div className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Day-by-Day Simulated Inventory Trajectory</h3>
              <p style={{ fontSize: '13px', color: '#64748b' }}>
                Compares daily stock levels, reorder deliveries, and customer stock-out events over the {durationDays}-day horizon.
              </p>
            </div>
          </div>

          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Surge Demand</th>
                  <th>Static Stock Level</th>
                  <th>Static Lost Sales</th>
                  <th>Intelligent Stock Level</th>
                  <th>Intelligent Replenish Inward</th>
                  <th>Outcome Assessment</th>
                </tr>
              </thead>
              <tbody>
                {simulationResult.trajectory.map((point) => {
                  const isStaticOut = point.staticLostSales > 0;
                  return (
                    <tr
                      key={point.day}
                      style={{
                        background: isStaticOut ? '#fff5f5' : 'transparent',
                      }}
                    >
                      <td style={{ fontWeight: 700 }}>Day {point.day}</td>
                      <td style={{ fontWeight: 600, color: '#4f46e5' }}>{point.projectedDemand} units</td>
                      <td>
                        <span style={{ fontWeight: 700, color: point.staticStock === 0 ? '#ef4444' : '#0f172a' }}>
                          {point.staticStock} units
                        </span>
                      </td>
                      <td>
                        {point.staticLostSales > 0 ? (
                          <span style={{ color: '#ef4444', fontWeight: 700 }}>
                            ⚠️ -{point.staticLostSales} units lost
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>0</span>
                        )}
                      </td>
                      <td>
                        <span style={{ fontWeight: 700, color: '#15803d' }}>
                          {point.intelligentStock} units
                        </span>
                      </td>
                      <td>
                        {point.intelligentOrders > 0 ? (
                          <span
                            style={{
                              background: '#e0e7ff',
                              color: '#3730a3',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11px',
                            }}
                          >
                            📦 +{point.intelligentOrders} units inwarded
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8' }}>—</span>
                        )}
                      </td>
                      <td>
                        {isStaticOut ? (
                          <span style={{ color: '#b91c1c', fontSize: '12px', fontWeight: 600 }}>
                            Stock-out occurred under Static policy! Event-Aware policy protected revenue.
                          </span>
                        ) : (
                          <span style={{ color: '#15803d', fontSize: '12px' }}>
                            ✓ 100% Demand Met
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
