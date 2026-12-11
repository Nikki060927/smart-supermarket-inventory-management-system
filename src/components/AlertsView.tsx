"use client";

import React, { useState, useEffect } from "react";
import {
  AlertOctagon,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Boxes,
  Truck,
  CheckCircle2,
  RefreshCw,
  Clock,
} from "lucide-react";

interface AlertsViewProps {
  onNavigateTab: (tab: string, param?: string) => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({ onNavigateTab }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<"ALL" | "EXPIRY" | "EXPECTED_STOCKOUT" | "LOW_STOCK" | "REORDER">("ALL");

  const loadAlerts = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/alerts");
      const json = await res.json();
      if (res.ok) setData(json);
    } catch (err) {
      console.error("Alerts fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAlerts();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-medium text-slate-600">Analyzing stock telemetry & risk thresholds...</p>
      </div>
    );
  }

  const { summary, alerts } = data;

  const allAlertsCombined: any[] = [
    ...(alerts.expiryAlerts || []),
    ...(alerts.expectedStockouts || []),
    ...(alerts.lowStock || []),
    ...(alerts.reorderRecommendations || []),
  ];

  const filteredAlerts = allAlertsCombined.filter((a) => {
    if (activeFilter === "ALL") return true;
    if (activeFilter === "EXPIRY") return a.alertType === "EXPIRING_SOON" || a.alertType === "EXPIRED";
    if (activeFilter === "EXPECTED_STOCKOUT") return a.alertType === "EXPECTED_STOCKOUT";
    if (activeFilter === "LOW_STOCK") return a.alertType === "LOW_STOCK";
    if (activeFilter === "REORDER") return a.alertType === "REORDER_RECOMMENDED";
    return true;
  });

