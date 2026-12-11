import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      include: {
        products: {
          where: { status: "ACTIVE" },
          select: {
            id: true,
            sku: true,
            name: true,
            brand: true,
            sellingPrice: true,
            costPrice: true,
            currentStock: true,
            reorderLevel: true,
            shelfLocation: true,
            status: true,
          },
          orderBy: { name: "asc" },
        },
      },
      orderBy: { name: "asc" },
    });

    const categoriesWithStats = categories.map((c) => {
      const productCount = c.products.length;
      const totalUnits = c.products.reduce((acc, p) => acc + p.currentStock, 0);
      const totalValuation = c.products.reduce((acc, p) => acc + p.currentStock * p.costPrice, 0);

      return {
        id: c.id,
        name: c.name,
        code: c.code,
        description: c.description,
        productCount,
        totalUnits,
        totalValuation: Math.round(totalValuation * 100) / 100,
        products: c.products,
        createdAt: c.createdAt,
      };
    });

    return NextResponse.json({ success: true, categories: categoriesWithStats });
  } catch (error: any) {
    console.error("Categories GET error:", error);
    return NextResponse.json({ error: "Failed to fetch categories." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, code, description, userId } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Category Name is required." }, { status: 400 });
    }
    if (!code || !code.trim()) {
      return NextResponse.json({ error: "Category Code is required." }, { status: 400 });
    }

    const cleanCode = code.trim().toUpperCase();

    const existing = await prisma.category.findFirst({
      where: {
        OR: [{ name: name.trim() }, { code: cleanCode }],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A category with this name or code already exists." },
        { status: 409 }
      );
    }

    const created = await prisma.category.create({
      data: {
        name: name.trim(),
        code: cleanCode,
        description: description?.trim() || null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action: "CREATE",
        entity: "CATEGORY",
        entityId: created.id,
        details: `Created category '${created.name}' (${created.code}).`,
      },
    });

    return NextResponse.json({ success: true, category: created, message: "Category created successfully." });
  } catch (error: any) {
    console.error("Categories POST error:", error);
    return NextResponse.json({ error: error.message || "Failed to create category." }, { status: 500 });
  }
}
