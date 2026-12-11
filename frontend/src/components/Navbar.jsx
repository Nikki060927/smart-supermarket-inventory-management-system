import React, { useState, useEffect } from 'react';
import ApiConfigModal from './ApiConfigModal';
import { api } from '../services/api';
import { inventoryEventBus } from '../services/eventBus';

export default function Navbar({ activePage, setActivePage, userRole, setUserRole, currentUser, onLogout }) {
  const [showApiModal, setShowApiModal] = useState(false);
  const [alerts, setAlerts] = useState({ totalAlerts: 0, alerts: [] });
  const [showAlertDropdown, setShowAlertDropdown] = useState(false);

  const titles = {
    dashboard: 'Store Dashboard & Overview',
    products: 'Stationery Product Catalog',
    suppliers: 'Vendor & Supplier Management',
    categories: 'Product Categories',
    stock: 'Stock Inward, Outward & Damaged Audit',
    sales: 'Point of Sale (POS) Billing',
    reports: 'Inventory Analytics & Valuation Reports',
    events: 'Academic Event Knowledge Base',
    forecasting: 'Event-Aware Demand Forecasting & Stock-Out Risk',
    replenishment: 'Intelligent Replenishment & Explainable AI (XAI)',
    whatif: 'What-If Scenario Simulation & Policy Testing',
    evaluation: 'Forecast Accuracy & Performance Evaluation',
  };

  const loadAlerts = async () => {
    try {
      const data = await api.getAlerts();
      setAlerts(data || { totalAlerts: 0, alerts: [] });
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadAlerts();
    const unsub = inventoryEventBus.subscribe(() => {
      loadAlerts();
    });
    return unsub;
  }, []);

  const today = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  return (
    <>
      <header className="top-navbar">
        <div className="navbar-page-title">{titles[activePage] || 'Smart Inventory'}</div>
        <div className="navbar-right">
          <span className="date-badge">📅 {today}</span>

          {/* Active Alerts Bell */}
          <div style={{ position: 'relative' }}>
            <button
              type="button"
              className="date-badge"
              onClick={() => setShowAlertDropdown(!showAlertDropdown)}
              style={{
                cursor: 'pointer',
                border: '1px solid #cbd5e1',
                background: alerts.totalAlerts > 0 ? '#fef2f2' : '#f8fafc',
                color: alerts.totalAlerts > 0 ? '#b91c1c' : '#334155',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                transition: 'all 0.15s ease',
              }}
              title="View Live Stock & Reorder Alerts"
            >
              <span>🔔</span>
              <span>Alerts</span>
              {alerts.totalAlerts > 0 && (
                <span
                  style={{
                    background: '#ef4444',
                    color: '#fff',
                    borderRadius: '10px',
                    padding: '0 6px',
                    fontSize: '11px',
                    fontWeight: 700,
                  }}
                >
                  {alerts.totalAlerts}
                </span>
              )}
            </button>

            {showAlertDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: '42px',
                  right: 0,
                  width: '320px',
                  background: '#ffffff',
                  boxShadow: '0 10px 25px -5px rgba(0,0,0,0.15)',
                  borderRadius: '10px',
                  border: '1px solid #e2e8f0',
                  padding: '12px',
                  zIndex: 1000,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <strong style={{ fontSize: '13px', color: '#0f172a' }}>Active Stock Warnings</strong>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>{alerts.totalAlerts} items</span>
                </div>

                {alerts.alerts && alerts.alerts.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '240px', overflowY: 'auto' }}>
                    {alerts.alerts.map((al, idx) => (
                      <div
                        key={idx}
                        style={{
                          background: al.severity === 'CRITICAL' ? '#fee2e2' : '#fef3c7',
                          padding: '8px 10px',
                          borderRadius: '6px',
                          fontSize: '12px',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                          <span style={{ color: al.severity === 'CRITICAL' ? '#b91c1c' : '#92400e' }}>
                            {al.productName}
                          </span>
                          <span>{al.currentStock} units</span>
                        </div>
                        <div style={{ color: '#475569', fontSize: '11px', marginTop: '2px' }}>
                          {al.message}
                        </div>
                      </div>
                    ))}
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      style={{ marginTop: '8px', width: '100%' }}
                      onClick={() => {
                        setShowAlertDropdown(false);
                        if (setActivePage) setActivePage('replenishment');
                      }}
                    >
                      ⚡ Open Intelligent Replenishment
                    </button>
                  </div>
                ) : (
                  <div style={{ fontSize: '12.5px', color: '#10b981', padding: '10px 0', textAlign: 'center' }}>
                    ✓ No urgent stock-outs or warnings!
                  </div>
                )}
              </div>
            )}
          </div>

          {/* API Server Config Button */}
          <button
            type="button"
            className="date-badge"
            onClick={() => setShowApiModal(true)}
            style={{
              cursor: 'pointer',
              border: '1px solid #cbd5e1',
              background: '#f8fafc',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              transition: 'all 0.15s ease'
            }}
            title="Configure Backend API Server URL"
          >
            <span>🔌</span>
            <span>API Server</span>
          </button>

        {/* User Session Profile Badge */}
        {currentUser && (
          <div className="user-profile-badge" title="Active Logged-In User">
            <span>👤</span>
            <span>{currentUser.name || (userRole === 'ADMIN' ? 'Admin' : 'Staff')}</span>
            <span className={`user-role-tag ${userRole === 'ADMIN' ? 'admin' : 'staff'}`}>
              {userRole}
            </span>
          </div>
        )}

        {/* Role Quick Toggle */}
        <div className="role-toggle" title="Switch User Profile">
          <button
            type="button"
            className={`role-btn ${currentUser?.username === 'admin' ? 'active' : ''}`}
            onClick={() => setUserRole('ADMIN', 'Admin')}
          >
            Admin
          </button>
          <button
            type="button"
            className={`role-btn ${currentUser?.username === 'staff1' ? 'active' : ''}`}
            onClick={() => setUserRole('STAFF', 'Staff 1')}
          >
            Staff 1
          </button>
          <button
            type="button"
            className={`role-btn ${currentUser?.username === 'staff2' ? 'active' : ''}`}
            onClick={() => setUserRole('STAFF', 'Staff 2')}
          >
            Staff 2
          </button>
        </div>

        {/* Logout Button */}
        {onLogout && (
          <button
            type="button"
            className="btn-logout"
            onClick={onLogout}
            title="Sign out of system"
          >
            <span>🚪</span>
            <span>Logout</span>
          </button>
        )}
      </div>
    </header>
    <ApiConfigModal isOpen={showApiModal} onClose={() => setShowApiModal(false)} />
    </>
  );
}

