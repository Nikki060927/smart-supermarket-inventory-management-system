"use client";

import React from "react";
import { ShieldAlert, ArrowLeft, ShoppingCart, LayoutDashboard } from "lucide-react";

interface AccessRestrictedViewProps {
  moduleName: string;
  onNavigateTab: (tab: string) => void;
}

export const AccessRestrictedView: React.FC<AccessRestrictedViewProps> = ({
  moduleName,
  onNavigateTab,
}) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-100 border border-amber-300 text-amber-600 mb-6 shadow-md shadow-amber-500/10">
        <span className="text-4xl">🔒</span>
      </div>

      <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
        Access Restricted
      </h2>

      <p className="mt-2 text-base text-slate-600 max-w-md font-medium">
        The <span className="font-bold text-slate-800">"{moduleName}"</span> module requires <span className="text-blue-700 font-bold">Store Administrator</span> credentials.
      </p>

      <div className="mt-4 p-4 max-w-lg bg-amber-50 rounded-2xl border border-amber-200 text-left text-sm text-amber-900">
        <p className="font-bold flex items-center gap-2 mb-1">
          <span>🛡️</span> Role-Based Privilege Information
        </p>
        <p className="text-xs text-amber-800 leading-relaxed">
          Cashiers have specialized access focused on <strong>Point of Sale (POS) Billing</strong>, <strong>Daily Sales Dashboard</strong>, and <strong>On-Shelf Stock Inquiries</strong> to ensure customer checkout speed and secure financial audit compliance.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={() => onNavigateTab("pos")}
          className="flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-md shadow-blue-500/20 transition active:scale-95"
        >
          <ShoppingCart className="h-4 w-4" />
          <span>Go to POS Billing Terminal</span>
        </button>
        <button
          onClick={() => onNavigateTab("dashboard")}
          className="flex items-center gap-2 px-6 py-3 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 font-bold text-sm shadow-sm transition active:scale-95"
        >
          <LayoutDashboard className="h-4 w-4" />
          <span>Return to Dashboard</span>
        </button>
      </div>
    </div>
  );
};
