import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProductSalesTimeSeries } from "@/lib/engine/data";
import { getDemandForecast } from "@/lib/engine/forecasting";
import { calculateReorderRecommendation } from "@/lib/engine/reorderOptimization";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      include: { category: true, supplier: true },
      orderBy: { currentStock: "asc" },
    });

    const lowStockAlerts: any[] = [];
    const expectedStockoutAlerts: any[] = [];
    const reorderAlerts: any[] = [];
    const expiryAlerts: any[] = [];
    const now = new Date();

    for (const prod of products) {
      // 0. EXPIRY ALERT check (especially Dairy & Grains/Staples, or any perishable item)
      if (prod.expiryDate) {
        const msDiff = new Date(prod.expiryDate).getTime() - now.getTime();
        const daysToExpiry = Math.ceil(msDiff / (1000 * 60 * 60 * 24));
        if (daysToExpiry <= 14) {
          const isExpired = daysToExpiry <= 0;
          const isUrgent = daysToExpiry <= 3;
          expiryAlerts.push({
            productId: prod.id,
            sku: prod.sku,
            name: prod.name,
            category: prod.category.name,
            categoryCode: prod.category.code,
            currentStock: prod.currentStock,
            expiryDate: prod.expiryDate,
            daysToExpiry,
            alertType: isExpired ? "EXPIRED" : "EXPIRING_SOON",
            riskLevel: isUrgent ? "HIGH_RISK" : "MODERATE_RISK",
            reason: isExpired
              ? `Expired ${Math.abs(daysToExpiry)} day(s) ago — remove from shelf immediately.`
              : `Expires in ${daysToExpiry} day(s) (${new Date(prod.expiryDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}). Prioritize sale or clearance.`,
          });
        }
      }
      // 1. LOW STOCK check
      if (prod.currentStock <= prod.reorderLevel) {
        lowStockAlerts.push({
          productId: prod.id,
          sku: prod.sku,
          name: prod.name,
          category: prod.category.name,
          currentStock: prod.currentStock,
          reorderLevel: prod.reorderLevel,
          leadTimeDays: prod.leadTimeDays,
          status: prod.currentStock <= 0 ? "OUT_OF_STOCK" : "LOW_STOCK",
          alertType: "LOW_STOCK",
          riskLevel: prod.currentStock <= 0 ? "HIGH_RISK" : "MODERATE_RISK",
          reason:
            prod.currentStock <= 0
              ? "Product is completely out of stock!"
              : `Current stock (${prod.currentStock}) is at or below the reorder point (${prod.reorderLevel}).`,
        });
      }

      // Check intelligent decision-support metrics for items with low runway
      if (prod.currentStock <= prod.reorderLevel * 1.5 || prod.currentStock <= 25) {
        const metrics = await getProductSalesTimeSeries(prod.id, 30);
        if (metrics) {
          const leadTime = Math.max(1, prod.leadTimeDays);
          const forecast = await getDemandForecast(metrics, leadTime);
          const leadTimeDemand = forecast.totalForecastedDemand;

          // 2. EXPECTED STOCK-OUT check: Expected demand during lead time > current stock
          if (leadTimeDemand > prod.currentStock) {
            expectedStockoutAlerts.push({
              productId: prod.id,
              sku: prod.sku,
              name: prod.name,
              category: prod.category.name,
              currentStock: prod.currentStock,
              expectedDemand: Math.round(leadTimeDemand * 10) / 10,
              leadTimeDays: prod.leadTimeDays,
              deficitUnits: Math.round((leadTimeDemand - prod.currentStock) * 10) / 10,
              alertType: "EXPECTED_STOCKOUT",
              riskLevel: "HIGH_RISK",
              reason: `Projected lead-time demand (${Math.round(leadTimeDemand)} units over ${leadTime} days) exceeds available stock (${prod.currentStock} units). Stockout will occur prior to delivery.`,
            });
          }

          // 3. REORDER RECOMMENDED check
          const recommendation = await calculateReorderRecommendation(metrics);
          if (recommendation.recommendedQty > 0) {
            reorderAlerts.push({
              productId: prod.id,
              sku: prod.sku,
              name: prod.name,
              category: prod.category.name,
              supplier: prod.supplier?.name || "Primary Supplier",
              currentStock: prod.currentStock,
              expectedDemand: recommendation.predictedDemandLeadTime,
              safetyStock: recommendation.safetyStock,
              leadTimeDays: prod.leadTimeDays,
              recommendedQty: recommendation.recommendedQty,
              estimatedCost: recommendation.estimatedCost,
              alertType: "REORDER_RECOMMENDED",
              riskLevel: recommendation.riskLevel,
              reason: recommendation.reason,
              explanation: recommendation.explanation,
            });
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      summary: {
        lowStockCount: lowStockAlerts.length,
        expectedStockoutCount: expectedStockoutAlerts.length,
        reorderRecommendedCount: reorderAlerts.length,
        expiryCount: expiryAlerts.length,
        totalActiveAlerts:
          lowStockAlerts.length +
          expectedStockoutAlerts.length +
          reorderAlerts.length +
          expiryAlerts.length,
      },
      alerts: {
        expiryAlerts,
        lowStock: lowStockAlerts,
        expectedStockouts: expectedStockoutAlerts,
        reorderRecommendations: reorderAlerts,
      },
    });
  } catch (error: any) {
    console.error("Alerts API error:", error);
    return NextResponse.json({ error: "Failed to generate inventory alerts." }, { status: 500 });
  }
}
