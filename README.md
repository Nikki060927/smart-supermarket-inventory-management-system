# Smart Inventory Management and Intelligent Replenishment System for Stationery Stores

[![Next.js](https://img.shields.io/badge/Next.js-14.2_App_Router-black.svg?style=flat&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-18-blue.svg?style=flat&logo=react)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.0-blue.svg?style=flat&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/TailwindCSS-3.4-38B2AC.svg?style=flat&logo=tailwind-css)](https://tailwindcss.com/)
[![Prisma](https://img.shields.io/badge/Prisma-5.22_ORM-2D3748.svg?style=flat&logo=prisma)](https://www.prisma.io/)
[![Build Status](https://img.shields.io/badge/Build-Passing-brightgreen.svg)]()
[![Automated Tests](https://img.shields.io/badge/Tests-96_Passed_/_0_Failed-success.svg)]()

> A full-stack, enterprise-grade inventory and Point-of-Sale (POS) platform integrated with an **Intelligent Decision-Support Layer** specifically engineered for stationery retailers, schools, and academic suppliers. Incorporates time-series sales velocity, day-of-week seasonality, academic calendar multipliers, multi-factor stock-out risk assessment, explainable replenishment recommendations (XAI), What-If scenario simulations, and automated RFC-4180 CSV reporting.

---

## 📑 Table of Contents
1. [Executive System Overview](#1-executive-system-overview)
2. [High-Level System Architecture](#2-high-level-system-architecture)
3. [The 20 Core Application Modules](#3-the-20-core-application-modules)
4. [Intelligent Decision-Support & Research Engine](#4-intelligent-decision-support--research-engine)
   - [A. Data Layer](#a-data-layer)
   - [B. Demand Forecasting Engine](#b-demand-forecasting-engine)
   - [C. Academic Calendar & Event Impact Layer](#c-academic-calendar--event-impact-layer)
   - [D. Multi-Factor Stock-Out Risk Engine](#d-multi-factor-stock-out-risk-engine)
   - [E. Adaptive Replenishment & Reorder Optimization](#e-adaptive-replenishment--reorder-optimization)
   - [F. Explainable AI (XAI) Causal Breakdown](#f-explainable-ai-xai-causal-breakdown)
   - [G. Research Evaluation & Accuracy Metrics](#g-research-evaluation--accuracy-metrics)
   - [H. What-If Demand Simulation](#h-what-if-demand-simulation)
5. [Database Architecture & Entity Relationships](#5-database-architecture--entity-relationships)
6. [Complete REST API Specification](#6-complete-rest-api-specification)
7. [Local Quickstart & Execution Guide](#7-local-quickstart--execution-guide)
8. [Automated Verification & Test Suites](#8-automated-verification--test-suites)
9. [Vercel & Production MySQL Deployment](#9-vercel--production-mysql-deployment)
10. [End-to-End Acceptance Criteria Workflow](#10-end-to-end-acceptance-criteria-workflow)

---

## 1. Executive System Overview

Stationery retailers face distinct inventory challenges that traditional ERPs fail to address:
* **Extreme Seasonal Demand Spikes:** Examinations, semester start dates, and school reopening periods drive abrupt 40%–60% surges in specific categories (notebooks, exam pads, geometry boxes, blue/black ball pens).
* **Volatile Lead Times & Supplier MOQs:** Paper manufacturers and writing instrument distributors require minimum order quantities (MOQs) and batch pack sizes.
* **Capital Lockup vs. Stock-Out Risk:** Over-ordering bulky items (A4 copy reams, display files) exhausts storage space and locks up operating capital, whereas stock-outs during exams directly erode customer loyalty.

This system resolves these challenges by coupling a **fast, atomic Point of Sale and inventory operational layer** with a **pluggable research decision-support engine** that continuously computes demand momentum, safety stock floors, lead-time exposure, and data-grounded replenishment advice.

---

## 2. High-Level System Architecture

The application is structured in strict, decoupled tiers to ensure maintainability, academic research reproducibility, and future integration with external machine learning microservices:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           PRESENTATION LAYER                                │
│   Next.js 14 App Router (React 18, Tailwind CSS, Recharts, Lucide Icons)   │
│   ├── Responsive Navigation Sidebar (15 Operational & Analytic Views)       │
│   ├── Dynamic Metric KPI Cards & Multi-Period Time Series Visualizations    │
│   ├── Fast POS Terminal with Live Stock Check & Printable Modal Receipts   │
│   └── Interactive What-If Simulation Sliders with Side-by-Side Trajectories │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ REST API (JSON / Multipart CSV)
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                         APPLICATION API LAYER                               │
│   Next.js Edge & Node.js Route Handlers (`src/app/api/*`)                   │
│   ├── Authentication, RBAC (Store Admin vs. Cashier) & Session Guards       │
│   ├── Input Validation (SKU Duplication, Price & Negative Stock Guards)     │
│   ├── Atomic Database Transactions (`prisma.$transaction`)                  │
│   └── RFC-4180 Compliant CSV Streaming Report Generator                     │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ Direct Method Invocations
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                    INTELLIGENT DECISION-SUPPORT ENGINE                      │
│   Modular Scientific & Optimization Packages (`src/lib/engine/*`)           │
│   ├── data.ts                  - Sales aggregation, velocity & volatility   │
│   ├── forecasting.ts           - WMA, Day-of-Week Seasonality, Events & ML  │
│   ├── riskAnalysis.ts          - Multi-factor risk scoring (DIR, LTD, SS)   │
│   ├── reorderOptimization.ts   - Periodic review base-stock replenishment   │
│   ├── explanation.ts           - XAI causal explanation synthesis           │
│   ├── evaluation.ts            - Accuracy metrics (MAE, RMSE, MAPE, WMAPE)  │
│   └── simulation.ts            - Discrete day-by-day What-If policy engine  │
└──────────────────────────────────────┬──────────────────────────────────────┘
                                       │ Prisma ORM Type-Safe Client
┌──────────────────────────────────────▼──────────────────────────────────────┐
│                          RELATIONAL DATA LAYER                              │
│   Prisma ORM (`prisma/schema.prisma`)                                       │
│   ├── Local Zero-Config Engine: SQLite (`prisma/dev.db`)                    │
│   └── Cloud Production Engine: MySQL 8.0+ / TiDB / PlanetScale / AWS RDS   │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. The 20 Core Application Modules

| # | Module | Primary Purpose & Features |
|---|---|---|
| **1** | **Authentication & RBAC** | Role-based authorization (`ADMIN` vs. `CASHIER`), session tracking, demo role switcher. |
| **2** | **Executive Dashboard** | Real-time KPI summary (Total Products, Units, Valuation, Low-Stock, Out-of-Stock, Daily Sales, High-Risk Items), 30-day sales trend chart, category valuation chart, and reorder alerts. |
| **3** | **Product Management** | Full CRUD, unique SKU validation, category/supplier linkages, cost/selling price margins, min/max limits, lead time, and shelf bin locations (`A1`, `B3`). |
| **4** | **Category Management** | Store departmental organization (Writing Instruments, Papercraft, Desk Essentials, Examination Gear, Art Supplies), category-level stock valuation and SKU counts. |
| **5** | **Supplier Directory** | Vendor profiles, contact information, default lead times, active contract tracking, and linked product catalogs. |
| **6** | **Inventory Management** | Live stock health monitors, color-coded status badges (Green = Safe, Amber = Warning, Red = High Risk/Depleted), and audit balance lookups. |
| **7** | **Stock Inward (Restock)** | Vendor purchase recording with invoice reference numbers, purchase price logging, and automatic stock incrementation. |
| **8** | **Stock Outward (Dispatches)**| Store usage, inter-branch dispatches, and academic bundle allocations with strict negative-stock rejection. |
| **9** | **Damaged Stock** | Damaged, defective, or shelf-soiled item recording with mandatory causal reasons (leakage, torn pages, broken nibs) and financial loss tracking. |
| **10** | **Point of Sale (POS) Billing** | Fast barcode/SKU search, live inventory availability guard, cart controls, discount and tax calculation, payment modes (Cash, Card, UPI), atomic stock deduction, and receipt printing. |
| **11** | **Smart Inventory Alerts** | Automated three-tier alert ledger: `LOW_STOCK`, `EXPECTED_STOCKOUT`, and `REORDER_RECOMMENDED` with expected demand and urgency scores. |
| **12** | **Demand Forecasting** | Multi-horizon projections (1, 3, 7, 14, 30 days) using historical sales velocity, day-of-week seasonality, and academic multipliers. |
| **13** | **Stock-Out Risk Prediction**| Multi-factor risk engine computing Days of Inventory Remaining (DIR), Lead-Time Demand (LTD), Statistical Safety Stock ($Z \sigma \sqrt{L}$), and 0–100 Risk Score. |
| **14** | **Intelligent Reorder Recommendations** | Adaptive periodic review replenishment recommending exact order quantities rounded to vendor packaging constraints with 1-click inward restock conversion. |
| **15** | **Academic Event Calendar** | Academic event scheduling (Mid-Term Exams, Semester Beginning, School Reopening, Festivals) with category-specific demand surge multipliers (+35% to +60%). |
| **16** | **What-If Demand Simulation** | Interactive sandbox simulating 7–30 day inventory trajectories comparing a **Static Reorder Policy** against the **Intelligent Adaptive Policy**. |
| **17** | **Analytics & Research** | Sales velocity analysis, inventory turnover ratios, fast-moving vs. slow-moving vs. dead stock classification, and service level metrics. |
| **18** | **Downloadable Reports** | 1-click RFC-4180 CSV export for 9 distinct operational reports (Products, Inventory, Sales, Low Stock, Movements, Damaged, Forecast, Reorder, Audit). |
| **19** | **Immutable Audit Logs** | Non-repudiable audit ledger recording every product change, stock movement, POS sale, damage entry, and replenishment action with timestamps and user IDs. |
| **20** | **Store Settings & Demo Reset** | Store profile configuration (tax rate, currency symbol, low-stock threshold), and a 1-click Demo Reset button to restore realistic 90-day sample data. |

---

## 4. Intelligent Decision-Support & Research Engine

The system is explicitly designed to support academic research papers and real-world store operations by enforcing a modular, transparent computational pipeline:

### A. Data Layer (`src/lib/engine/data.ts`)
* Compiles daily sales time-series over 30, 60, or 90-day observation windows.
* Calculates:
  * **Short-Term Sales Velocity ($V_7$):** Rolling 7-day average sales/day.
  * **Baseline Velocity ($V_{30}$):** Rolling 30-day average sales/day.
  * **Daily Demand Volatility ($\sigma$):** Sample standard deviation of daily demand.
  * **Day-of-Week Seasonality Indices ($S_{\text{dow}}$):** Normalizes Sunday through Saturday shopping patterns.

### B. Demand Forecasting Engine (`src/lib/engine/forecasting.ts`)
The baseline forecast for future day $t$ is computed using a Weighted Moving Average (WMA) combined with day-of-week seasonality and active academic event multipliers:

$$\hat{D}_t = \left( 0.6 \cdot V_7 + 0.4 \cdot V_{30} \right) \times S_{\text{dow}(t)} \times M_{\text{event}(t)}$$

Where:
* $V_7$: 7-day short-term velocity.
* $V_{30}$: 30-day baseline velocity.
* $S_{\text{dow}(t)}$: Day-of-week seasonality index.
* $M_{\text{event}(t)}$: Composite academic calendar multiplier for day $t$.

#### Pluggable Python ML Service Interface
The engine defines a clean asynchronous interface (`MLForecastProvider`) allowing the baseline to be swapped for an external Python REST service (Prophet, ARIMA, LightGBM, or LSTM) by posting JSON historical vectors to `POST /api/forecast/predict`.

### C. Academic Calendar & Event Impact Layer (`src/lib/engine/data.ts`)
Stationery demand is heavily event-driven. The calendar registers active and upcoming academic periods. When an event (e.g., *Mid-Term Examinations*, +45% surge) intersects with the forecast horizon, the model applies an elevated multiplier to affected categories:

$$M_{\text{event}} = 1.0 + \sum_{k \in \text{Active Events}} \Delta_{\text{impact}, k}$$

### D. Multi-Factor Stock-Out Risk Engine (`src/lib/engine/riskAnalysis.ts`)
Rather than relying on a static stock threshold, the risk engine computes a composite multi-factor score:

1. **Lead Time Demand (LTD):**
   $$\text{LTD} = \hat{D}_{\text{daily}} \times L_{\text{days}}$$
2. **Statistical Safety Stock ($SS$):**
   $$SS = Z \times \sigma_{\text{daily}} \times \sqrt{L_{\text{days}}}$$
   *(Using standard $Z = 1.65$ for 95% cycle service level).*
3. **Days of Inventory Remaining (DIR):**
   $$\text{DIR} = \frac{I_{\text{current}}}{\hat{D}_{\text{daily}}}$$
4. **Risk Classification:**
   * **`HIGH_RISK` (Red):** $I_{\text{current}} \le \text{LTD}$ or $\text{DIR} \le L_{\text{days}}$. Stock-out will occur before a replenishment order can arrive.
   * **`MODERATE_RISK` (Yellow):** $\text{LTD} < I_{\text{current}} \le (\text{LTD} + SS)$ or $\text{DIR} \le (L_{\text{days}} + 3)$.
   * **`SAFE` (Green):** $I_{\text{current}} > (\text{LTD} + SS)$.

### E. Adaptive Replenishment & Reorder Optimization (`src/lib/engine/reorderOptimization.ts`)
Calculates an optimal order quantity ($Q^*$) using an adaptive periodic review $(R, s, S)$ inventory policy:

$$Q^* = \max\left( 0, \left( \hat{D}_{\text{horizon}} + SS \right) - I_{\text{current}} \right)$$

Rounded upward to the supplier's packaging pack size (e.g., packs of 10 or 25 units) and constrained by warehouse bin capacity ($\text{MaxStock}$).

### F. Explainable AI (XAI) Causal Breakdown (`src/lib/engine/explanation.ts`)
To prevent black-box distrust, every recommendation generates deterministic, data-grounded causal factors:
1. **Threshold Factor:** Quantifies current stock against lead-time demand and safety stock buffer.
2. **Calendar Surge Factor:** Explains upcoming school/exam events and the calculated percentage multiplier.
3. **Velocity Momentum Factor:** Identifies whether recent 7-day velocity is accelerating compared to historical 30-day baseline.
4. **Risk Urgency Factor:** States exact lead-time exposure in days.

### G. Research Evaluation & Accuracy Metrics (`src/lib/engine/evaluation.ts`)
Computes standard academic error metrics when comparing historical projections against actual observed POS sales:

$$\text{MAE} = \frac{1}{n} \sum_{t=1}^n \left| A_t - F_t \right|$$

$$\text{RMSE} = \sqrt{\frac{1}{n} \sum_{t=1}^n \left( A_t - F_t \right)^2}$$

$$\text{MAPE} = \frac{100\%}{n} \sum_{t=1}^n \left| \frac{A_t - F_t}{A_t} \right| \quad (\text{for } A_t > 0)$$

$$\text{WMAPE} = \frac{\sum_{t=1}^n \left| A_t - F_t \right|}{\sum_{t=1}^n A_t} \times 100\%$$

### H. What-If Demand Simulation (`src/lib/engine/simulation.ts`)
Simulates discrete day-by-day inventory dynamics over 7–30 day periods under user-configured shock scenarios (e.g., +60% demand surge, supplier lead time delayed by 3 days). Produces side-by-side comparative trajectories:
* **Static Policy:** Orders fixed batch size only when stock drops below fixed threshold. Result: Frequent stock-out days and lost sales revenue.
* **Intelligent Adaptive Policy:** Dynamically tracks velocity and event schedules to trigger timely reorders with safety stock coverage. Result: 0 stock-out days and preserved revenue.

---

## 5. Database Architecture & Entity Relationships

The relational database is defined in `prisma/schema.prisma` with strict foreign key constraints, indexes on lookup keys, and automated cascading:

```
  ┌──────────────┐          ┌───────────────────────┐          ┌──────────────┐
  │   Category   │ 1      * │        Product        │ *      1 │   Supplier   │
  │──────────────│──────────│───────────────────────│──────────│──────────────│
  │ id (PK)      │          │ id (PK)               │          │ id (PK)      │
  │ name         │          │ sku (UNIQUE, INDEXED) │          │ name         │
  │ code (UNIQUE)│          │ name, description     │          │ contactPerson│
  │ description  │          │ costPrice,sellingPrice│          │ phone, email │
  └──────────────┘          │ currentStock,minStock │          │ leadTimeDays │
                            │ reorderLevel,leadTime │          └──────────────┘
                            │ shelfLocation, status │
                            └──────────┬────────────┘
                                       │ 1
        ┌──────────────────────────────┼──────────────────────────────┐
        │ *                            │ *                            │ *
┌───────▼──────────────┐   ┌───────────▼──────────┐   ┌───────────────▼──────────────┐
│ InventoryTransaction │   │       SaleItem       │   │    ReorderRecommendation    │
│──────────────────────│   │──────────────────────│   │──────────────────────────────│
│ id (PK)              │   │ id (PK)              │   │ id (PK)                      │
│ transactionType      │   │ saleId (FK -> Sale)  │   │ productId (FK)               │
│ quantity, balance    │   │ productId (FK)       │   │ currentStock, predictedDemand│
│ referenceNo, reason  │   │ quantity, unitPrice  │   │ recommendedQty, riskLevel    │
│ createdAt (INDEXED)  │   │ total                │   │ explanationJson, status      │
└──────────────────────┘   └───────────┬──────────┘   └──────────────────────────────┘
                                       │ *
                           ┌───────────▼──────────┐
                           │         Sale         │
                           │──────────────────────│
                           │ id (PK)              │
                           │ invoiceNo (UNIQUE)   │
                           │ subtotal, tax, grand │
                           │ paymentMethod        │
                           │ createdAt (INDEXED)  │
                           └──────────────────────┘

Additional Tables:
• Event: Academic and seasonal calendar periods with start/end dates and demand impact multiplier.
• Forecast: Stored prediction results for future accuracy benchmarking (MAE, RMSE).
• DamagedStock: Defective stock tracking with financial loss estimations.
• AuditLog: Immutable ledger capturing user, action, entity, timestamp, and metadata.
• StoreSetting: Global configuration parameters (tax rate, currency, low-stock threshold).
```

---

## 6. Complete REST API Specification

All routes run under `/api/*` and return JSON (or CSV when `format=csv`).

| Method | Endpoint | Description | Key Parameters / Payload |
|---|---|---|---|
| **GET** | `/api/dashboard` | Aggregated executive KPIs, 30d sales trend, category distribution, high-risk items | None |
| **GET** | `/api/products` | Filterable product catalog | `?search=...&categoryId=...&stockStatus=LOW` |
| **POST** | `/api/products` | Create product with duplicate SKU check & audit log | `{ sku, name, categoryId, costPrice, sellingPrice, currentStock, ... }` |
| **GET** | `/api/products/[id]`| Single product details with transaction & damage history | Route param `id` |
| **PUT** | `/api/products/[id]`| Update product details & price/stock limits | Updated product fields |
| **DELETE**| `/api/products/[id]`| Soft deactivation of product | Route param `id` |
| **GET** | `/api/categories` | Departmental categories with live stock valuation | None |
| **GET** | `/api/suppliers` | Active vendors with contact information & lead times | None |
| **POST** | `/api/inventory/inward` | Receive vendor shipment (+stock) with audit record | `{ productId, quantity, unitPrice, supplierId, referenceNo }` |
| **POST** | `/api/inventory/outward` | Store usage or dispatch (-stock, strictly non-negative) | `{ productId, quantity, reason, referenceNo }` |
| **POST** | `/api/inventory/damaged` | Record damaged/defective stock (-stock) with reason | `{ productId, quantity, damageReason, remarks }` |
| **POST** | `/api/pos/checkout` | Atomic POS checkout (Sale, SaleItems, Stock Deduct, Audit) | `{ items: [{ productId, quantity, unitPrice }], paymentMethod }` |
| **GET** | `/api/pos/history` | Historical POS invoices & sales transactions | `?limit=50&search=...` |
| **GET** | `/api/alerts` | Tri-level smart alerts (Low Stock, Stock-Out, Reorder) | None |
| **GET** | `/api/forecast` | Multi-horizon demand forecasts (1, 3, 7, 14, 30 days) | `?productId=...&horizon=7&useML=false` |
| **GET** | `/api/events` | Academic calendar events with demand multipliers | None |
| **POST** | `/api/events` | Schedule new academic event | `{ name, eventType, startDate, endDate, demandImpact }` |
| **DELETE**| `/api/events?id=...`| Remove calendar event | `?id=...` |
| **GET** | `/api/reorder` | Intelligent replenishment recommendations with XAI | None |
| **POST** | `/api/reorder` | 1-Click approve recommendation to create Inward restock | `{ recommendationId }` |
| **POST** | `/api/simulate` | Execute What-If simulation comparing policies | `{ productId, demandMultiplier, durationDays, leadTimeDays }` |
| **GET** | `/api/analytics` | Sales velocity, stock turnover, dead stock, MAE/RMSE | None |
| **GET** | `/api/reports` | Downloadable reports (JSON or RFC-4180 CSV) | `?type=products&format=csv` (types: products, inventory, sales, low_stock, movements, damaged, forecast, reorder, audit) |
| **GET** | `/api/audit` | Immutable audit ledger | `?action=...&entity=...&limit=100` |
| **POST** | `/api/demo/reset` | 1-Click sample dataset restoration | None |

---

## 7. Local Quickstart & Execution Guide

The application runs locally **out of the box** using SQLite with zero external database dependencies.

### Prerequisites
* **Node.js:** v18.17.0+ or v20.x+ (Tested on Node v20 & v24)
* **npm:** v9.x+ or v10.x+

### Step-by-Step Installation

1. **Clone or Open the Project Directory:**
   ```bash
   cd "d:\inventory management"
   ```

2. **Install Dependencies:**
   ```bash
   npm install
   ```

3. **Configure Environment Variables:**
   A template file `.env.example` is provided. Copy it to `.env`:
   ```bash
   # Windows PowerShell
   cp .env.example .env
   ```
   *Default `.env` configuration for local development:*
   ```env
   DATABASE_URL="file:./dev.db"
   NEXT_PUBLIC_APP_NAME="Smart Stationery Inventory & Replenishment"
   NEXT_PUBLIC_STORE_NAME="Premier Stationery & Book Depot"
   PORT=3000
   ```

4. **Initialize Database & Seed Realistic Dataset:**
   ```bash
   # Push schema to create tables in prisma/dev.db
   npx prisma db push

   # Seed 24 products, 6 categories, 6 suppliers, 5 academic events, and 90-day POS sales
   npm run seed
   ```

5. **Start the Development Server:**
   ```bash
   npm run dev
   ```

6. **Open in Browser:**
   Navigate to [http://localhost:3000](http://localhost:3000).

---

## 8. Automated Verification & Test Suites

The project includes two complete test suites verifying both core business rules and end-to-end HTTP user workflows.

### 1. Business Logic & Edge-Case Suite (`scripts/test-system.ts`)
Verifies unit-level calculations, database transactions, constraints, and mathematical formulations:
```bash
npx tsx scripts/test-system.ts
```
**Test Coverage (32/32 Passed):**
* `[PASS]` Duplicate SKU rejection at database constraint level.
* `[PASS]` Negative stock prevention on outward dispatches.
* `[PASS]` Negative price and quantity validation.
* `[PASS]` Atomic POS checkout with stock balance verification.
* `[PASS]` Demand forecasting across all horizons (1, 3, 7, 14, 30 days).
* `[PASS]` Academic calendar demand surge multiplier calculation.
* `[PASS]` Multi-factor stock-out risk assessment and factor derivation.
* `[PASS]` Intelligent replenishment order calculation and XAI explanation generation.
* `[PASS]` Discrete day-by-day What-If simulation trajectory generation.
* `[PASS]` Research accuracy metrics calculation (MAE, RMSE, WMAPE).

### 2. Full HTTP Workflow & End-to-End Suite (`scripts/verify-api-e2e.ts`)
Simulates the complete user workflow against the live HTTP server:
```bash
npx tsx scripts/verify-api-e2e.ts
```
**Test Coverage (64/64 Passed):**
* `[PASS]` Dashboard API metrics, valuation, and chart structures.
* `[PASS]` Product creation with unique SKU and category validation.
* `[PASS]` Stock Inward restock with balance updates and audit trail.
* `[PASS]` Point of Sale atomic multi-item billing and stock deduction.
* `[PASS]` Smart inventory alerts generation (`LOW_STOCK`, `EXPECTED_STOCKOUT`, `REORDER_RECOMMENDED`).
* `[PASS]` Multi-horizon forecasting calculations.
* `[PASS]` Academic calendar event creation and dynamic demand adjustment.
* `[PASS]` Explainable reorder recommendations (XAI).
* `[PASS]` What-If simulation sandbox policy comparison.
* `[PASS]` Research analytics and error metrics (MAE, RMSE).
* `[PASS]` RFC-4180 CSV export across all 9 report types.
* `[PASS]` Immutable audit logging.

---

## 9. Vercel & Production MySQL Deployment

The codebase is built on Next.js 14 App Router and is 100% prepared for direct deployment to **Vercel** with a managed MySQL database (PlanetScale, TiDB Cloud, Supabase Postgres, or AWS RDS).

### Production Build Validation
The application builds cleanly with zero TypeScript or lint errors:
```bash
npm run build
```

### Deploying to Vercel with MySQL:
1. **Set Up a Cloud Database:**
   * Create a database on [TiDB Cloud](https://tidbcloud.com/) (Serverless MySQL) or [PlanetScale](https://planetscale.com/).
   * Obtain the connection URL: `mysql://<user>:<password>@<host>:<port>/<dbname>?sslaccept=strict`

2. **Update Prisma Provider:**
   In `prisma/schema.prisma`, update the datasource:
   ```prisma
   datasource db {
     provider = "mysql"
     url      = env("DATABASE_URL")
   }
   ```

3. **Deploy to Vercel:**
   * Connect your GitHub repository to Vercel.
   * Add the Environment Variable in Vercel Project Settings:
     * `DATABASE_URL`: `mysql://<user>:<password>@<host>:<port>/<dbname>`
     * `NEXT_PUBLIC_APP_NAME`: `Smart Stationery Inventory`
     * `NEXT_PUBLIC_STORE_NAME`: `Premier Stationery & Book Depot`
   * Set Build Command to: `prisma generate && next build`
   * Run initial migration: `npx prisma db push && npm run seed`

---

## 10. End-to-End Acceptance Criteria Workflow

To evaluate or demonstrate the system, follow this complete operational and decision-support workflow:

```mermaid
flowchart TD
    A["1. Dashboard"] -->|"Review Inventory & Risk"| B["2. Add Product"]
    B -->|"Register New SKU"| C["3. Stock Inward"]
    C -->|"Receive Shipment (+50)"| D["4. POS Billing"]
    D -->|"Complete Sale (-4)"| E["5. Automatic Stock Deduction"]
    E -->|"Triggers When Stock <= Threshold"| F["6. Smart Alerts"]
    F -->|"Inspect Active Alerts"| G["7. Historical Sales"]
    G -->|"Review 90-Day Trend"| H["8. Demand Forecasting"]
    H -->|"Multi-Horizon Projections"| I["9. Academic Calendar"]
    I -->|"Add Upcoming Exam (+45%)"| J["10. Recalculate Forecast"]
    J -->|"Evaluate Risk & DIR"| K["11. Stock-Out Risk"]
    K -->|"Generate Recommendations"| L["12. Reorder Optimization"]
    L -->|"Review XAI Factors"| M["13. Explainability"]
    M -->|"Simulate Demand Surge"| N["14. What-If Simulation"]
    N -->|"Evaluate MAE & RMSE"| O["15. Research Analytics"]
    O -->|"1-Click CSV Export"| P["16. Download Reports"]
```

1. **Dashboard:** Open [http://localhost:3000](http://localhost:3000). View total products (24+), stock valuation (~₹30,000+), 30-day sales velocity, and high-risk products.
2. **Product Management:** Click **Products** in the sidebar. Click **+ Add Product**, enter SKU `PILOT-V7-01`, Name `Pilot Hi-Techpoint V7 Pen`, Selling Price `₹90`, Cost `₹65`, and initial stock `10`. Save.
3. **Stock Inward:** Click **Stock Inward / Outward**. Select the pen, receive 50 units under purchase order `PO-2026-01`. Confirm stock increases from 10 to 60.
4. **POS Billing:** Click **POS Billing**. Add 4 pens to cart, choose payment method (UPI / Cash), and click **Complete Sale**. View and print the pop-up itemized invoice receipt.
5. **Verify Deduction:** Revisit **Products**; verify stock immediately reflects 56 units.
6. **Smart Alerts:** Click **Inventory Alerts**. Review the three tabbed alerts: `LOW_STOCK` (stock $\le$ reorder level), `EXPECTED_STOCKOUT` (forecast > stock), and `REORDER_RECOMMENDED`.
7. **Demand Forecasting:** Click **Demand Forecasting**. Switch horizons between **1 Day**, **3 Days**, **7 Days**, **14 Days**, and **30 Days**. Observe historical sales bars vs. projected demand curve.
8. **Academic Calendar:** Click **Academic Calendar**. Add an event: `Annual University Examinations`, Type `Examination Period`, Impact `+45%`.
9. **Recalculate:** Revisit **Demand Forecasting** or **Reorder Recommendations** to see the event multiplier seamlessly elevate future demand estimates.
10. **Reorder Recommendations & Explainability:** Click **Reorder Recommendations**. Click **View Explanation** on any recommended item to inspect the transparent 5-factor XAI reasoning.
11. **What-If Simulation:** Click **What-If Simulation**. Select an item, drag the demand surge slider to `+60%`, set duration to `14 Days`, and observe how the **Intelligent Adaptive Policy** eliminates the stock-out days incurred by the **Static Policy**.
12. **Analytics & Research:** Click **Analytics & Research**. Review fast vs. dead stock lists, inventory turnover ratios, and forecasting evaluation metrics (MAE, RMSE, WMAPE).
13. **Reports Export:** Click **Reports & Export**. Click **Download CSV** on any of the 9 report types to download an RFC-4180 spreadsheet.

---

## 📄 License & Academic Attribution
Developed as an advanced academic and commercial reference implementation for intelligent stationery retail inventory control and replenishment. Released under the **MIT License**.
