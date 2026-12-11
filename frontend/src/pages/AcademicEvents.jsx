import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { inventoryEventBus } from '../services/eventBus';

export default function AcademicEvents({ showToast }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    eventName: '',
    eventType: 'EXAMINATION',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    demandMultiplier: '1.45',
    description: '',
  });

  const loadEvents = async () => {
    try {
      setLoading(true);
      const data = await api.getAcademicEvents();
      setEvents(data || []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
    const unsubscribe = inventoryEventBus.subscribe(() => {
      loadEvents();
    });
    return unsubscribe;
  }, []);

  const formatDate = (dateObj) => {
    if (!dateObj) return 'N/A';
    if (typeof dateObj === 'string') return dateObj.slice(0, 10);
    if (dateObj.year !== undefined && dateObj.month !== undefined && dateObj.date !== undefined) {
      const y = dateObj.year + 1900;
      const m = String(dateObj.month + 1).padStart(2, '0');
      const d = String(dateObj.date).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    try {
      return new Date(dateObj).toISOString().slice(0, 10);
    } catch {
      return 'N/A';
    }
  };

  const isEventActive = (startDate, endDate) => {
    const today = new Date().toISOString().slice(0, 10);
    const s = formatDate(startDate);
    const e = formatDate(endDate);
    return today >= s && today <= e;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!formData.eventName.trim()) {
      showToast('Event name is required', 'error');
      return;
    }
    try {
      await api.createAcademicEvent({
        ...formData,
        demandMultiplier: parseFloat(formData.demandMultiplier) || 1.45,
      });
      showToast(`Academic event '${formData.eventName}' created! Demand multiplier active.`, 'success');
      setShowModal(false);
      setFormData({
        eventName: '',
        eventType: 'EXAMINATION',
        startDate: new Date().toISOString().slice(0, 10),
        endDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
        demandMultiplier: '1.45',
        description: '',
      });
      loadEvents();
      inventoryEventBus.emit('event:change');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteAcademicEvent(deleteTarget.eventId);
      showToast(`Event '${deleteTarget.eventName}' deleted.`, 'success');
      setDeleteTarget(null);
      loadEvents();
      inventoryEventBus.emit('event:change');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <div className="page-title-group">
          <h1>Academic Event Knowledge Base</h1>
          <p>Seasonal educational periods and examination calendar multipliers (Module 5)</p>
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={loadEvents}>
            🔄 Refresh
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            ➕ Add Academic Event
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="stats-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-indigo">📅</div>
          <div className="stat-content">
            <span className="stat-label">Total Scheduled Events</span>
            <span className="stat-value">{events.length}</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-green">🔥</div>
          <div className="stat-content">
            <span className="stat-label">Active Events Right Now</span>
            <span className="stat-value">
              {events.filter((ev) => isEventActive(ev.startDate, ev.endDate)).length}
            </span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon-wrapper stat-icon-amber">⚡</div>
          <div className="stat-content">
            <span className="stat-label">Max Surge Multiplier</span>
            <span className="stat-value">
              {events.length > 0
                ? `${Math.max(...events.map((e) => e.demandMultiplier || 1.0)).toFixed(2)}x`
                : '1.00x'}
            </span>
          </div>
        </div>
      </div>

      {/* Academic Events Table */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Event Calendar & Demand Surge Schedule</h3>
            <p style={{ fontSize: '13px', color: '#64748b' }}>
              Demand multipliers dynamically scale sales velocity calculations, stock-out risk, and safety stock floors.
            </p>
          </div>
        </div>

        {loading ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            Loading academic events...
          </div>
        ) : events.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
            No academic events configured. Add examination or reopening periods to enable event-aware forecasting.
          </div>
        ) : (
          <div className="table-responsive">
            <table className="table">
              <thead>
                <tr>
                  <th>Event Name</th>
                  <th>Type</th>
                  <th>Start Date</th>
                  <th>End Date</th>
                  <th>Demand Impact</th>
                  <th>Status</th>
                  <th>Description</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((ev) => {
                  const active = isEventActive(ev.startDate, ev.endDate);
                  const surgePct = Math.round(((ev.demandMultiplier || 1.0) - 1.0) * 100);
                  return (
                    <tr key={ev.eventId}>
                      <td style={{ fontWeight: 600 }}>{ev.eventName}</td>
                      <td>
                        <span
                          style={{
                            padding: '3px 8px',
                            borderRadius: '6px',
                            fontSize: '12px',
                            fontWeight: 600,
                            background:
                              ev.eventType === 'EXAMINATION'
                                ? '#fee2e2'
                                : ev.eventType === 'REOPENING'
                                ? '#e0e7ff'
                                : '#fef3c7',
                            color:
                              ev.eventType === 'EXAMINATION'
                                ? '#b91c1c'
                                : ev.eventType === 'REOPENING'
                                ? '#3730a3'
                                : '#92400e',
                          }}
                        >
                          {ev.eventType}
                        </span>
                      </td>
                      <td>{formatDate(ev.startDate)}</td>
                      <td>{formatDate(ev.endDate)}</td>
                      <td>
                        <span
                          style={{
                            fontWeight: 700,
                            color: surgePct > 0 ? '#059669' : '#dc2626',
                          }}
                        >
                          {ev.demandMultiplier}x {surgePct > 0 ? `(+${surgePct}%)` : `(${surgePct}%)`}
                        </span>
                      </td>
                      <td>
                        {active ? (
                          <span
                            style={{
                              background: '#dcfce7',
                              color: '#15803d',
                              padding: '2px 8px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: 700,
                            }}
                          >
                            ● ACTIVE NOW
                          </span>
                        ) : (
                          <span style={{ color: '#94a3b8', fontSize: '12px' }}>Scheduled</span>
                        )}
                      </td>
                      <td style={{ fontSize: '13px', color: '#475569' }}>
                        {ev.description || 'General stationery demand surge'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          style={{ color: '#ef4444', borderColor: '#fee2e2' }}
                          onClick={() => setDeleteTarget(ev)}
                          title="Delete Event"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal: Add Event */}
      {showModal && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <h3>➕ Add Academic Event</h3>
              <button type="button" className="btn-close" onClick={() => setShowModal(false)}>
                ✕
              </button>
            </div>
            <form onSubmit={handleSave}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '14px' }}>
                <div>
                  <label className="form-label">Event Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Mid-Term School Examinations"
                    value={formData.eventName}
                    onChange={(e) => setFormData({ ...formData, eventName: e.target.value })}
                    required
                  />
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="form-label">Event Classification</label>
                    <select
                      className="form-input"
                      value={formData.eventType}
                      onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                    >
                      <option value="EXAMINATION">EXAMINATION (Exams / Finals)</option>
                      <option value="REOPENING">REOPENING (Semester Start)</option>
                      <option value="PROJECT_SEASON">PROJECT_SEASON (Exhibition/Lab)</option>
                      <option value="HOLIDAY">HOLIDAY (Break / Slowdown)</option>
                    </select>
                  </div>

                  <div>
                    <label className="form-label">Demand Surge Multiplier</label>
                    <input
                      type="number"
                      step="0.05"
                      min="0.5"
                      max="3.0"
                      className="form-input"
                      value={formData.demandMultiplier}
                      onChange={(e) => setFormData({ ...formData, demandMultiplier: e.target.value })}
                    />
                    <small style={{ color: '#64748b', fontSize: '11px' }}>
                      1.45 = +45% surge, 1.60 = +60% surge
                    </small>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div>
                    <label className="form-label">Start Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="form-label">End Date *</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.endDate}
                      onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="form-label">Description / Impact Notes</label>
                  <input
                    type="text"
                    className="form-input"
                    placeholder="e.g. Expected surge in gel pens, geometry sets, and exam pads"
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ marginTop: '20px' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary">
                  Save Event & Update Forecasts
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      {deleteTarget && (
        <div className="modal-backdrop">
          <div className="modal-content" style={{ maxWidth: '420px' }}>
            <div className="modal-header">
              <h3>Confirm Event Removal</h3>
              <button type="button" className="btn-close" onClick={() => setDeleteTarget(null)}>
                ✕
              </button>
            </div>
            <p style={{ marginTop: '14px', color: '#475569' }}>
              Are you sure you want to remove academic event <strong>{deleteTarget.eventName}</strong>?
              Demand forecasts will revert to baseline velocity.
            </p>
            <div className="modal-footer" style={{ marginTop: '20px' }}>
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={handleDelete}>
                Delete Event
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
