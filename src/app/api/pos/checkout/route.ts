import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      items,
      subtotal,
      discount,
      tax,
      grandTotal,
      paymentMethod,
      customerName,
      customerPhone,
      cashierId,
    } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: "Cart is empty. Add at least one product." }, { status: 400 });
    }

    const cleanPaymentMethod = paymentMethod || "CASH";

    // ATOMIC TRANSACTION:
    // 1. Verify available stock for every line item
    // 2. Deduct product current stock
    // 3. Create Sale record
    // 4. Create SaleItem records
    // 5. Create InventoryTransaction OUTWARD (SALE) records
    // 6. Create AuditLog record
    const result = await prisma.$transaction(async (tx) => {
      // Step 1: Pre-fetch and validate all products
      const productIds = items.map((item: any) => item.productId);
      const dbProducts = await tx.product.findMany({
        where: { id: { in: productIds } },
      });

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));

      for (const item of items) {
        const prod = productMap.get(item.productId);
        if (!prod) {
          throw new Error(`Product ID '${item.productId}' not found in inventory catalog.`);
        }
        if (prod.status !== "ACTIVE") {
          throw new Error(`Product '${prod.name}' is inactive and cannot be sold.`);
        }
        if (prod.currentStock < item.quantity) {
          throw new Error(
            `Insufficient stock for '${prod.name}' (SKU: ${prod.sku}). Requested: ${item.quantity}, Available: ${prod.currentStock}.`
          );
        }
      }

      // Step 2: Generate Invoice Number (e.g. INV-202610-12345)
      const now = new Date();
      const yearMonth = `${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, "0")}`;
      const randomSeq = Math.floor(1000 + Math.random() * 9000);
      const invoiceNo = `INV-${yearMonth}-${randomSeq}`;

      // Step 3: Compute totals reliably
      const calculatedSubtotal = items.reduce(
        (sum: number, it: any) => sum + (parseFloat(it.unitPrice) || 0) * (parseInt(it.quantity) || 1),
        0
      );
      const finalSubtotal = parseFloat(subtotal) > 0 ? parseFloat(subtotal) : calculatedSubtotal;
      const finalDiscount = parseFloat(discount) || 0;
      const finalTax = parseFloat(tax) || 0;
      const finalGrandTotal =
        parseFloat(grandTotal) > 0
          ? parseFloat(grandTotal)
          : Math.max(0, Math.round((finalSubtotal - finalDiscount + finalTax) * 100) / 100);

      // Create Sale Record
      const sale = await tx.sale.create({
        data: {
          invoiceNo,
          subtotal: finalSubtotal,
          discount: finalDiscount,
          tax: finalTax,
          grandTotal: finalGrandTotal,
          paymentMethod: cleanPaymentMethod,
          customerName: customerName?.trim() || null,
          customerPhone: customerPhone?.trim() || null,
          cashierId: cashierId || null,
          items: {
            create: items.map((item: any) => {
              const prod = productMap.get(item.productId)!;
              return {
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                costPrice: prod.costPrice,
                subtotal: item.quantity * item.unitPrice,
              };
            }),
          },
        },
        include: {
          items: {
            include: {
              product: {
                include: { category: true },
              },
            },
          },
          cashier: true,
        },
      });

      // Step 4 & 5: Deduct Product Stock & Record Inventory Transactions
      for (const item of items) {
        const prod = productMap.get(item.productId)!;
        const newStock = prod.currentStock - item.quantity;

        await tx.product.update({
          where: { id: item.productId },
          data: { currentStock: newStock },
        });

        await tx.inventoryTransaction.create({
          data: {
            productId: item.productId,
            transactionType: "SALE",
            quantity: -item.quantity,
            unitPrice: item.unitPrice,
            balanceStock: newStock,
            referenceNo: invoiceNo,
            reason: "POS Customer Billing",
            userId: cashierId || null,
          },
        });
      }

      // Step 6: Create System Audit Log
      await tx.auditLog.create({
        data: {
          userId: cashierId || null,
          action: "POS_SALE",
          entity: "SALE",
          entityId: sale.id,
          details: `Completed POS billing invoice '${invoiceNo}' for amount ₹${sale.grandTotal} (${items.length} items, payment: ${cleanPaymentMethod}).`,
        },
      });

      return sale;
    });

    return NextResponse.json({
      success: true,
      message: `Sale successfully completed. Invoice: ${result.invoiceNo}`,
      sale: result,
    });
  } catch (error: any) {
    console.error("POS Checkout error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to complete POS transaction." },
      { status: 400 }
    );
  }
}
