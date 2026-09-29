package service;

import dao.ProductDAO;
import dao.SaleDAO;
import dao.StockTransactionDAO;
import model.Product;
import model.Sale;
import model.StockTransaction;
import util.DBConnection;
import util.ValidationUtil;

import java.sql.Connection;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * SaleService - Business logic for Point of Sale (POS) Transactions
 * Coordinates atomic stock deduction, sales recording, and outward audit logging.
 */
public class SaleService {

    private final ProductDAO productDAO;
    private final SaleDAO saleDAO;
    private final StockTransactionDAO stockTransactionDAO;

    public SaleService() {
        this.productDAO = new ProductDAO();
        this.saleDAO = new SaleDAO();
        this.stockTransactionDAO = new StockTransactionDAO();
    }

    public SaleService(ProductDAO productDAO, SaleDAO saleDAO, StockTransactionDAO stockTransactionDAO) {
        this.productDAO = productDAO;
        this.saleDAO = saleDAO;
        this.stockTransactionDAO = stockTransactionDAO;
    }

    /**
     * Executes a Point of Sale transaction atomically:
     * 1. Validates available stock.
     * 2. Deducts product stock.
     * 3. Inserts a sale record.
     * 4. Creates an OUTWARD stock transaction log.
     */
    public Sale recordSale(int productId, int quantitySold) throws SQLException {
        ValidationUtil.requirePositive(quantitySold, "Quantity Sold");

        Connection conn = null;
        try {
            conn = DBConnection.getConnection();
            conn.setAutoCommit(false); // Begin ACID transaction

            Product product = productDAO.getById(productId);
            if (product == null) {
                throw new IllegalArgumentException("Product not found with ID: " + productId);
            }

            int availableStock = product.getQuantity();

            // Edge Case 10: Sale Greater Than Available Stock
            if (quantitySold > availableStock) {
                throw new IllegalArgumentException("Insufficient stock for sale. Available: " + availableStock + 
                        ", Requested: " + quantitySold);
            }

            double unitPrice = product.getUnitPrice();
            double totalAmount = Math.round(quantitySold * unitPrice * 100.0) / 100.0;
            int newStock = availableStock - quantitySold;

            // 1. Deduct product stock
            productDAO.updateQuantity(conn, productId, newStock);

            // 2. Insert into sales table
            Sale sale = new Sale(productId, quantitySold, unitPrice, totalAmount);
            int saleId = saleDAO.insert(conn, sale);
            sale.setSaleId(saleId);
            sale.setProductName(product.getProductName());

            // 3. Create OUTWARD stock transaction
            String remarks = "POS Sale - Receipt #" + saleId;
            StockTransaction tx = new StockTransaction(productId, "OUTWARD", quantitySold, availableStock, newStock, remarks);
            stockTransactionDAO.insert(conn, tx);

            // Commit all changes atomically
            conn.commit();

            return sale;
        } catch (Exception e) {
            DBConnection.rollback(conn);
            throw e;
        } finally {
            DBConnection.close(conn);
        }
    }

    /**
     * Retrieves all sales history.
     */
    public List<Sale> getAllSales() throws SQLException {
        return saleDAO.getAll();
    }

    /**
     * Retrieves sales history for a specific product.
     */
    public List<Sale> getSalesByProduct(int productId) throws SQLException {
        return saleDAO.getByProductId(productId);
    }

    // -------------------------------------------------------------
    // MULTIPLE ITEM BILLING SUPPORT
    // -------------------------------------------------------------
    public static class SaleItem {
        private int productId;
        private int quantitySold;

        public SaleItem() {}
        public SaleItem(int productId, int quantitySold) {
            this.productId = productId;
            this.quantitySold = quantitySold;
        }

        public int getProductId() { return productId; }
        public void setProductId(int productId) { this.productId = productId; }
        public int getQuantitySold() { return quantitySold; }
        public void setQuantitySold(int quantitySold) { this.quantitySold = quantitySold; }
    }

    public static class BatchSaleResult {
        private String billNumber;
        private List<Sale> sales;
        private double totalAmount;
        private int totalItems;
        private String saleDate;
        private String customerName;
        private String paymentMode;

        public String getBillNumber() { return billNumber; }
        public void setBillNumber(String billNumber) { this.billNumber = billNumber; }
        public List<Sale> getSales() { return sales; }
        public void setSales(List<Sale> sales) { this.sales = sales; }
        public double getTotalAmount() { return totalAmount; }
        public void setTotalAmount(double totalAmount) { this.totalAmount = totalAmount; }
        public int getTotalItems() { return totalItems; }
        public void setTotalItems(int totalItems) { this.totalItems = totalItems; }
        public String getSaleDate() { return saleDate; }
        public void setSaleDate(String saleDate) { this.saleDate = saleDate; }
        public String getCustomerName() { return customerName; }
        public void setCustomerName(String customerName) { this.customerName = customerName; }
        public String getPaymentMode() { return paymentMode; }
        public void setPaymentMode(String paymentMode) { this.paymentMode = paymentMode; }
    }

