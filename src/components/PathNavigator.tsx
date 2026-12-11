"use client";

import React from "react";
import { ChevronRight, Home } from "lucide-react";
import { findNavLocation } from "@/lib/navigation";

interface PathNavigatorProps {
  currentTab: string;
  activeRole: "ADMIN" | "CASHIER";
  onSelectTab: (tab: string) => void;
  alertCount: number;
  recommendationCount: number;
}

export const PathNavigator: React.FC<PathNavigatorProps> = ({
  currentTab,
  activeRole,
  onSelectTab,
  alertCount,
  recommendationCount,
}) => {
  const { category, item } = findNavLocation(currentTab, activeRole);
  if (!category || !item) return null;

  const homeTab = activeRole === "CASHIER" ? "pos" : "dashboard";

  const getBadge = (id: string) => {
    if (id === "alerts" && alertCount > 0) {
      return { count: alertCount, color: "bg-rose-600 text-white" };
    }
    if (id === "reorder" && recommendationCount > 0) {
      return { count: recommendationCount, color: "bg-blue-600 text-white" };
    }
    return null;
  };

  return (
    <div className="mb-6 rounded-2xl border border-slate-200 bg-white px-4 py-3.5 sm:px-5 sm:py-4 shadow-xs">
      {/* Breadcrumb Path */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-1.5 text-sm text-slate-500"
      >
        <button
          onClick={() => onSelectTab(homeTab)}
          className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition"
        >
          <Home className="h-4 w-4 text-slate-400" />
          <span>Store</span>
        </button>

        <ChevronRight className="h-4 w-4 text-slate-300 flex-shrink-0" />

        <button
          onClick={() => onSelectTab(category.items[0].id)}
          className="rounded-lg px-2 py-1 font-semibold text-slate-700 hover:bg-slate-100 hover:text-slate-900 transition"
        >
          {category.title}
        </button>

        <ChevronRight className="h-4 w-4 text-slate-300 flex-shrink-0" />

        <span className="rounded-lg bg-blue-50 px-2.5 py-1 font-bold text-blue-700 border border-blue-200/70">
          {item.label}
        </span>
      </nav>

      {/* Plain-English Page Hint */}
      <p className="mt-1.5 px-2 text-sm text-slate-600">{item.description}</p>

      {/* Sub-Category Switcher Pills */}
      {category.items.length > 1 && (
        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400 mr-1">
            In {category.title}:
          </span>
          {category.items.map((sub) => {
            const isActive = sub.id === currentTab;
            const badge = getBadge(sub.id);

            return (
              <button
                key={sub.id}
                onClick={() => onSelectTab(sub.id)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                  isActive
                    ? "bg-blue-600 text-white shadow-xs"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200/80 hover:text-slate-900"
                }`}
              >
                <span>{sub.label}</span>
                {badge && (
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-xs font-bold ${
                      isActive ? "bg-white/25 text-white" : badge.color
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
};

