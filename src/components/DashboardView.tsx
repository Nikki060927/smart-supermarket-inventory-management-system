"use client";

import React, { useEffect, useState } from "react";
import {
  Package,
  Boxes,
  AlertTriangle,
  XCircle,
  IndianRupee,
  ShoppingBag,
  TrendingUp,
  AlertOctagon,
  ArrowUpRight,
  Sparkles,
  ChevronRight,
  RefreshCw,
  ArrowLeftRight,
  Calendar,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts";

interface DashboardViewProps {
  onNavigateTab: (tab: string, filterParam?: string) => void;
}

const formatRiskLabel = (riskLevel: string) => {
  if (riskLevel === "HIGH_RISK") return "High Risk";
  if (riskLevel === "MODERATE_RISK") return "Watch";
  return "Safe";
};

export const DashboardView: React.FC<DashboardViewProps> = ({ onNavigateTab }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [trendRange, setTrendRange] = useState<"7D" | "30D">("30D");

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard");
      const json = await res.json();
      if (res.ok) {
        setData(json);
      }
    } catch (err) {
      console.error("Dashboard fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading || !data) {
    return (
      <div className="flex min-h-[420px] flex-col items-center justify-center p-8 text-center">
        <RefreshCw className="h-7 w-7 animate-spin text-blue-600 mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading store summary...</p>
      </div>
    );
  }

  const {
    metrics,
    salesTrend,
    categoryValuation,
    topSellingProducts,
    highRiskProducts,
    reorderRecommendations,
  } = data;

  const displayedTrend =
    trendRange === "7D" ? (salesTrend || []).slice(-7) : salesTrend || [];

  const totalItems = Math.max(1, Number(metrics.totalProducts) || 1);
  const outCount = Number(metrics.outOfStockItems) || 0;
  const lowCount = Number(metrics.lowStockItems) || 0;
  const healthyCount = Math.max(0, totalItems - outCount - lowCount);
  const healthyPct = Math.round((healthyCount / totalItems) * 100);
  const lowPct = Math.round((lowCount / totalItems) * 100);
  const outPct = Math.max(0, 100 - healthyPct - lowPct);

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Store Overview
          </h2>
          <p className="mt-0.5 text-sm text-slate-500">
            Today&apos;s stock levels, sales summary, and items that need attention.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={() => onNavigateTab("pos")}
            className="flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition active:scale-95"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Start POS Bill</span>
          </button>
          <button
            onClick={() => onNavigateTab("inventory")}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition active:scale-95"
          >
            <ArrowLeftRight className="h-4 w-4 text-slate-500" />
            <span>Add / Adjust Stock</span>
          </button>
          <button
            onClick={() => onNavigateTab("reorder")}
            className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 hover:bg-blue-100 px-3.5 py-2.5 text-xs font-semibold text-blue-700 transition active:scale-95"
          >
            <Sparkles className="h-4 w-4" />
            <span>Reorder Plan ({reorderRecommendations.length})</span>
          </button>
          <button
            onClick={fetchDashboardData}
            title="Refresh dashboard"
            aria-label="Refresh dashboard"
            className="rounded-xl border border-slate-200 bg-white hover:bg-slate-50 p-2.5 text-slate-500 transition"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Key Store Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 tabular-nums">
        <button
          onClick={() => onNavigateTab("products")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-400 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Products</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Package className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">{metrics.totalProducts}</div>
          <p className="mt-0.5 text-xs text-slate-500">Items in store catalog</p>
        </button>

        <button
          onClick={() => onNavigateTab("products")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-indigo-400 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Total Units</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Boxes className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">{metrics.totalStockUnits}</div>
          <p className="mt-0.5 text-xs text-slate-500">Pieces currently on shelves</p>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Stock Value</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
              <IndianRupee className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-slate-900">
            ₹{metrics.inventoryValue.toLocaleString("en-IN")}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Cost value of current stock</p>
        </div>

        <button
          onClick={() => onNavigateTab("pos")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-emerald-400 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Today&apos;s Sales</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
              <ShoppingBag className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-emerald-700">
            ₹{metrics.todaySales.toLocaleString("en-IN")}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">{metrics.todayOrdersCount} bills today</p>
        </button>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Monthly Sales</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              <Calendar className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-blue-700">
            ₹{metrics.monthlySales.toLocaleString("en-IN")}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">Revenue this month</p>
        </div>

        <button
          onClick={() => onNavigateTab("alerts")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-amber-400 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Running Low</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-amber-600">{metrics.lowStockItems}</div>
          <p className="mt-0.5 text-xs text-slate-500">At or below reorder level</p>
        </button>

        <button
          onClick={() => onNavigateTab("alerts")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-rose-400 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Out of Stock</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <XCircle className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-rose-600">{metrics.outOfStockItems}</div>
          <p className="mt-0.5 text-xs text-slate-500">Zero units remaining</p>
        </button>

        <button
          onClick={() => onNavigateTab("reorder")}
          className="text-left rounded-2xl border border-slate-200 bg-white p-4 hover:border-rose-400 hover:shadow-sm transition"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">May Run Out Soon</span>
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-rose-50 text-rose-600">
              <AlertOctagon className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-2xl sm:text-3xl font-bold text-rose-600">{metrics.productsAtRisk}</div>
          <p className="mt-0.5 text-xs text-slate-500">Needs order before delivery</p>
        </button>
      </div>

      {/* Visual Stock Health Overview Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Overall Shelf Health</h3>
            <p className="text-xs text-slate-500">
              Instant breakdown across all {metrics.totalProducts} supermarket products
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              Healthy: {healthyCount} ({healthyPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-amber-700">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />
              Low Stock: {lowCount} ({lowPct}%)
            </span>
            <span className="inline-flex items-center gap-1.5 text-rose-700">
              <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
              Out of Stock: {outCount} ({outPct}%)
            </span>
          </div>
        </div>
        <div className="h-3.5 w-full overflow-hidden rounded-full bg-slate-100 flex">
          <div
            style={{ width: `${healthyPct}%` }}
            className="bg-emerald-500 transition-all"
            title={`Healthy: ${healthyCount} products`}
          />
          <div
            style={{ width: `${lowPct}%` }}
            className="bg-amber-400 transition-all"
            title={`Low Stock: ${lowCount} products`}
          />
          <div
            style={{ width: `${outPct}%` }}
            className="bg-rose-500 transition-all"
            title={`Out of Stock: ${outCount} products`}
          />
        </div>
      </div>

      {/* Charts: Sales Revenue & Department Value */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-blue-600" />
                <span>{trendRange === "7D" ? "7-Day" : "30-Day"} Sales Revenue</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Daily supermarket revenue trend
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
              <button
                onClick={() => setTrendRange("7D")}
                className={`rounded-lg px-3 py-1 transition ${
                  trendRange === "7D" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                7 Days
              </button>
              <button
                onClick={() => setTrendRange("30D")}
                className={`rounded-lg px-3 py-1 transition ${
                  trendRange === "30D" ? "bg-white text-blue-700 shadow-xs" : "text-slate-600 hover:text-slate-900"
                }`}
              >
                30 Days
              </button>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={displayedTrend}>
                <defs>
                  <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" stroke="#64748b" fontSize={12} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={12} tickLine={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString("en-IN")}`, "Revenue"]}
                  labelFormatter={(lbl) => `Date: ${lbl}`}
                  contentStyle={{ backgroundColor: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "13px" }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#salesGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900">Stock Value by Department</h3>
            <p className="text-xs text-slate-500 mt-0.5">Inventory investment across aisles</p>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryValuation} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f1f5f9" />
                <XAxis type="number" stroke="#64748b" fontSize={11} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <YAxis type="category" dataKey="name" stroke="#475569" fontSize={11} width={115} tickLine={false} />
                <Tooltip
                  formatter={(val: any) => [`₹${Number(val).toLocaleString("en-IN")}`, "Stock Value"]}
                  contentStyle={{ backgroundColor: "#ffffff", borderRadius: "10px", border: "1px solid #e2e8f0", fontSize: "13px" }}
                />
                <Bar dataKey="value" fill="#2563eb" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Attention Required & Top Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-rose-600" />
              <h3 className="text-sm font-bold text-slate-900">Needs Restocking Soon</h3>
            </div>
            <button
              onClick={() => onNavigateTab("alerts")}
              className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
            >
              See all ({highRiskProducts.length}) <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {highRiskProducts.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">All items have healthy stock right now.</p>
          ) : (
            <div className="space-y-2.5">
              {highRiskProducts.slice(0, 4).map((p: any) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl border border-rose-100 bg-rose-50/50 p-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">{p.name}</span>
                      <span className="rounded bg-white border border-rose-200 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-rose-700">
                        {p.sku}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] text-slate-600 line-clamp-1">{p.reason}</p>
                  </div>

                  <div className="text-right flex-shrink-0 ml-3 tabular-nums">
                    <span className="text-xs font-bold text-rose-700">{p.currentStock} left</span>
                    <p className="text-[10px] text-slate-500">{p.leadTimeDays}d delivery</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4 pb-2.5 border-b border-slate-100">
            <h3 className="text-sm font-bold text-slate-900">Best Selling Items (30 Days)</h3>
            <button
              onClick={() => onNavigateTab("analytics")}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              Analytics <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="space-y-2">
            {topSellingProducts.map((p: any, idx: number) => (
              <div
                key={p.id}
                className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-blue-100 text-[11px] font-bold text-blue-700">
                    {idx + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{p.name}</p>
                    <p className="text-[11px] text-slate-500">{p.category}</p>
                  </div>
                </div>

                <div className="text-right flex-shrink-0 ml-2 tabular-nums">
                  <p className="text-xs font-bold text-slate-900">{p.unitsSold} sold</p>
                  <p className="text-[11px] text-emerald-700 font-medium">₹{p.revenue.toLocaleString("en-IN")}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Suggested Reorders Table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">Suggested Purchase Orders</h3>
          </div>
          <button
            onClick={() => onNavigateTab("reorder")}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            Approve Orders <ArrowUpRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700 tabular-nums">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase border-y border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3">In Stock</th>
                <th className="py-2.5 px-3">Expected Need</th>
                <th className="py-2.5 px-3">Safety Buffer</th>
                <th className="py-2.5 px-3">Suggested Order</th>
                <th className="py-2.5 px-3">Priority</th>
                <th className="py-2.5 px-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {reorderRecommendations.slice(0, 5).map((r: any) => (
                <tr key={r.id} className="hover:bg-slate-50 transition">
                  <td className="py-2.5 px-3 font-semibold text-slate-900">
                    {r.name}
                    <span className="block text-[11px] font-normal text-slate-500">
                      {r.sku} • {r.supplier}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 font-semibold text-slate-800">{r.currentStock} units</td>
                  <td className="py-2.5 px-3 text-slate-600">{r.predictedDemand} units</td>
                  <td className="py-2.5 px-3 text-slate-600">{r.safetyStock} units</td>
                  <td className="py-2.5 px-3">
                    <span className="font-bold text-blue-600">+{r.recommendedQty} units</span>
                  </td>
                  <td className="py-2.5 px-3">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        r.riskLevel === "HIGH_RISK"
                          ? "bg-rose-100 text-rose-800"
                          : r.riskLevel === "MODERATE_RISK"
                          ? "bg-amber-100 text-amber-800"
                          : "bg-emerald-100 text-emerald-800"
                      }`}
                    >
                      {formatRiskLabel(r.riskLevel)}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() => onNavigateTab("reorder")}
                      className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition"
                    >
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
