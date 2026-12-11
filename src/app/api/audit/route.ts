import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action") || "";
    const entity = searchParams.get("entity") || "";
    const limit = parseInt(searchParams.get("limit") || "100");

    const where: any = {};
    if (action && action !== "ALL") where.action = action;
    if (entity && entity !== "ALL") where.entity = entity;

    const logs = await prisma.auditLog.findMany({
      where,
      include: {
        user: { select: { fullName: true, username: true, role: true } },
      },
      orderBy: { createdAt: "desc" },
      take: Math.min(200, limit),
    });

    return NextResponse.json({ success: true, count: logs.length, logs });
  } catch (error: any) {
    console.error("Audit Logs GET error:", error);
    return NextResponse.json({ error: "Failed to fetch audit logs." }, { status: 500 });
  }
}
