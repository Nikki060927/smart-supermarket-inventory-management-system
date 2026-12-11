package model;

import java.util.List;

/**
 * ForecastItem - Demand forecast & stock-out risk assessment for a single stationery SKU.
 */
public class ForecastItem {
    private int productId;
    private String productName;
    private String sku;
    private String categoryName;
    private int currentStock;
    private int reorderPoint;
    private int leadTimeDays = 3;

    private double baseVelocity;         // Historical daily sales rate (units/day)
    private double activeMultiplier = 1.0; // Current active academic event multiplier
    private String activeEventName = "Standard Baseline";
    private double adjustedDailyDemand;  // baseVelocity * activeMultiplier

    // Multi-horizon forecast projections (units)
    private double forecast1Day;
    private double forecast3Day;
    private double forecast7Day;
    private double forecast14Day;
    private double forecast30Day;

    // Stock-Out Risk Metrics
    private double daysOfInventoryRemaining; // DIR = currentStock / adjustedDailyDemand
    private double leadTimeDemand;           // adjustedDailyDemand * leadTimeDays
    private double safetyStock;              // buffer floor
    private String riskLevel;                // SAFE, MODERATE_RISK, HIGH_RISK, CRITICAL_DEPLETED
    private int stockoutProbability;         // 0 to 100 %

    public ForecastItem() {}

    public int getProductId() { return productId; }
    public void setProductId(int productId) { this.productId = productId; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }

    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }

    public int getCurrentStock() { return currentStock; }
    public void setCurrentStock(int currentStock) { this.currentStock = currentStock; }

    public int getReorderPoint() { return reorderPoint; }
    public void setReorderPoint(int reorderPoint) { this.reorderPoint = reorderPoint; }

    public int getLeadTimeDays() { return leadTimeDays; }
    public void setLeadTimeDays(int leadTimeDays) { this.leadTimeDays = leadTimeDays; }

    public double getBaseVelocity() { return baseVelocity; }
    public void setBaseVelocity(double baseVelocity) { this.baseVelocity = baseVelocity; }

    public double getActiveMultiplier() { return activeMultiplier; }
    public void setActiveMultiplier(double activeMultiplier) { this.activeMultiplier = activeMultiplier; }

    public String getActiveEventName() { return activeEventName; }
    public void setActiveEventName(String activeEventName) { this.activeEventName = activeEventName; }

    public double getAdjustedDailyDemand() { return adjustedDailyDemand; }
    public void setAdjustedDailyDemand(double adjustedDailyDemand) { this.adjustedDailyDemand = adjustedDailyDemand; }

    public double getForecast1Day() { return forecast1Day; }
    public void setForecast1Day(double forecast1Day) { this.forecast1Day = forecast1Day; }

    public double getForecast3Day() { return forecast3Day; }
    public void setForecast3Day(double forecast3Day) { this.forecast3Day = forecast3Day; }

    public double getForecast7Day() { return forecast7Day; }
    public void setForecast7Day(double forecast7Day) { this.forecast7Day = forecast7Day; }

    public double getForecast14Day() { return forecast14Day; }
    public void setForecast14Day(double forecast14Day) { this.forecast14Day = forecast14Day; }

    public double getForecast30Day() { return forecast30Day; }
    public void setForecast30Day(double forecast30Day) { this.forecast30Day = forecast30Day; }

    public double getDaysOfInventoryRemaining() { return daysOfInventoryRemaining; }
    public void setDaysOfInventoryRemaining(double daysOfInventoryRemaining) { this.daysOfInventoryRemaining = daysOfInventoryRemaining; }

    public double getLeadTimeDemand() { return leadTimeDemand; }
    public void setLeadTimeDemand(double leadTimeDemand) { this.leadTimeDemand = leadTimeDemand; }

    public double getSafetyStock() { return safetyStock; }
    public void setSafetyStock(double safetyStock) { this.safetyStock = safetyStock; }

    public String getRiskLevel() { return riskLevel; }
    public void setRiskLevel(String riskLevel) { this.riskLevel = riskLevel; }

    public int getStockoutProbability() { return stockoutProbability; }
    public void setStockoutProbability(int stockoutProbability) { this.stockoutProbability = stockoutProbability; }
}
