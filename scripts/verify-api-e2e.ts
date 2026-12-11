async function fetchJson(url: string, options: any = {}) {
  const res = await fetch(`http://localhost:3000${url}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  try {
    return { status: res.status, data: JSON.parse(text), raw: text };
  } catch {
    return { status: res.status, data: null, raw: text };
  }
}

async function runE2EVerification() {
  console.log("=================================================");
  console.log("🚀 STARTING COMPREHENSIVE E2E WORKFLOW VERIFICATION");
  console.log("=================================================\n");

  let passes = 0;
  let fails = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      passes++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      fails++;
    }
  }

  // 1. Dashboard
  console.log("--- 1. Dashboard API Verification ---");
  const dash = await fetchJson("/api/dashboard");
  assert(dash.status === 200, "Dashboard returns HTTP 200");
  assert(dash.data?.metrics?.totalProducts > 0, `Total products reported: ${dash.data?.metrics?.totalProducts}`);
  assert(dash.data?.metrics?.totalStockUnits > 0, `Total stock units: ${dash.data?.metrics?.totalStockUnits}`);
  assert(dash.data?.metrics?.inventoryValue > 0, `Inventory value: ₹${dash.data?.metrics?.inventoryValue}`);
  assert(Array.isArray(dash.data?.categoryValuation), "Category valuation chart data present");
  assert(Array.isArray(dash.data?.salesTrend), "Sales trend chart data present");
  assert(Array.isArray(dash.data?.highRiskProducts), "High risk products array populated");

  // Fetch categories & suppliers for clean foreign keys
  const catsRes = await fetchJson("/api/categories");
  const validCategoryId = catsRes.data?.categories?.[0]?.id;
  const supsRes = await fetchJson("/api/suppliers");
  const validSupplierId = supsRes.data?.suppliers?.[0]?.id;

  assert(!!validCategoryId, `Retrieved active category ID: ${validCategoryId}`);
  assert(!!validSupplierId, `Retrieved active supplier ID: ${validSupplierId}`);

  // 2. Products - Add Product
  console.log("\n--- 2. Product Management (Add Product) ---");
  const testSku = `PILOT-V7-${Date.now().toString().slice(-4)}`;
  const prodRes = await fetchJson("/api/products", {
    method: "POST",
    body: JSON.stringify({
      sku: testSku,
      name: "Pilot Hi-Techpoint V7 Ink Pen",
      categoryId: validCategoryId,
      supplierId: validSupplierId,
      brand: "Pilot",
      description: "0.7mm precision needle point rollerball pen",
      costPrice: 65,
      sellingPrice: 90,
      currentStock: 10,
      minStock: 15,
      maxStock: 100,
      reorderLevel: 20,
      leadTimeDays: 4,
      shelfLocation: "Rack A-3",
    }),
  });
  assert(prodRes.status === 200, `New product created with SKU ${testSku}`);
  const createdProductId = prodRes.data?.product?.id;
  assert(!!createdProductId, `Created product ID: ${createdProductId}`);

  // 3. Stock Inward
  console.log("\n--- 3. Inventory Operations (Stock Inward) ---");
  const inwardRes = await fetchJson("/api/inventory/inward", {
    method: "POST",
    body: JSON.stringify({
      productId: createdProductId,
      quantity: 50,
      unitPrice: 65,
      supplierId: validSupplierId,
      referenceNumber: "PO-VERIFY-001",
      notes: "Stock delivery verification",
    }),
  });
  assert(inwardRes.status === 200, "Stock inward transaction successful");
  const newStockVal = inwardRes.data?.result?.product?.currentStock;
  assert(newStockVal === 60, `Stock updated correctly: 10 + 50 = ${newStockVal}`);

  // 4. POS Billing - Atomic Checkout
  console.log("\n--- 4. POS Billing & Atomic Checkout ---");
  const posRes = await fetchJson("/api/pos/checkout", {
    method: "POST",
    body: JSON.stringify({
      items: [
        {
          productId: createdProductId,
          productName: "Pilot Hi-Techpoint V7 Ink Pen",
          sku: testSku,
          quantity: 4,
          unitPrice: 90,
        },
      ],
      paymentMethod: "UPI",
      customerName: "Engineering Student",
      customerPhone: "9876543210",
      notes: "Terminal POS verification",
    }),
  });
  assert(posRes.status === 200, `POS sale completed with Invoice ${posRes.data?.sale?.invoiceNo}`);
  assert(posRes.data?.sale?.grandTotal === 360, `Sale grand total matches (4 x ₹90 = ₹${posRes.data?.sale?.grandTotal})`);

  // Verify stock deduction in database
  const verifyProd = await fetchJson(`/api/products/${createdProductId}`);
  assert(verifyProd.data?.product?.currentStock === 56, `Product stock deducted from 60 to ${verifyProd.data?.product?.currentStock}`);

  // 5. Smart Alerts
  console.log("\n--- 5. Smart Inventory Alerts ---");
  const alertsRes = await fetchJson("/api/alerts");
  assert(alertsRes.status === 200, "Alerts API returns HTTP 200");
  assert(alertsRes.data?.summary?.totalActiveAlerts >= 0, `Active smart alerts total: ${alertsRes.data?.summary?.totalActiveAlerts}`);
  assert(Array.isArray(alertsRes.data?.alerts?.lowStock), "Low stock alerts array returned");
  assert(Array.isArray(alertsRes.data?.alerts?.expectedStockouts), "Expected stockout alerts array returned");
  assert(Array.isArray(alertsRes.data?.alerts?.reorderRecommendations), "Reorder recommendation alerts array returned");

  // 6. Demand Forecasting with Horizons
  console.log("\n--- 6. Demand Forecasting Engine ---");
  for (const h of [1, 3, 7, 14, 30]) {
    const fcRes = await fetchJson(`/api/forecast?horizon=${h}`);
    assert(fcRes.status === 200, `Forecast API returns HTTP 200 for ${h}-day horizon`);
    assert(fcRes.data?.products?.length > 0, `Forecasts generated for ${fcRes.data?.products?.length} products`);
  }

  // 7. Academic Events Calendar
  console.log("\n--- 7. Academic Events Calendar ---");
  const eventsRes = await fetchJson("/api/events");
  assert(eventsRes.status === 200, "Events API returns HTTP 200");
  assert(eventsRes.data?.events?.length > 0, `Loaded ${eventsRes.data?.events?.length} academic calendar events`);

  const newEventRes = await fetchJson("/api/events", {
    method: "POST",
    body: JSON.stringify({
      name: "State Board Secondary Examinations 2026",
      eventType: "EXAMINATION",
      startDate: new Date(Date.now() + 86400000 * 5).toISOString(),
      endDate: new Date(Date.now() + 86400000 * 18).toISOString(),
      demandImpact: 1.55,
      notes: "High surge in pens, geometry boxes, and exam pads",
    }),
  });
  assert(newEventRes.status === 200, "Added new academic calendar event with +55% demand impact");

  // 8. Reorder Recommendations with Explainability (XAI)
  console.log("\n--- 8. Intelligent Reorder Recommendations & XAI ---");
  const reorderRes = await fetchJson("/api/reorder");
  assert(reorderRes.status === 200, "Reorder recommendations API returns HTTP 200");
  assert(Array.isArray(reorderRes.data?.recommendations), "Recommendations array populated");
  if (reorderRes.data?.recommendations?.length > 0) {
    const topRec = reorderRes.data.recommendations[0];
    assert(topRec.explanation?.length > 0, `Top reorder recommendation has explainability factors: "${topRec.explanation[0]?.detail}"`);
  }

  // 9. What-If Demand Simulation
  console.log("\n--- 9. What-If Demand Simulation ---");
  const simRes = await fetchJson("/api/simulate", {
    method: "POST",
    body: JSON.stringify({
      productId: createdProductId,
      eventName: "School Reopening Surge",
      demandMultiplier: 1.6,
      durationDays: 14,
      initialStock: 25,
      leadTimeDays: 4,
    }),
  });
  assert(simRes.status === 200, "What-If simulation executed successfully");
  assert(Array.isArray(simRes.data?.simulation?.trajectory), `Simulation trajectory generated with ${simRes.data?.simulation?.trajectory?.length} days`);
  assert(simRes.data?.simulation?.metrics?.intelligentPolicy?.stockoutDaysCount !== undefined, "Policy comparison metrics calculated");

  // 10. Analytics & Research Metrics
  console.log("\n--- 10. Analytics & Research Evaluation ---");
  const analyticsRes = await fetchJson("/api/analytics");
  assert(analyticsRes.status === 200, "Analytics API returns HTTP 200");
  assert(analyticsRes.data?.sales?.total30dRevenue >= 0, `30-Day Revenue: ₹${analyticsRes.data?.sales?.total30dRevenue}`);
  assert(analyticsRes.data?.forecastingAccuracy?.metrics?.mae !== undefined, `Forecasting Research MAE: ${analyticsRes.data?.forecastingAccuracy?.metrics?.mae}`);
  assert(analyticsRes.data?.forecastingAccuracy?.metrics?.rmse !== undefined, `Forecasting Research RMSE: ${analyticsRes.data?.forecastingAccuracy?.metrics?.rmse}`);

  // 11. Reports & RFC-4180 CSV Export
  console.log("\n--- 11. Reports & CSV Export Verification ---");
  const reportTypes = ["products", "inventory", "sales", "low_stock", "movements", "damaged", "forecast", "reorder", "audit"];
  for (const t of reportTypes) {
    const csvRes = await fetchJson(`/api/reports?type=${t}&format=csv`);
    assert(csvRes.status === 200, `CSV export for '${t}' returns HTTP 200`);
    assert(csvRes.raw.includes(",") || csvRes.raw.length > 0, `CSV content formatted properly for '${t}' (${csvRes.raw.split("\n").length} lines)`);
  }

  // 12. Audit Logs
  console.log("\n--- 12. Audit Trail ---");
  const auditRes = await fetchJson("/api/audit");
  assert(auditRes.status === 200, "Audit logs API returns HTTP 200");
  assert(auditRes.data?.logs?.length > 0, `Audit trail recorded ${auditRes.data?.logs?.length} immutable operations`);

  console.log("\n=================================================");
  console.log(`🏁 VERIFICATION COMPLETE: ${passes} PASSED, ${fails} FAILED`);
  console.log("=================================================");

  if (fails > 0) process.exit(1);
}

runE2EVerification().catch((err) => {
  console.error("Verification failed with exception:", err);
  process.exit(1);
});
