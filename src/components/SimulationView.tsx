"use client";

import React, { useState, useEffect } from "react";
import {
  Sliders,
  Play,
  RotateCcw,
  Sparkles,
  AlertOctagon,
  CheckCircle2,
  TrendingDown,
  TrendingUp,
  BarChart3,
  Calendar,
} from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";

export const SimulationView: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [selectedProductId, setSelectedProductId] = useState<string>("");

  // Simulation Controls
  const [demandSurgePercent, setDemandSurgePercent] = useState<number>(45); // +45% (e.g. Mid-term exam)
  const [durationDays, setDurationDays] = useState<number>(14);
  const [initialStock, setInitialStock] = useState<number>(15);
  const [leadTimeDays, setLeadTimeDays] = useState<number>(4);
  const [fixedThreshold, setFixedThreshold] = useState<number>(15);
  const [fixedBatchQty, setFixedBatchQty] = useState<number>(30);

  const [simulationResult, setSimulationResult] = useState<any>(null);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  useEffect(() => {
    async function loadProducts() {
      try {
        const res = await fetch("/api/products?status=ACTIVE");
        const json = await res.json();
        if (res.ok && json.products?.length > 0) {
          setProducts(json.products);
          const defaultProd = json.products.find((p: any) => p.sku === "EXM-PAD-019") || json.products[0];
          setSelectedProductId(defaultProd.id);
          setInitialStock(defaultProd.currentStock);
          setLeadTimeDays(defaultProd.leadTimeDays);
          setFixedThreshold(defaultProd.reorderLevel);
        }
      } catch (err) {
        console.error(err);
      }
    }
    loadProducts();
  }, []);

  const runSimulation = async () => {
    if (!selectedProductId) return;
    setIsSimulating(true);
    try {
      const res = await fetch("/api/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: selectedProductId,
          initialStock,
          leadTimeDays,
          durationDays,
          demandMultiplier: 1 + demandSurgePercent / 100,
          fixedReorderThreshold: fixedThreshold,
          fixedReorderBatchQty: fixedBatchQty,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setSimulationResult(data.simulation);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSimulating(false);
    }
  };

  useEffect(() => {
    if (selectedProductId) {
      runSimulation();
    }
  }, [selectedProductId, demandSurgePercent, durationDays, initialStock, leadTimeDays]);

  const handleProductChange = (id: string) => {
    setSelectedProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setInitialStock(prod.currentStock);
      setLeadTimeDays(prod.leadTimeDays);
      setFixedThreshold(prod.reorderLevel);
    }
  };

  return (
    <div className="space-y-5">
      {/* Title */}
      <div>
        <h2 className="text-lg font-bold text-slate-900">What-If Demand Shock & Replenishment Policy Simulation</h2>
        <p className="text-xs text-slate-500">
          Simulate sudden exam demand shocks and evaluate stockout risk: Current Fixed-Threshold Policy vs Proposed Intelligent Event-Aware Policy.
        </p>
      </div>

      {/* Control Panel & Sliders */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-3 flex-1">
            <span className="text-xs font-bold text-slate-700 flex-shrink-0">Simulated Product:</span>
            <select
              value={selectedProductId}
              onChange={(e) => handleProductChange(e.target.value)}
              className="w-full max-w-sm rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — Base Stock: {p.currentStock}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setDemandSurgePercent(45);
                setDurationDays(14);
              }}
              className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Sliders
            </button>
          </div>
        </div>

        {/* 4 Interactive Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
          {/* Demand Surge Slider */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <div className="flex justify-between font-bold mb-1.5">
              <span className="text-slate-700">Demand Shock:</span>
              <span className={demandSurgePercent >= 0 ? "text-blue-600" : "text-amber-600"}>
                {demandSurgePercent >= 0 ? `+${demandSurgePercent}%` : `${demandSurgePercent}%`}
              </span>
            </div>
            <input
              type="range"
              min="-50"
              max="200"
              step="5"
              value={demandSurgePercent}
              onChange={(e) => setDemandSurgePercent(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>-50% (Holiday)</span>
              <span>+45% (Exam)</span>
              <span>+200% (Rush)</span>
            </div>
          </div>

          {/* Initial Inventory Slider */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <div className="flex justify-between font-bold mb-1.5">
              <span className="text-slate-700">Starting Inventory:</span>
              <span className="text-slate-900">{initialStock} units</span>
            </div>
            <input
              type="range"
              min="0"
              max="150"
              value={initialStock}
              onChange={(e) => setInitialStock(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>0 units</span>
              <span>75 units</span>
              <span>150 units</span>
            </div>
          </div>

          {/* Supplier Lead Time Slider */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <div className="flex justify-between font-bold mb-1.5">
              <span className="text-slate-700">Supplier Lead Time:</span>
              <span className="text-slate-900">{leadTimeDays} days</span>
            </div>
            <input
              type="range"
              min="1"
              max="10"
              value={leadTimeDays}
              onChange={(e) => setLeadTimeDays(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>1 day (Local)</span>
              <span>5 days</span>
              <span>10 days</span>
            </div>
          </div>

          {/* Duration Horizon Slider */}
          <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
            <div className="flex justify-between font-bold mb-1.5">
              <span className="text-slate-700">Simulation Horizon:</span>
              <span className="text-slate-900">{durationDays} days</span>
            </div>
            <input
              type="range"
              min="7"
              max="30"
              step="7"
              value={durationDays}
              onChange={(e) => setDurationDays(Number(e.target.value))}
              className="w-full accent-blue-600 cursor-pointer"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>7 days</span>
              <span>14 days</span>
              <span>30 days</span>
            </div>
          </div>
        </div>
      </div>

      {/* Side-by-Side Policy Comparison Cards */}
      {simulationResult && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Policy A: Current Static Policy */}
          <div className="rounded-2xl border border-rose-200 bg-rose-50/30 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-rose-100">
              <span className="text-xs font-bold uppercase tracking-wider text-rose-700">
                CURRENT STATIC POLICY (Fixed Threshold)
              </span>
              <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-800">
                Reactive
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Only orders a fixed batch of {fixedBatchQty} units after stock drops to {fixedThreshold} units.
              Ignores upcoming seasonal rush surge.
            </p>

            <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2">
              <div className="rounded-xl bg-white p-2.5 border border-rose-100 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-bold block">STOCKOUT DAYS</span>
                <span className="text-lg font-extrabold text-rose-600">
                  {simulationResult.metrics.staticPolicy.stockoutDaysCount} days
                </span>
              </div>

              <div className="rounded-xl bg-white p-2.5 border border-rose-100 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-bold block">LOST SALES</span>
                <span className="text-lg font-extrabold text-rose-600">
                  {simulationResult.metrics.staticPolicy.lostSalesUnits} units
                </span>
              </div>

              <div className="rounded-xl bg-white p-2.5 border border-rose-100 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-bold block">LOST REVENUE</span>
                <span className="text-lg font-extrabold text-rose-600">
                  ₹{simulationResult.metrics.staticPolicy.lostRevenue}
                </span>
              </div>
            </div>
          </div>

          {/* Policy B: Proposed Intelligent Policy */}
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/30 p-5 shadow-sm space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-emerald-100">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                PROPOSED INTELLIGENT POLICY (Adaptive Event-Aware)
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                Proactive XAI
              </span>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed">
              Anticipates the +{demandSurgePercent}% exam surge and {leadTimeDays}-day delivery turnaround,
              placing an order before shelf depletion.
            </p>

            <div className="grid grid-cols-3 gap-2 text-center text-xs pt-2">
              <div className="rounded-xl bg-white p-2.5 border border-emerald-100 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-bold block">STOCKOUT DAYS</span>
                <span className="text-lg font-extrabold text-emerald-600">
                  {simulationResult.metrics.intelligentPolicy.stockoutDaysCount} days
                </span>
              </div>

              <div className="rounded-xl bg-white p-2.5 border border-emerald-100 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-bold block">LOST SALES</span>
                <span className="text-lg font-extrabold text-emerald-600">
                  {simulationResult.metrics.intelligentPolicy.lostSalesUnits} units
                </span>
              </div>

              <div className="rounded-xl bg-white p-2.5 border border-emerald-100 shadow-2xs">
                <span className="text-[10px] text-slate-400 font-bold block">LOST REVENUE</span>
                <span className="text-lg font-extrabold text-emerald-600">
                  ₹{simulationResult.metrics.intelligentPolicy.lostRevenue}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Trajectory Depletion Curve Chart */}
      {simulationResult && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Simulated Stock Trajectory: Day 1 to Day {durationDays}
              </h3>
              <p className="text-xs text-slate-500">
                Notice how the static policy hits 0 stock (stockout) while the intelligent policy replenishes ahead of time.
              </p>
            </div>

            <div className="flex items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 text-rose-600 font-bold">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Static Policy Stock
              </span>
              <span className="inline-flex items-center gap-1.5 text-emerald-600 font-bold">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Intelligent Policy Stock
              </span>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={simulationResult.trajectory}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="day" tickFormatter={(v) => `Day ${v}`} stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#ffffff", borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: "12px" }}
                  formatter={(val: any, name: string) => [
                    `${val} units`,
                    name === "stockStaticPolicy"
                      ? "Static Policy Stock"
                      : name === "stockIntelligentPolicy"
                      ? "Intelligent Policy Stock"
                      : "Daily Customer Demand",
                  ]}
                />
                <Line
                  type="monotone"
                  dataKey="stockStaticPolicy"
                  stroke="#ef4444"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="stockIntelligentPolicy"
                  stroke="#10b981"
                  strokeWidth={2.5}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="demand"
                  stroke="#94a3b8"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
};
