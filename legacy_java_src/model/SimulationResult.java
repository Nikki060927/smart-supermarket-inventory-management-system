package model;

import java.util.ArrayList;
import java.util.List;

/**
 * SimulationResult - What-If Scenario trajectory comparison between Static vs Intelligent Policy.
 */
public class SimulationResult {
    private int productId;
    private String productName;
    private double demandMultiplier;
    private int leadTimeDelayDays;
    private int durationDays;

    // Static Policy Summary
    private int staticStockoutDays;
    private int staticLostSalesUnits;
    private double staticLostRevenue;
    private int staticEndingStock;
    private double staticFillRate;

    // Intelligent Event-Aware Policy Summary
    private int intelligentStockoutDays;
    private int intelligentLostSalesUnits;
    private double intelligentLostRevenue;
    private int intelligentEndingStock;
    private double intelligentFillRate;

    // Daily Day-by-Day Trajectory
    private List<DailyTrajectoryPoint> trajectory = new ArrayList<>();

    public static class DailyTrajectoryPoint {
        private int day;
        private int projectedDemand;
        private int staticStock;
        private int staticLostSales;
        private int intelligentStock;
        private int intelligentOrders;
        private int intelligentLostSales;

        public DailyTrajectoryPoint() {}
        public DailyTrajectoryPoint(int day, int projectedDemand, int staticStock, int staticLostSales, int intelligentStock, int intelligentOrders, int intelligentLostSales) {
            this.day = day;
            this.projectedDemand = projectedDemand;
            this.staticStock = staticStock;
            this.staticLostSales = staticLostSales;
            this.intelligentStock = intelligentStock;
            this.intelligentOrders = intelligentOrders;
            this.intelligentLostSales = intelligentLostSales;
        }

        public int getDay() { return day; }
        public int getProjectedDemand() { return projectedDemand; }
        public int getStaticStock() { return staticStock; }
        public int getStaticLostSales() { return staticLostSales; }
        public int getIntelligentStock() { return intelligentStock; }
        public int getIntelligentOrders() { return intelligentOrders; }
        public int getIntelligentLostSales() { return intelligentLostSales; }
    }

    public SimulationResult() {}

    public int getProductId() { return productId; }
    public void setProductId(int productId) { this.productId = productId; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public double getDemandMultiplier() { return demandMultiplier; }
    public void setDemandMultiplier(double demandMultiplier) { this.demandMultiplier = demandMultiplier; }

    public int getLeadTimeDelayDays() { return leadTimeDelayDays; }
    public void setLeadTimeDelayDays(int leadTimeDelayDays) { this.leadTimeDelayDays = leadTimeDelayDays; }

    public int getDurationDays() { return durationDays; }
    public void setDurationDays(int durationDays) { this.durationDays = durationDays; }

    public int getStaticStockoutDays() { return staticStockoutDays; }
    public void setStaticStockoutDays(int staticStockoutDays) { this.staticStockoutDays = staticStockoutDays; }

    public int getStaticLostSalesUnits() { return staticLostSalesUnits; }
    public void setStaticLostSalesUnits(int staticLostSalesUnits) { this.staticLostSalesUnits = staticLostSalesUnits; }

    public double getStaticLostRevenue() { return staticLostRevenue; }
    public void setStaticLostRevenue(double staticLostRevenue) { this.staticLostRevenue = staticLostRevenue; }

    public int getStaticEndingStock() { return staticEndingStock; }
    public void setStaticEndingStock(int staticEndingStock) { this.staticEndingStock = staticEndingStock; }

    public double getStaticFillRate() { return staticFillRate; }
    public void setStaticFillRate(double staticFillRate) { this.staticFillRate = staticFillRate; }

    public int getIntelligentStockoutDays() { return intelligentStockoutDays; }
    public void setIntelligentStockoutDays(int intelligentStockoutDays) { this.intelligentStockoutDays = intelligentStockoutDays; }

    public int getIntelligentLostSalesUnits() { return intelligentLostSalesUnits; }
    public void setIntelligentLostSalesUnits(int intelligentLostSalesUnits) { this.intelligentLostSalesUnits = intelligentLostSalesUnits; }

    public double getIntelligentLostRevenue() { return intelligentLostRevenue; }
    public void setIntelligentLostRevenue(double intelligentLostRevenue) { this.intelligentLostRevenue = intelligentLostRevenue; }

    public int getIntelligentEndingStock() { return intelligentEndingStock; }
    public void setIntelligentEndingStock(int intelligentEndingStock) { this.intelligentEndingStock = intelligentEndingStock; }

    public double getIntelligentFillRate() { return intelligentFillRate; }
    public void setIntelligentFillRate(double intelligentFillRate) { this.intelligentFillRate = intelligentFillRate; }

    public List<DailyTrajectoryPoint> getTrajectory() { return trajectory; }
    public void setTrajectory(List<DailyTrajectoryPoint> trajectory) { this.trajectory = trajectory; }
    public void addPoint(DailyTrajectoryPoint p) { this.trajectory.add(p); }
}
