package model;

import java.util.ArrayList;
import java.util.List;

/**
 * EvaluationMetrics - Demand forecast accuracy metrics comparing actual realized sales vs predictions.
 * Computes MAE, RMSE, WMAPE, and model accuracy gains.
 */
public class EvaluationMetrics {
    private double overallMae;
    private double overallRmse;
    private double overallWmape;
    private int sampleCount;
    private double errorReductionPercent; // Improvement over static benchmark

    private List<ProductMetric> productMetrics = new ArrayList<>();

    public static class ProductMetric {
        private int productId;
        private String productName;
        private String sku;
        private double actualSales;
        private double baselineForecast;
        private double eventAwareForecast;
        private double mae;
        private double rmse;
        private double wmape;

        public ProductMetric() {}
        public ProductMetric(int productId, String productName, String sku, double actualSales, double baselineForecast, double eventAwareForecast, double mae, double rmse, double wmape) {
            this.productId = productId;
            this.productName = productName;
            this.sku = sku;
            this.actualSales = actualSales;
            this.baselineForecast = baselineForecast;
            this.eventAwareForecast = eventAwareForecast;
            this.mae = mae;
            this.rmse = rmse;
            this.wmape = wmape;
        }

        public int getProductId() { return productId; }
        public String getProductName() { return productName; }
        public String getSku() { return sku; }
        public double getActualSales() { return actualSales; }
        public double getBaselineForecast() { return baselineForecast; }
        public double getEventAwareForecast() { return eventAwareForecast; }
        public double getMae() { return mae; }
        public double getRmse() { return rmse; }
        public double getWmape() { return wmape; }
    }

    public EvaluationMetrics() {}

    public double getOverallMae() { return overallMae; }
    public void setOverallMae(double overallMae) { this.overallMae = overallMae; }

    public double getOverallRmse() { return overallRmse; }
    public void setOverallRmse(double overallRmse) { this.overallRmse = overallRmse; }

    public double getOverallWmape() { return overallWmape; }
    public void setOverallWmape(double overallWmape) { this.overallWmape = overallWmape; }

    public int getSampleCount() { return sampleCount; }
    public void setSampleCount(int sampleCount) { this.sampleCount = sampleCount; }

    public double getErrorReductionPercent() { return errorReductionPercent; }
    public void setErrorReductionPercent(double errorReductionPercent) { this.errorReductionPercent = errorReductionPercent; }

    public List<ProductMetric> getProductMetrics() { return productMetrics; }
    public void setProductMetrics(List<ProductMetric> productMetrics) { this.productMetrics = productMetrics; }
    public void addProductMetric(ProductMetric pm) { this.productMetrics.add(pm); }
}
