import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, quantity, reason, remarks, userId, date } = body;

    if (!productId) {
      return NextResponse.json({ error: "Product is required." }, { status: 400 });
    }

    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      return NextResponse.json({ error: "Quantity must be a positive integer greater than 0." }, { status: 400 });
    }

    if (!reason || !reason.trim()) {
      return NextResponse.json({ error: "Reason for outward dispatch is required." }, { status: 400 });
    }

    // Atomic Transaction: strictly checks stock and rejects negative stock!
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new Error("Product not found.");
      }

      if (product.currentStock < qty) {
        throw new Error(
          `Insufficient stock! Requested outward quantity (${qty}) exceeds available stock (${product.currentStock}). Negative stock is strictly prohibited.`
        );
      }

      const newStock = product.currentStock - qty;

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { currentStock: newStock },
      });

      const txn = await tx.inventoryTransaction.create({
        data: {
          productId,
          transactionType: "OUTWARD",
          quantity: -qty,
          unitPrice: product.costPrice,
          balanceStock: newStock,
          referenceNo: `OUT-${Date.now().toString().slice(-6)}`,
          reason: reason.trim(),
          remarks: remarks?.trim() || null,
          userId: userId || null,
          createdAt: date ? new Date(date) : new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          userId: userId || null,
          action: "OUTWARD",
          entity: "STOCK",
          entityId: txn.id,
          details: `Dispatched outward ${qty} units for '${product.name}' (SKU: ${product.sku}). Reason: ${reason}. Remaining Balance: ${newStock} units.`,
        },
      });

      return { product: updatedProduct, transaction: txn };
    });

    return NextResponse.json({
      success: true,
      message: `Successfully dispatched outward ${qty} units. Remaining stock: ${result.product.currentStock}`,
      result,
    });
  } catch (error: any) {
    console.error("Stock Outward error:", error);
    return NextResponse.json({ error: error.message || "Failed to process stock outward." }, { status: 400 });
  }
}
