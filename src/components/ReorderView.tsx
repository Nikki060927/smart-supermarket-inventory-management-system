"use client";

import React, { useState, useEffect } from "react";
import {
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Info,
  Truck,
  Boxes,
  Clock,
  Layers,
  FileCheck,
  RefreshCw,
  X,
} from "lucide-react";

export const ReorderView: React.FC = () => {
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPlan, setSelectedPlan] = useState<any | null>(null);
  const [isApproving, setIsApproving] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const fetchRecommendations = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/reorder");
      const json = await res.json();
      if (res.ok) setRecommendations(json.recommendations || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, []);

  const handleApproveReorder = async (plan: any) => {
    if (
      !confirm(
        `Approve reorder of ${plan.recommendedQty} units for '${plan.name}'? This will record a stock delivery and update on-shelf inventory.`
      )
    ) {
      return;
    }

    setIsApproving(true);
    setActionMessage(null);
    try {
      const res = await fetch("/api/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: plan.productId,
          recommendedQty: plan.recommendedQty,
          costPrice: plan.costPrice,
          remarks: `Replenished via AI reorder recommendation (+${plan.recommendedQty} units)`,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        alert(data.error || "Approval failed.");
        return;
      }

      setActionMessage(`Successfully executed order of ${plan.recommendedQty} units for '${plan.name}'!`);
      setSelectedPlan(null);
      fetchRecommendations();
    } catch {
      alert("Error approving reorder.");
    } finally {
      setIsApproving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Intelligent Reorder Recommendations & Explainable XAI
          </h2>
          <p className="text-xs text-slate-500">
            Adaptive dynamic base-stock optimization replacing static min/max thresholds with demand-informed replenishment.
          </p>
        </div>

        <button
          onClick={fetchRecommendations}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 shadow-sm transition active:scale-95"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Recalculate Optimization
        </button>
      </div>

      {actionMessage && (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {loading ? (
        <div className="flex min-h-[400px] flex-col items-center justify-center p-8 text-center bg-white rounded-2xl border border-slate-200">
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600 mb-3" />
          <p className="text-sm font-medium text-slate-600">Running reorder optimization algorithms...</p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Recommendations Table */}
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-700">
                <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Supermarket Product</th>
                    <th className="py-3 px-4">On-Shelf Stock</th>
                    <th className="py-3 px-4">Lead-Time Demand</th>
                    <th className="py-3 px-4">Safety Buffer</th>
                    <th className="py-3 px-4">Lead Time</th>
                    <th className="py-3 px-4">Recommended Order</th>
                    <th className="py-3 px-4">Estimated Cost</th>
                    <th className="py-3 px-4">Risk State</th>
                    <th className="py-3 px-4 text-right">Decision Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recommendations.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        All store inventory is optimal. No replenishment recommended at this time.
                      </td>
                    </tr>
                  ) : (
                    recommendations.map((plan: any) => {
                      const isHigh = plan.riskLevel === "HIGH_RISK";
                      const isMod = plan.riskLevel === "MODERATE_RISK";

                      return (
                        <tr key={plan.productId} className="hover:bg-slate-50/80 transition">
                          <td className="py-3 px-4">
                            <span className="font-bold text-slate-900 block">{plan.name}</span>
                            <span className="text-[10px] text-slate-500 font-mono">
                              {plan.sku} • {plan.supplierName}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`font-extrabold ${
                                plan.currentStock <= 5 ? "text-rose-600" : "text-slate-800"
                              }`}
                            >
                              {plan.currentStock}
                            </span>{" "}
                            units
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-medium">
                            {plan.predictedDemandLeadTime} units
                          </td>
                          <td className="py-3 px-4 text-slate-600">{plan.safetyStock} units</td>
                          <td className="py-3 px-4 text-slate-600">{plan.leadTimeDays} days</td>
                          <td className="py-3 px-4">
                            <span className="font-bold text-blue-600 text-sm">
                              +{plan.recommendedQty} units
                            </span>
                          </td>
                          <td className="py-3 px-4 font-bold text-slate-900">
                            ₹{plan.estimatedCost?.toLocaleString("en-IN")}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                                isHigh
                                  ? "bg-rose-100 text-rose-800 border border-rose-200"
                                  : isMod
                                  ? "bg-amber-100 text-amber-800 border border-amber-200"
                                  : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                              }`}
                            >
                              {plan.riskLevel?.replace("_", " ")}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => setSelectedPlan(plan)}
                                className="rounded-lg border border-slate-200 bg-white hover:bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-sm transition"
                              >
                                View Why (XAI)
                              </button>
                              <button
                                onClick={() => handleApproveReorder(plan)}
                                disabled={isApproving}
                                className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
                              >
                                Approve Order
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Explainable AI (XAI) Rationale Drawer / Modal */}
      {selectedPlan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Explainable Decision Rationale: {selectedPlan.name}
                </h3>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Recommendation Summary */}
            <div className="rounded-xl bg-blue-50/80 border border-blue-200/80 p-3.5 text-xs text-blue-900">
              <span className="font-bold block mb-1">Algorithmic Recommendation:</span>
              <p className="leading-relaxed">{selectedPlan.reason}</p>
            </div>

            {/* Structured Factor Breakdown */}
            <div className="space-y-2.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                Contributing Mathematical Factors
              </span>

              {selectedPlan.explanation?.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-100 bg-slate-50/80 p-3 text-xs space-y-0.5"
                >
                  <span className="font-bold text-slate-900 block flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
                    {item.factor}
                  </span>
                  <p className="text-slate-600 leading-relaxed text-[11px]">{item.detail}</p>
                </div>
              ))}
            </div>

            {/* Operational Telemetry Metrics */}
            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 text-center text-xs">
              <div className="rounded-lg bg-slate-50 p-2">
                <span className="text-[10px] text-slate-400 block">CURRENT STOCK</span>
                <span className="font-bold text-slate-900">{selectedPlan.currentStock} units</span>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <span className="text-[10px] text-slate-400 block">LEAD TIME</span>
                <span className="font-bold text-slate-900">{selectedPlan.leadTimeDays} days</span>
              </div>
              <div className="rounded-lg bg-slate-50 p-2">
                <span className="text-[10px] text-slate-400 block">TARGET ORDER</span>
                <span className="font-bold text-blue-600">+{selectedPlan.recommendedQty} units</span>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                onClick={() => setSelectedPlan(null)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                Close
              </button>
              <button
                onClick={() => handleApproveReorder(selectedPlan)}
                disabled={isApproving}
                className="flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve & Receive Stock
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
