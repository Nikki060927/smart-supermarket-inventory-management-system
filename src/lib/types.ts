export type RiskLevel = "SAFE" | "MODERATE_RISK" | "HIGH_RISK";

export type EventType =
  | "SCHOOL_REOPENING"
  | "EXAMINATION_PERIOD"
  | "SEMESTER_BEGINNING"
  | "FESTIVAL"
  | "HOLIDAY"
  | "NORMAL_PERIOD";

export interface DailySalesDataPoint {
  date: string; // YYYY-MM-DD
  dayOfWeek: number; // 0-6
  quantitySold: number;
  revenue: number;
  isWeekend: boolean;
  activeEventName?: string | null;
  activeEventMultiplier?: number | null;
}

export interface ProductDemandMetrics {
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  currentStock: number;
  costPrice: number;
  sellingPrice: number;
  minStock: number;
  maxStock: number;
  reorderLevel: number;
  leadTimeDays: number;
  dailyVelocity7d: number;
  dailyVelocity30d: number;
  dailyStdDev: number;
  daysOfInventory: number;
  trendPercentage: number;
  historicalSales: DailySalesDataPoint[];
}

export interface ForecastPoint {
  date: string;
  dayIndex: number;
  baseDemand: number;
  eventMultiplier: number;
  forecastedDemand: number;
  lowerBound: number;
  upperBound: number;
  eventName?: string;
}

export interface ForecastResult {
  productId: string;
  horizonDays: number;
  totalForecastedDemand: number;
  totalBaseDemand: number;
  averageDailyDemand: number;
  peakDailyDemand: number;
  modelType: string;
  points: ForecastPoint[];
  evaluation?: {
    mae: number;
    rmse: number;
    wmape: number;
  };
}

export interface RiskAnalysisResult {
  productId: string;
  sku: string;
  name: string;
  currentStock: number;
  dailySalesVelocity: number;
  daysOfInventoryRemaining: number;
  leadTimeDays: number;
  leadTimeDemand: number;
  safetyStock: number;
  reorderLevel: number;
  riskScore: number; // 0 - 100
  riskLevel: RiskLevel;
  stockoutDateEstimated: string | null;
  contributingFactors: string[];
}

export interface ReorderPlanItem {
  productId: string;
  sku: string;
  name: string;
  categoryName: string;
  supplierName: string;
  currentStock: number;
  predictedDemandLeadTime: number;
  safetyStock: number;
  leadTimeDays: number;
  costPrice: number;
  recommendedQty: number;
  estimatedCost: number;
  riskLevel: RiskLevel;
  reorderTrigger: "LOW_STOCK" | "EXPECTED_STOCKOUT" | "OPTIMAL_CYCLE";
  reason: string;
  explanation: { factor: string; detail: string }[];
}

export interface WhatIfSimulationInput {
  productId: string;
  initialStock: number;
  leadTimeDays: number;
  durationDays: number;
  demandMultiplier: number; // e.g. 1.5 for +50%
  fixedReorderThreshold: number;
  fixedReorderBatchQty: number;
}

export interface DaySimulationTrajectory {
  day: number;
  date: string;
  demand: number;
  stockStaticPolicy: number;
  stockIntelligentPolicy: number;
  ordersReceivedStatic: number;
  ordersReceivedIntelligent: number;
  stockoutStatic: boolean;
  stockoutIntelligent: boolean;
}

export interface SimulationResult {
  productId: string;
  productName: string;
  input: WhatIfSimulationInput;
  trajectory: DaySimulationTrajectory[];
  metrics: {
    staticPolicy: {
      stockoutDaysCount: number;
      lostSalesUnits: number;
      lostRevenue: number;
      reorderTriggersCount: number;
      finalStock: number;
    };
    intelligentPolicy: {
      stockoutDaysCount: number;
      lostSalesUnits: number;
      lostRevenue: number;
      reorderTriggersCount: number;
      finalStock: number;
      recommendedOrderDay: number;
      recommendedOrderQty: number;
    };
  };
}
