import { DaySimulationTrajectory, SimulationResult, WhatIfSimulationInput } from "../types";
import { prisma } from "../prisma";
import { getProductSalesTimeSeries } from "./data";
import { getDemandForecast } from "./forecasting";

/**
 * What-If Demand Simulation Engine
 * Simulates day-by-day inventory trajectories under sudden demand shocks or academic events,
 * contrasting a conventional Fixed-Threshold Policy against the proposed Intelligent Dynamic Policy.
 */
export async function runWhatIfSimulation(
  input: WhatIfSimulationInput
): Promise<SimulationResult | null> {
  const metrics = await getProductSalesTimeSeries(input.productId, 30);
  if (!metrics) return null;

  const product = await prisma.product.findUnique({
    where: { id: input.productId },
  });
  if (!product) return null;

  const duration = Math.min(60, Math.max(7, input.durationDays || 14));
  const leadTime = Math.max(1, input.leadTimeDays || metrics.leadTimeDays);
  const baselineDailyDemand = metrics.dailyVelocity7d > 0 ? metrics.dailyVelocity7d : 2.5;

  // Obtain baseline forecast for the horizon
  const forecast = await getDemandForecast(metrics, duration);

  let stockStatic = input.initialStock;
  let stockIntelligent = input.initialStock;

  // Track pending incoming purchase orders
  // [dayArrive]: quantity
  const pendingOrdersStatic: { [day: number]: number } = {};
  const pendingOrdersIntelligent: { [day: number]: number } = {};

  const trajectory: DaySimulationTrajectory[] = [];

  let stockoutDaysStatic = 0;
  let stockoutDaysIntelligent = 0;
  let lostSalesUnitsStatic = 0;
  let lostSalesUnitsIntelligent = 0;
  let reorderTriggersStatic = 0;
  let reorderTriggersIntelligent = 0;

  // Intelligent policy pre-calculation:
  // Reorder is triggered proactively at Day 0 if stock <= lead time demand under shock
  const shockDailyDemand = baselineDailyDemand * input.demandMultiplier;
  const shockLeadTimeDemand = shockDailyDemand * leadTime;
  const dynamicSafetyStock = Math.ceil(1.65 * metrics.dailyStdDev * Math.sqrt(leadTime));
  const intelligentOrderTarget = Math.ceil(shockLeadTimeDemand + shockDailyDemand * 7 + dynamicSafetyStock);

  let recommendedOrderDay = 0;
  let recommendedOrderQty = 0;

  if (input.initialStock <= shockLeadTimeDemand + dynamicSafetyStock) {
    recommendedOrderDay = 1;
    recommendedOrderQty = Math.max(0, intelligentOrderTarget - input.initialStock);
    // Round to standard pack size
    recommendedOrderQty = Math.ceil(recommendedOrderQty / 5) * 5;
    pendingOrdersIntelligent[1 + leadTime] = recommendedOrderQty;
    reorderTriggersIntelligent++;
  }

  const today = new Date();

  for (let day = 1; day <= duration; day++) {
    const curDate = new Date(today);
    curDate.setDate(curDate.getDate() + day);
    const dateStr = curDate.toISOString().split("T")[0];

    // Base forecasted demand scaled by user-defined What-If multiplier
    const pointForecast = forecast.points[day - 1]?.forecastedDemand || baselineDailyDemand;
    const dayDemand = Math.round(pointForecast * input.demandMultiplier * 10) / 10;

    // 1. Process deliveries arriving today
    const arrivedStatic = pendingOrdersStatic[day] || 0;
    const arrivedIntelligent = pendingOrdersIntelligent[day] || 0;

    stockStatic += arrivedStatic;
    stockIntelligent += arrivedIntelligent;

    // 2. Evaluate Fixed Static Policy
    // Fixed policy only orders when stock <= static threshold, and orders a fixed batch
    if (
      stockStatic <= input.fixedReorderThreshold &&
      !Object.values(pendingOrdersStatic).some((qty) => qty > 0)
    ) {
      const deliveryDay = day + leadTime;
      pendingOrdersStatic[deliveryDay] = input.fixedReorderBatchQty;
      reorderTriggersStatic++;
    }

    // 3. Evaluate Intelligent Policy if not already ordered or if further drop occurs
    if (
      stockIntelligent <= Math.ceil(dayDemand * leadTime + dynamicSafetyStock) &&
      !Object.keys(pendingOrdersIntelligent).some((d) => Number(d) > day)
    ) {
      const deliveryDay = day + leadTime;
      const orderAmount = Math.max(
        0,
        Math.ceil(dayDemand * leadTime + dayDemand * 7 + dynamicSafetyStock) - stockIntelligent
      );
      if (orderAmount > 0) {
        pendingOrdersIntelligent[deliveryDay] = Math.ceil(orderAmount / 5) * 5;
        reorderTriggersIntelligent++;
      }
    }

    // 4. Satisfy demand from stock
    let dayLostSalesStatic = 0;
    let dayLostSalesIntelligent = 0;

    if (stockStatic >= dayDemand) {
      stockStatic -= dayDemand;
    } else {
      dayLostSalesStatic = dayDemand - stockStatic;
      stockStatic = 0;
      stockoutDaysStatic++;
    }

    if (stockIntelligent >= dayDemand) {
      stockIntelligent -= dayDemand;
    } else {
      dayLostSalesIntelligent = dayDemand - stockIntelligent;
      stockIntelligent = 0;
      stockoutDaysIntelligent++;
    }

    lostSalesUnitsStatic += dayLostSalesStatic;
    lostSalesUnitsIntelligent += dayLostSalesIntelligent;

    // Clean up received orders
    delete pendingOrdersStatic[day];
    delete pendingOrdersIntelligent[day];

    trajectory.push({
      day,
      date: dateStr,
      demand: Math.round(dayDemand * 10) / 10,
      stockStaticPolicy: Math.round(stockStatic * 10) / 10,
      stockIntelligentPolicy: Math.round(stockIntelligent * 10) / 10,
      ordersReceivedStatic: arrivedStatic,
      ordersReceivedIntelligent: arrivedIntelligent,
      stockoutStatic: stockStatic === 0 && dayDemand > 0,
      stockoutIntelligent: stockIntelligent === 0 && dayDemand > 0,
    });
  }

  const sellingPrice = product.sellingPrice || 10;
  const lostRevenueStatic = Math.round(lostSalesUnitsStatic * sellingPrice * 100) / 100;
  const lostRevenueIntelligent = Math.round(lostSalesUnitsIntelligent * sellingPrice * 100) / 100;

  return {
    productId: product.id,
    productName: product.name,
    input,
    trajectory,
    metrics: {
      staticPolicy: {
        stockoutDaysCount: stockoutDaysStatic,
        lostSalesUnits: Math.round(lostSalesUnitsStatic * 10) / 10,
        lostRevenue: lostRevenueStatic,
        reorderTriggersCount: reorderTriggersStatic,
        finalStock: Math.round(stockStatic * 10) / 10,
      },
      intelligentPolicy: {
        stockoutDaysCount: stockoutDaysIntelligent,
        lostSalesUnits: Math.round(lostSalesUnitsIntelligent * 10) / 10,
        lostRevenue: lostRevenueIntelligent,
        reorderTriggersCount: reorderTriggersIntelligent,
        finalStock: Math.round(stockIntelligent * 10) / 10,
        recommendedOrderDay,
        recommendedOrderQty,
      },
    },
  };
}
