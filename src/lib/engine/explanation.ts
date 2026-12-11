import { ProductDemandMetrics, RiskAnalysisResult, ForecastResult } from "../types";

export interface ExplanationContext {
  metrics: ProductDemandMetrics;
  leadTimeDays: number;
  leadTimeDemand: number;
  safetyStock: number;
  targetStock: number;
  recommendedQty: number;
  riskAnalysis: RiskAnalysisResult;
  forecast: ForecastResult;
}

export interface ExplanationResult {
  summary: string;
  factors: { factor: string; detail: string }[];
}

/**
 * Explainability Layer (XAI)
 * Generates transparent, data-grounded causal explanations for intelligent replenishment recommendations.
 * Explanations are mathematically derived from real underlying features rather than opaque text.
 */
export function generateReorderExplanation(ctx: ExplanationContext): ExplanationResult {
  const { metrics, leadTimeDays, leadTimeDemand, safetyStock, recommendedQty, riskAnalysis, forecast } = ctx;
  const factors: { factor: string; detail: string }[] = [];

  // 1. Current stock vs Lead-Time Runway
  if (metrics.currentStock <= 0) {
    factors.push({
      factor: "Stockout Detected",
      detail: `Current inventory is 0 units. Every day of delivery delay results in unserved walk-in customers and lost store revenue.`,
    });
  } else if (metrics.currentStock < leadTimeDemand) {
    const runoutDays = Math.round((metrics.currentStock / Math.max(0.5, metrics.dailyVelocity7d)) * 10) / 10;
    factors.push({
      factor: "Lead-Time Deficit",
      detail: `Available inventory (${metrics.currentStock} units) will deplete in ~${runoutDays} days at current velocity, which is shorter than supplier delivery turnaround (${leadTimeDays} days). Expected stockout before delivery.`,
    });
  } else {
    factors.push({
      factor: "Reorder Threshold",
      detail: `Current stock of ${metrics.currentStock} units is approaching the safety threshold (Lead-time demand: ${leadTimeDemand} + Safety stock: ${safetyStock} = ${Math.round(leadTimeDemand + safetyStock)} units).`,
    });
  }

  // 2. Event Calendar Surge Factors
  const activeEvent = forecast.points.find((p) => p.eventName);
  if (activeEvent && activeEvent.eventMultiplier > 1.0) {
    const surgePercent = Math.round((activeEvent.eventMultiplier - 1.0) * 100);
    factors.push({
      factor: "Academic Event Surge",
      detail: `Upcoming '${activeEvent.eventName}' begins within the planning horizon, creating an estimated +${surgePercent}% category demand multiplier.`,
    });
  }

  // 3. Sales Trend Acceleration
  if (metrics.trendPercentage > 15) {
    factors.push({
      factor: "Sales Trend Acceleration",
      detail: `Recent 7-day velocity (${metrics.dailyVelocity7d} units/day) is ${metrics.trendPercentage}% higher than 30-day baseline (${metrics.dailyVelocity30d} units/day). Demand momentum is accelerating.`,
    });
  } else if (metrics.trendPercentage < -20) {
    factors.push({
      factor: "Recent Velocity Slowdown",
      detail: `Recent velocity has cooled by ${Math.abs(metrics.trendPercentage)}%, reducing the recommended batch to prevent over-capitalization.`,
    });
  }

  // 4. Safety Stock Buffer Rationale
  factors.push({
    factor: "Statistical Safety Buffer",
    detail: `A safety buffer of ${safetyStock} units is recommended to absorb daily demand volatility (std dev σ = ${metrics.dailyStdDev}) at a target 95% service level.`,
  });

  // 5. Replenishment Action Summary
  if (recommendedQty > 0) {
    factors.push({
      factor: "Recommended Order Quantity",
      detail: `Placing an order for ${recommendedQty} units ensures coverage for lead time delivery (${leadTimeDemand} units), review cycle demand, and safety stock floor while respecting warehouse limits.`,
    });
  } else {
    factors.push({
      factor: "Sufficient Inventory",
      detail: `Current inventory of ${metrics.currentStock} units safely covers forecasted demand across lead time and review cycles. No order required right now.`,
    });
  }

  // Generate top-level single-sentence summary
  let summary = "";
  if (recommendedQty > 0) {
    if (activeEvent) {
      summary = `Reorder ${recommendedQty} units due to upcoming '${activeEvent.eventName}' (+${Math.round((activeEvent.eventMultiplier - 1) * 100)}% surge) and ${leadTimeDays}-day supplier lead time.`;
    } else if (metrics.currentStock < leadTimeDemand) {
      summary = `Urgent replenishment of ${recommendedQty} units needed: stock will run out in ${riskAnalysis.daysOfInventoryRemaining} days, faster than supplier delivery (${leadTimeDays} days).`;
    } else {
      summary = `Standard replenishment of ${recommendedQty} units to restore inventory buffer to optimal cycle levels.`;
    }
  } else {
    summary = `Stock is adequate (${metrics.currentStock} units, ~${riskAnalysis.daysOfInventoryRemaining} days runway). No replenishment needed.`;
  }

  return {
    summary,
    factors,
  };
}
