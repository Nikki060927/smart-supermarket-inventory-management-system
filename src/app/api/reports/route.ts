import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "products"; // products, inventory, sales, low_stock, movements, damaged, forecast, reorder, audit
    const format = searchParams.get("format") || "json"; // json or csv

    let data: any[] = [];
    let filename = `report_${type}_${new Date().toISOString().split("T")[0]}`;

    switch (type) {
      case "products": {
        const list = await prisma.product.findMany({
          include: { category: true, supplier: true },
          orderBy: { name: "asc" },
        });
        data = list.map((p) => ({
          SKU: p.sku,
          Name: p.name,
          Category: p.category.name,
          Brand: p.brand || "",
          CostPrice: p.costPrice,
          SellingPrice: p.sellingPrice,
          CurrentStock: p.currentStock,
          MinStock: p.minStock,
          MaxStock: p.maxStock,
          ReorderLevel: p.reorderLevel,
          LeadTimeDays: p.leadTimeDays,
          ShelfLocation: p.shelfLocation || "",
          Supplier: p.supplier?.name || "",
          Status: p.status,
        }));
        break;
      }

      case "inventory": {
        const list = await prisma.product.findMany({
          include: { category: true },
          orderBy: { currentStock: "asc" },
        });
        data = list.map((p) => ({
          SKU: p.sku,
          ProductName: p.name,
          Category: p.category.name,
          StockUnits: p.currentStock,
          UnitCost: p.costPrice,
          UnitSelling: p.sellingPrice,
          TotalCostValuation: Math.round(p.currentStock * p.costPrice * 100) / 100,
          TotalRetailValuation: Math.round(p.currentStock * p.sellingPrice * 100) / 100,
          Status: p.currentStock <= 0 ? "OUT_OF_STOCK" : p.currentStock <= p.reorderLevel ? "LOW_STOCK" : "HEALTHY",
        }));
        break;
      }

      case "sales": {
        const list = await prisma.sale.findMany({
          include: { cashier: true, items: { include: { product: true } } },
          orderBy: { createdAt: "desc" },
          take: 200,
        });
        data = list.map((s) => ({
          InvoiceNo: s.invoiceNo,
          Date: s.createdAt.toISOString().replace("T", " ").slice(0, 19),
          Subtotal: s.subtotal,
          Discount: s.discount,
          Tax: s.tax,
          GrandTotal: s.grandTotal,
          PaymentMethod: s.paymentMethod,
          ItemsCount: s.items.length,
          CustomerName: s.customerName || "Walk-in",
          Cashier: s.cashier?.fullName || "Staff",
        }));
        break;
      }

      case "low_stock": {
        const list = await prisma.product.findMany({
          where: { currentStock: { lte: 25 } },
          include: { category: true, supplier: true },
          orderBy: { currentStock: "asc" },
        });
        data = list.map((p) => ({
          SKU: p.sku,
          ProductName: p.name,
          Category: p.category.name,
          CurrentStock: p.currentStock,
          ReorderLevel: p.reorderLevel,
          LeadTimeDays: p.leadTimeDays,
          Supplier: p.supplier?.name || "N/A",
          Deficit: Math.max(0, p.reorderLevel - p.currentStock),
          Urgency: p.currentStock <= 0 ? "CRITICAL (0 STOCK)" : "WARNING (LOW)",
        }));
        break;
      }

      case "movements": {
        const list = await prisma.inventoryTransaction.findMany({
          include: { product: true, user: true },
          orderBy: { createdAt: "desc" },
          take: 200,
        });
        data = list.map((m) => ({
          Date: m.createdAt.toISOString().replace("T", " ").slice(0, 19),
          Type: m.transactionType,
          SKU: m.product.sku,
          ProductName: m.product.name,
          QuantityChange: m.quantity,
          BalanceStock: m.balanceStock,
          ReferenceNo: m.referenceNo || "",
          Reason: m.reason || "",
          LoggedBy: m.user?.fullName || "System",
        }));
        break;
      }

      case "damaged": {
        const list = await prisma.damagedStock.findMany({
          include: { product: true },
          orderBy: { reportedDate: "desc" },
        });
        data = list.map((d) => ({
          ReportedDate: d.reportedDate.toISOString().split("T")[0],
          SKU: d.product.sku,
          ProductName: d.product.name,
          QuantityDamaged: d.quantity,
          EstimatedLoss: Math.round(d.quantity * d.product.costPrice * 100) / 100,
          DamageReason: d.damageReason,
          ReportedBy: d.reportedBy || "Staff",
          Remarks: d.remarks || "",
        }));
        break;
      }

      case "reorder": {
        const list = await prisma.reorderRecommendation.findMany({
          include: { product: { include: { category: true, supplier: true } } },
          orderBy: { generatedAt: "desc" },
        });
        data = list.map((r) => ({
          SKU: r.product.sku,
          ProductName: r.product.name,
          Category: r.product.category.name,
          CurrentStock: r.currentStock,
          PredictedDemand: r.predictedDemand,
          SafetyStock: r.safetyStock,
          LeadTimeDays: r.leadTimeDays,
          RecommendedQty: r.recommendedQty,
          RiskLevel: r.riskLevel,
          Status: r.status,
          PrimaryReason: r.reason,
        }));
        break;
      }

      case "forecast": {
        const list = await prisma.forecast.findMany({
          include: { product: { include: { category: true } } },
          orderBy: { generatedAt: "desc" },
          take: 200,
        });
        if (list.length > 0) {
          data = list.map((f) => ({
            SKU: f.product.sku,
            ProductName: f.product.name,
            Category: f.product.category.name,
            HorizonDays: f.horizonDays,
            PredictedDemand: f.forecastedDemand,
            BaselineDemand: f.baseDemand,
            EventImpactMultiplier: f.eventMultiplier,
            ModelUsed: f.modelType,
            GeneratedDate: f.generatedAt.toISOString().split("T")[0],
          }));
        } else {
          const products = await prisma.product.findMany({
            where: { status: "ACTIVE" },
            include: { category: true },
          });
          data = products.map((p) => ({
            SKU: p.sku,
            ProductName: p.name,
            Category: p.category.name,
            HorizonDays: 7,
            CurrentStock: p.currentStock,
            ReorderLevel: p.reorderLevel,
            LeadTimeDays: p.leadTimeDays,
            Estimated7DayDemand: Math.round(p.reorderLevel * 0.7),
          }));
        }
        break;
      }

      case "audit": {
        const list = await prisma.auditLog.findMany({
          include: { user: true },
          orderBy: { createdAt: "desc" },
          take: 200,
        });
        data = list.map((a) => ({
          Timestamp: a.createdAt.toISOString().replace("T", " ").slice(0, 19),
          Action: a.action,
          Entity: a.entity,
          EntityId: a.entityId || "",
          Details: a.details || "",
          User: a.user?.fullName || "System",
          IPAddress: a.ipAddress || "127.0.0.1",
        }));
        break;
      }

      default:
        return NextResponse.json({ error: "Invalid report type." }, { status: 400 });
    }

    if (format === "csv") {
      if (data.length === 0) {
        return new NextResponse("No data available for export.", {
          headers: {
            "Content-Type": "text/csv",
            "Content-Disposition": `attachment; filename="${filename}.csv"`,
          },
        });
      }

      const headers = Object.keys(data[0]);
      const csvRows: string[] = [];

      // Header row
      csvRows.push(headers.join(","));

      // Value rows with proper CSV escaping
      for (const row of data) {
        const values = headers.map((header) => {
          const val = row[header];
          if (val === null || val === undefined) return '""';
          const stringVal = String(val).replace(/"/g, '""');
          return `"${stringVal}"`;
        });
        csvRows.push(values.join(","));
      }

      const csvContent = csvRows.join("\n");

      return new NextResponse(csvContent, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="${filename}.csv"`,
        },
      });
    }

    return NextResponse.json({ success: true, type, count: data.length, data });
  } catch (error: any) {
    console.error("Reports API error:", error);
    return NextResponse.json({ error: "Failed to generate report." }, { status: 500 });
  }
}
