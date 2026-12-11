"use client";

import React, { useState, useEffect } from "react";
import { Header } from "@/components/Header";
import { Sidebar } from "@/components/Sidebar";
import { PathNavigator } from "@/components/PathNavigator";
import { LoginPage } from "@/components/LoginPage";
import { AccessRestrictedView } from "@/components/AccessRestrictedView";
import { DashboardView } from "@/components/DashboardView";
import { PosView } from "@/components/PosView";
import { ProductsView } from "@/components/ProductsView";
import { CategoriesView } from "@/components/CategoriesView";
import { SuppliersView } from "@/components/SuppliersView";
import { InventoryOpsView } from "@/components/InventoryOpsView";
import { AlertsView } from "@/components/AlertsView";
import { ForecastingView } from "@/components/ForecastingView";
import { EventsCalendarView } from "@/components/EventsCalendarView";
import { ReorderView } from "@/components/ReorderView";
import { SimulationView } from "@/components/SimulationView";
import { AnalyticsView } from "@/components/AnalyticsView";
import { ReportsView } from "@/components/ReportsView";
import { AuditLogsView } from "@/components/AuditLogsView";
import { SettingsView } from "@/components/SettingsView";

interface UserProfile {
  id: string;
  username: string;
  fullName: string;
  role: "ADMIN" | "CASHIER";
  email?: string;
}

