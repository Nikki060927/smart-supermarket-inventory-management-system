import { ProductDemandMetrics, RiskAnalysisResult, RiskLevel } from "../types";
import { getDemandForecast } from "./forecasting";

/**
 * Multi-Factor Stock-Out Risk Analysis Engine
 * Evaluates current inventory runway against lead-time demand, sales velocity,
 * safety stock floors, and upcoming academic/seasonal calendar surges.
 */
export async function evaluateStockOutRisk(
  metrics: ProductDemandMetrics
): Promise<RiskAnalysisResult> {
  const leadTimeDays = Math.max(1, metrics.leadTimeDays);

  // 1. Calculate demand during supplier lead time
  const forecastLeadTime = await getDemandForecast(metrics, leadTimeDays);
  const leadTimeDemand = forecastLeadTime.totalForecastedDemand;

  // 2. Safety stock computation: Z * sigma * sqrt(L)
  // Z = 1.65 (95% service level)
  const zScore = 1.65;
  const safetyStock = Math.ceil(zScore * Math.max(1.0, metrics.dailyStdDev) * Math.sqrt(leadTimeDays));

  // 3. Days of Inventory Remaining (DIR)
  const effectiveVelocity =
    metrics.dailyVelocity7d > 0
      ? metrics.dailyVelocity7d
      : metrics.dailyVelocity30d > 0
      ? metrics.dailyVelocity30d
      : 0.5;

  const daysOfInventory = Math.round((metrics.currentStock / effectiveVelocity) * 10) / 10;

  // 4. Determine risk level & contributing factors
  const contributingFactors: string[] = [];
  let riskScore = 0; // 0 to 100

  // Factor A: Out of stock or near zero stock
  if (metrics.currentStock <= 0) {
    riskScore = 100;
    contributingFactors.push("CRITICAL: Product is completely OUT OF STOCK (0 units on shelf).");
  } else if (metrics.currentStock <= 5) {
    riskScore += 45;
    contributingFactors.push(`Near depletion: Only ${metrics.currentStock} units remaining.`);
  }

  // Factor B: Lead Time Coverage vs Available Stock
  if (metrics.currentStock < leadTimeDemand) {
    riskScore += 40;
    contributingFactors.push(
      `Deficit during restocking: Available stock (${metrics.currentStock}) is less than expected demand during lead time (${leadTimeDemand} units over ${leadTimeDays} days).`
    );
  } else if (metrics.currentStock < leadTimeDemand + safetyStock) {
    riskScore += 25;
    contributingFactors.push(
      `Safety buffer compromised: Stock (${metrics.currentStock}) is below the combined lead time demand + safety stock target (${Math.round(leadTimeDemand + safetyStock)} units).`
    );
  }

  // Factor C: Reorder Level Breached
  if (metrics.currentStock <= metrics.reorderLevel) {
    riskScore += 20;
    contributingFactors.push(
      `Reorder threshold reached: Stock (${metrics.currentStock}) has dropped below the minimum reorder point (${metrics.reorderLevel}).`
    );
  }

  // Factor D: Accelerated sales trend
  if (metrics.trendPercentage > 20) {
    riskScore += 15;
    contributingFactors.push(
      `Demand acceleration: 7-day sales velocity (${metrics.dailyVelocity7d}/day) is ${metrics.trendPercentage}% higher than 30-day baseline.`
    );
  }

  // Factor E: Upcoming event surge in lead time window
  const activeEventPoint = forecastLeadTime.points.find((p) => p.eventName);
  if (activeEventPoint) {
    riskScore += 15;
    contributingFactors.push(
      `Upcoming event pressure: '${activeEventPoint.eventName}' activates within or near the lead time window (+${Math.round((activeEventPoint.eventMultiplier - 1) * 100)}% demand impact).`
    );
  }

  // Cap risk score at 100
  riskScore = Math.min(100, riskScore);

  let riskLevel: RiskLevel = "SAFE";
  if (riskScore >= 60 || metrics.currentStock <= 0 || metrics.currentStock < leadTimeDemand) {
    riskLevel = "HIGH_RISK";
  } else if (riskScore >= 30 || metrics.currentStock <= metrics.reorderLevel) {
    riskLevel = "MODERATE_RISK";
  }

  // Estimated stockout date
  let stockoutDateEstimated: string | null = null;
  if (effectiveVelocity > 0 && metrics.currentStock > 0) {
    const daysUntilZero = Math.ceil(metrics.currentStock / effectiveVelocity);
    const stockoutD = new Date();
    stockoutD.setDate(stockoutD.getDate() + daysUntilZero);
    stockoutDateEstimated = stockoutD.toISOString().split("T")[0];
  } else if (metrics.currentStock <= 0) {
    stockoutDateEstimated = new Date().toISOString().split("T")[0];
  }

  if (contributingFactors.length === 0) {
    contributingFactors.push(
      `Adequate inventory: ${daysOfInventory} days of supply available; exceeds supplier lead time (${leadTimeDays} days) + safety buffer.`
    );
  }

  return {
    productId: metrics.productId,
    sku: metrics.sku,
    name: metrics.name,
    currentStock: metrics.currentStock,
    dailySalesVelocity: effectiveVelocity,
    daysOfInventoryRemaining: daysOfInventory,
    leadTimeDays,
    leadTimeDemand,
    safetyStock,
    reorderLevel: metrics.reorderLevel,
    riskScore,
    riskLevel,
    stockoutDateEstimated,
    contributingFactors,
  };
}
