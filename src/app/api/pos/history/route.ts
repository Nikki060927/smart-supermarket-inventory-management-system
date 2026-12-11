import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const limit = parseInt(searchParams.get("limit") || "50");
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    const where: any = {};

    if (search.trim()) {
      where.OR = [
        { invoiceNo: { contains: search.trim() } },
        { customerName: { contains: search.trim() } },
        { customerPhone: { contains: search.trim() } },
      ];
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) where.createdAt.gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    const sales = await prisma.sale.findMany({
      where,
      include: {
        cashier: { select: { fullName: true, username: true } },
        items: {
          include: {
            product: { select: { name: true, sku: true, category: { select: { name: true } } } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: Math.min(100, limit),
    });

    return NextResponse.json({ success: true, count: sales.length, sales });
  } catch (error: any) {
    console.error("Sales History GET error:", error);
    return NextResponse.json({ error: "Failed to fetch sales history." }, { status: 500 });
  }
}
