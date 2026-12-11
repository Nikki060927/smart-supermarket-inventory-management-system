"use client";

import React, { useState, useEffect } from "react";
import {
  CalendarDays,
  Plus,
  Trash2,
  X,
  TrendingUp,
  AlertCircle,
  Calendar,
  Layers,
  Sparkles,
} from "lucide-react";

export const EventsCalendarView: React.FC = () => {
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    eventType: "EXAMINATION_PERIOD",
    startDate: "",
    endDate: "",
    demandImpact: 1.4, // +40%
    affectedCategories: "PENS,PAPER,EXAM",
    notes: "",
  });

  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchEvents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/events");
      const json = await res.json();
      if (res.ok) setEvents(json.events || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!formData.name.trim()) {
      setError("Event name is required.");
      return;
    }
    if (!formData.startDate || !formData.endDate) {
      setError("Start and end dates are required.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to schedule event.");
        return;
      }

      setIsModalOpen(false);
      setFormData({
        name: "",
        eventType: "EXAMINATION_PERIOD",
        startDate: "",
        endDate: "",
        demandImpact: 1.4,
        affectedCategories: "PENS,PAPER,EXAM",
        notes: "",
      });
      fetchEvents();
    } catch {
      setError("Network error scheduling event.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete event '${name}' from seasonal calendar?`)) return;
    try {
      const res = await fetch(`/api/events?id=${id}`, { method: "DELETE" });
      if (res.ok) fetchEvents();
    } catch {
      alert("Error deleting event.");
    }
  };

  const eventTypeLabels: { [key: string]: string } = {
    SCHOOL_REOPENING: "School & College Reopening",
    EXAMINATION_PERIOD: "Examination Period",
    SEMESTER_BEGINNING: "Semester Beginning",
    FESTIVAL: "Art & Cultural Festival",
    HOLIDAY: "Holiday Recess / Vacation",
    NORMAL_PERIOD: "Normal Store Period",
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Supermarket Rush &amp; Seasonal Events</h2>
          <p className="text-xs text-slate-500">
            Configure payday rushes, festival weeks, school reopening, and holiday periods that drive demand surges or lulls.
          </p>
        </div>

        <button
          onClick={() => {
            setError(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Schedule Event
        </button>
      </div>

      {/* Comparison Explainer Banner */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4.5 shadow-sm">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="h-4 w-4 text-blue-600" />
          <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wide">
            Event-Aware Demand Multiplier Concept
          </h3>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed max-w-4xl">
          Unlike static inventory models that produce flat reorder thresholds, the supermarket replenishment system combines
          baseline time-series demand with active and upcoming calendar events:
        </p>
        <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <span className="font-bold text-slate-700 block mb-1">Normal Baseline Demand (1.0x)</span>
            <p className="text-slate-500 text-[11px]">
              Calculated using 30-day Weighted Moving Average adjusted solely for day-of-week seasonality (Mon vs Sat).
            </p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3">
            <span className="font-bold text-blue-900 block mb-1">Event-Affected Demand (e.g. 1.45x)</span>
            <p className="text-blue-800 text-[11px]">
              Anticipates upcoming surges (e.g. +45% for exams) before stock runs out, ordering sufficient buffer ahead of lead time.
            </p>
          </div>
        </div>
      </div>

      {/* Events List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {events.map((ev) => {
          const isSurge = ev.demandImpact >= 1.0;
          const isActive = ev.status === "ACTIVE_NOW";
          const isUpcoming = ev.status === "UPCOMING";

          return (
            <div
              key={ev.id}
              className={`rounded-2xl border p-5 shadow-sm flex flex-col justify-between transition-all ${
                isActive
                  ? "border-blue-400 bg-blue-50/40 ring-2 ring-blue-300 shadow-md"
                  : isUpcoming
                  ? "border-slate-200 bg-white hover:border-slate-300"
                  : "border-slate-200 bg-slate-50 opacity-70"
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? "bg-blue-600 text-white animate-pulse"
                        : isUpcoming
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {isActive ? "● Active Now" : isUpcoming ? "Upcoming" : "Concluded"}
                  </span>

                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-extrabold ${
                      isSurge ? "bg-amber-100 text-amber-900" : "bg-blue-100 text-blue-900"
                    }`}
                  >
                    {isSurge ? `+${ev.demandImpactPercentage}% Surge` : `${ev.demandImpactPercentage}% Dip`}
                  </span>
                </div>

                <h3 className="text-sm font-bold text-slate-900">{ev.name}</h3>
                <p className="text-xs text-blue-600 font-semibold mt-0.5">
                  {eventTypeLabels[ev.eventType] || ev.eventType}
                </p>

                <div className="mt-3 space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {new Date(ev.startDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })} –{" "}
                      {new Date(ev.endDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <Layers className="h-3.5 w-3.5 text-slate-400" />
                    <span>Impacted: {ev.affectedCategories || "ALL"}</span>
                  </div>

                  {ev.notes && (
                    <p className="text-[11px] text-slate-500 italic pt-1 border-t border-slate-100 line-clamp-2">
                      &quot;{ev.notes}&quot;
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-[10px] text-slate-400 font-mono">
                  Multiplier: {ev.demandImpact}x
                </span>
                <button
                  onClick={() => handleDelete(ev.id, ev.name)}
                  className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-rose-600 transition"
                  title="Remove Event"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add Event Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Schedule Seasonal / Rush Event</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Event Title <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mid-Term School Examinations"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Event Type</label>
                <select
                  value={formData.eventType}
                  onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                >
                  <option value="EXAMINATION_PERIOD">Examination Period</option>
                  <option value="SCHOOL_REOPENING">School / College Reopening</option>
                  <option value="SEMESTER_BEGINNING">Semester Beginning</option>
                  <option value="FESTIVAL">Art / Cultural Festival</option>
                  <option value="HOLIDAY">Holiday / Vacation Recess</option>
                  <option value="NORMAL_PERIOD">Normal Period</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={formData.startDate}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={formData.endDate}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Demand Multiplier (e.g. 1.45 = +45% surge, 0.6 = -40% dip)
                </label>
                <input
                  type="number"
                  step="0.05"
                  min="0.1"
                  max="5.0"
                  required
                  value={formData.demandImpact}
                  onChange={(e) => setFormData({ ...formData, demandImpact: parseFloat(e.target.value) })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Affected Categories</label>
                <input
                  type="text"
                  placeholder="e.g. PENS,PAPER,EXAM (or ALL)"
                  value={formData.affectedCategories}
                  onChange={(e) => setFormData({ ...formData, affectedCategories: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Notes / Context</label>
                <textarea
                  rows={2}
                  placeholder="Store preparation notes..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
                >
                  {isSaving ? "Scheduling..." : "Save Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
