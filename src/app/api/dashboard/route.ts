import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const firstDayOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    // 1. Fetch All Active Products with Category & Supplier
    const products = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      include: {
        category: true,
        supplier: true,
      },
    });

    const totalProducts = products.length;
    let totalStockUnits = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;
    let totalInventoryValue = 0;

    const lowStockList: any[] = [];
    const categoryValuationMap = new Map<string, { name: string; units: number; value: number }>();

    for (const p of products) {
      totalStockUnits += p.currentStock;
      const val = p.currentStock * p.costPrice;
      totalInventoryValue += val;

      // Category breakdown
      const catName = p.category.name;
      const existingCat = categoryValuationMap.get(catName) || { name: catName, units: 0, value: 0 };
      existingCat.units += p.currentStock;
      existingCat.value += val;
      categoryValuationMap.set(catName, existingCat);

      // Low / Out of stock checks
      if (p.currentStock <= 0) {
        outOfStockCount++;
        lowStockList.push({
          id: p.id,
          sku: p.sku,
          name: p.name,
          category: p.category.name,
          currentStock: p.currentStock,
          reorderLevel: p.reorderLevel,
          status: "OUT_OF_STOCK",
        });
      } else if (p.currentStock <= p.reorderLevel) {
        lowStockCount++;
        lowStockList.push({
          id: p.id,
          sku: p.sku,
          name: p.name,
          category: p.category.name,
          currentStock: p.currentStock,
          reorderLevel: p.reorderLevel,
          status: "LOW_STOCK",
        });
      }
    }

    // 2. Today's Sales & Monthly Sales
    const todaySalesData = await prisma.sale.aggregate({
      where: { createdAt: { gte: today } },
      _sum: { grandTotal: true },
      _count: { id: true },
    });
    const todaySales = Math.round((todaySalesData._sum.grandTotal || 0) * 100) / 100;
    const todayOrdersCount = todaySalesData._count.id;

    const monthlySalesData = await prisma.sale.aggregate({
      where: { createdAt: { gte: firstDayOfMonth } },
      _sum: { grandTotal: true },
    });
    const monthlySales = Math.round((monthlySalesData._sum.grandTotal || 0) * 100) / 100;

    // 3. 30-Day Sales Trend (daily aggregates)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    thirtyDaysAgo.setHours(0, 0, 0, 0);

    const recentSales = await prisma.sale.findMany({
      where: { createdAt: { gte: thirtyDaysAgo } },
      select: { createdAt: true, grandTotal: true },
    });

    const trendMap = new Map<string, number>();
    for (let i = 30; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      trendMap.set(d.toISOString().split("T")[0], 0);
    }

    for (const s of recentSales) {
      const key = s.createdAt.toISOString().split("T")[0];
      if (trendMap.has(key)) {
        trendMap.set(key, Math.round(((trendMap.get(key) || 0) + s.grandTotal) * 100) / 100);
      }
    }

    const salesTrend = Array.from(trendMap.entries()).map(([date, revenue]) => ({
      date: date.substring(5), // MM-DD
      fullDate: date,
      revenue,
    }));

    // 4. Top Selling Products (by quantity sold in last 30 days)
    const topSaleItems = await prisma.saleItem.groupBy({
      by: ["productId"],
      where: { createdAt: { gte: thirtyDaysAgo } },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    });

    const topSellingProducts = await Promise.all(
      topSaleItems.map(async (item) => {
        const prod = products.find((p) => p.id === item.productId);
        return {
          id: item.productId,
          name: prod?.name || "Unknown Product",
          sku: prod?.sku || "N/A",
          category: prod?.category.name || "N/A",
          unitsSold: item._sum.quantity || 0,
          revenue: Math.round((item._sum.subtotal || 0) * 100) / 100,
        };
      })
    );

    // 5. High-Risk Products & Reorder Recommendations from DB
    const reorderRecommendations = await prisma.reorderRecommendation.findMany({
      where: { status: "PENDING" },
      include: {
        product: {
          include: { category: true, supplier: true },
        },
      },
      orderBy: { generatedAt: "desc" },
      take: 6,
    });

    const highRiskProducts = reorderRecommendations
      .filter((r) => r.riskLevel === "HIGH_RISK")
      .map((r) => ({
        id: r.productId,
        name: r.product.name,
        sku: r.product.sku,
        category: r.product.category.name,
        currentStock: r.currentStock,
        predictedDemand: r.predictedDemand,
        leadTimeDays: r.leadTimeDays,
        reason: r.reason,
        riskLevel: r.riskLevel,
      }));

    const productsAtRiskCount = reorderRecommendations.filter(
      (r) => r.riskLevel === "HIGH_RISK" || r.riskLevel === "MODERATE_RISK"
    ).length;

    // 6. Category Breakdown Chart Data
    const categoryChartData = Array.from(categoryValuationMap.values()).map((c) => ({
      name: c.name,
      units: c.units,
      value: Math.round(c.value),
    }));

    // Stock Health Distribution (Safe, Warning, High Risk)
    const safeCount = Math.max(0, totalProducts - lowStockCount - outOfStockCount - highRiskProducts.length);
    const stockHealth = [
      { name: "Safe Stock", count: safeCount, color: "#10b981" },
      { name: "Low Stock Warning", count: lowStockCount, color: "#f59e0b" },
      { name: "High Risk / Depleted", count: outOfStockCount + highRiskProducts.length, color: "#ef4444" },
    ];

    return NextResponse.json({
      metrics: {
        totalProducts,
        totalStockUnits,
        lowStockItems: lowStockCount,
        outOfStockItems: outOfStockCount,
        inventoryValue: Math.round(totalInventoryValue * 100) / 100,
        todaySales,
        todayOrdersCount,
        monthlySales,
        productsAtRisk: productsAtRiskCount,
      },
      salesTrend,
      categoryValuation: categoryChartData,
      stockHealth,
      topSellingProducts,
      lowStockProducts: lowStockList.slice(0, 6),
      highRiskProducts,
      reorderRecommendations: reorderRecommendations.map((r) => ({
        id: r.id,
        productId: r.productId,
        sku: r.product.sku,
        name: r.product.name,
        category: r.product.category.name,
        supplier: r.product.supplier?.name || "N/A",
        currentStock: r.currentStock,
        predictedDemand: r.predictedDemand,
        safetyStock: r.safetyStock,
        leadTimeDays: r.leadTimeDays,
        recommendedQty: r.recommendedQty,
        riskLevel: r.riskLevel,
        reason: r.reason,
        explanation: r.explanationJson ? JSON.parse(r.explanationJson) : [],
      })),
    });
  } catch (error: any) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { error: "Failed to generate dashboard analytics." },
      { status: 500 }
    );
  }
}
