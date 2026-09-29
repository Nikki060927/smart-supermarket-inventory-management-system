import React, { useState } from 'react';
import ApiConfigModal from './ApiConfigModal';

export default function Navbar({ activePage, userRole, setUserRole, currentUser, onLogout }) {
  const [showApiModal, setShowApiModal] = useState(false);
  const titles = {
    dashboard: 'Store Dashboard & Overview',
    products: 'Stationery Product Catalog',
    suppliers: 'Vendor & Supplier Management',
    categories: 'Product Categories',
    stock: 'Stock Inward, Outward & Damaged Audit',
    sales: 'Point of Sale (POS) Billing',
    reports: 'Inventory Analytics & Valuation Reports',
  };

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

