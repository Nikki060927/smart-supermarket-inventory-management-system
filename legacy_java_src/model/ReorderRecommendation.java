package model;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * ReorderRecommendation - Intelligent replenishment advice with XAI causal breakdown.
 */
public class ReorderRecommendation {
    private int productId;
    private String productName;
    private String sku;
    private String categoryName;
    private int supplierId;
    private String supplierName;
    private int currentStock;
    private int reorderPoint;
    private int leadTimeDays;
    private double unitPrice;

    private int recommendedQuantity;
    private double estimatedCost;
    private String urgencyLevel; // CRITICAL, HIGH, MODERATE, LOW
    private String reason;
    private List<CausalFactor> causalFactors = new ArrayList<>();

    public static class CausalFactor {
        private String factor;
        private String detail;

        public CausalFactor() {}
        public CausalFactor(String factor, String detail) {
            this.factor = factor;
            this.detail = detail;
        }

        public String getFactor() { return factor; }
        public void setFactor(String factor) { this.factor = factor; }
        public String getDetail() { return detail; }
        public void setDetail(String detail) { this.detail = detail; }
    }

    public ReorderRecommendation() {}

    public int getProductId() { return productId; }
    public void setProductId(int productId) { this.productId = productId; }

    public String getProductName() { return productName; }
    public void setProductName(String productName) { this.productName = productName; }

    public String getSku() { return sku; }
    public void setSku(String sku) { this.sku = sku; }

    public String getCategoryName() { return categoryName; }
    public void setCategoryName(String categoryName) { this.categoryName = categoryName; }

    public int getSupplierId() { return supplierId; }
    public void setSupplierId(int supplierId) { this.supplierId = supplierId; }

    public String getSupplierName() { return supplierName; }
    public void setSupplierName(String supplierName) { this.supplierName = supplierName; }

    public int getCurrentStock() { return currentStock; }
    public void setCurrentStock(int currentStock) { this.currentStock = currentStock; }

    public int getReorderPoint() { return reorderPoint; }
    public void setReorderPoint(int reorderPoint) { this.reorderPoint = reorderPoint; }

    public int getLeadTimeDays() { return leadTimeDays; }
    public void setLeadTimeDays(int leadTimeDays) { this.leadTimeDays = leadTimeDays; }

    public double getUnitPrice() { return unitPrice; }
    public void setUnitPrice(double unitPrice) { this.unitPrice = unitPrice; }

    public int getRecommendedQuantity() { return recommendedQuantity; }
    public void setRecommendedQuantity(int recommendedQuantity) { this.recommendedQuantity = recommendedQuantity; }

    public double getEstimatedCost() { return estimatedCost; }
    public void setEstimatedCost(double estimatedCost) { this.estimatedCost = estimatedCost; }

    public String getUrgencyLevel() { return urgencyLevel; }
    public void setUrgencyLevel(String urgencyLevel) { this.urgencyLevel = urgencyLevel; }

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }

    public List<CausalFactor> getCausalFactors() { return causalFactors; }
    public void setCausalFactors(List<CausalFactor> causalFactors) { this.causalFactors = causalFactors; }

    public void addFactor(String factor, String detail) {
        this.causalFactors.add(new CausalFactor(factor, detail));
    }
}
