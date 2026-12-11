import { prisma } from "../prisma";
import { DailySalesDataPoint, ProductDemandMetrics } from "../types";

/**
 * Data Retrieval & Preprocessing Engine
 * Responsible for aggregating raw POS sales into contiguous daily time-series buckets
 * and resolving calendar event contexts.
 */
export async function getProductSalesTimeSeries(
  productId: string,
  lookbackDays = 60
): Promise<ProductDemandMetrics | null> {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { category: true, supplier: true },
  });

  if (!product) return null;

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - lookbackDays);
  cutoffDate.setHours(0, 0, 0, 0);

  // Fetch sales items joined with sale transaction
  const saleItems = await prisma.saleItem.findMany({
    where: {
      productId,
      sale: {
        createdAt: { gte: cutoffDate },
      },
    },
    include: {
      sale: true,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  // Fetch active/past events in this window
  const events = await prisma.event.findMany({
    where: {
      endDate: { gte: cutoffDate },
    },
  });

  // Group by calendar date (YYYY-MM-DD)
  const salesByDate = new Map<string, { qty: number; rev: number }>();

  // Initialize all contiguous dates from cutoffDate to yesterday/today
  const today = new Date();
  const currentDate = new Date(cutoffDate);

  while (currentDate <= today) {
    const key = currentDate.toISOString().split("T")[0];
    salesByDate.set(key, { qty: 0, rev: 0 });
    currentDate.setDate(currentDate.getDate() + 1);
  }

  // Populate actual sales
  for (const item of saleItems) {
    const key = item.sale.createdAt.toISOString().split("T")[0];
    const existing = salesByDate.get(key) || { qty: 0, rev: 0 };
    existing.qty += item.quantity;
    existing.rev += item.subtotal;
    salesByDate.set(key, existing);
  }

  // Convert to array of DailySalesDataPoint
  const historicalSales: DailySalesDataPoint[] = [];
  const entries = Array.from(salesByDate.entries()).sort(([a], [b]) => a.localeCompare(b));

  for (const [dateStr, val] of entries) {
    const d = new Date(dateStr);
    const dayOfWeek = d.getDay();
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    // Check if any event overlapped this date
    const matchedEvent = events.find((ev) => {
      const start = ev.startDate.toISOString().split("T")[0];
      const end = ev.endDate.toISOString().split("T")[0];
      return dateStr >= start && dateStr <= end;
    });

    historicalSales.push({
      date: dateStr,
      dayOfWeek,
      quantitySold: val.qty,
      revenue: val.rev,
      isWeekend,
      activeEventName: matchedEvent?.name || null,
      activeEventMultiplier: matchedEvent?.demandImpact || 1.0,
    });
  }

  // Compute 7-day and 30-day velocity
  const last7 = historicalSales.slice(-7);
  const last30 = historicalSales.slice(-30);

  const sum7 = last7.reduce((acc, curr) => acc + curr.quantitySold, 0);
  const sum30 = last30.reduce((acc, curr) => acc + curr.quantitySold, 0);

  const dailyVelocity7d = Math.round((sum7 / Math.max(1, last7.length)) * 100) / 100;
  const dailyVelocity30d = Math.round((sum30 / Math.max(1, last30.length)) * 100) / 100;

  // Standard deviation over last 30 days
  const mean30 = dailyVelocity30d;
  const variance30 =
    last30.reduce((acc, curr) => acc + Math.pow(curr.quantitySold - mean30, 2), 0) /
    Math.max(1, last30.length);
  const dailyStdDev = Math.round(Math.sqrt(variance30) * 100) / 100;

  // Days of Inventory Remaining (DIR)
  const effectiveVelocity = dailyVelocity7d > 0 ? dailyVelocity7d : Math.max(0.5, dailyVelocity30d);
  const daysOfInventory = Math.round((product.currentStock / effectiveVelocity) * 10) / 10;

  // Trend percentage: (7d velocity - 30d velocity) / 30d velocity
  const trendPercentage =
    dailyVelocity30d > 0
      ? Math.round(((dailyVelocity7d - dailyVelocity30d) / dailyVelocity30d) * 100)
      : 0;

  return {
    productId: product.id,
    sku: product.sku,
    name: product.name,
    categoryName: product.category.name,
    currentStock: product.currentStock,
    costPrice: product.costPrice,
    sellingPrice: product.sellingPrice,
    minStock: product.minStock,
    maxStock: product.maxStock,
    reorderLevel: product.reorderLevel,
    leadTimeDays: product.leadTimeDays,
    dailyVelocity7d,
    dailyVelocity30d,
    dailyStdDev,
    daysOfInventory,
    trendPercentage,
    historicalSales,
  };
}

/**
 * Fetch calendar events that overlap a forecast horizon starting today for N days
 */
export async function getUpcomingEvents(horizonDays: number) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const future = new Date(today);
  future.setDate(future.getDate() + horizonDays);
  future.setHours(23, 59, 59, 999);

  return prisma.event.findMany({
    where: {
      OR: [
        {
          startDate: { lte: future },
          endDate: { gte: today },
        },
      ],
    },
    orderBy: { startDate: "asc" },
  });
}