    /**
     * Executes a Multiple Item Point of Sale (POS) Transaction atomically:
     * 1. Validates quantities and available stock for all items upfront.
     * 2. Deducts product inventory for each item.
     * 3. Inserts individual sales records linked to the bill.
     * 4. Logs OUTWARD stock transactions for audit.
     * 5. Commits the entire bill in a single ACID transaction.
     */
    public BatchSaleResult recordBatchSale(List<SaleItem> items, String customerName, String paymentMode) throws SQLException {
        if (items == null || items.isEmpty()) {
            throw new IllegalArgumentException("Bill must contain at least one item.");
        }

        Connection conn = null;
        try {
            conn = DBConnection.getConnection();
            conn.setAutoCommit(false); // Begin atomic transaction

            // Aggregate quantities by productId in case the same item appears multiple times
            java.util.Map<Integer, Integer> totalRequested = new java.util.HashMap<>();
            for (SaleItem item : items) {
                ValidationUtil.requirePositive(item.getQuantitySold(), "Quantity Sold");
                totalRequested.put(item.getProductId(),
                        totalRequested.getOrDefault(item.getProductId(), 0) + item.getQuantitySold());
            }

            // Phase 1: Validate all items exist and have sufficient stock
            java.util.Map<Integer, Product> productMap = new java.util.HashMap<>();
            for (java.util.Map.Entry<Integer, Integer> entry : totalRequested.entrySet()) {
                int pId = entry.getKey();
                int reqQty = entry.getValue();
                Product p = productDAO.getById(pId);
                if (p == null) {
                    throw new IllegalArgumentException("Product not found with ID: " + pId);
                }
                if (reqQty > p.getQuantity()) {
                    throw new IllegalArgumentException("Insufficient stock for '" + p.getProductName() + 
                            "'. Available: " + p.getQuantity() + ", Requested: " + reqQty);
                }
                productMap.put(pId, p);
            }

            // Generate unique bill reference number
            String billNumber = "INV-" + (System.currentTimeMillis() % 1000000);
            List<Sale> completedSales = new ArrayList<>();
            double grandTotal = 0.0;
            int totalUnits = 0;
            String now = new java.text.SimpleDateFormat("yyyy-MM-dd HH:mm:ss").format(new java.util.Date());

            // Phase 2: Deduct stock, insert sales, and log outward audit transactions
            for (SaleItem item : items) {
                Product p = productMap.get(item.getProductId());
                int qty = item.getQuantitySold();
                int currentStock = p.getQuantity();
                int newStock = currentStock - qty;
                p.setQuantity(newStock); // Update in-memory copy

                // 1. Deduct stock in DB
                productDAO.updateQuantity(conn, p.getProductId(), newStock);

                // 2. Insert into sales table
                double unitPrice = p.getUnitPrice();
                double lineTotal = Math.round(qty * unitPrice * 100.0) / 100.0;
                Sale sale = new Sale(p.getProductId(), qty, unitPrice, lineTotal);
                sale.setSaleDate(now);
                int saleId = saleDAO.insert(conn, sale);
                sale.setSaleId(saleId);
                sale.setProductName(p.getProductName());
                completedSales.add(sale);

                grandTotal += lineTotal;
                totalUnits += qty;

                // 3. Create OUTWARD stock transaction
                String remarks = "POS Bill #" + billNumber + " - Receipt #" + saleId;
                if (customerName != null && !customerName.trim().isEmpty()) {
                    remarks += " (Cust: " + customerName.trim() + ")";
                }
                StockTransaction tx = new StockTransaction(p.getProductId(), "OUTWARD", qty, currentStock, newStock, remarks);
                stockTransactionDAO.insert(conn, tx);
            }

            grandTotal = Math.round(grandTotal * 100.0) / 100.0;

            // Commit atomic transaction
            conn.commit();

            BatchSaleResult result = new BatchSaleResult();
            result.setBillNumber(billNumber);
            result.setSales(completedSales);
            result.setTotalAmount(grandTotal);
            result.setTotalItems(totalUnits);
            result.setSaleDate(now);
            result.setCustomerName((customerName != null && !customerName.trim().isEmpty()) ? customerName.trim() : "Walk-in Customer");
            result.setPaymentMode((paymentMode != null && !paymentMode.trim().isEmpty()) ? paymentMode.trim() : "Cash");

            return result;
        } catch (Exception e) {
            DBConnection.rollback(conn);
            throw e;
        } finally {
            DBConnection.close(conn);
        }
    }
}
