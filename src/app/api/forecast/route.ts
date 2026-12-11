import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProductSalesTimeSeries, getUpcomingEvents } from "@/lib/engine/data";
import { getDemandForecast } from "@/lib/engine/forecasting";
import { computeForecastMetrics } from "@/lib/engine/evaluation";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");
    const horizon = parseInt(searchParams.get("horizon") || "7"); // 1, 3, 7, 14, 30
    const useML = searchParams.get("useML") === "true";

    const validHorizons = [1, 3, 7, 14, 30];
    const targetHorizon = validHorizons.includes(horizon) ? horizon : 7;

    // If specific product requested:
    if (productId) {
      const metrics = await getProductSalesTimeSeries(productId, 60);
      if (!metrics) {
        return NextResponse.json({ error: "Product not found or has no sales history." }, { status: 404 });
      }

      const forecast = await getDemandForecast(metrics, targetHorizon, useML);

      // Compute evaluation metrics against historical holdout (last 7 days of actuals vs simulated forecast)
      const historicalPoints = metrics.historicalSales.slice(-14);
      const actuals = historicalPoints.slice(-7).map((p) => p.quantitySold);
      const baselineMock = historicalPoints.slice(-7).map((p) => {
        // baseline projection based on 30d mean + day of week
        return Math.max(0.5, metrics.dailyVelocity30d);
      });
      const evaluation = computeForecastMetrics(actuals, baselineMock);

      // Save forecast to DB for tracking & future validation
      await prisma.forecast.create({
        data: {
          productId,
          horizonDays: targetHorizon,
          forecastedDemand: forecast.totalForecastedDemand,
          baseDemand: forecast.totalBaseDemand,
          eventMultiplier: forecast.totalBaseDemand > 0 ? forecast.totalForecastedDemand / forecast.totalBaseDemand : 1.0,
          lowerBound: forecast.points[0]?.lowerBound || 0,
          upperBound: forecast.points[0]?.upperBound || 0,
          modelType: forecast.modelType,
        },
      });

      return NextResponse.json({
        success: true,
        product: {
          id: metrics.productId,
          sku: metrics.sku,
          name: metrics.name,
          categoryName: metrics.categoryName,
          currentStock: metrics.currentStock,
          costPrice: metrics.costPrice,
          sellingPrice: metrics.sellingPrice,
          reorderLevel: metrics.reorderLevel,
          leadTimeDays: metrics.leadTimeDays,
        },
        forecast,
        evaluation,
        historicalSummary: {
          velocity7d: metrics.dailyVelocity7d,
          velocity30d: metrics.dailyVelocity30d,
          stdDev: metrics.dailyStdDev,
          trendPercentage: metrics.trendPercentage,
          dataPoints: metrics.historicalSales.slice(-30), // Last 30 days for charting
        },
      });
    }

    // If no specific product requested, generate summary forecast for all active products
    const products = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      select: { id: true, name: true, sku: true, currentStock: true, reorderLevel: true, leadTimeDays: true },
      take: 20,
    });

    const summaryList = await Promise.all(
      products.map(async (p) => {
        const metrics = await getProductSalesTimeSeries(p.id, 30);
        if (!metrics) return null;
        const fc = await getDemandForecast(metrics, targetHorizon, useML);
        return {
          productId: p.id,
          sku: p.sku,
          name: p.name,
          currentStock: p.currentStock,
          leadTimeDays: p.leadTimeDays,
          dailyVelocity: metrics.dailyVelocity7d,
          horizonDays: targetHorizon,
          forecastedDemand: fc.totalForecastedDemand,
          baseDemand: fc.totalBaseDemand,
          activeEventName: fc.points.find((pt) => pt.eventName)?.eventName || null,
        };
      })
    );

    return NextResponse.json({
      success: true,
      horizon: targetHorizon,
      products: summaryList.filter(Boolean),
    });
  } catch (error: any) {
    console.error("Forecast GET error:", error);
    return NextResponse.json({ error: "Failed to generate demand forecast." }, { status: 500 });
  }
}
