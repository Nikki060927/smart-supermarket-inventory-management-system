import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { inventoryEventBus } from '../services/eventBus';

export default function Sidebar({ activePage, setActivePage, userRole }) {
  const [alertCount, setAlertCount] = useState(0);

  const fetchAlerts = async () => {
    try {
      const data = await api.getAlerts();
      setAlertCount(data?.totalAlerts || 0);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAlerts();
    const unsub = inventoryEventBus.subscribe(() => {
      fetchAlerts();
    });
    return unsub;
  }, []);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: '📊', adminOnly: false },
    { id: 'products', label: 'Products', icon: '📦', adminOnly: false },
    { id: 'categories', label: 'Categories', icon: '🏷️', adminOnly: true },
    { id: 'suppliers', label: 'Suppliers', icon: '🚚', adminOnly: true },
    { id: 'stock', label: 'Stock Movement', icon: '🔄', adminOnly: false },
    { id: 'sales', label: 'Sales (POS)', icon: '🛒', adminOnly: false },
    { id: 'reports', label: 'Reports & Value', icon: '📈', adminOnly: true },
    
    // Research Framework Modules (PDF Specification)
    { id: 'events', label: 'Academic Events', icon: '📅', adminOnly: false },
    { id: 'forecasting', label: 'Demand Forecasting', icon: '🔮', adminOnly: false },
    { id: 'replenishment', label: 'Intelligent Reorder (XAI)', icon: '⚡', adminOnly: false, badge: alertCount },
    { id: 'whatif', label: 'What-If Simulation', icon: '🎛️', adminOnly: false },
    { id: 'evaluation', label: 'Model Evaluation', icon: '🎯', adminOnly: true },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo-icon">✏️</div>
        <div>
          <div className="sidebar-title">Smart Stationery</div>
          <div className="sidebar-subtitle">Inventory System</div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {navItems.map((item) => {
          if (item.adminOnly && userRole !== 'ADMIN') {
            return null; // Restricted in staff mode
          }
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setActivePage(item.id)}
              style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </div>
              {item.badge > 0 && (
                <span
                  style={{
                    background: '#ef4444',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 700,
                    padding: '1px 6px',
                    borderRadius: '10px',
                    minWidth: '18px',
                    textAlign: 'center',
                  }}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div><strong>Current Role:</strong> {userRole}</div>
        <div>Java 21 + JDBC + React</div>
      </div>
    </aside>
  );
}
