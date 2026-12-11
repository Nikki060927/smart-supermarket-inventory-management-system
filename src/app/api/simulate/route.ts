import { NextResponse } from "next/server";
import { runWhatIfSimulation } from "@/lib/engine/simulation";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      productId,
      initialStock,
      leadTimeDays,
      durationDays,
      demandMultiplier,
      fixedReorderThreshold,
      fixedReorderBatchQty,
    } = body;

    if (!productId) {
      return NextResponse.json({ error: "Product selection is required." }, { status: 400 });
    }

    const simulation = await runWhatIfSimulation({
      productId,
      initialStock: parseInt(initialStock) || 20,
      leadTimeDays: parseInt(leadTimeDays) || 3,
      durationDays: parseInt(durationDays) || 14,
      demandMultiplier: parseFloat(demandMultiplier) || 1.4, // e.g. +40%
      fixedReorderThreshold: parseInt(fixedReorderThreshold) || 15,
      fixedReorderBatchQty: parseInt(fixedReorderBatchQty) || 30,
    });

    if (!simulation) {
      return NextResponse.json(
        { error: "Simulation failed. Please verify product data and sales history." },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, simulation });
  } catch (error: any) {
    console.error("Simulation API error:", error);
    return NextResponse.json({ error: error.message || "Failed to execute simulation." }, { status: 500 });
  }
}
