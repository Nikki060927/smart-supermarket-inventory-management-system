"use client";

import React, { useState } from "react";
import {
  Bell,
  RotateCcw,
  ShieldCheck,
  ShoppingCart,
  CheckCircle2,
  LogOut,
  Menu,
  BookOpen,
  Plus,
  X,
} from "lucide-react";

interface HeaderProps {
  currentTab: string;
  activeRole: "ADMIN" | "CASHIER";
  currentUser: {
    id: string;
    username: string;
    fullName: string;
    role: "ADMIN" | "CASHIER";
    email?: string;
  } | null;
  onRoleChange: (role: "ADMIN" | "CASHIER") => void;
  onLogout: () => void;
  alertCount: number;
  onNavigateTab: (tab: string) => void;
  onRefreshData?: () => void;
  onOpenMenu?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentTab,
  activeRole,
  currentUser,
  onRoleChange,
  onLogout,
  alertCount,
  onNavigateTab,
  onRefreshData,
  onOpenMenu,
}) => {
  const [isResetting, setIsResetting] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const handleResetDemoData = async () => {
    setConfirmingReset(false);
    setIsResetting(true);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        showToast("ok", "Sample data restored");
        if (onRefreshData) onRefreshData();
      } else {
        showToast("err", data.error || "Reset failed");
      }
    } catch {
      showToast("err", "Could not reset demo data");
    } finally {
      setIsResetting(false);
    }
  };

  const isCashier = activeRole === "CASHIER";

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 sm:px-6 h-16">
      {/* Left: Mobile Menu + Brand Identity */}
      <div className="flex items-center gap-3 min-w-0">
        {onOpenMenu && (
          <button
            onClick={onOpenMenu}
            aria-label="Open menu"
            className="lg:hidden rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
          >
            <Menu className="h-5 w-5" />
          </button>
        )}

        <div
          onClick={() => onNavigateTab(isCashier ? "pos" : "dashboard")}
          className="flex items-center gap-3 cursor-pointer min-w-0"
        >
          <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                FreshMart Supermarket &amp; General Store
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Online
              </span>
            </div>
            <p className="hidden md:block text-xs text-slate-500 truncate">
              Smart Inventory, POS Billing &amp; Replenishment
            </p>
          </div>
        </div>
      </div>

      {/* Right Controls */}
      <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
        {/* Inline Toast Feedback */}
        {toast && (
          <div
            className={`hidden xl:flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold animate-fade-in border ${
              toast.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                : "bg-rose-50 border-rose-200 text-rose-800"
            }`}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{toast.text}</span>
          </div>
        )}

        {/* Quick "+ New Bill" CTA when outside POS */}
        {currentTab !== "pos" && (
          <button
            onClick={() => onNavigateTab("pos")}
            className="hidden sm:flex items-center gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-sm font-semibold text-white shadow-xs transition active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>New Bill</span>
          </button>
        )}

        {/* Inline Confirm Demo Reset */}
        {confirmingReset ? (
          <div className="hidden md:flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs">
            <span className="font-semibold text-amber-900">Reset sample data?</span>
            <button
              onClick={handleResetDemoData}
              className="rounded-md bg-amber-600 hover:bg-amber-700 px-2 py-0.5 font-semibold text-white"
            >
              Yes
            </button>
            <button
              onClick={() => setConfirmingReset(false)}
              className="rounded-md p-0.5 text-slate-500 hover:bg-amber-100"
              aria-label="Cancel reset"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirmingReset(true)}
            disabled={isResetting}
            title="Restore sample dataset"
            className="hidden md:flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition disabled:opacity-50"
          >
            <RotateCcw className={`h-3.5 w-3.5 text-slate-500 ${isResetting ? "animate-spin" : ""}`} />
            <span>{isResetting ? "Resetting..." : "Reset Demo"}</span>
          </button>
        )}

        {/* Alerts Bell */}
        <button
          onClick={() => onNavigateTab("alerts")}
          className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 transition"
          title="View Low Stock Alerts"
          aria-label="View Low Stock Alerts"
        >
          <Bell className="h-4 w-4" />
          {alertCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white">
              {alertCount}
            </span>
          )}
        </button>

        {/* Role Switcher */}
        <div className="flex items-center rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-sm">
          <button
            onClick={() => onRoleChange("ADMIN")}
            title="Switch to Store Owner / Admin view"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              activeRole === "ADMIN"
                ? "bg-white text-blue-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>Admin</span>
          </button>
          <button
            onClick={() => onRoleChange("CASHIER")}
            title="Switch to Counter Cashier view"
            className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-semibold transition ${
              activeRole === "CASHIER"
                ? "bg-white text-emerald-700 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ShoppingCart className="h-3.5 w-3.5" />
            <span>Cashier</span>
          </button>
        </div>

        {/* User & Sign Out */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <div className="hidden xl:block text-right">
            <div className="text-xs font-semibold text-slate-900 leading-tight">
              {currentUser?.fullName || (isCashier ? "staff" : "admin")}
            </div>
            <div className="text-[11px] text-slate-500">
              {isCashier ? "Cashier" : "Owner"}
            </div>
          </div>

          <button
            onClick={onLogout}
            title="Sign out"
            className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
