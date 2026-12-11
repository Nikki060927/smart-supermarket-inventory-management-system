"use client";

import React, { useState, useEffect } from "react";
import {
  Package,
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  AlertTriangle,
  CheckCircle2,
  X,
  Boxes,
  Truck,
  Layers,
  MapPin,
  ScanBarcode,
  Camera,
} from "lucide-react";
import { BarcodeScannerModal } from "./BarcodeScannerModal";

interface ProductsViewProps {
  isCashier?: boolean;
}

export const ProductsView: React.FC<ProductsViewProps> = ({ isCashier = false }) => {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [stockStatus, setStockStatus] = useState("ALL");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeProductId, setActiveProductId] = useState<string | null>(null);

  // Form State
  const [formData, setFormData] = useState({
    sku: "",
    name: "",
    categoryId: "",
    supplierId: "",
    brand: "",
    description: "",
    costPrice: 0,
    sellingPrice: 0,
    currentStock: 0,
    minStock: 10,
    maxStock: 150,
    reorderLevel: 25,
    leadTimeDays: 3,
    shelfLocation: "",
    expiryDate: "",
    status: "ACTIVE",
  });

  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Barcode Scanner State
  const [barcodeInput, setBarcodeInput] = useState("");
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [scannerMode, setScannerMode] = useState<"catalog" | "form">("catalog");
  const [scanNotice, setScanNotice] = useState<{
    type: "found" | "info";
    text: string;
    product?: any;
  } | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [prodRes, catRes, supRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories"),
        fetch("/api/suppliers"),
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      const supData = await supRes.json();

      if (prodRes.ok) setProducts(prodData.products || []);
      if (catRes.ok) setCategories(catData.categories || []);
      if (supRes.ok) setSuppliers(supData.suppliers || []);
    } catch (err) {
      console.error("Products fetch error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openAddModal = (prefilledSku = "") => {
    setIsEditing(false);
    setActiveProductId(null);
    setFormError(null);
    setFormData({
      sku: prefilledSku,
      name: "",
      categoryId: categories[0]?.id || "",
      supplierId: suppliers[0]?.id || "",
      brand: "",
      description: "",
      costPrice: 10,
      sellingPrice: 18,
      currentStock: 50,
      minStock: 15,
      maxStock: 200,
      reorderLevel: 30,
      leadTimeDays: 3,
      shelfLocation: "A1-01",
      expiryDate: "",
      status: "ACTIVE",
    });
    setIsModalOpen(true);
  };

  const handleBarcodeDetected = (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    if (!code) return;

    if (scannerMode === "form") {
      setFormData((prev) => ({ ...prev, sku: code }));
      return;
    }

    const existing = products.find((p) => p.sku.toUpperCase() === code);
    if (existing) {
      setSearch(code);
      setScanNotice({
        type: "found",
        text: `Scanned "${existing.name}" (${existing.sku}) — ${existing.currentStock} units in stock at ₹${existing.sellingPrice}.`,
        product: existing,
      });
    } else if (!isCashier) {
      setScanNotice({
        type: "info",
        text: `New barcode "${code}" scanned — fill in product details below to add it to inventory.`,
      });
      openAddModal(code);
    } else {
      setSearch(code);
      setScanNotice({
        type: "info",
        text: `No product found for barcode "${code}". Ask an Admin to add this item.`,
      });
    }
    setBarcodeInput("");
  };

  const handleCatalogBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleBarcodeDetected(barcodeInput);
  };

  const openEditModal = (product: any) => {
    setIsEditing(true);
    setActiveProductId(product.id);
    setFormError(null);
    setFormData({
      sku: product.sku,
      name: product.name,
      categoryId: product.categoryId,
      supplierId: product.supplierId || "",
      brand: product.brand || "",
      description: product.description || "",
      costPrice: product.costPrice,
      sellingPrice: product.sellingPrice,
      currentStock: product.currentStock,
      minStock: product.minStock,
      maxStock: product.maxStock,
      reorderLevel: product.reorderLevel,
      leadTimeDays: product.leadTimeDays,
      shelfLocation: product.shelfLocation || "",
      expiryDate: product.expiryDate ? new Date(product.expiryDate).toISOString().split("T")[0] : "",
      status: product.status,
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    // Validation
    if (!formData.sku.trim()) {
      setFormError("SKU code is mandatory.");
      return;
    }
    if (!formData.name.trim()) {
      setFormError("Product name is mandatory.");
      return;
    }
    if (!formData.categoryId) {
      setFormError("Please select a category.");
      return;
    }
    if (formData.sellingPrice < formData.costPrice) {
      if (!confirm("Selling price is lower than cost price (negative margin). Proceed anyway?")) {
        return;
      }
    }

    setIsSaving(true);
    try {
      const url = isEditing ? `/api/products/${activeProductId}` : "/api/products";
      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Failed to save product.");
        return;
      }

      setIsModalOpen(false);
      fetchData();
    } catch {
      setFormError("Network error while saving product.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeactivate = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to deactivate product '${name}'?`)) return;
    try {
      const res = await fetch(`/api/products/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchData();
      } else {
        alert("Failed to deactivate product.");
      }
    } catch {
      alert("Error deactivating product.");
    }
  };

  const filteredProducts = products.filter((p) => {
    const matchCat = selectedCategory === "ALL" || p.categoryId === selectedCategory;
    const matchSearch =
      search.trim() === "" ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase()) ||
      (p.brand && p.brand.toLowerCase().includes(search.toLowerCase())) ||
      (p.shelfLocation && p.shelfLocation.toLowerCase().includes(search.toLowerCase()));

    let matchStock = true;
    if (stockStatus === "OUT_OF_STOCK") matchStock = p.currentStock <= 0;
    else if (stockStatus === "LOW_STOCK") matchStock = p.currentStock > 0 && p.currentStock <= p.reorderLevel;
    else if (stockStatus === "HEALTHY") matchStock = p.currentStock > p.reorderLevel;

    return matchCat && matchSearch && matchStock;
  });

  return (
    <div className="space-y-6">
      {/* Top Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📦</span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {isCashier ? "Product Catalog & Shelf Directory" : "Supermarket Products Catalog"}
            </h2>
            {isCashier && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
                <span>🔒</span> Read-Only Mode
              </span>
            )}
          </div>
          <p className="text-sm font-medium text-slate-500 mt-1">
            {isCashier
              ? "Look up shelf locations, live store stock, and retail prices for customer queries."
              : "Manage SKUs, unit economics, reorder thresholds, shelf locations, and suppliers."}
          </p>
        </div>

        {!isCashier ? (
          <button
            onClick={() => openAddModal()}
            className="flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-3 text-sm font-bold text-white shadow-sm transition active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Product</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-600 text-xs font-semibold border border-slate-200">
            <span>🛡️</span>
            <span>Admin authorization required to modify catalog</span>
          </div>
        )}
      </div>

      {/* Barcode Scanner Quick Add / Lookup Bar */}
      <div className="rounded-2xl border border-blue-200 bg-blue-50/40 p-4 shadow-xs space-y-3">
        <form
          onSubmit={handleCatalogBarcodeSubmit}
          className="flex flex-col sm:flex-row sm:items-center gap-3"
        >
          <div className="flex items-center gap-2.5 flex-shrink-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white">
              <ScanBarcode className="h-5 w-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {isCashier ? "Barcode Shelf Lookup" : "Scan Barcode to Add / Update Product"}
              </div>
              <div className="text-xs text-slate-600">
                {isCashier
                  ? "Scan an item to check its price and shelf spot"
                  : "New barcodes open Add Product automatically; existing items appear below"}
              </div>
            </div>
          </div>

          <div className="flex flex-1 gap-2">
            <input
              type="text"
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              placeholder="Scan barcode with USB scanner or type code & press Enter..."
              className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-mono font-semibold text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            />
            <button
              type="submit"
              className="rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition"
            >
              Scan
            </button>
            <button
              type="button"
              onClick={() => {
                setScannerMode("catalog");
                setIsScannerOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-700 transition"
            >
              <Camera className="h-4 w-4 text-blue-600" />
              <span className="hidden md:inline">Camera</span>
            </button>
          </div>
        </form>

        {scanNotice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-slate-800">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 flex-shrink-0" />
              <span>{scanNotice.text}</span>
            </div>
            <div className="flex items-center gap-2">
              {scanNotice.product && !isCashier && (
                <button
                  type="button"
                  onClick={() => openEditModal(scanNotice.product)}
                  className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1 text-xs font-semibold text-white"
                >
                  Edit Product
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setScanNotice(null);
                  setSearch("");
                }}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                Clear
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="🔍 Search by SKU, product name, brand, shelf bin (e.g. PEN-BLU, Pilot, Rack A-1)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/70 pl-10 pr-4 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stockStatus}
            onChange={(e) => setStockStatus(e.target.value)}
            className="rounded-lg border border-slate-200 bg-slate-50/50 px-3 py-2 text-xs font-medium text-slate-700 focus:bg-white focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="ALL">All Stock Statuses</option>
            <option value="HEALTHY">Healthy (In Stock)</option>
            <option value="LOW_STOCK">Low Stock (≤ Reorder)</option>
            <option value="OUT_OF_STOCK">Out of Stock (0)</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-800">
            <thead className="bg-slate-50 text-xs font-extrabold text-slate-700 uppercase border-b border-slate-200">
              <tr>
                <th className="py-3.5 px-4">🏷️ SKU / Code</th>
                <th className="py-3.5 px-4">📦 Product Name</th>
                <th className="py-3.5 px-4">📁 Category</th>
                <th className="py-3.5 px-4">💵 Selling Price</th>
                <th className="py-3.5 px-4">📊 Stock Available</th>
                <th className="py-3.5 px-4">⚠️ Reorder Floor</th>
                <th className="py-3.5 px-4">📍 Shelf Location</th>
                <th className="py-3.5 px-4">🚦 Stock Status</th>
                <th className="py-3.5 px-4 text-right">⚙️ {isCashier ? "Shelf Info" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-slate-400 font-medium text-base">
                    🔍 No supermarket products matched your search/filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isOutOfStock = p.currentStock <= 0;
                  const isLow = p.currentStock > 0 && p.currentStock <= p.reorderLevel;

                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-blue-600">{p.sku}</td>
                      <td className="py-3.5 px-4">
                        <span className="font-extrabold text-slate-900 block text-sm">{p.name}</span>
                        {p.brand && <span className="text-xs text-slate-500 font-medium">{p.brand}</span>}
                        {p.expiryDate && (() => {
                          const daysLeft = Math.ceil(
                            (new Date(p.expiryDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                          );
                          const isUrgent = daysLeft <= 5;
                          const isSoon = daysLeft <= 14;
                          return (
                            <span
                              className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                                isUrgent
                                  ? "bg-rose-100 text-rose-800"
                                  : isSoon
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-slate-100 text-slate-600"
                              }`}
                            >
                              Exp: {new Date(p.expiryDate).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                              {daysLeft <= 0 ? " (EXPIRED)" : isSoon ? ` (${daysLeft}d left)` : ""}
                            </span>
                          );
                        })()}
                      </td>
                      <td className="py-3.5 px-4 text-slate-700 font-medium">{p.category?.name}</td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-slate-900 text-base">
                        ₹{p.sellingPrice.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`font-black text-base ${
                            isOutOfStock
                              ? "text-rose-600"
                              : isLow
                              ? "text-amber-600"
                              : "text-emerald-700"
                          }`}
                        >
                          {p.currentStock}
                        </span>{" "}
                        <span className="text-xs text-slate-500 font-medium">units</span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 font-medium">{p.reorderLevel} units</td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-mono font-bold text-slate-800 border border-slate-200">
                          <MapPin className="h-3.5 w-3.5 text-blue-500" />
                          {p.shelfLocation || "Floor Display"}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold shadow-2xs ${
                            isOutOfStock
                              ? "bg-rose-100 text-rose-800 border border-rose-200"
                              : isLow
                              ? "bg-amber-100 text-amber-800 border border-amber-200"
                              : "bg-emerald-100 text-emerald-800 border border-emerald-200"
                          }`}
                        >
                          <span>{isOutOfStock ? "🔴" : isLow ? "🟡" : "🟢"}</span>
                          <span>{isOutOfStock ? "Out of Stock" : isLow ? "Low Stock" : "In Stock"}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {!isCashier ? (
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openEditModal(p)}
                              className="rounded-lg p-2 text-slate-600 hover:bg-blue-50 hover:text-blue-600 border border-transparent hover:border-blue-200 transition"
                              title="Edit Product"
                            >
                              <Edit className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => handleDeactivate(p.id, p.name)}
                              className="rounded-lg p-2 text-slate-600 hover:bg-rose-50 hover:text-rose-600 border border-transparent hover:border-rose-200 transition"
                              title="Deactivate Product"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded">
                            📍 {p.shelfLocation || "Floor"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Package className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">
                  {isEditing ? "Edit Supermarket Product" : "Add New Supermarket Product"}
                </h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 flex items-center gap-2 rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700">
                <AlertTriangle className="h-4 w-4 flex-shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Barcode / SKU */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Barcode / SKU Code <span className="text-rose-500">* (Unique)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Scan barcode or enter e.g. PEN-BLU-025"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setScannerMode("form");
                        setIsScannerOpen(true);
                      }}
                      title="Scan barcode with camera"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-slate-50 hover:bg-slate-100 px-2.5 py-2 text-xs font-semibold text-slate-700"
                    >
                      <Camera className="h-3.5 w-3.5 text-blue-600" />
                      <span>Scan</span>
                    </button>
                  </div>
                </div>

                {/* Name */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Product Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Retractable Ballpoint Pen Blue"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Category <span className="text-rose-500">*</span>
                  </label>
                  <select
                    required
                    value={formData.categoryId}
                    onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Select Category</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Supplier */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Supplier</label>
                  <select
                    value={formData.supplierId}
                    onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  >
                    <option value="">Select Supplier</option>
                    {suppliers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} ({s.leadTimeDays}d lead)
                      </option>
                    ))}
                  </select>
                </div>

                {/* Brand */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Brand / Model</label>
                  <input
                    type="text"
                    placeholder="e.g. Faber-Castell / Camlin"
                    value={formData.brand}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Shelf Location */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Shelf / Bin Location</label>
                  <input
                    type="text"
                    placeholder="e.g. A2-04"
                    value={formData.shelfLocation}
                    onChange={(e) => setFormData({ ...formData, shelfLocation: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Cost Price */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cost Price (₹)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={formData.costPrice}
                    onChange={(e) => setFormData({ ...formData, costPrice: parseFloat(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Selling Price */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Selling Price (₹)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    required
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: parseFloat(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Initial Stock (Only editable on create) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isEditing ? "Current Stock (Read-only)" : "Initial Stock"}
                  </label>
                  <input
                    type="number"
                    disabled={isEditing}
                    min="0"
                    value={formData.currentStock}
                    onChange={(e) => setFormData({ ...formData, currentStock: parseInt(e.target.value) })}
                    className={`w-full rounded-lg border px-3 py-2 text-xs ${
                      isEditing ? "bg-slate-100 border-slate-200 text-slate-500" : "border-slate-300 text-slate-800"
                    }`}
                  />
                </div>

                {/* Reorder Level */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Reorder Point</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.reorderLevel}
                    onChange={(e) => setFormData({ ...formData, reorderLevel: parseInt(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Lead Time Days */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Supplier Lead Time (Days)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.leadTimeDays}
                    onChange={(e) => setFormData({ ...formData, leadTimeDays: parseInt(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Max Stock Capacity */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Max Shelf Capacity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.maxStock}
                    onChange={(e) => setFormData({ ...formData, maxStock: parseInt(e.target.value) })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                {/* Expiry Date (Dairy / Grains / Perishables) */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Expiry / Best Before Date <span className="text-slate-400 font-normal">(Dairy &amp; Grains)</span>
                  </label>
                  <input
                    type="date"
                    value={formData.expiryDate}
                    onChange={(e) => setFormData({ ...formData, expiryDate: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="rounded-lg bg-blue-600 hover:bg-blue-700 px-5 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
                >
                  {isSaving ? "Saving..." : isEditing ? "Update Product" : "Create Product"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <BarcodeScannerModal
        isOpen={isScannerOpen}
        title={scannerMode === "form" ? "Scan Barcode for New Product" : "Scan Product Barcode"}
        onClose={() => setIsScannerOpen(false)}
        onDetected={handleBarcodeDetected}
      />
    </div>
  );
};
