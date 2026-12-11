"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Banknote,
  QrCode,
  Receipt,
  Package,
  History,
  X,
} from "lucide-react";
import { ReceiptModal } from "./ReceiptModal";

interface CartItem {
  productId: string;
  sku: string;
  name: string;
  unitPrice: number;
  quantity: number;
  availableStock: number;
}

export const PosView: React.FC = () => {
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [cart, setCart] = useState<CartItem[]>([]);

  // Checkout Form State
  const [discountPercent, setDiscountPercent] = useState<number>(0);
  const [taxPercent, setTaxPercent] = useState<number>(5.0);
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "CARD" | "UPI">("CASH");
  const [customerName, setCustomerName] = useState<string>("");
  const [customerPhone, setCustomerPhone] = useState<string>("");

  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [completedSale, setCompletedSale] = useState<any>(null);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [salesHistory, setSalesHistory] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<{
    type: "ok" | "warn" | "err";
    message: string;
  } | null>(null);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const showNotice = (type: "ok" | "warn" | "err", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => {
      setFeedback((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  // Fetch products & categories
  const loadData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products?status=ACTIVE"),
        fetch("/api/categories"),
      ]);
      const prodData = await prodRes.json();
      const catData = await catRes.json();
      if (prodRes.ok) setProducts(prodData.products || []);
      if (catRes.ok) setCategories(catData.categories || []);
    } catch (err) {
      console.error("POS Data fetch error:", err);
    }
  };

  const loadHistory = async () => {
    try {
      const res = await fetch("/api/pos/history?limit=25");
      const data = await res.json();
      if (res.ok) setSalesHistory(data.sales || []);
    } catch (err) {
      console.error("History fetch error:", err);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (showHistory) loadHistory();
  }, [showHistory]);

  // Cart operations
  const addToCart = (product: any) => {
    if (product.currentStock <= 0) {
      showNotice("warn", `'${product.name}' is currently out of stock.`);
      return;
    }

    const existing = cart.find((item) => item.productId === product.id);
    if (existing && existing.quantity >= product.currentStock) {
      showNotice(
        "warn",
        `Only ${product.currentStock} units of '${product.name}' available in stock.`
      );
      return;
    }

    setCart((prev) => {
      const found = prev.find((item) => item.productId === product.id);
      if (found) {
        return prev.map((item) =>
          item.productId === product.id ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          unitPrice: product.sellingPrice,
          quantity: 1,
          availableStock: product.currentStock,
        },
      ];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    const target = cart.find((item) => item.productId === productId);
    if (target && target.quantity + delta > target.availableStock) {
      showNotice("warn", `Maximum available stock is ${target.availableStock} units.`);
      return;
    }

    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId) {
            const nextQty = item.quantity + delta;
            if (nextQty <= 0) return null;
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setCustomerName("");
    setCustomerPhone("");
    setDiscountPercent(0);
  };

  // Calculations
  const subtotal = cart.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0);
  const discountAmount = Math.round(((subtotal * discountPercent) / 100) * 100) / 100;
  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round(((taxableAmount * taxPercent) / 100) * 100) / 100;
  const grandTotal = Math.round((taxableAmount + taxAmount) * 100) / 100;

  // Checkout Submission
  const handleCheckout = async () => {
    if (cart.length === 0) {
      showNotice("warn", "Add at least one item to complete the bill.");
      return;
    }

    setIsProcessing(true);
    try {
      const res = await fetch("/api/pos/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart,
          subtotal,
          discount: discountAmount,
          tax: taxAmount,
          grandTotal,
          paymentMethod,
          customerName,
          customerPhone,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showNotice("err", data.error || "Could not complete sale.");
        return;
      }

      setCompletedSale(data.sale);
      clearCart();
      loadData();
      showNotice("ok", `Sale completed (${data.sale?.invoiceNo || "Receipt ready"}).`);
    } catch {
      showNotice("err", "Network error while completing checkout.");
    } finally {
      setIsProcessing(false);
    }
  };

  // Filtered catalog
  const filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategory === "ALL" || p.categoryId === selectedCategory;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      q === "" ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.brand && p.brand.toLowerCase().includes(q));
    return matchesCategory && matchesSearch;
  });

  // Press Enter in search bar to quick-add exact SKU or top matching product (ideal for barcode scanners)
  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== "Enter" || !searchQuery.trim()) return;
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    const exactSku = products.find((p) => p.sku.toLowerCase() === q);
    const candidate = exactSku || filteredProducts.find((p) => p.currentStock > 0);
    if (candidate) {
      addToCart(candidate);
      setSearchQuery("");
      searchInputRef.current?.focus();
    } else {
      showNotice("warn", `No in-stock item matched "${searchQuery.trim()}".`);
    }
  };

  return (
    <div className="space-y-4">
      {completedSale && (
        <ReceiptModal sale={completedSale} onClose={() => setCompletedSale(null)} />
      )}

      {/* Top Mode Toggle + Inline Feedback */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistory(false)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              !showHistory
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Billing Counter</span>
          </button>
          <button
            onClick={() => setShowHistory(true)}
            className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              showHistory
                ? "bg-blue-600 text-white shadow-xs"
                : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Past Bills</span>
          </button>
        </div>

        {feedback ? (
          <div
            className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold border animate-fade-in ${
              feedback.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : feedback.type === "warn"
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            {feedback.type === "ok" ? (
              <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 flex-shrink-0" />
            )}
            <span>{feedback.message}</span>
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            Tip: Tap items to add to bill, or scan/type SKU and press <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] font-semibold">Enter</kbd>
          </p>
        )}
      </div>

      {showHistory ? (
        /* History Table View */
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3">Recent Sales &amp; Receipts</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 tabular-nums">
              <thead className="bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase border-y border-slate-200">
                <tr>
                  <th className="py-2.5 px-3">Invoice #</th>
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Items Sold</th>
                  <th className="py-2.5 px-3">Payment</th>
                  <th className="py-2.5 px-3">Total</th>
                  <th className="py-2.5 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesHistory.map((s: any) => (
                  <tr key={s.id} className="hover:bg-slate-50 transition">
                    <td className="py-2.5 px-3 font-mono font-bold text-blue-600">{s.invoiceNo}</td>
                    <td className="py-2.5 px-3 text-slate-500">
                      {new Date(s.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                    <td className="py-2.5 px-3 text-slate-700">{s.customerName || "Walk-in"}</td>
                    <td className="py-2.5 px-3">
                      <span className="font-semibold">{s.items?.length || 0} items</span>{" "}
                      <span className="text-slate-500">
                        ({s.items?.map((i: any) => i.product?.name).slice(0, 2).join(", ")})
                      </span>
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {s.paymentMethod}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-bold text-slate-900">₹{s.grandTotal.toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => setCompletedSale(s)}
                        className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition"
                      >
                        View Bill
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Split Terminal View: Catalog (Left) + Cart & Checkout (Right) */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Product Selection */}
          <div className="lg:col-span-7 space-y-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search item name, SKU, or brand (press Enter to quick-add)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-9 py-2.5 text-sm text-slate-800 placeholder-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-2.5 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* One-Tap Category Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              <button
                onClick={() => setSelectedCategory("ALL")}
                className={`flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedCategory === "ALL"
                    ? "bg-slate-900 text-white"
                    : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                }`}
              >
                All Items ({products.length})
              </button>
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setSelectedCategory(c.id)}
                  className={`flex-shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    selectedCategory === c.id
                      ? "bg-slate-900 text-white"
                      : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>

            {/* Products Grid */}
            {filteredProducts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <Package className="h-8 w-8 mx-auto text-slate-300 mb-2" />
                <p className="text-sm font-semibold text-slate-700">No matching products</p>
                <p className="text-xs text-slate-500 mt-1">Try another keyword or clear category filter.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-[calc(100vh-250px)] overflow-y-auto pr-1 tabular-nums">
                {filteredProducts.map((p) => {
                  const isOutOfStock = p.currentStock <= 0;
                  const isLowStock = p.currentStock > 0 && p.currentStock <= p.reorderLevel;
                  const inCartItem = cart.find((item) => item.productId === p.id);

                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => addToCart(p)}
                      className={`group relative flex flex-col justify-between rounded-2xl border p-3.5 transition-all text-left ${
                        isOutOfStock
                          ? "border-slate-200 bg-slate-50 opacity-55 cursor-not-allowed"
                          : inCartItem
                          ? "border-blue-500 bg-blue-50/40 shadow-xs cursor-pointer"
                          : "border-slate-200 bg-white hover:border-blue-400 hover:shadow-sm cursor-pointer active:scale-[0.98]"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1.5">
                          <span className="font-mono text-[11px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            {p.sku}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                              isOutOfStock
                                ? "bg-rose-100 text-rose-700"
                                : isLowStock
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isOutOfStock ? "Out of stock" : `${p.currentStock} left`}
                          </span>
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-blue-700 transition line-clamp-2">
                          {p.name}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5 truncate">
                          {p.brand || p.category?.name}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-100">
                        <span className="text-base font-bold text-slate-900">
                          ₹{p.sellingPrice.toFixed(2)}
                        </span>
                        {inCartItem ? (
                          <span className="rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
                            {inCartItem.quantity} in bill
                          </span>
                        ) : (
                          <span className="rounded-lg bg-blue-50 group-hover:bg-blue-600 group-hover:text-white p-1.5 text-blue-600 transition">
                            <Plus className="h-4 w-4" />
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right Column: Active Cart & Billing */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between lg:sticky lg:top-20">
            <div>
              {/* Cart Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-200">
                <div className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5 text-blue-600" />
                  <h3 className="text-base font-bold text-slate-900">Current Bill</h3>
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-bold text-blue-800 tabular-nums">
                    {cart.reduce((a, b) => a + b.quantity, 0)}
                  </span>
                </div>
                {cart.length > 0 && (
                  <button
                    onClick={clearCart}
                    className="text-xs font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                )}
              </div>

              {/* Cart Items List */}
              <div className="mt-3 space-y-2 max-h-[240px] overflow-y-auto pr-1 tabular-nums">
                {cart.length === 0 ? (
                  <div className="py-10 text-center text-slate-400">
                    <Package className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-xs font-semibold text-slate-500">Bill is empty</p>
                    <p className="text-[11px] mt-0.5">Tap any product on the left to add it here.</p>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 p-2.5"
                    >
                      <div className="flex-1 pr-2 min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          ₹{item.unitPrice} each • {item.availableStock} max
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        <button
                          onClick={() => updateQuantity(item.productId, -1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.productId, 1)}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-700 hover:bg-slate-100"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                        <span className="w-16 text-right text-xs font-bold text-slate-900">
                          ₹{(item.unitPrice * item.quantity).toFixed(2)}
                        </span>
                        <button
                          onClick={() => removeFromCart(item.productId)}
                          aria-label={`Remove ${item.name}`}
                          className="text-slate-400 hover:text-rose-600 p-1"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Billing Details & Checkout */}
            <div className="pt-3 mt-3 border-t border-slate-200 space-y-3 tabular-nums">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  type="text"
                  placeholder="Customer Name (Optional)"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
                <input
                  type="text"
                  placeholder="Phone (Optional)"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <span className="text-slate-600 font-medium">Discount %</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(Math.max(0, Math.min(100, Number(e.target.value))))}
                    className="w-12 text-right bg-transparent font-bold text-slate-900 focus:outline-none"
                  />
                </label>

                <label className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                  <span className="text-slate-600 font-medium">GST %</span>
                  <input
                    type="number"
                    min="0"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(Math.max(0, Number(e.target.value)))}
                    className="w-12 text-right bg-transparent font-bold text-slate-900 focus:outline-none"
                  />
                </label>
              </div>

              {/* Payment Method */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CASH")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                    paymentMethod === "CASH"
                      ? "border-emerald-500 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-500"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <Banknote className="h-4 w-4" />
                  <span>Cash</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                    paymentMethod === "UPI"
                      ? "border-blue-500 bg-blue-50 text-blue-800 ring-1 ring-blue-500"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <QrCode className="h-4 w-4" />
                  <span>UPI / QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CARD")}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition ${
                    paymentMethod === "CARD"
                      ? "border-indigo-500 bg-indigo-50 text-indigo-800 ring-1 ring-indigo-500"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <CreditCard className="h-4 w-4" />
                  <span>Card</span>
                </button>
              </div>

              {/* Totals */}
              <div className="space-y-1 text-xs font-medium text-slate-600 pt-2 border-t border-slate-100">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-semibold">
                    <span>Discount ({discountPercent}%)</span>
                    <span>-₹{discountAmount.toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>GST ({taxPercent}%)</span>
                  <span>₹{taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-slate-200">
                  <span className="text-sm font-bold text-slate-900">Grand Total</span>
                  <span className="text-xl font-bold text-blue-700">₹{grandTotal.toFixed(2)}</span>
                </div>
              </div>

              {/* Complete Sale Button */}
              <button
                onClick={handleCheckout}
                disabled={cart.length === 0 || isProcessing}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 py-3 text-sm font-bold text-white shadow-xs transition active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Receipt className="h-4 w-4" />
                <span>
                  {isProcessing ? "Completing Sale..." : `Complete Bill • ₹${grandTotal.toFixed(2)}`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
