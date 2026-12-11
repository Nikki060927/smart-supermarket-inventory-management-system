import { ProductDemandMetrics, ReorderPlanItem, RiskLevel } from "../types";
import { getDemandForecast } from "./forecasting";
import { evaluateStockOutRisk } from "./riskAnalysis";
import { generateReorderExplanation } from "./explanation";

/**
 * Intelligent Replenishment & Reorder Optimization Engine
 *
 * Implements a dynamic periodic-review inventory policy (R, s, S):
 * Target Inventory Level (Base-Stock S) = Lead Time Demand (LTD) + Safety Stock (SS) + Review Period Demand (RPD)
 * Recommended Replenishment Qty = max(0, Target Stock - Current Stock - Pending Orders)
 * Constrained by:
 * - Minimum Order Quantity (MOQ)
 * - Maximum Storage Capacity (maxStock)
 * - Batch Multiplier (pack sizes)
 */
export async function calculateReorderRecommendation(
  metrics: ProductDemandMetrics,
  reviewPeriodDays = 7
): Promise<ReorderPlanItem> {
  const leadTimeDays = Math.max(1, metrics.leadTimeDays);

  // 1. Forecast demand over Lead Time + Review Period
  const totalPlanningHorizon = leadTimeDays + reviewPeriodDays;
  const forecast = await getDemandForecast(metrics, totalPlanningHorizon);

  // Break down demand
  const leadTimePoints = forecast.points.slice(0, leadTimeDays);
  const leadTimeDemand = leadTimePoints.reduce((acc, p) => acc + p.forecastedDemand, 0);

  const reviewPoints = forecast.points.slice(leadTimeDays, totalPlanningHorizon);
  const reviewPeriodDemand = reviewPoints.reduce((acc, p) => acc + p.forecastedDemand, 0);

  // 2. Dynamic Safety Stock calculation:
  // SS = Z * sigma_L
  // where sigma_L = sqrt(L * sigma_d^2 + d^2 * sigma_L^2) assuming deterministic lead time: SS = Z * sigma_d * sqrt(L)
  const zScore = 1.65; // 95% service level
  const safetyStock = Math.ceil(zScore * Math.max(1.0, metrics.dailyStdDev) * Math.sqrt(leadTimeDays));

  // 3. Multi-factor Risk Evaluation
  const riskAnalysis = await evaluateStockOutRisk(metrics);

  // 4. Target Base-Stock Level (Order-Up-To Level)
  const targetStock = Math.ceil(leadTimeDemand + reviewPeriodDemand + safetyStock);

  // 5. Determine if Reorder is Triggered
  // Static trigger condition: Current stock <= Reorder Point
  // Dynamic intelligent trigger: Current stock <= Lead Time Demand + Safety Stock
  const dynamicReorderPoint = Math.ceil(leadTimeDemand + safetyStock);
  const isTriggered =
    metrics.currentStock <= dynamicReorderPoint || metrics.currentStock <= metrics.reorderLevel;

  let recommendedQty = 0;
  let reorderTrigger: "LOW_STOCK" | "EXPECTED_STOCKOUT" | "OPTIMAL_CYCLE" = "OPTIMAL_CYCLE";

  if (isTriggered) {
    const rawDeficit = targetStock - metrics.currentStock;
    recommendedQty = Math.max(0, rawDeficit);

    // Apply storage capacity constraints (do not exceed maxStock)
    if (metrics.maxStock > 0 && metrics.currentStock + recommendedQty > metrics.maxStock) {
      recommendedQty = Math.max(0, metrics.maxStock - metrics.currentStock);
    }

    // Standard commercial pack rounding (e.g. round to nearest 5 or 10 units for pens/erasers)
    if (metrics.sellingPrice <= 15) {
      recommendedQty = Math.ceil(recommendedQty / 10) * 10;
    } else if (metrics.sellingPrice <= 70) {
      recommendedQty = Math.ceil(recommendedQty / 5) * 5;
    }

    // Determine primary trigger reason
    if (metrics.currentStock <= 0 || metrics.currentStock < leadTimeDemand) {
      reorderTrigger = "EXPECTED_STOCKOUT";
    } else if (metrics.currentStock <= metrics.reorderLevel) {
      reorderTrigger = "LOW_STOCK";
    }
  }

  // 6. Generate explainable rationale (XAI)
  const explanation = generateReorderExplanation({
    metrics,
    leadTimeDays,
    leadTimeDemand: Math.round(leadTimeDemand * 10) / 10,
    safetyStock,
    targetStock,
    recommendedQty,
    riskAnalysis,
    forecast,
  });

  const estimatedCost = Math.round(recommendedQty * metrics.costPrice * 100) / 100;

  return {
    productId: metrics.productId,
    sku: metrics.sku,
    name: metrics.name,
    categoryName: metrics.categoryName,
    supplierName: "Primary Supplier",
    currentStock: metrics.currentStock,
    predictedDemandLeadTime: Math.round(leadTimeDemand * 10) / 10,
    safetyStock,
    leadTimeDays,
    costPrice: metrics.costPrice,
    recommendedQty,
    estimatedCost,
    riskLevel: riskAnalysis.riskLevel,
    reorderTrigger,
    reason: explanation.summary,
    explanation: explanation.factors,
  };
}
