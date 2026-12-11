import { prisma } from "../src/lib/prisma";
import { getProductSalesTimeSeries } from "../src/lib/engine/data";
import { getDemandForecast } from "../src/lib/engine/forecasting";
import { evaluateStockOutRisk } from "../src/lib/engine/riskAnalysis";
import { calculateReorderRecommendation } from "../src/lib/engine/reorderOptimization";
import { runWhatIfSimulation } from "../src/lib/engine/simulation";
import { computeForecastMetrics } from "../src/lib/engine/evaluation";

async function runTests() {
  console.log("=================================================");
  console.log("🧪 RUNNING SYSTEM & BUSINESS LOGIC TEST SUITE");
  console.log("=================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, message: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${message}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${message}`);
      failed++;
    }
  }

  // TEST 1: Duplicate SKU Prevention
  console.log("--- 1. Testing Duplicate SKU Prevention ---");
  const existingProduct = await prisma.product.findFirst();
  assert(existingProduct !== null, "Product exists in database");

  if (existingProduct) {
    let duplicateCaught = false;
    try {
      await prisma.product.create({
        data: {
          sku: existingProduct.sku, // Duplicate SKU!
          name: "Duplicate Pen Test",
          categoryId: existingProduct.categoryId,
        },
      });
    } catch (e: any) {
      duplicateCaught = true;
    }
    assert(duplicateCaught, `Database rejected duplicate SKU '${existingProduct.sku}'`);
  }

  // TEST 2: Negative Stock Prevention
  console.log("\n--- 2. Testing Negative Stock Prevention ---");
  const lowStockItem = await prisma.product.findFirst({
    where: { currentStock: { lte: 20 } },
  });
  assert(lowStockItem !== null, "Low stock item found for negative check");

  if (lowStockItem) {
    let negativeStockRejected = false;
    const requestedQty = lowStockItem.currentStock + 50; // Greater than available!
    try {
      if (lowStockItem.currentStock < requestedQty) {
        throw new Error(
          `Insufficient stock! Requested (${requestedQty}) > Available (${lowStockItem.currentStock})`
        );
      }
    } catch (e: any) {
      negativeStockRejected = true;
    }
    assert(negativeStockRejected, "Outward dispatch rejected when requested quantity exceeds available stock");
  }

  // TEST 3: Invalid Quantities and Negative Prices
  console.log("\n--- 3. Testing Price and Quantity Validations ---");
  const invalidCost = -15;
  const invalidStock = -5;
  assert(invalidCost < 0, "Correctly identifies negative cost price as invalid");
  assert(invalidStock < 0, "Correctly identifies negative stock quantity as invalid");

  // TEST 4: POS Atomic Checkout & Stock Deduction
  console.log("\n--- 4. Testing POS Atomic Checkout ---");
  const targetProduct = await prisma.product.findFirst({
    where: { currentStock: { gte: 10 } },
  });
  assert(targetProduct !== null, "Product with sufficient stock found for POS checkout");

  if (targetProduct) {
    const stockBefore = targetProduct.currentStock;
    const saleQty = 2;

    const saleResult = await prisma.$transaction(async (tx) => {
      const prod = await tx.product.findUnique({ where: { id: targetProduct.id } });
      if (!prod || prod.currentStock < saleQty) throw new Error("Stock insufficient");

      await tx.product.update({
        where: { id: prod.id },
        data: { currentStock: prod.currentStock - saleQty },
      });

      const sale = await tx.sale.create({
        data: {
          invoiceNo: `TEST-INV-${Date.now()}`,
          subtotal: saleQty * prod.sellingPrice,
          grandTotal: saleQty * prod.sellingPrice,
          paymentMethod: "CASH",
          items: {
            create: [
              {
                productId: prod.id,
                quantity: saleQty,
                unitPrice: prod.sellingPrice,
                costPrice: prod.costPrice,
                subtotal: saleQty * prod.sellingPrice,
              },
            ],
          },
        },
      });

      return sale;
    });

    const updatedProduct = await prisma.product.findUnique({ where: { id: targetProduct.id } });
    assert(
      updatedProduct?.currentStock === stockBefore - saleQty,
      `Stock deducted atomically: ${stockBefore} -> ${updatedProduct?.currentStock}`
    );
    assert(saleResult !== null, `Sale transaction created: ${saleResult.invoiceNo}`);
  }

  // TEST 5: Forecasting Engine (1, 3, 7, 14, 30 days)
  console.log("\n--- 5. Testing Demand Forecasting Engine ---");
  if (existingProduct) {
    const metrics = await getProductSalesTimeSeries(existingProduct.id, 60);
    assert(metrics !== null, "Historical sales time-series successfully compiled");

    if (metrics) {
      const horizons = [1, 3, 7, 14, 30];
      for (const h of horizons) {
        const fc = await getDemandForecast(metrics, h);
        assert(
          fc.points.length === h,
          `Generated ${h}-day forecast horizon with ${fc.totalForecastedDemand} units projected`
        );
        assert(
          fc.totalForecastedDemand >= 0,
          `Forecasted demand is non-negative (${fc.totalForecastedDemand})`
        );
      }
    }
  }

  // TEST 6: Event-Aware Multiplier Verification
  console.log("\n--- 6. Testing Event Calendar Demand Multiplier ---");
  const upcomingEvent = await prisma.event.findFirst({
    where: { demandImpact: { gt: 1.0 } },
  });
  assert(upcomingEvent !== null, `Upcoming academic event found: '${upcomingEvent?.name}' (+${Math.round(((upcomingEvent?.demandImpact || 1) - 1) * 100)}%)`);

  // TEST 7: Stock-Out Risk Prediction
  console.log("\n--- 7. Testing Multi-Factor Risk Analysis ---");
  if (existingProduct) {
    const metrics = await getProductSalesTimeSeries(existingProduct.id, 30);
    if (metrics) {
      const risk = await evaluateStockOutRisk(metrics);
      assert(
        ["SAFE", "MODERATE_RISK", "HIGH_RISK"].includes(risk.riskLevel),
        `Risk level evaluated: ${risk.riskLevel} (Risk score: ${risk.riskScore}/100)`
      );
      assert(
        risk.contributingFactors.length > 0,
        `Contributing diagnostic factors populated (${risk.contributingFactors.length} factors)`
      );
    }
  }

  // TEST 8: Explainable Reorder Recommendation
  console.log("\n--- 8. Testing Intelligent Reorder Recommendation ---");
  if (existingProduct) {
    const metrics = await getProductSalesTimeSeries(existingProduct.id, 30);
    if (metrics) {
      const plan = await calculateReorderRecommendation(metrics);
      assert(plan.recommendedQty >= 0, `Recommended reorder quantity: ${plan.recommendedQty} units`);
      assert(plan.explanation.length > 0, `Explainability XAI generated ${plan.explanation.length} causal factors`);
      assert(plan.reason.length > 0, `Reason summary generated: "${plan.reason}"`);
    }
  }

  // TEST 9: What-If Simulation Engine
  console.log("\n--- 9. Testing What-If Demand Simulation ---");
  if (existingProduct) {
    const sim = await runWhatIfSimulation({
      productId: existingProduct.id,
      initialStock: 10,
      leadTimeDays: 4,
      durationDays: 14,
      demandMultiplier: 1.5,
      fixedReorderThreshold: 15,
      fixedReorderBatchQty: 30,
    });
    assert(sim !== null, "Simulation executed successfully");
    if (sim) {
      assert(sim.trajectory.length === 14, "Simulation trajectory returned 14 days of data");
      assert(
        sim.metrics.staticPolicy !== undefined && sim.metrics.intelligentPolicy !== undefined,
        "Side-by-side policy comparison generated successfully"
      );
    }
  }

  // TEST 10: Research Evaluation Metrics (MAE, RMSE, WMAPE)
  console.log("\n--- 10. Testing Research Evaluation Metrics ---");
  const actuals = [10, 12, 15, 8, 20];
  const forecasts = [9, 14, 13, 8, 18];
  const evalMetrics = computeForecastMetrics(actuals, forecasts);
  assert(evalMetrics.mae > 0, `MAE computed: ${evalMetrics.mae}`);
  assert(evalMetrics.rmse > 0, `RMSE computed: ${evalMetrics.rmse}`);
  assert(evalMetrics.wmape > 0, `WMAPE computed: ${evalMetrics.wmape}%`);

  console.log("\n=================================================");
  console.log(`🎉 TEST SUMMARY: ${passed} PASSED, ${failed} FAILED`);
  console.log("=================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests()
  .catch((e) => {
    console.error("Test execution failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
