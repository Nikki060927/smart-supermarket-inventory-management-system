"use client";

import React, { useState, useEffect } from "react";
import {
  BarChart3,
  TrendingUp,
  Boxes,
  Zap,
  Clock,
  Skull,
  Sparkles,
  ShieldCheck,
  RefreshCw,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
  Line,
} from "recharts";

export const AnalyticsView: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/analytics");
      const json = await res.json();
      if (res.ok) setData(json);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-slate-200">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-medium text-slate-600">Compiling historical retail analytics...</p>
      </div>
    );
  }

  const { sales, inventory, forecastingAccuracy, decisionEfficiency } = data;

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Retail Analytics & Optimization Intelligence</h2>
          <p className="text-xs text-slate-500">
            Multi-dimensional performance breakdown: sales velocity, inventory turnover, forecast errors, and decision efficiency.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh Metrics
        </button>
      </div>

      {/* 4 Primary Operational Intelligence Counters */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="metric-card">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">STOCK TURNOVER RATIO</span>
            <TrendingUp className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {inventory.stockTurnoverRatio}x / yr
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">Annualized inventory velocity</p>
        </div>

        <div className="metric-card">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">CUSTOMER SERVICE LEVEL</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-600">
            {decisionEfficiency.serviceLevelPercentage}%
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">In-stock availability rate</p>
        </div>

        <div className="metric-card">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">FORECAST ERROR (WMAPE)</span>
            <Sparkles className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-1 text-2xl font-extrabold text-indigo-600">
            {forecastingAccuracy.metrics.wmape}%
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">Weighted absolute percentage error</p>
        </div>

        <div className="metric-card">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[10px] font-bold uppercase tracking-wider">30-DAY STORE REVENUE</span>
            <BarChart3 className="h-4 w-4 text-blue-600" />
          </div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            ₹{sales.total30dRevenue?.toLocaleString("en-IN")}
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Avg: ₹{sales.averageDailyRevenue?.toLocaleString("en-IN")}/day
          </p>
        </div>
      </div>

      {/* Velocity Segmentation: Fast Moving, Slow Moving, Dead Stock */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Fast Moving */}
        <div className="rounded-2xl border border-emerald-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
            <div className="flex items-center gap-1.5 text-emerald-700 font-bold text-xs uppercase">
              <Zap className="h-4 w-4" />
              Fast-Moving Items
            </div>
            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800">
              {inventory.fastMovingCount} SKUs
            </span>
          </div>
          <div className="space-y-2">
            {inventory.fastMovingList.map((item: any) => (
              <div key={item.id} className="flex justify-between text-xs py-1 border-b border-slate-50">
                <div>
                  <span className="font-bold text-slate-900 block truncate max-w-[170px]">{item.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{item.sku}</span>
                </div>
                <div className="text-right">
                  <span className="font-extrabold text-emerald-600">{item.unitsSold30d} sold</span>
                  <span className="text-[10px] text-slate-400 block">{item.dailyVelocity} / day</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Slow Moving */}
        <div className="rounded-2xl border border-amber-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-amber-100">
            <div className="flex items-center gap-1.5 text-amber-700 font-bold text-xs uppercase">
              <Clock className="h-4 w-4" />
              Slow-Moving Items
            </div>
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
              {inventory.slowMovingCount} SKUs
            </span>
          </div>
          <div className="space-y-2">
            {inventory.slowMovingList.map((item: any) => (
              <div key={item.id} className="flex justify-between text-xs py-1 border-b border-slate-50">
                <div>
                  <span className="font-bold text-slate-900 block truncate max-w-[170px]">{item.name}</span>
                  <span className="text-[10px] text-slate-500 font-mono">{item.sku}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-amber-700">{item.unitsSold30d} sold</span>
                  <span className="text-[10px] text-slate-400 block">Stock: {item.currentStock}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Dead Stock */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center gap-1.5 text-slate-600 font-bold text-xs uppercase">
              <Skull className="h-4 w-4 text-slate-400" />
              Dead Stock (0 Sales)
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-extrabold text-slate-600">
              {inventory.deadStockCount} SKUs
            </span>
          </div>
          {inventory.deadStockList.length === 0 ? (
            <p className="text-xs text-slate-400 py-6 text-center">Zero dead inventory detected!</p>
          ) : (
            <div className="space-y-2">
              {inventory.deadStockList.map((item: any) => (
                <div key={item.id} className="flex justify-between text-xs py-1 border-b border-slate-50">
                  <div>
                    <span className="font-bold text-slate-900 block truncate max-w-[170px]">{item.name}</span>
                    <span className="text-[10px] text-slate-500 font-mono">{item.sku}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-rose-600">0 units</span>
                    <span className="text-[10px] text-slate-400 block">₹{item.currentStock * item.costPrice} tied</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Actual vs Forecasted Demand Chart */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Historical Actual Demand vs Predicted Baseline</h3>
            <p className="text-xs text-slate-500">Evaluation tracking over 14-day holdout validation period</p>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-blue-600 font-bold">
              <span className="h-2 w-2 rounded-full bg-blue-600" />
              Actual Sales (₹)
            </span>
            <span className="inline-flex items-center gap-1.5 text-slate-400 font-bold">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              Predicted Revenue (₹)
            </span>
          </div>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={forecastingAccuracy.actualVsPredictedChart}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="day" stroke="#94a3b8" fontSize={11} tickLine={false} />
              <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
              <Tooltip
                contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                formatter={(v: any, name: string) => [`₹${v}`, name === "actual" ? "Actual Sales" : "Predicted Sales"]}
              />
              <Line type="monotone" dataKey="actual" stroke="#2563eb" strokeWidth={2.5} dot={{ r: 3 }} />
              <Line type="monotone" dataKey="predicted" stroke="#94a3b8" strokeWidth={2} strokeDasharray="4 4" dot={{ r: 2 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
