import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const categoryId = searchParams.get("categoryId") || "";
    const status = searchParams.get("status") || "";
    const stockStatus = searchParams.get("stockStatus") || "";

    const where: any = {};

    if (search.trim()) {
      where.OR = [
        { name: { contains: search.trim() } },
        { sku: { contains: search.trim() } },
        { brand: { contains: search.trim() } },
        { shelfLocation: { contains: search.trim() } },
      ];
    }

    if (categoryId && categoryId !== "ALL") {
      where.categoryId = categoryId;
    }

    if (status && status !== "ALL") {
      where.status = status;
    }

    if (stockStatus === "OUT_OF_STOCK") {
      where.currentStock = { lte: 0 };
    } else if (stockStatus === "IN_STOCK") {
      where.currentStock = { gt: 0 };
    }

    const products = await prisma.product.findMany({
      where,
      include: {
        category: true,
        supplier: true,
      },
      orderBy: { name: "asc" },
    });

    // Client/filter post-processing for LOW_STOCK vs reorderLevel
    let filtered = products;
    if (stockStatus === "LOW_STOCK") {
      filtered = products.filter((p) => p.currentStock > 0 && p.currentStock <= p.reorderLevel);
    }

    return NextResponse.json({ success: true, count: filtered.length, products: filtered });
  } catch (error: any) {
    console.error("Products GET error:", error);
    return NextResponse.json({ error: "Failed to fetch products." }, { status: 500 });
  }
}

export async function POST(request: Request) {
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
      currentStock,
      minStock,
      maxStock,
      reorderLevel,
      leadTimeDays,
      shelfLocation,
      expiryDate,
      status,
      userId,
    } = body;

    // 1. Strict Field Validations
    if (!sku || !sku.trim()) {
      return NextResponse.json({ error: "Product SKU is required." }, { status: 400 });
    }
    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Product Name is required." }, { status: 400 });
    }
    if (!categoryId) {
      return NextResponse.json({ error: "Category is required." }, { status: 400 });
    }

    const cleanSku = sku.trim().toUpperCase();

    // 2. Duplicate SKU Prevention
    const existingSku = await prisma.product.findUnique({
      where: { sku: cleanSku },
    });
    if (existingSku) {
      return NextResponse.json(
        { error: `SKU '${cleanSku}' already exists in inventory (Product: ${existingSku.name}). Please use a unique SKU.` },
        { status: 409 }
      );
    }

    // 3. Price & Stock Validations
    const numCost = parseFloat(costPrice) || 0;
    const numSell = parseFloat(sellingPrice) || 0;
    const numStock = parseInt(currentStock) || 0;
    const numMin = parseInt(minStock) || 5;
    const numMax = parseInt(maxStock) || 100;
    const numReorder = parseInt(reorderLevel) || 15;
    const numLead = parseInt(leadTimeDays) || 3;

    if (numCost < 0 || numSell < 0) {
      return NextResponse.json({ error: "Prices cannot be negative." }, { status: 400 });
    }
    if (numStock < 0) {
      return NextResponse.json({ error: "Stock quantity cannot be negative." }, { status: 400 });
    }
    if (numMin < 0 || numMax <= 0 || numMin > numMax) {
      return NextResponse.json({ error: "Invalid minimum or maximum stock limits." }, { status: 400 });
    }

    // 4. Atomic Transaction: Create Product & Initial Audit Log
    const result = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          sku: cleanSku,
          name: name.trim(),
          categoryId,
          supplierId: supplierId || null,
          brand: brand?.trim() || null,
          description: description?.trim() || null,
          costPrice: numCost,
          sellingPrice: numSell,
          currentStock: numStock,
          minStock: numMin,
          maxStock: numMax,
          reorderLevel: numReorder,
          leadTimeDays: numLead,
          shelfLocation: shelfLocation?.trim() || null,
          expiryDate: expiryDate ? new Date(expiryDate) : null,
          status: status || "ACTIVE",
        },
        include: {
          category: true,
          supplier: true,
        },
      });

      // Record initial inventory transaction if starting stock > 0
      if (numStock > 0) {
        await tx.inventoryTransaction.create({
          data: {
            productId: created.id,
            transactionType: "INWARD",
            quantity: numStock,
            unitPrice: numCost,
            balanceStock: numStock,
            referenceNo: "INITIAL-STOCK",
            reason: "Initial Inventory Setup",
            userId: userId || null,
          },
        });
      }

      // Record Audit Log
      await tx.auditLog.create({
        data: {
          userId: userId || null,
          action: "CREATE",
          entity: "PRODUCT",
          entityId: created.id,
          details: `Created product '${created.name}' (SKU: ${cleanSku}) with initial stock of ${numStock} units.`,
        },
      });

      return created;
    });

    return NextResponse.json({
      success: true,
      message: `Product '${result.name}' successfully created.`,
      product: result,
    });
  } catch (error: any) {
    console.error("Products POST error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create product." },
      { status: 500 }
    );
  }
}
