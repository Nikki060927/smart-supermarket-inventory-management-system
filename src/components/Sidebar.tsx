"use client";

import React, { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  Layers,
  Truck,
  ArrowLeftRight,
  AlertOctagon,
  TrendingUp,
  CalendarDays,
  Sparkles,
  Sliders,
  BarChart3,
  FileSpreadsheet,
  ScrollText,
  Settings,
  X,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Wallet,
  Boxes,
  BellRing,
  PieChart,
} from "lucide-react";
import { findNavLocation, getVisibleCategories } from "@/lib/navigation";

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  alertCount: number;
  recommendationCount: number;
  activeRole: "ADMIN" | "CASHIER";
  isOpen?: boolean;
  onClose?: () => void;
}

const ITEM_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  pos: ShoppingCart,
  dashboard: LayoutDashboard,
  products: Package,
  inventory: ArrowLeftRight,
  categories: Layers,
  suppliers: Truck,
  alerts: AlertOctagon,
  reorder: Sparkles,
  forecasting: TrendingUp,
  events: CalendarDays,
  simulation: Sliders,
  analytics: BarChart3,
  reports: FileSpreadsheet,
  audit: ScrollText,
  settings: Settings,
};

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  "billing-overview": Wallet,
  "inventory-stock": Boxes,
  "alerts-planning": BellRing,
  "reports-settings": PieChart,
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  onSelectTab,
  alertCount,
  recommendationCount,
  activeRole,
  isOpen = false,
  onClose,
}) => {
  const isCashier = activeRole === "CASHIER";
  const visibleCategories = getVisibleCategories(activeRole);
  const { category: activeCategory } = findNavLocation(currentTab, activeRole);

  // Keep only the active main category expanded by default to avoid overwhelming the user
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>(() => ({
    [activeCategory?.id || "billing-overview"]: true,
  }));

  // Automatically expand the category containing the active tab when navigation changes
  useEffect(() => {
    if (activeCategory?.id) {
      setExpandedIds((prev) => ({ ...prev, [activeCategory.id]: true }));
    }
  }, [activeCategory?.id]);

  const toggleCategory = (catId: string) => {
    setExpandedIds((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const handleSelect = (tabId: string) => {
    onSelectTab(tabId);
    if (onClose) onClose();
  };

  const getItemBadge = (id: string) => {
    if (id === "alerts" && alertCount > 0) {
      return { count: alertCount, color: "bg-rose-600" };
    }
    if (id === "reorder" && recommendationCount > 0) {
      return { count: recommendationCount, color: "bg-blue-600" };
    }
    return undefined;
  };

  const getCategoryBadge = (catId: string) => {
    if (catId === "alerts-planning") {
      const total = alertCount + (isCashier ? 0 : recommendationCount);
      if (total > 0) return total;
    }
    return undefined;
  };

  const navContent = (
    <div className="flex flex-col justify-between h-full">
      <div className="p-4 space-y-3 overflow-y-auto">
        {/* Mobile Drawer Header */}
        <div className="flex items-center justify-between lg:hidden pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-base">
            <BookOpen className="h-5 w-5 text-blue-600" />
            <span>Store Menu</span>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              aria-label="Close navigation menu"
              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="px-2 pb-1 text-xs font-bold uppercase tracking-wider text-slate-400">
          Main Sections ({visibleCategories.length})
        </div>

        {/* 4 Main Collapsible Categories */}
        <div className="space-y-2">
          {visibleCategories.map((cat) => {
            const CatIcon = CATEGORY_ICONS[cat.id] || Boxes;
            const isExpanded = !!expandedIds[cat.id];
            const isCategoryActive = activeCategory?.id === cat.id;
            const catBadge = getCategoryBadge(cat.id);

            return (
              <div
                key={cat.id}
                className={`rounded-2xl border transition-colors ${
                  isCategoryActive
                    ? "border-blue-200 bg-blue-50/40"
                    : "border-slate-200/80 bg-white"
                }`}
              >
                {/* Main Category Header Button */}
                <button
                  onClick={() => toggleCategory(cat.id)}
                  className="flex w-full items-center justify-between gap-2 px-3.5 py-3 text-left rounded-2xl hover:bg-slate-50/80 transition"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <CatIcon
                      className={`h-5 w-5 flex-shrink-0 ${
                        isCategoryActive ? "text-blue-600" : "text-slate-500"
                      }`}
                    />
                    <span
                      className={`text-sm font-bold truncate ${
                        isCategoryActive ? "text-blue-900" : "text-slate-800"
                      }`}
                    >
                      {cat.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    {!isExpanded && catBadge !== undefined && (
                      <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 text-xs font-bold text-white">
                        {catBadge}
                      </span>
                    )}
                    {isExpanded ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </button>

                {/* Sub-Category Items */}
                {isExpanded && (
                  <div className="px-2 pb-2.5 pt-0.5 space-y-1">
                    {cat.items.map((item) => {
                      const Icon = ITEM_ICONS[item.id] || Package;
                      const isActive = currentTab === item.id;
                      const badge = getItemBadge(item.id);

                      return (
                        <button
                          key={item.id}
                          onClick={() => handleSelect(item.id)}
                          className={`group flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[15px] font-medium transition-all ${
                            isActive
                              ? "bg-blue-600 text-white font-semibold shadow-xs"
                              : item.highlight
                              ? "text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 font-semibold border border-emerald-200/70"
                              : "text-slate-700 hover:bg-white hover:text-slate-900"
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Icon
                              className={`h-4 w-4 flex-shrink-0 transition-colors ${
                                isActive
                                  ? "text-white"
                                  : item.highlight
                                  ? "text-emerald-600"
                                  : "text-slate-400 group-hover:text-slate-700"
                              }`}
                            />
                            <span className="truncate">{item.label}</span>
                          </div>

                          {badge !== undefined && (
                            <span
                              className={`flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                                isActive
                                  ? "bg-white/25 text-white"
                                  : `${badge.color} text-white`
                              }`}
                            >
                              {badge.count}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mode Hint Footer */}
      <div className="p-4 m-3 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-600">
        <div className="flex items-center justify-between font-semibold text-slate-800 mb-1">
          <span>{isCashier ? "Cashier View" : "Owner / Admin View"}</span>
          <span
            className={`h-2.5 w-2.5 rounded-full ${
              isCashier ? "bg-emerald-500" : "bg-blue-600"
            }`}
          />
        </div>
        <p className="text-xs leading-snug text-slate-500">
          {isCashier
            ? "Simplified counter mode for fast billing and stock lookup."
            : "Full store controls, forecasts, and reorder approvals."}
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden lg:flex w-72 flex-shrink-0 border-r border-slate-200 bg-white flex-col h-[calc(100vh-65px)] sticky top-[65px]">
        {navContent}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={onClose}
          />
          <aside className="relative z-10 w-80 max-w-[85vw] bg-white h-full shadow-xl border-r border-slate-200">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
};
