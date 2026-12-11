import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const product = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        category: true,
        supplier: true,
        inventoryTransactions: {
          take: 10,
          orderBy: { createdAt: "desc" },
          include: { user: true },
        },
        damagedStock: {
          take: 5,
          orderBy: { reportedDate: "desc" },
        },
      },
    });

    if (!product) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    return NextResponse.json({ success: true, product });
  } catch (error: any) {
    console.error("Product GET by ID error:", error);
    return NextResponse.json({ error: "Failed to fetch product details." }, { status: 500 });
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const {
      sku,
      name,
      categoryId,
      supplierId,
      brand,
      description,
      costPrice,
      sellingPrice,
      minStock,
      maxStock,
      reorderLevel,
      leadTimeDays,
      shelfLocation,
      expiryDate,
      status,
      userId,
    } = body;

    const existingProduct = await prisma.product.findUnique({
      where: { id: params.id },
    });
    if (!existingProduct) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    // Check SKU duplicate if SKU changed
    if (sku && sku.trim().toUpperCase() !== existingProduct.sku) {
      const cleanSku = sku.trim().toUpperCase();
      const duplicate = await prisma.product.findUnique({
        where: { sku: cleanSku },
      });
      if (duplicate && duplicate.id !== params.id) {
        return NextResponse.json(
          { error: `SKU '${cleanSku}' is already assigned to another product (${duplicate.name}).` },
          { status: 409 }
        );
      }
    }

    const numCost = parseFloat(costPrice) !== undefined ? parseFloat(costPrice) : existingProduct.costPrice;
    const numSell = parseFloat(sellingPrice) !== undefined ? parseFloat(sellingPrice) : existingProduct.sellingPrice;
    const numMin = parseInt(minStock) !== undefined ? parseInt(minStock) : existingProduct.minStock;
    const numMax = parseInt(maxStock) !== undefined ? parseInt(maxStock) : existingProduct.maxStock;
    const numReorder = parseInt(reorderLevel) !== undefined ? parseInt(reorderLevel) : existingProduct.reorderLevel;
    const numLead = parseInt(leadTimeDays) !== undefined ? parseInt(leadTimeDays) : existingProduct.leadTimeDays;

    if (numCost < 0 || numSell < 0) {
      return NextResponse.json({ error: "Prices cannot be negative." }, { status: 400 });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.update({
        where: { id: params.id },
        data: {
          sku: sku ? sku.trim().toUpperCase() : existingProduct.sku,
          name: name ? name.trim() : existingProduct.name,
          categoryId: categoryId || existingProduct.categoryId,
          supplierId: supplierId !== undefined ? supplierId : existingProduct.supplierId,
          brand: brand !== undefined ? brand : existingProduct.brand,
          description: description !== undefined ? description : existingProduct.description,
          costPrice: numCost,
          sellingPrice: numSell,
          minStock: numMin,
          maxStock: numMax,
          reorderLevel: numReorder,
          leadTimeDays: numLead,
          shelfLocation: shelfLocation !== undefined ? shelfLocation : existingProduct.shelfLocation,
          expiryDate:
            expiryDate !== undefined
              ? expiryDate
                ? new Date(expiryDate)
                : null
              : existingProduct.expiryDate,
          status: status || existingProduct.status,
        },
        include: {
          category: true,
          supplier: true,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: userId || null,
          action: "UPDATE",
          entity: "PRODUCT",
          entityId: prod.id,
          details: `Updated product properties for '${prod.name}' (SKU: ${prod.sku}).`,
        },
      });

      return prod;
    });

    return NextResponse.json({ success: true, product: updated, message: "Product updated successfully." });
  } catch (error: any) {
    console.error("Product PUT error:", error);
    return NextResponse.json({ error: error.message || "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const existing = await prisma.product.findUnique({
      where: { id: params.id },
    });
    if (!existing) {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }

    // Soft deactivate or delete
    const updated = await prisma.product.update({
      where: { id: params.id },
      data: { status: "INACTIVE" },
    });

    await prisma.auditLog.create({
      data: {
        action: "DEACTIVATE",
        entity: "PRODUCT",
        entityId: params.id,
        details: `Deactivated product '${existing.name}' (SKU: ${existing.sku}).`,
      },
    });

    return NextResponse.json({
      success: true,
      message: `Product '${existing.name}' deactivated successfully.`,
      product: updated,
    });
  } catch (error: any) {
    console.error("Product DELETE error:", error);
    return NextResponse.json({ error: "Failed to deactivate product." }, { status: 500 });
  }
}
