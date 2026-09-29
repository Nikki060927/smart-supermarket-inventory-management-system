import model.Product;
import model.Sale;
import model.StockTransaction;
import service.ProductService;
import service.SaleService;
import service.StockService;

import java.util.ArrayList;
import java.util.List;

/**
 * TestBatchSalesModule
 * Verifies multi-item billing, cart atomicity, and receipt generation.
 */
public class TestBatchSalesModule {

    public static void main(String[] args) {
        System.out.println("==================================================");
        System.out.println("TESTING MULTI-ITEM BILLING & BATCH CHECKOUT");
        System.out.println("==================================================");

        ProductService productService = new ProductService();
        SaleService saleService = new SaleService();
        StockService stockService = new StockService();

        try {
            List<Product> products = productService.getAllProducts(null, null, null);
            if (products.size() < 2) {
                System.out.println("Need at least 2 products for batch sale test.");
                return;
            }

            Product p1 = products.get(0);
            Product p2 = products.get(1);

            int p1StockBefore = p1.getQuantity();
            int p2StockBefore = p2.getQuantity();

            System.out.println("[1/3] Testing Valid Multi-Item Bill Checkout...");
            List<SaleService.SaleItem> items = new ArrayList<>();
            items.add(new SaleService.SaleItem(p1.getProductId(), 1));
            items.add(new SaleService.SaleItem(p2.getProductId(), 2));

            SaleService.BatchSaleResult result = saleService.recordBatchSale(items, "Priya Sharma", "UPI / QR Code");

            assert result.getBillNumber() != null && result.getBillNumber().startsWith("INV-") : "Bill number should start with INV-";
            assert result.getSales().size() == 2 : "Should have recorded 2 sales";
            assert result.getTotalItems() == 3 : "Total items units should be 3";

            Product p1After = productService.getProductById(p1.getProductId());
            Product p2After = productService.getProductById(p2.getProductId());

            assert p1After.getQuantity() == p1StockBefore - 1 : "Product 1 stock should decrement by 1";
            assert p2After.getQuantity() == p2StockBefore - 2 : "Product 2 stock should decrement by 2";

            System.out.println("   -> PASSED! Generated Bill: " + result.getBillNumber() + " | Grand Total: ₹" + result.getTotalAmount());
            System.out.println("   -> Item 1: " + p1.getProductName() + " (Qty: 1) | Item 2: " + p2.getProductName() + " (Qty: 2)");

            System.out.println("[2/3] Testing Atomicity & Rollback on Overselling...");
            List<SaleService.SaleItem> invalidItems = new ArrayList<>();
            invalidItems.add(new SaleService.SaleItem(p1.getProductId(), 1));
            invalidItems.add(new SaleService.SaleItem(p2.getProductId(), 999999)); // Impossible quantity

            boolean rejected = false;
            try {
                saleService.recordBatchSale(invalidItems, "Test Oversell", "Cash");
            } catch (IllegalArgumentException e) {
                rejected = true;
                System.out.println("   -> PASSED! Properly rejected with error: " + e.getMessage());
            }
            assert rejected : "Sale exceeding stock must throw IllegalArgumentException";

            // Verify stock was NOT deducted for p1 despite being first item in batch
            Product p1RollbackCheck = productService.getProductById(p1.getProductId());
            assert p1RollbackCheck.getQuantity() == p1After.getQuantity() : "Stock must remain unchanged after transaction rollback";
            System.out.println("   -> PASSED! Verified zero stock deduction after rollback.");

            System.out.println("[3/3] Testing Empty Bill Rejection...");
            boolean emptyRejected = false;
            try {
                saleService.recordBatchSale(new ArrayList<>(), "Nobody", "Cash");
            } catch (IllegalArgumentException e) {
                emptyRejected = true;
                System.out.println("   -> PASSED! Rejected empty cart: " + e.getMessage());
            }
            assert emptyRejected : "Empty bill must be rejected";

            System.out.println("==================================================");
            System.out.println("MULTI-ITEM BILLING MODULE VERIFICATION COMPLETE");
            System.out.println("==================================================");

        } catch (Exception e) {
            System.err.println("Batch Sales test failed: " + e.getMessage());
            e.printStackTrace();
        }
    }
}
