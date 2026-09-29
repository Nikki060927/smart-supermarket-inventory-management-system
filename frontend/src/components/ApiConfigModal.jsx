import React, { useState, useEffect } from 'react';
import { getBaseUrl, setCustomApiUrl, clearCustomApiUrl, checkHealth } from '../services/api';

export default function ApiConfigModal({ isOpen, onClose, onUpdated }) {
  const [currentUrl, setCurrentUrl] = useState('');
  const [inputUrl, setInputUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  useEffect(() => {
    if (isOpen) {
      const active = getBaseUrl();
      setCurrentUrl(active);
      const custom = (typeof window !== 'undefined' && window.localStorage?.getItem('STATIONERY_API_URL')) || '';
      setInputUrl(custom || active);
      setTestResult(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      // Temporarily test the input URL
      let target = inputUrl.trim();
      if (target.endsWith('/')) target = target.slice(0, -1);
      const fullUrl = target.endsWith('/api') ? `${target}/reports/dashboard` : `${target}/api/reports/dashboard`;

      const t0 = performance.now();
      const res = await fetch(fullUrl, { method: 'GET', headers: { 'Content-Type': 'application/json' } });
      const elapsed = Math.round(performance.now() - t0);

      if (res.ok) {
        setTestResult({ ok: true, message: `Connected successfully! (${elapsed}ms)` });
      } else {
        setTestResult({ ok: false, message: `Server responded with HTTP ${res.status}` });
      }
    } catch (err) {
      setTestResult({ ok: false, message: `Connection failed: ${err.message}` });
    } finally {
      setTesting(false);
    }
  };

  const handleSave = () => {
    let clean = inputUrl.trim();
    if (!clean) {
      clearCustomApiUrl();
    } else {
      setCustomApiUrl(clean);
    }
    if (onUpdated) onUpdated();
    onClose();
    // Reload page to re-initialize all api instances cleanly
    window.location.reload();
  };

  const handleReset = () => {
    clearCustomApiUrl();
    if (onUpdated) onUpdated();
    onClose();
    window.location.reload();
  };

  return (
    <div className="modal-backdrop" onClick={onClose} style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.65)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '1rem'
    }}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{
        background: '#ffffff',
        borderRadius: '16px',
        padding: '24px',
        maxWidth: '520px',
        width: '100%',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
        border: '1px solid #e2e8f0',
        color: '#1e293b'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '24px' }}>🔌</span>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#0f172a' }}>
              Backend API Configuration
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: 'transparent',
              border: 'none',
              fontSize: '20px',
              cursor: 'pointer',
              color: '#64748b'
            }}
          >
            ✕
          </button>
        </div>

        <p style={{ fontSize: '0.875rem', color: '#64748b', marginBottom: '16px', lineHeight: 1.5 }}>
          When hosted on Vercel, this web application connects to your Java REST backend.
          Enter a public tunnel URL (e.g. Pinggy, ngrok, Cloudflare) or cloud backend URL below.
        </p>

        <div style={{
          background: '#f8fafc',
          borderRadius: '8px',
          padding: '10px 14px',
          border: '1px solid #e2e8f0',
          marginBottom: '16px',
          fontSize: '0.8rem',
          color: '#334155'
        }}>
          <strong>Active API Endpoint:</strong>
          <div style={{ fontFamily: 'monospace', color: '#2563eb', marginTop: '4px', wordBreak: 'break-all' }}>
            {currentUrl}
          </div>
        </div>

        <div style={{ marginBottom: '16px' }}>
          <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: '#334155', marginBottom: '6px' }}>
            Target Backend API Base URL:
          </label>
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            placeholder="e.g. https://your-tunnel.free.pinggy.net or https://api.mybackend.com"
            style={{
              width: '100%',
              padding: '10px 14px',
              borderRadius: '8px',
              border: '1.5px solid #cbd5e1',
              fontSize: '0.9rem',
              boxSizing: 'border-box',
              outline: 'none',
              fontFamily: 'monospace'
            }}
          />
        </div>

        {testResult && (
          <div style={{
            padding: '10px 14px',
            borderRadius: '8px',
            marginBottom: '16px',
            fontSize: '0.85rem',
            background: testResult.ok ? '#ecfdf5' : '#fef2f2',
            color: testResult.ok ? '#065f46' : '#991b1b',
            border: `1px solid ${testResult.ok ? '#a7f3d0' : '#fecaca'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <span>{testResult.ok ? '✅' : '❌'}</span>
            <span>{testResult.message}</span>
          </div>
        )}

        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end', marginTop: '20px' }}>
          <button
            type="button"
            onClick={handleReset}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#f1f5f9',
              color: '#475569',
              cursor: 'pointer',
              fontWeight: 500,
              fontSize: '0.85rem'
            }}
          >
            Reset Default
          </button>
          <button
            type="button"
            disabled={testing || !inputUrl.trim()}
            onClick={handleTest}
            style={{
              padding: '8px 14px',
              borderRadius: '8px',
              border: '1px solid #3b82f6',
              background: '#eff6ff',
              color: '#1d4ed8',
              cursor: testing ? 'not-allowed' : 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem'
            }}
          >
            {testing ? 'Testing...' : 'Test Connection'}
          </button>
          <button
            type="button"
            onClick={handleSave}
            style={{
              padding: '8px 18px',
              borderRadius: '8px',
              border: 'none',
              background: '#2563eb',
              color: '#ffffff',
              cursor: 'pointer',
              fontWeight: 600,
              fontSize: '0.85rem'
            }}
          >
            Save & Connect
          </button>
        </div>
      </div>
    </div>
  );
}
