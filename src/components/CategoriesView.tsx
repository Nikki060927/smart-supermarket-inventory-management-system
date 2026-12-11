"use client";

import React, { useState, useEffect } from "react";
import {
  Layers,
  Plus,
  X,
  IndianRupee,
  Boxes,
  ArrowLeft,
  ChevronRight,
  Search,
  MapPin,
} from "lucide-react";

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  DAIRY: "/images/categories/dairy.svg",
  STAPLES: "/images/categories/staples.svg",
  SNACKS: "/images/categories/snacks.svg",
  CARE: "/images/categories/care.svg",
  HOME: "/images/categories/home.svg",
  STAT: "/images/categories/stat.svg",
};

function getCategoryImage(code?: string) {
  if (!code) return "/images/categories/default.svg";
  return CATEGORY_IMAGE_MAP[code.toUpperCase()] || "/images/categories/default.svg";
}

export const CategoriesView: React.FC = () => {
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [productSearch, setProductSearch] = useState("");

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: "", code: "", description: "" });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const fetchCategories = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/categories");
      const data = await res.json();
      if (res.ok) setCategories(data.categories || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!formData.name.trim() || !formData.code.trim()) {
      setError("Name and Code are required.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to create category.");
        return;
      }

      setIsModalOpen(false);
      setFormData({ name: "", code: "", description: "" });
      fetchCategories();
    } catch {
      setError("Network error creating category.");
    } finally {
      setIsSaving(false);
    }
  };

  const selectedCategory = categories.find((c) => c.id === selectedCategoryId) || null;
  const filteredCategoryProducts = (selectedCategory?.products || []).filter((p: any) => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.brand && p.brand.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            Supermarket Departments &amp; Categories
          </h2>
          <p className="text-sm text-slate-500">
            Click any department card to view all products, shelf spots, and stock levels inside it.
          </p>
        </div>

        <button
          onClick={() => {
            setError(null);
            setFormData({ name: "", code: "", description: "" });
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition active:scale-95"
        >
          <Plus className="h-4 w-4" />
          Add Category
        </button>
      </div>

      {/* Drill-down: Products inside Selected Category */}
      {selectedCategory ? (
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <img
                  src={getCategoryImage(selectedCategory.code)}
                  alt={selectedCategory.name}
                  className="h-20 w-28 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                />
                <div>
                  <button
                    onClick={() => {
                      setSelectedCategoryId(null);
                      setProductSearch("");
                    }}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 mb-1"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    <span>Back to All Categories</span>
                  </button>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-900">{selectedCategory.name}</h3>
                    <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-mono font-bold text-blue-700">
                      {selectedCategory.code}
                    </span>
                  </div>
                  <p className="text-sm text-slate-500 mt-0.5">
                    {selectedCategory.productCount} products • {selectedCategory.totalUnits} units on shelf • ₹
                    {selectedCategory.totalValuation?.toLocaleString("en-IN")} total value
                  </p>
                </div>
              </div>

              <div className="relative w-full md:w-72">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => setProductSearch(e.target.value)}
                  placeholder="Search inside this category..."
                  className="w-full rounded-xl border border-slate-300 pl-10 pr-3 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Product Cards Inside Selected Category */}
          {filteredCategoryProducts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              No products found in this category.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCategoryProducts.map((p: any) => {
                const isOut = p.currentStock <= 0;
                const isLow = p.currentStock > 0 && p.currentStock <= p.reorderLevel;

                return (
                  <div
                    key={p.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs flex gap-3.5 items-start"
                  >
                    <img
                      src={getCategoryImage(selectedCategory.code)}
                      alt={p.name}
                      className="h-16 w-20 rounded-xl object-cover border border-slate-200 flex-shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm font-bold text-slate-900 leading-snug">
                          {p.name}
                        </h4>
                        <span className="text-sm font-bold text-slate-900 flex-shrink-0">
                          ₹{p.sellingPrice}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {p.brand || "Store Brand"} • <span className="font-mono">{p.sku}</span>
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            isOut
                              ? "bg-rose-100 text-rose-800"
                              : isLow
                              ? "bg-amber-100 text-amber-800"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {p.currentStock} in stock
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                          <MapPin className="h-3.5 w-3.5 text-blue-500" />
                          {p.shelfLocation || "Floor"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : (
        /* Grid of Categories with Product Images */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-sm text-slate-500">
              Loading supermarket categories...
            </div>
          ) : (
            categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedCategoryId(c.id)}
                className="text-left rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs hover:border-blue-400 hover:shadow-md transition flex flex-col justify-between group"
              >
                {/* Category Product Illustration Banner */}
                <div className="relative h-36 w-full bg-slate-50 border-b border-slate-100 overflow-hidden">
                  <img
                    src={getCategoryImage(c.code)}
                    alt={c.name}
                    className="h-full w-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                  <span className="absolute top-3 left-3 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-mono font-bold text-blue-700 border border-slate-200 shadow-2xs">
                    {c.code}
                  </span>
                  <span className="absolute top-3 right-3 rounded-full bg-slate-900/80 px-2.5 py-1 text-xs font-semibold text-white">
                    {c.productCount} items
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between w-full">
                  <div>
                    <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                      {c.name}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500 line-clamp-2">
                      {c.description || "General supermarket department."}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-slate-50 p-2">
                      <span className="text-[11px] text-slate-400 block font-semibold">ON SHELF</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                        <Boxes className="h-3.5 w-3.5 text-slate-500" />
                        {c.totalUnits} units
                      </span>
                    </div>
                    <div className="rounded-lg bg-slate-50 p-2">
                      <span className="text-[11px] text-slate-400 block font-semibold">VALUATION</span>
                      <span className="font-bold text-emerald-700 flex items-center gap-0.5 mt-0.5">
                        <IndianRupee className="h-3.5 w-3.5" />
                        {c.totalValuation?.toLocaleString("en-IN")}
                      </span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end text-xs font-bold text-blue-600">
                    <span>View products inside</span>
                    <ChevronRight className="h-4 w-4 ml-0.5" />
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}

      {/* Add Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-fade-in">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-blue-600" />
                <h3 className="text-base font-bold text-slate-900">Add Category</h3>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded-lg bg-rose-50 border border-rose-200 p-2.5 text-xs text-rose-700">
                {error}
              </div>
            )}

            <form onSubmit={handleCreate} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Category Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Frozen Foods"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Category Code <span className="text-rose-500">* (Unique)</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. FROZEN"
                  value={formData.code}
                  onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono font-bold text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={2}
                  placeholder="Items included in this department..."
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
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
                  {isSaving ? "Saving..." : "Create Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
