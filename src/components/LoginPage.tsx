"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  ShoppingCart,
  Package,
  Lock,
  User,
  ArrowRight,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  BookOpen,
} from "lucide-react";

interface LoginPageProps {
  onLoginSuccess: (user: {
    id: string;
    username: string;
    fullName: string;
    role: "ADMIN" | "CASHIER";
    email?: string;
  }) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onLoginSuccess }) => {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Login failed. Please check your username and password.");
      }

      localStorage.setItem("stationery_user_session", JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Could not sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async (role: "ADMIN" | "STAFF" | "USER1" | "CASHIER") => {
    setLoading(true);
    setError(null);
    let creds = { username: "admin", password: "admin123" };
    if (role === "STAFF") {
      creds = { username: "staff", password: "staff123" };
    } else if (role === "USER1") {
      creds = { username: "user1", password: "user123" };
    } else if (role === "CASHIER") {
      creds = { username: "cashier", password: "cashier123" };
    }

    setUsername(creds.username);
    setPassword(creds.password);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(creds),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Quick sign-in failed.");
      }

      localStorage.setItem("stationery_user_session", JSON.stringify(data.user));
      onLoginSuccess(data.user);
    } catch (err: any) {
      setError(err.message || "Quick sign-in failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen relative flex flex-col justify-center items-center px-4 py-8 bg-slate-100 bg-cover bg-center bg-no-repeat"
      style={{ backgroundImage: "url('/images/login-bg.svg')" }}
    >
      <div className="absolute inset-0 bg-slate-900/20 backdrop-blur-[2px]" />
      <div className="relative z-10 w-full max-w-lg bg-white/95 rounded-2xl shadow-lg border border-slate-200 p-7 sm:p-9">
        {/* Store Header */}
        <div className="text-center mb-7">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white mb-3 shadow-xs">
            <BookOpen className="h-6 w-6" />
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            FreshMart Supermarket &amp; General Store
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Smart Inventory, POS Billing &amp; Replenishment System
          </p>
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-5 flex items-center gap-2.5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-sm font-medium">
            <AlertCircle className="h-4 w-4 text-rose-600 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Sign In Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Enter username (e.g. admin or staff)"
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full pl-10 pr-11 py-2.5 bg-white border border-slate-300 rounded-xl text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-2.5 p-0.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-xs transition active:scale-[0.99] disabled:opacity-50"
          >
            {loading ? (
              <span className="flex items-center gap-2">
                <span className="h-4 w-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Signing in...
              </span>
            ) : (
              <>
                <span>Sign In</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Quick Demo Access */}
        <div className="relative my-6">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-slate-200" />
          </div>
          <div className="relative flex justify-center text-xs">
            <span className="bg-white px-3 text-slate-500 font-semibold">
              One-Click Demo Access
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => handleQuickLogin("ADMIN")}
            disabled={loading}
            className="flex flex-col items-start p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-blue-50 hover:border-blue-300 text-left transition"
          >
            <div className="flex items-center justify-between w-full mb-1">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Owner
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-blue-100 text-blue-700">
                Admin
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Full store, forecasts &amp; reorders
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin("STAFF")}
            disabled={loading}
            className="flex flex-col items-start p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-left transition"
          >
            <div className="flex items-center justify-between w-full mb-1">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <ShoppingCart className="h-4 w-4 text-emerald-600" />
                Cashier
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700">
                POS
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Fast billing &amp; shelf lookup
            </p>
          </button>

          <button
            type="button"
            onClick={() => handleQuickLogin("USER1")}
            disabled={loading}
            className="flex flex-col items-start p-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-300 text-left transition"
          >
            <div className="flex items-center justify-between w-full mb-1">
              <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Package className="h-4 w-4 text-indigo-600" />
                Operator
              </span>
              <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-700">
                Stock
              </span>
            </div>
            <p className="text-[11px] text-slate-500 leading-snug">
              Stock inward &amp; what-if planner
            </p>
          </button>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] font-medium text-slate-500">
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Fast GST Billing
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" /> Exam Surge Forecasts
          </span>
          <span className="flex items-center gap-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-indigo-600" /> Clear Reorder Reasons
          </span>
        </div>
      </div>
    </div>
  );
};
