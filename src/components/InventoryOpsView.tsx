"use client";

import React, { useState, useEffect } from "react";
import {
  ArrowDownLeft,
  ArrowUpRight,
  AlertTriangle,
  History,
  CheckCircle2,
  Package,
  Layers,
  FileText,
  Calendar,
  ScanBarcode,
  Camera,
} from "lucide-react";
import { BarcodeScannerModal } from "./BarcodeScannerModal";

interface InventoryOpsViewProps {
  isCashier?: boolean;
}

export const InventoryOpsView: React.FC<InventoryOpsViewProps> = ({ isCashier = false }) => {
  const [activeTab, setActiveTab] = useState<"INWARD" | "OUTWARD" | "DAMAGED">(
    isCashier ? "DAMAGED" : "INWARD"
  );
  const [products, setProducts] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [damagedRecords, setDamagedRecords] = useState<any[]>([]);

  // Form State
  const [selectedProductId, setSelectedProductId] = useState<string>("");
  const [quantity, setQuantity] = useState<number>(10);
  const [price, setPrice] = useState<number>(0);
  const [supplierId, setSupplierId] = useState<string>("");
  const [referenceNo, setReferenceNo] = useState<string>("");
  const [reason, setReason] = useState<string>("");
  const [reportedBy, setReportedBy] = useState<string>("Staff Member");
  const [remarks, setRemarks] = useState<string>("");

  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Barcode Quick-Stock State
  const [barcodeInput, setBarcodeInput] = useState<string>("");
  const [autoAddOne, setAutoAddOne] = useState<boolean>(false);
  const [isScannerOpen, setIsScannerOpen] = useState<boolean>(false);

  const loadData = async () => {
    try {
      const [prodRes, supRes, movRes, dmgRes] = await Promise.all([
        fetch("/api/products?status=ACTIVE"),
        fetch("/api/suppliers"),
        fetch("/api/reports?type=movements"),
        fetch("/api/inventory/damaged"),
      ]);

      const prodData = await prodRes.json();
      const supData = await supRes.json();
      const movData = await movRes.json();
      const dmgData = await dmgRes.json();

      if (prodRes.ok) {
        setProducts(prodData.products || []);
        if (prodData.products?.length > 0 && !selectedProductId) {
          setSelectedProductId(prodData.products[0].id);
          setPrice(prodData.products[0].costPrice);
        }
      }
      if (supRes.ok) setSuppliers(supData.suppliers || []);
      if (movRes.ok) setMovements(movData.data || []);
      if (dmgRes.ok) setDamagedRecords(dmgData.records || []);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleProductSelect = (id: string) => {
    setSelectedProductId(id);
    const prod = products.find((p) => p.id === id);
    if (prod) {
      setPrice(prod.costPrice);
      setSupplierId(prod.supplierId || "");
    }
  };

  const selectedProduct = products.find((p) => p.id === selectedProductId);

  const postInventoryOp = async (
    productId: string,
    qty: number,
    unitCost: number,
    supId: string
  ) => {
    let endpoint = "/api/inventory/inward";
    let payload: any = {
      productId,
      quantity: qty,
      remarks,
    };

    if (activeTab === "INWARD") {
      endpoint = "/api/inventory/inward";
      payload = {
        ...payload,
        purchasePrice: unitCost,
        supplierId: supId,
        referenceNo: referenceNo || `INW-${Date.now().toString().slice(-6)}`,
      };
    } else if (activeTab === "OUTWARD") {
      endpoint = "/api/inventory/outward";
      payload = {
        ...payload,
        reason: reason || "Store Internal Use / Branch Transfer",
      };
    } else if (activeTab === "DAMAGED") {
      endpoint = "/api/inventory/damaged";
      payload = {
        ...payload,
        damageReason: reason || "Shop-soiled / Transit damage",
        reportedBy,
      };
    }

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Operation failed.");
    }
    return data;
  };

  const handleBarcodeDetected = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;
    setErrorMessage(null);
    setSuccessMessage(null);

    const prod = products.find((p) => p.sku.toUpperCase() === code);
    if (!prod) {
      setErrorMessage(`No active product found with barcode/SKU "${code}". Add it in Products & Prices first.`);
      setBarcodeInput("");
      return;
    }

    handleProductSelect(prod.id);
    setBarcodeInput("");

    if (autoAddOne) {
      setIsSubmitting(true);
      try {
        await postInventoryOp(prod.id, 1, prod.costPrice, prod.supplierId || "");
        const actionLabel =
          activeTab === "INWARD"
            ? "+1 Stock Added"
            : activeTab === "OUTWARD"
            ? "-1 Outward Recorded"
            : "-1 Damaged Recorded";
        setSuccessMessage(`${actionLabel} for "${prod.name}" (${prod.sku}) via barcode scan.`);
        loadData();
      } catch (err: any) {
        setErrorMessage(err.message || "Quick scan update failed.");
      } finally {
        setIsSubmitting(false);
      }
    } else {
      setSuccessMessage(
        `Scanned "${prod.name}" (${prod.sku}) — Current stock: ${prod.currentStock} units. Enter quantity below and submit.`
      );
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMessage(null);
    setErrorMessage(null);

    if (!selectedProductId) {
      setErrorMessage("Please select a product.");
      return;
    }
    if (quantity <= 0) {
      setErrorMessage("Quantity must be greater than 0.");
      return;
    }

    setIsSubmitting(true);
    try {
      let endpoint = "/api/inventory/inward";
      let payload: any = {
        productId: selectedProductId,
        quantity,
        remarks,
      };

      if (activeTab === "INWARD") {
        endpoint = "/api/inventory/inward";
        payload = {
          ...payload,
          purchasePrice: price,
          supplierId,
          referenceNo: referenceNo || `INW-${Date.now().toString().slice(-6)}`,
        };
      } else if (activeTab === "OUTWARD") {
        endpoint = "/api/inventory/outward";
        payload = {
          ...payload,
          reason: reason || "Store Internal Use / Branch Transfer",
        };
      } else if (activeTab === "DAMAGED") {
        endpoint = "/api/inventory/damaged";
        payload = {
          ...payload,
          damageReason: reason || "Shop-soiled / Transit damage",
          reportedBy,
        };
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMessage(data.error || "Operation failed.");
        return;
      }

      setSuccessMessage(data.message || "Inventory transaction completed successfully.");
      setRemarks("");
      setReferenceNo("");
      loadData();
    } catch {
      setErrorMessage("Network error during inventory operation.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">🔄</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Inventory Movement Operations
            </h2>
            {isCashier && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-xs font-bold border border-emerald-200">
                <span>🛒</span> Cashier Operations
              </span>
            )}
          </div>
          <p className="text-sm font-medium text-slate-500 mt-1">
            Record vendor restock deliveries, store outward dispatches, and damaged stock write-offs with immutable ledger auditing.
          </p>
        </div>
      </div>

      {/* Barcode Scanner Quick Stock Bar */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleBarcodeDetected(barcodeInput);
          }}
          className="flex flex-col lg:flex-row lg:items-center gap-3"
        >
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ScanBarcode className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                Barcode Scanner — Quick Stock Select
              </div>
              <div className="text-xs text-slate-600">
                Scan a product barcode to select it immediately or auto-update by 1 unit
              </div>
            </div>
          </div>

          <div className="flex flex-1 flex-wrap sm:flex-nowrap items-center gap-2">
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan barcode & press Enter..."
              className="flex-1 min-w-[200px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition"
            >
              Scan
            </button>
            <button
              type="button"
              onClick={() => setIsScannerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition"
            >
              <Camera className="h-4 w-4 text-blue-600" />
              <span>Camera</span>
            </button>
            <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={autoAddOne}
                onChange={(e) => setAutoAddOne(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
              />
              <span>Auto 1 unit / scan</span>
            </label>
          </div>
        </form>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap border-b border-slate-200 gap-3 text-sm font-bold">
        {!isCashier && (
          <button
            onClick={() => {
              setActiveTab("INWARD");
              setErrorMessage(null);
              setSuccessMessage(null);
            }}
            className={`flex items-center gap-2 pb-3 px-3 transition border-b-2 text-sm font-bold ${
              activeTab === "INWARD"
                ? "border-blue-600 text-blue-600"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <span>📥</span>
            <span>Stock Inward (Vendor Restock)</span>
          </button>
        )}

        <button
          onClick={() => {
            setActiveTab("OUTWARD");
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          className={`flex items-center gap-2 pb-3 px-3 transition border-b-2 text-sm font-bold ${
            activeTab === "OUTWARD"
              ? "border-indigo-600 text-indigo-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>📤</span>
          <span>Stock Outward (Store Use / Dispatch)</span>
        </button>

        <button
          onClick={() => {
            setActiveTab("DAMAGED");
            setErrorMessage(null);
            setSuccessMessage(null);
          }}
          className={`flex items-center gap-2 pb-3 px-3 transition border-b-2 text-sm font-bold ${
            activeTab === "DAMAGED"
              ? "border-rose-600 text-rose-600"
              : "border-transparent text-slate-500 hover:text-slate-800"
          }`}
        >
          <span>💥</span>
          <span>Damaged / Defective Stock Write-Off</span>
        </button>
      </div>

      {/* Operation Form & Live Stock Context */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          {successMessage && (
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs text-emerald-800">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {errorMessage && (
            <div className="mb-4 flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800">
              <AlertTriangle className="h-4 w-4 text-rose-600 flex-shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Product Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Select Supermarket Product <span className="text-rose-500">*</span>
              </label>
              <select
                required
                value={selectedProductId}
                onChange={(e) => handleProductSelect(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — Available Stock: {p.currentStock} units
                  </option>
                ))}
              </select>
            </div>

            {/* Quantity */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Quantity ({activeTab === "INWARD" ? "To Receive" : "To Deduct"}) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  required
                  value={quantity}
                  onChange={(e) => setQuantity(parseInt(e.target.value) || 0)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {activeTab === "INWARD" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Purchase Cost (₹)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={price}
                    onChange={(e) => setPrice(parseFloat(e.target.value) || 0)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              )}

              {activeTab === "OUTWARD" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Outward Reason <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Store Internal Use">Store Internal Use / Desk Supplies</option>
                    <option value="Branch Transfer">Branch Depot Transfer</option>
                    <option value="Customer Return">Supplier Return / Defect Batch</option>
                    <option value="Promotional Sample">Promotional Sample / Display</option>
                  </select>
                </div>
              )}

              {activeTab === "DAMAGED" && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Damage Reason <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="Ink Leakage / Dried Nib">Ink Leakage / Dried Nib</option>
                    <option value="Torn Paper / Broken Binding">Torn Paper / Broken Binding</option>
                    <option value="Cracked Body / Broken Clip">Cracked Body / Broken Clip</option>
                    <option value="Water / Moisture Damage">Water / Moisture Damage</option>
                    <option value="Packaging Damaged in Transit">Packaging Damaged in Transit</option>
                  </select>
                </div>
              )}
            </div>

            {/* Additional fields depending on mode */}
            {activeTab === "INWARD" && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Supplier</label>
                  <select
                    value={supplierId}
                    onChange={(e) => setSupplierId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Invoice / PO Reference</label>
                  <input
                    type="text"
                    placeholder="e.g. PO-2026-901"
                    value={referenceNo}
                    onChange={(e) => setReferenceNo(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>
            )}

            {activeTab === "DAMAGED" && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Reported By</label>
                <input
                  type="text"
                  value={reportedBy}
                  onChange={(e) => setReportedBy(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Remarks / Audit Note</label>
              <input
                type="text"
                placeholder="Optional delivery or inspection remarks..."
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-2.5 rounded-xl font-bold text-xs text-white shadow-sm transition active:scale-98 disabled:opacity-50 ${
                  activeTab === "INWARD"
                    ? "bg-blue-600 hover:bg-blue-700"
                    : activeTab === "OUTWARD"
                    ? "bg-indigo-600 hover:bg-indigo-700"
                    : "bg-rose-600 hover:bg-rose-700"
                }`}
              >
                {isSubmitting
                  ? "Recording Transaction..."
                  : activeTab === "INWARD"
                  ? `Receive Inward (+${quantity} units)`
                  : activeTab === "OUTWARD"
                  ? `Dispatch Outward (-${quantity} units)`
                  : `Write Off Damaged (-${quantity} units)`}
              </button>
            </div>
          </form>
        </div>

        {/* Right Info: Live Stock Calculation & Negative Stock Guard */}
        <div className="lg:col-span-5 space-y-4">
          {selectedProduct ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                <span className="font-mono text-xs font-bold text-blue-600">{selectedProduct.sku}</span>
                <span className="text-[10px] font-semibold text-slate-400">Shelf {selectedProduct.shelfLocation || "N/A"}</span>
              </div>

              <div>
                <h4 className="text-sm font-bold text-slate-900">{selectedProduct.name}</h4>
                <p className="text-xs text-slate-500">{selectedProduct.brand || "Standard Brand"}</p>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div className="rounded-xl bg-slate-50 p-2.5">
                  <span className="text-[10px] font-semibold text-slate-400 block">CURRENT STOCK</span>
                  <span className="text-base font-extrabold text-slate-900">
                    {selectedProduct.currentStock} units
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 p-2.5">
                  <span className="text-[10px] font-semibold text-slate-400 block">PROJECTED POST-OP</span>
                  <span
                    className={`text-base font-extrabold ${
                      activeTab === "INWARD"
                        ? "text-blue-600"
                        : selectedProduct.currentStock - quantity < 0
                        ? "text-rose-600"
                        : "text-slate-900"
                    }`}
                  >
                    {activeTab === "INWARD"
                      ? selectedProduct.currentStock + quantity
                      : selectedProduct.currentStock - quantity}{" "}
                    units
                  </span>
                </div>
              </div>

              {activeTab !== "INWARD" && selectedProduct.currentStock - quantity < 0 && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-rose-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold block">Negative Stock Rejection Guard</span>
                    Operation cannot be processed because requested quantity exceeds available stock.
                  </div>
                </div>
              )}

              <div className="border-t border-slate-100 pt-3 text-[11px] text-slate-500 space-y-1">
                <div className="flex justify-between">
                  <span>Reorder Point:</span>
                  <span className="font-bold text-slate-700">{selectedProduct.reorderLevel} units</span>
                </div>
                <div className="flex justify-between">
                  <span>Supplier Lead Time:</span>
                  <span className="font-bold text-slate-700">{selectedProduct.leadTimeDays} days</span>
                </div>
                <div className="flex justify-between">
                  <span>Unit Cost Price:</span>
                  <span className="font-bold text-slate-700">₹{selectedProduct.costPrice.toFixed(2)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 text-center text-slate-400 text-xs">
              Select a product to view shelf telemetry.
            </div>
          )}

          {/* Quick Info Box */}
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600">
            <h5 className="font-bold text-slate-900 mb-1">ACID Transaction Ledger Rule</h5>
            <p className="text-[11px] leading-relaxed">
              Every stock delta creates an immutable audit record containing pre/post quantities, reference timestamp, and responsible user.
            </p>
          </div>
        </div>
      </div>

      {/* Recent Movements Audit Preview */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-3">Recent Stock Ledger Entries</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 uppercase border-y border-slate-200">
              <tr>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Type</th>
                <th className="py-2.5 px-3">Product</th>
                <th className="py-2.5 px-3">Quantity Delta</th>
                <th className="py-2.5 px-3">Balance Stock</th>
                <th className="py-2.5 px-3">Reference / Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {movements.slice(0, 6).map((m: any, idx: number) => (
                <tr key={idx} className="hover:bg-slate-50 transition">
                  <td className="py-2 px-3 text-slate-500">{m.Date}</td>
                  <td className="py-2 px-3">
                    <span
                      className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        m.Type === "INWARD"
                          ? "bg-blue-100 text-blue-800"
                          : m.Type === "SALE"
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-rose-100 text-rose-800"
                      }`}
                    >
                      {m.Type}
                    </span>
                  </td>
                  <td className="py-2 px-3 font-semibold text-slate-900">
                    {m.ProductName} <span className="text-[10px] font-normal text-slate-400">({m.SKU})</span>
                  </td>
                  <td className="py-2 px-3">
                    <span className={`font-bold ${m.QuantityChange > 0 ? "text-blue-600" : "text-rose-600"}`}>
                      {m.QuantityChange > 0 ? `+${m.QuantityChange}` : m.QuantityChange}
                    </span>{" "}
                    units
                  </td>
                  <td className="py-2 px-3 font-bold text-slate-800">{m.BalanceStock}</td>
                  <td className="py-2 px-3 text-slate-500">
                    {m.ReferenceNo} {m.Reason ? `• ${m.Reason}` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        title="Scan Barcode for Stock Movement"
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleBarcodeDetected}
      />
    </div>
  );
};