export default function Home() {
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(false);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [currentTab, setCurrentTab] = useState<string>("dashboard");
  const [alertCount, setAlertCount] = useState<number>(0);
  const [recommendationCount, setRecommendationCount] = useState<number>(0);
  const [isInitialized, setIsInitialized] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);

  // Restore session from localStorage on initial load
  useEffect(() => {
    try {
      const stored = localStorage.getItem("stationery_user_session");
      if (stored) {
        const user = JSON.parse(stored);
        if (user && user.role) {
          setCurrentUser(user);
          setIsLoggedIn(true);
          if (user.role === "CASHIER") {
            setCurrentTab("pos");
          }
        }
      }
    } catch (e) {
      console.error("Session restoration error:", e);
    } finally {
      setIsInitialized(true);
    }
  }, []);

  const fetchBadgeCounts = async () => {
    try {
      const [alertsRes, reorderRes] = await Promise.all([
        fetch("/api/alerts"),
        fetch("/api/reorder"),
      ]);
      const alertsJson = await alertsRes.json();
      const reorderJson = await reorderRes.json();

      if (alertsRes.ok && alertsJson.summary) {
        setAlertCount(alertsJson.summary.totalActiveAlerts || 0);
      }
      if (reorderRes.ok && reorderJson.count !== undefined) {
        setRecommendationCount(reorderJson.count || 0);
      }
    } catch (err) {
      console.error("Telemetry badge fetch error:", err);
    }
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchBadgeCounts();
    }
  }, [currentTab, isLoggedIn]);

  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    // If cashier logs in, land directly on POS billing terminal
    if (user.role === "CASHIER") {
      setCurrentTab("pos");
    } else {
      setCurrentTab("dashboard");
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // ignore
    }
    localStorage.removeItem("stationery_user_session");
    setCurrentUser(null);
    setIsLoggedIn(false);
  };

  const handleRoleChange = (newRole: "ADMIN" | "CASHIER") => {
    if (!currentUser) return;
    const updatedUser: UserProfile = {
      ...currentUser,
      role: newRole,
      fullName:
        newRole === "ADMIN"
          ? "admin"
          : "staff",
      username: newRole === "ADMIN" ? "admin" : "staff",
    };
    setCurrentUser(updatedUser);
    localStorage.setItem("stationery_user_session", JSON.stringify(updatedUser));

    // If changing to cashier and currently on an admin-only tab, shift to POS
    const adminOnlyTabs = [
      "categories",
      "suppliers",
      "forecasting",
      "events",
      "reorder",
      "simulation",
      "analytics",
      "reports",
      "audit",
      "settings",
    ];
    if (newRole === "CASHIER" && adminOnlyTabs.includes(currentTab)) {
      setCurrentTab("pos");
    }
  };

  // Cashier Role Access Restriction Check
  const isCashier = currentUser?.role === "CASHIER";
  const adminOnlyTabs = [
    "categories",
    "suppliers",
    "forecasting",
    "events",
    "reorder",
    "simulation",
    "analytics",
    "reports",
    "audit",
    "settings",
  ];

  const getModuleTitle = (tab: string) => {
    switch (tab) {
      case "categories":
        return "Categories Management";
      case "suppliers":
        return "Suppliers Directory";
      case "forecasting":
        return "Demand Forecasting";
      case "events":
        return "Seasonal & Rush Events";
      case "reorder":
        return "Reorder Optimization";
      case "simulation":
        return "What-If Simulation";
      case "analytics":
        return "Analytics Suite";
      case "reports":
        return "Reports & CSV Export";
      case "audit":
        return "Audit Ledger";
      case "settings":
        return "Store Settings";
      default:
        return "Administrative Tools";
    }
  };

  const renderView = () => {
    // If cashier tries to access admin-only tab, show access restricted view
    if (isCashier && adminOnlyTabs.includes(currentTab)) {
      return (
        <AccessRestrictedView
          moduleName={getModuleTitle(currentTab)}
          onNavigateTab={(tab) => setCurrentTab(tab)}
        />
      );
    }

    switch (currentTab) {
      case "dashboard":
        return <DashboardView onNavigateTab={(tab) => setCurrentTab(tab)} />;
      case "pos":
        return <PosView />;
      case "products":
        return <ProductsView isCashier={isCashier} />;
      case "categories":
        return <CategoriesView />;
      case "suppliers":
        return <SuppliersView />;
      case "inventory":
        return <InventoryOpsView isCashier={isCashier} />;
      case "alerts":
        return <AlertsView onNavigateTab={(tab) => setCurrentTab(tab)} />;
      case "forecasting":
        return <ForecastingView />;
      case "events":
        return <EventsCalendarView />;
      case "reorder":
        return <ReorderView />;
      case "simulation":
        return <SimulationView />;
      case "analytics":
        return <AnalyticsView />;
      case "reports":
        return <ReportsView />;
      case "audit":
        return <AuditLogsView />;
      case "settings":
        return <SettingsView />;
      default:
        return <DashboardView onNavigateTab={(tab) => setCurrentTab(tab)} />;
    }
  };

  // If not logged in, render the dedicated Login Page
  if (!isLoggedIn) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-base">
      {/* Header */}
      <Header
        currentTab={currentTab}
        activeRole={currentUser?.role || "ADMIN"}
        currentUser={currentUser}
        onRoleChange={handleRoleChange}
        onLogout={handleLogout}
        alertCount={alertCount}
        onNavigateTab={(tab) => setCurrentTab(tab)}
        onRefreshData={fetchBadgeCounts}
        onOpenMenu={() => setSidebarOpen(true)}
      />

      {/* Main Workspace with Sidebar and Content */}
      <div className="flex-1 flex overflow-x-hidden">
        <Sidebar
          currentTab={currentTab}
          onSelectTab={(tab) => setCurrentTab(tab)}
          alertCount={alertCount}
          recommendationCount={recommendationCount}
          activeRole={currentUser?.role || "ADMIN"}
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        />

        <main className="flex-1 min-w-0 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50">
          <div className="max-w-7xl mx-auto">
            <PathNavigator
              currentTab={currentTab}
              activeRole={currentUser?.role || "ADMIN"}
              onSelectTab={(tab) => setCurrentTab(tab)}
              alertCount={alertCount}
              recommendationCount={recommendationCount}
            />
            {renderView()}
          </div>
        </main>
      </div>
    </div>
  );
}