  return (
    <div className="space-y-5">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Smart Inventory Alerts & Stockout Risks</h2>
          <p className="text-xs text-slate-500">
            Automated multi-factor risk detection: low threshold triggers, lead-time demand deficits, and replenishment advice.
          </p>
        </div>

        <button
          onClick={loadAlerts}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Telemetry
        </button>
      </div>

      {/* 4 Alert Counters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Expiry Alerts (Dairy & Grains) */}
        <div
          onClick={() => setActiveFilter("EXPIRY")}
          className={`cursor-pointer rounded-2xl border p-4.5 transition ${
            activeFilter === "EXPIRY"
              ? "border-orange-400 bg-orange-50/80 shadow-md ring-2 ring-orange-300"
              : "border-orange-200/80 bg-orange-50/30 hover:bg-orange-50"
          }`}
        >
          <div className="flex items-center justify-between text-orange-700">
            <span className="text-xs font-bold uppercase tracking-wider">Dairy &amp; Grain Expiry</span>
            <Clock className="h-5 w-5 text-orange-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-orange-700">{summary.expiryCount || 0}</div>
          <p className="mt-1 text-[11px] text-orange-700">Items expiring within 14 days</p>
        </div>
        {/* Expected Stockout */}
        <div
          onClick={() => setActiveFilter("EXPECTED_STOCKOUT")}
          className={`cursor-pointer rounded-2xl border p-4.5 transition ${
            activeFilter === "EXPECTED_STOCKOUT"
              ? "border-rose-400 bg-rose-50/80 shadow-md ring-2 ring-rose-300"
              : "border-rose-200/80 bg-rose-50/30 hover:bg-rose-50"
          }`}
        >
          <div className="flex items-center justify-between text-rose-700">
            <span className="text-xs font-bold uppercase tracking-wider">Expected Stock-Out</span>
            <AlertOctagon className="h-5 w-5 text-rose-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-rose-700">{summary.expectedStockoutCount}</div>
          <p className="mt-1 text-[11px] text-rose-600">Lead-time demand exceeds current stock</p>
        </div>

        {/* Low Stock */}
        <div
          onClick={() => setActiveFilter("LOW_STOCK")}
          className={`cursor-pointer rounded-2xl border p-4.5 transition ${
            activeFilter === "LOW_STOCK"
              ? "border-amber-400 bg-amber-50/80 shadow-md ring-2 ring-amber-300"
              : "border-amber-200/80 bg-amber-50/30 hover:bg-amber-50"
          }`}
        >
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-bold uppercase tracking-wider">Low Stock Threshold</span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-amber-700">{summary.lowStockCount}</div>
          <p className="mt-1 text-[11px] text-amber-600">Stock ≤ configured reorder point</p>
        </div>

        {/* Reorder Recommended */}
        <div
          onClick={() => setActiveFilter("REORDER")}
          className={`cursor-pointer rounded-2xl border p-4.5 transition ${
            activeFilter === "REORDER"
              ? "border-blue-400 bg-blue-50/80 shadow-md ring-2 ring-blue-300"
              : "border-blue-200/80 bg-blue-50/30 hover:bg-blue-50"
          }`}
        >
          <div className="flex items-center justify-between text-blue-700">
            <span className="text-xs font-bold uppercase tracking-wider">Reorder Recommended</span>
            <Sparkles className="h-5 w-5 text-blue-600" />
          </div>
          <div className="mt-2 text-2xl font-extrabold text-blue-700">{summary.reorderRecommendedCount}</div>
          <p className="mt-1 text-[11px] text-blue-600">Adaptive replenishment plans ready</p>
        </div>
      </div>

      {/* Filter Chips */}
      <div className="flex items-center gap-2 text-xs">
        <span className="font-semibold text-slate-500">Filter View:</span>
        <button
          onClick={() => setActiveFilter("ALL")}
          className={`rounded-lg px-3 py-1 font-semibold transition ${
            activeFilter === "ALL" ? "bg-slate-900 text-white" : "bg-white border text-slate-600 hover:bg-slate-100"
          }`}
        >
          All Active Alerts ({allAlertsCombined.length})
        </button>
        <button
          onClick={() => setActiveFilter("EXPIRY")}
          className={`rounded-lg px-3 py-1 font-semibold transition ${
            activeFilter === "EXPIRY"
              ? "bg-orange-600 text-white"
              : "bg-white border text-slate-600 hover:bg-slate-100"
          }`}
        >
          Expiry Alerts ({summary.expiryCount || 0})
        </button>
        <button
          onClick={() => setActiveFilter("EXPECTED_STOCKOUT")}
          className={`rounded-lg px-3 py-1 font-semibold transition ${
            activeFilter === "EXPECTED_STOCKOUT"
              ? "bg-rose-600 text-white"
              : "bg-white border text-slate-600 hover:bg-slate-100"
          }`}
        >
          Stock-Out Risk Only
        </button>
        <button
          onClick={() => setActiveFilter("LOW_STOCK")}
          className={`rounded-lg px-3 py-1 font-semibold transition ${
            activeFilter === "LOW_STOCK"
              ? "bg-amber-600 text-white"
              : "bg-white border text-slate-600 hover:bg-slate-100"
          }`}
        >
          Low Stock Only
        </button>
        <button
          onClick={() => setActiveFilter("REORDER")}
          className={`rounded-lg px-3 py-1 font-semibold transition ${
            activeFilter === "REORDER"
              ? "bg-blue-600 text-white"
              : "bg-white border text-slate-600 hover:bg-slate-100"
          }`}
        >
          Reorder Suggestions Only
        </button>
      </div>

      {/* Alerts Cards List */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-slate-400">
            <CheckCircle2 className="h-8 w-8 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-slate-800">No alerts matching this criteria</p>
            <p className="text-xs text-slate-500">Inventory levels are safe and well-buffered.</p>
          </div>
        ) : (
          filteredAlerts.map((alert: any, idx: number) => {
            const isDanger =
              alert.riskLevel === "HIGH_RISK" ||
              alert.alertType === "EXPECTED_STOCKOUT" ||
              alert.alertType === "EXPIRED";
            const isWarning = alert.alertType === "LOW_STOCK" || alert.alertType === "EXPIRING_SOON";

            return (
              <div
                key={idx}
                className={`rounded-2xl border p-4.5 transition-all shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                  isDanger
                    ? "border-rose-200 bg-rose-50/40"
                    : isWarning
                    ? "border-amber-200 bg-amber-50/40"
                    : "border-blue-200 bg-blue-50/30"
                }`}
              >
                <div className="flex-1 space-y-1.5">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        isDanger
                          ? "bg-rose-100 text-rose-800 border border-rose-200"
                          : isWarning
                          ? "bg-amber-100 text-amber-800 border border-amber-200"
                          : "bg-blue-100 text-blue-800 border border-blue-200"
                      }`}
                    >
                      {alert.alertType?.replace("_", " ")}
                    </span>
                    <span className="font-mono text-xs font-bold text-slate-600">{alert.sku}</span>
                    <span className="text-xs text-slate-400">• {alert.category}</span>
                  </div>

                  <h3 className="text-sm font-bold text-slate-900">{alert.name}</h3>

                  <p className="text-xs text-slate-600 leading-relaxed font-medium">
                    {alert.reason}
                  </p>

                  <div className="flex flex-wrap items-center gap-4 text-[11px] text-slate-500 pt-1">
                    <span>
                      Current Stock:{" "}
                      <strong
                        className={
                          alert.currentStock <= 0
                            ? "text-rose-600 font-extrabold"
                            : "text-slate-900 font-bold"
                        }
                      >
                        {alert.currentStock} units
                      </strong>
                    </span>

                    {alert.expectedDemand !== undefined && (
                      <span>
                        Lead-Time Demand: <strong className="text-slate-900">{alert.expectedDemand} units</strong>
                      </span>
                    )}

                    {alert.recommendedQty !== undefined && (
                      <span>
                        Recommended Order:{" "}
                        <strong className="text-blue-600 font-bold">+{alert.recommendedQty} units</strong>
                      </span>
                    )}

                    <span>
                      Supplier Lead Time:{" "}
                      <strong className="text-slate-900">{alert.leadTimeDays || 3} days</strong>
                    </span>
                  </div>
                </div>

                <div className="flex-shrink-0 flex items-center gap-2">
                  <button
                    onClick={() => onNavigateTab("reorder")}
                    className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95"
                  >
                    Resolve & Reorder <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
