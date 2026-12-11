import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      productId,
      quantity,
      purchasePrice,
      supplierId,
      referenceNo,
      remarks,
      userId,
      date,
    } = body;

    if (!productId) {
      return NextResponse.json({ error: "Product is required." }, { status: 400 });
    }

    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      return NextResponse.json({ error: "Quantity must be a positive integer greater than 0." }, { status: 400 });
    }

    const price = parseFloat(purchasePrice) || 0;
    if (price < 0) {
      return NextResponse.json({ error: "Purchase price cannot be negative." }, { status: 400 });
    }

    // Atomic transaction
    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new Error("Product not found.");
      }

      const newStock = product.currentStock + qty;

      // Update product current stock and optional costPrice
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: {
          currentStock: newStock,
          costPrice: price > 0 ? price : product.costPrice,
          supplierId: supplierId || product.supplierId,
        },
      });

      // Record immutable inventory ledger transaction
      const txn = await tx.inventoryTransaction.create({
        data: {
          productId,
          transactionType: "INWARD",
          quantity: qty,
          unitPrice: price > 0 ? price : product.costPrice,
          balanceStock: newStock,
          referenceNo: referenceNo?.trim() || `INW-${Date.now().toString().slice(-6)}`,
          reason: "Supplier Delivery / Restock Inward",
          remarks: remarks?.trim() || null,
          userId: userId || null,
          createdAt: date ? new Date(date) : new Date(),
        },
      });

      // Log system audit
      await tx.auditLog.create({
        data: {
          userId: userId || null,
          action: "INWARD",
          entity: "STOCK",
          entityId: txn.id,
          details: `Received inward restock of +${qty} units for '${product.name}' (SKU: ${product.sku}). Balance: ${newStock} units. Ref: ${txn.referenceNo}`,
        },
      });

      return { product: updatedProduct, transaction: txn };
    });

    return NextResponse.json({
      success: true,
      message: `Successfully received inward shipment of ${qty} units.`,
      result,
    });
  } catch (error: any) {
    console.error("Stock Inward error:", error);
    return NextResponse.json({ error: error.message || "Failed to process stock inward." }, { status: 500 });
  }
}
