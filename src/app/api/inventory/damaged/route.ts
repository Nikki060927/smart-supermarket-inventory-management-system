import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const damagedRecords = await prisma.damagedStock.findMany({
      include: {
        product: {
          include: { category: true },
        },
      },
      orderBy: { reportedDate: "desc" },
    });

    return NextResponse.json({ success: true, records: damagedRecords });
  } catch (error: any) {
    console.error("Damaged Stock GET error:", error);
    return NextResponse.json({ error: "Failed to fetch damaged stock records." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, quantity, damageReason, remarks, reportedBy, userId, date } = body;

    if (!productId) {
      return NextResponse.json({ error: "Product is required." }, { status: 400 });
    }

    const qty = parseInt(quantity);
    if (isNaN(qty) || qty <= 0) {
      return NextResponse.json({ error: "Damaged quantity must be greater than 0." }, { status: 400 });
    }

    if (!damageReason || !damageReason.trim()) {
      return NextResponse.json({ error: "Damage reason is mandatory." }, { status: 400 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUnique({
        where: { id: productId },
      });

      if (!product) {
        throw new Error("Product not found.");
      }

      if (product.currentStock < qty) {
        throw new Error(
          `Cannot write off ${qty} units as damaged. Available stock is only ${product.currentStock}. Negative stock is prohibited.`
        );
      }

      const newStock = product.currentStock - qty;

      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { currentStock: newStock },
      });

      const dmgRecord = await tx.damagedStock.create({
        data: {
          productId,
          quantity: qty,
          damageReason: damageReason.trim(),
          remarks: remarks?.trim() || null,
          reportedBy: reportedBy?.trim() || "Staff Member",
          reportedDate: date ? new Date(date) : new Date(),
        },
      });

      const txn = await tx.inventoryTransaction.create({
        data: {
          productId,
          transactionType: "DAMAGE",
          quantity: -qty,
          unitPrice: product.costPrice,
          balanceStock: newStock,
          referenceNo: `DMG-${dmgRecord.id.slice(-6).toUpperCase()}`,
          reason: damageReason.trim(),
          remarks: remarks?.trim() || "Written off under store damage allowance",
          userId: userId || null,
          createdAt: date ? new Date(date) : new Date(),
        },
      });

      await tx.auditLog.create({
        data: {
          userId: userId || null,
          action: "DAMAGE",
          entity: "STOCK",
          entityId: dmgRecord.id,
          details: `Written off ${qty} damaged units for '${product.name}' (SKU: ${product.sku}). Reason: ${damageReason}. New Balance: ${newStock}`,
        },
      });

      return { product: updatedProduct, damagedRecord: dmgRecord, transaction: txn };
    });

    return NextResponse.json({
      success: true,
      message: `Recorded ${qty} damaged units. Product stock updated to ${result.product.currentStock}.`,
      result,
    });
  } catch (error: any) {
    console.error("Damaged Stock POST error:", error);
    return NextResponse.json({ error: error.message || "Failed to record damaged stock." }, { status: 400 });
  }
}
