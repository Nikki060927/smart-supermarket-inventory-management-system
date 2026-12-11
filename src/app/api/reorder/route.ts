import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProductSalesTimeSeries } from "@/lib/engine/data";
import { calculateReorderRecommendation } from "@/lib/engine/reorderOptimization";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      where: { status: "ACTIVE" },
      include: { category: true, supplier: true },
      orderBy: { currentStock: "asc" },
    });

    const recommendations: any[] = [];

    for (const prod of products) {
      const metrics = await getProductSalesTimeSeries(prod.id, 45);
      if (!metrics) continue;

      const plan = await calculateReorderRecommendation(metrics);
      if (plan.recommendedQty > 0 || prod.currentStock <= prod.reorderLevel) {
        recommendations.push({
          ...plan,
          supplierName: prod.supplier?.name || "Direct Vendor",
          supplierPhone: prod.supplier?.phone || null,
        });
      }
    }

    // Sort by risk priority: HIGH_RISK first, then MODERATE_RISK, then SAFE
    const priorityMap: { [key: string]: number } = { HIGH_RISK: 1, MODERATE_RISK: 2, SAFE: 3 };
    recommendations.sort((a, b) => (priorityMap[a.riskLevel] || 3) - (priorityMap[b.riskLevel] || 3));

    return NextResponse.json({
      success: true,
      count: recommendations.length,
      recommendations,
    });
  } catch (error: any) {
    console.error("Reorder Recommendations GET error:", error);
    return NextResponse.json({ error: "Failed to compute reorder recommendations." }, { status: 500 });
  }
}

// POST: Approve / Convert Reorder Recommendation into a Stock Inward delivery or Purchase Record
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { productId, recommendedQty, supplierId, costPrice, userId, remarks } = body;

    if (!productId || !recommendedQty || recommendedQty <= 0) {
      return NextResponse.json({ error: "Valid product and quantity are required." }, { status: 400 });
    }

    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { supplier: true },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    // Convert directly into an inward restock transaction
    const newStock = product.currentStock + recommendedQty;
    const poRef = `PO-${Date.now().toString().slice(-6)}`;

    const result = await prisma.$transaction(async (tx) => {
      const updatedProduct = await tx.product.update({
        where: { id: productId },
        data: { currentStock: newStock },
      });

      const txn = await tx.inventoryTransaction.create({
        data: {
          productId,
          transactionType: "INWARD",
          quantity: recommendedQty,
          unitPrice: costPrice || product.costPrice,
          balanceStock: newStock,
          referenceNo: poRef,
          reason: "Approved Reorder Recommendation Inward Delivery",
          remarks: remarks || `Replenished via AI reorder recommendation (+${recommendedQty} units)`,
          userId: userId || null,
        },
      });

      // Update recommendation status in DB
      await tx.reorderRecommendation.updateMany({
        where: { productId, status: "PENDING" },
        data: { status: "ORDERED" },
      });

      await tx.auditLog.create({
        data: {
          userId: userId || null,
          action: "REORDER_APPROVED",
          entity: "STOCK",
          entityId: txn.id,
          details: `Approved intelligent replenishment recommendation for '${product.name}' (SKU: ${product.sku}). Added ${recommendedQty} units. New Stock: ${newStock}. Ref: ${poRef}`,
        },
      });

      return { updatedProduct, txn };
    });

    return NextResponse.json({
      success: true,
      message: `Successfully executed reorder of ${recommendedQty} units for '${product.name}'. New Stock: ${newStock}`,
      result,
    });
  } catch (error: any) {
    console.error("Reorder POST error:", error);
    return NextResponse.json({ error: error.message || "Failed to process reorder approval." }, { status: 500 });
  }
}
