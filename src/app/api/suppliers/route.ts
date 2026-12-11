import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const suppliers = await prisma.supplier.findMany({
      include: {
        products: {
          select: {
            id: true,
            name: true,
            sku: true,
            currentStock: true,
          },
        },
      },
      orderBy: { name: "asc" },
    });

    const suppliersWithCount = suppliers.map((s) => ({
      id: s.id,
      name: s.name,
      contactPerson: s.contactPerson,
      phone: s.phone,
      email: s.email,
      address: s.address,
      leadTimeDays: s.leadTimeDays,
      active: s.active,
      productCount: s.products.length,
      products: s.products,
      createdAt: s.createdAt,
    }));

    return NextResponse.json({ success: true, suppliers: suppliersWithCount });
  } catch (error: any) {
    console.error("Suppliers GET error:", error);
    return NextResponse.json({ error: "Failed to fetch suppliers." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, contactPerson, phone, email, address, leadTimeDays, userId } = body;

    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Supplier Name is required." }, { status: 400 });
    }

    const existing = await prisma.supplier.findUnique({
      where: { name: name.trim() },
    });

    if (existing) {
      return NextResponse.json(
        { error: "A supplier with this company name already exists." },
        { status: 409 }
      );
    }

    const lead = parseInt(leadTimeDays) || 3;
    if (lead <= 0) {
      return NextResponse.json({ error: "Lead time must be at least 1 day." }, { status: 400 });
    }

    const created = await prisma.supplier.create({
      data: {
        name: name.trim(),
        contactPerson: contactPerson?.trim() || null,
        phone: phone?.trim() || null,
        email: email?.trim() || null,
        address: address?.trim() || null,
        leadTimeDays: lead,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: userId || null,
        action: "CREATE",
        entity: "SUPPLIER",
        entityId: created.id,
        details: `Registered supplier '${created.name}' (Lead Time: ${created.leadTimeDays} days).`,
      },
    });

    return NextResponse.json({ success: true, supplier: created, message: "Supplier registered successfully." });
  } catch (error: any) {
    console.error("Suppliers POST error:", error);
    return NextResponse.json({ error: error.message || "Failed to register supplier." }, { status: 500 });
  }
}
