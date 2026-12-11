"use client";

import React, { useState, useEffect } from "react";
import { Settings, Save, RotateCcw, CheckCircle2, ShieldAlert, Store, Sliders } from "lucide-react";

export const SettingsView: React.FC = () => {
  const [settings, setSettings] = useState<any>({
    STORE_NAME: "FreshMart Supermarket & General Store",
    STORE_ADDRESS: "Plot 24, Main Market Road, City Centre",
    STORE_PHONE: "+91 98765 43210",
    STORE_EMAIL: "support@freshmartstore.com",
    STORE_GSTIN: "27AABCP1234F1Z8",
    CURRENCY_SYMBOL: "₹",
    DEFAULT_TAX_RATE: "5.0",
    SERVICE_LEVEL_Z: "1.65",
  });

  const [isSaving, setIsSaving] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [message, setMessage] = useState<{ text: string; isError?: boolean } | null>(null);

  const fetchSettings = async () => {
    try {
      const res = await fetch("/api/settings");
      const json = await res.json();
      if (res.ok && json.settings) {
        setSettings((prev: any) => ({ ...prev, ...json.settings }));
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setMessage(null);
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ settings }),
      });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: "Store settings saved successfully!" });
      } else {
        setMessage({ text: data.error || "Failed to save settings.", isError: true });
      }
    } catch {
      setMessage({ text: "Network error saving settings.", isError: true });
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetData = async () => {
    if (
      !confirm(
        "Are you sure you want to reset the database to the realistic sample supermarket dataset? This resets products, departments, 90 days of sales history, events, and audit logs."
      )
    ) {
      return;
    }

    setIsResetting(true);
    setMessage(null);
    try {
      const res = await fetch("/api/demo/reset", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setMessage({ text: "Database successfully reset to default FreshMart Supermarket dataset!" });
        fetchSettings();
      } else {
        setMessage({ text: data.error || "Reset failed.", isError: true });
      }
    } catch {
      setMessage({ text: "Network error during demo reset.", isError: true });
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-lg font-bold text-slate-900">Store Settings & Business Rules</h2>
        <p className="text-xs text-slate-500">
          Configure business details, regulatory GSTIN, default tax rates, statistical safety stock parameters, and sample datasets.
        </p>
      </div>

      {message && (
        <div
          className={`flex items-center gap-2 rounded-xl p-3 text-xs ${
            message.isError
              ? "bg-rose-50 border border-rose-200 text-rose-800"
              : "bg-emerald-50 border border-emerald-200 text-emerald-800"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 flex-shrink-0" />
          <span>{message.text}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Store Profile Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-900 font-bold text-sm">
            <Store className="h-4 w-4 text-blue-600" />
            Store Retail Identity & POS Receipt Header
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Store Legal Name</label>
              <input
                type="text"
                value={settings.STORE_NAME}
                onChange={(e) => setSettings({ ...settings, STORE_NAME: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-semibold focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">GSTIN / Tax ID</label>
              <input
                type="text"
                value={settings.STORE_GSTIN}
                onChange={(e) => setSettings({ ...settings, STORE_GSTIN: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-mono focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Contact Phone</label>
              <input
                type="text"
                value={settings.STORE_PHONE}
                onChange={(e) => setSettings({ ...settings, STORE_PHONE: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Official Email</label>
              <input
                type="email"
                value={settings.STORE_EMAIL}
                onChange={(e) => setSettings({ ...settings, STORE_EMAIL: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1">Physical Address</label>
              <input
                type="text"
                value={settings.STORE_ADDRESS}
                onChange={(e) => setSettings({ ...settings, STORE_ADDRESS: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Business Rules & Forecasting Parameters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-slate-900 font-bold text-sm">
            <Sliders className="h-4 w-4 text-indigo-600" />
            Decision-Support & Financial Parameters
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1">Currency Symbol</label>
              <input
                type="text"
                value={settings.CURRENCY_SYMBOL}
                onChange={(e) => setSettings({ ...settings, CURRENCY_SYMBOL: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-bold text-center focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Default Sales Tax (GST %)</label>
              <input
                type="number"
                step="0.1"
                value={settings.DEFAULT_TAX_RATE}
                onChange={(e) => setSettings({ ...settings, DEFAULT_TAX_RATE: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-bold text-center focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">Safety Stock Z-Score</label>
              <input
                type="number"
                step="0.05"
                value={settings.SERVICE_LEVEL_Z}
                onChange={(e) => setSettings({ ...settings, SERVICE_LEVEL_Z: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 font-bold text-center focus:border-blue-500 focus:outline-none"
              />
              <span className="text-[10px] text-slate-400 block mt-0.5 text-center">1.65 = 95% service level</span>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="flex items-center gap-2 rounded-xl bg-blue-600 hover:bg-blue-700 px-5 py-2.5 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {isSaving ? "Saving..." : "Save Configuration"}
            </button>
          </div>
        </div>
      </form>

      {/* Demo Dataset Control Card */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/50 p-5 shadow-sm space-y-3">
        <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
          <ShieldAlert className="h-4 w-4 text-amber-600" />
          Supermarket Demo Dataset Manager
        </div>
        <p className="text-xs text-amber-800 leading-relaxed">
          Need to test the complete application workflow from a clean baseline? Click below to restore the realistic
          supermarket catalog (dairy, staples, snacks, household, personal care, and stationery), 90 days of sales history, and audit logs.
        </p>
        <div>
          <button
            onClick={handleResetData}
            disabled={isResetting}
            className="flex items-center gap-2 rounded-xl bg-amber-600 hover:bg-amber-700 px-4 py-2 text-xs font-bold text-white shadow-sm transition active:scale-95 disabled:opacity-50"
          >
            <RotateCcw className={`h-4 w-4 ${isResetting ? "animate-spin" : ""}`} />
            {isResetting ? "Restoring Dataset..." : "Reset to Realistic Sample Dataset"}
          </button>
        </div>
      </div>
    </div>
  );
};
