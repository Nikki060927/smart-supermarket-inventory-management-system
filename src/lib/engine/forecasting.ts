import { DailySalesDataPoint, ForecastPoint, ForecastResult, ProductDemandMetrics } from "../types";
import { getUpcomingEvents } from "./data";

/**
 * Forecasting Layer
 * Implements statistical baseline forecasting (WMA + Day-of-week seasonality + Event Multiplier)
 * Structured with modular interfaces to support swapping in Python ML microservices.
 */

export interface IForecastingStrategy {
  generateForecast(
    metrics: ProductDemandMetrics,
    horizonDays: number,
    upcomingEvents: any[]
  ): Promise<ForecastResult>;
}

export class BaselineEventAwareForecaster implements IForecastingStrategy {
  async generateForecast(
    metrics: ProductDemandMetrics,
    horizonDays: number,
    upcomingEvents: any[]
  ): Promise<ForecastResult> {
    const historical = metrics.historicalSales;

    // 1. Calculate Day-of-Week Seasonality indices (0=Sun, 1=Mon, ..., 6=Sat)
    const dowSums = new Array(7).fill(0);
    const dowCounts = new Array(7).fill(0);

    for (const pt of historical) {
      dowSums[pt.dayOfWeek] += pt.quantitySold;
      dowCounts[pt.dayOfWeek] += 1;
    }

    const overallMean = metrics.dailyVelocity30d > 0 ? metrics.dailyVelocity30d : 1.0;
    const dowIndices = dowSums.map((sum, i) => {
      const count = dowCounts[i] || 1;
      const dowAvg = sum / count;
      return overallMean > 0 ? Math.max(0.5, Math.min(2.0, dowAvg / overallMean)) : 1.0;
    });

    // 2. Base daily demand level using recent weighted velocity (7d vs 30d)
    // 60% weight to recent 7d velocity, 40% to 30d baseline
    const baseVelocity =
      metrics.dailyVelocity7d > 0
        ? 0.65 * metrics.dailyVelocity7d + 0.35 * metrics.dailyVelocity30d
        : metrics.dailyVelocity30d > 0
        ? metrics.dailyVelocity30d
        : 1.0;

    const today = new Date();
    const points: ForecastPoint[] = [];

    let totalForecastedDemand = 0;
    let totalBaseDemand = 0;
    let peakDemand = 0;

    for (let h = 1; h <= horizonDays; h++) {
      const forecastDate = new Date(today);
      forecastDate.setDate(forecastDate.getDate() + h);
      const dateStr = forecastDate.toISOString().split("T")[0];
      const dow = forecastDate.getDay();

      // Day of week seasonality adjustment
      const dowFactor = dowIndices[dow];
      const dailyBase = Math.round(baseVelocity * dowFactor * 10) / 10;

      // Event multiplier check
      let eventMultiplier = 1.0;
      let matchedEventName: string | undefined = undefined;

      for (const ev of upcomingEvents) {
        const startStr = ev.startDate.toISOString().split("T")[0];
        const endStr = ev.endDate.toISOString().split("T")[0];

        if (dateStr >= startStr && dateStr <= endStr) {
          // Check if category matches or is ALL
          const affected = ev.affectedCategories || "ALL";
          const catMatches =
            affected === "ALL" ||
            affected.toLowerCase().includes(metrics.categoryName.toLowerCase());

          if (catMatches) {
            eventMultiplier = Math.max(eventMultiplier, ev.demandImpact);
            matchedEventName = ev.name;
          }
        }
      }

      const dailyForecast = Math.round(dailyBase * eventMultiplier * 10) / 10;

      // Confidence bounds (based on standard deviation)
      const margin = Math.round(1.65 * (metrics.dailyStdDev || 1.5) * Math.sqrt(h) * 0.4 * 10) / 10;
      const lowerBound = Math.max(0, Math.round((dailyForecast - margin) * 10) / 10);
      const upperBound = Math.round((dailyForecast + margin) * 10) / 10;

      totalForecastedDemand += dailyForecast;
      totalBaseDemand += dailyBase;
      if (dailyForecast > peakDemand) peakDemand = dailyForecast;

      points.push({
        date: dateStr,
        dayIndex: h,
        baseDemand: dailyBase,
        eventMultiplier,
        forecastedDemand: dailyForecast,
        lowerBound,
        upperBound,
        eventName: matchedEventName,
      });
    }

    return {
      productId: metrics.productId,
      horizonDays,
      totalForecastedDemand: Math.round(totalForecastedDemand * 10) / 10,
      totalBaseDemand: Math.round(totalBaseDemand * 10) / 10,
      averageDailyDemand: Math.round((totalForecastedDemand / horizonDays) * 10) / 10,
      peakDailyDemand: Math.round(peakDemand * 10) / 10,
      modelType: "BASELINE_EVENT_AWARE_WMA",
      points,
    };
  }
}

/**
 * Pluggable external Python ML forecasting service client stub
 * Allows swapping the forecasting engine with an external REST API (e.g. FastAPI / PyTorch / LightGBM)
 */
export class PythonMLForecastingAdapter implements IForecastingStrategy {
  private serviceUrl: string;

  constructor(serviceUrl = process.env.PYTHON_ML_SERVICE_URL || "http://localhost:8000/predict") {
    this.serviceUrl = serviceUrl;
  }

  async generateForecast(
    metrics: ProductDemandMetrics,
    horizonDays: number,
    upcomingEvents: any[]
  ): Promise<ForecastResult> {
    try {
      const response = await fetch(this.serviceUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: metrics.productId,
          horizonDays,
          salesHistory: metrics.historicalSales,
          events: upcomingEvents,
        }),
      });

      if (!response.ok) {
        throw new Error(`ML service returned status ${response.status}`);
      }

      return (await response.json()) as ForecastResult;
    } catch (err) {
      console.warn("Python ML service unreachable, falling back to Baseline Forecaster:", err);
      const fallback = new BaselineEventAwareForecaster();
      return fallback.generateForecast(metrics, horizonDays, upcomingEvents);
    }
  }
}

/**
 * Public high-level forecasting dispatcher
 */
export async function getDemandForecast(
  metrics: ProductDemandMetrics,
  horizonDays = 7,
  useML = false
): Promise<ForecastResult> {
  const events = await getUpcomingEvents(horizonDays);
  const forecaster: IForecastingStrategy = useML
    ? new PythonMLForecastingAdapter()
    : new BaselineEventAwareForecaster();

  return forecaster.generateForecast(metrics, horizonDays, events);
}
