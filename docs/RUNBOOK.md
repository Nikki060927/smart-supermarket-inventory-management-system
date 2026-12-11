# SMART SUPERMARKET INVENTORY MANAGEMENT & REPLENISHMENT SYSTEM
## Comprehensive System Runbook & Architectural Reference Manual

---

### Executive Summary

The **Smart Supermarket Inventory Management & Intelligent Replenishment System** is an enterprise-grade full-stack solution engineered to eliminate inventory stockouts, minimize deadstock, automate reordering, and provide data-driven predictive replenishment for commercial and academic supermarket retailers.

This document serves as the **Standard Operational Runbook and Engineering Reference**, providing comprehensive technical specifications for:
1. **Frontend Architecture & Component System**
2. **Backend Architecture, Micro-APIs & Concurrent Services**
3. **Database Architecture, Schemas, & Data Persistence**
4. **Demand Prediction Models & Machine Learning Integrations**
5. **Replenishment Optimization Models & Inventory Mathematics**
6. **Analytical Techniques, Risk Scoring, & Explainability (XAI)**
7. **Role-Based Access Control (RBAC) & Actor Operation Guide**
8. **Localhost Deployment, Verification, & Troubleshooting Protocols**

---

## 1. Actor & Role-Based Access Control (RBAC) Matrix

To ensure data security, operational segregation of duties, and compliance with anonymized enterprise standards, the system defines three standardized functional roles. **All references throughout this documentation, database seeds, and audit logs use the standard identifiers: `admin`, `staff`, and `user1`.**

| Actor Keyword | Functional Role | Access Scope | Seed Username | Seed Password | Primary Responsibilities |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **`admin`** | Store Administrator / Inventory Manager | **Full System Access** (All 20 Modules) | `admin` | `admin123` | System settings, supplier/category configuration, safety stock policies, algorithmic reorder approvals, user management, and complete audit log review. |
| **`staff`** | Billing Cashier / Front-Desk Clerk | **Selective POS & Stock Lookup** | `staff` *(alias: `cashier`)* | `staff123` *(alias: `cashier123`)* | Point of Sale (POS) checkout, barcode scanning, printing receipts, stock availability checks, customer billing, and logging damaged floor items. |
| **`user1`** | Inventory Operations Lead / Analyst | **Operational & Analytical Access** | `user1` | `user123` | Inward stock receipt, physical stock reconciliation, running What-If demand shock simulations, generating stock ledger reports, and tracking vendor lead times. |

```mermaid
graph TD
    subgraph Actors [System User Roles]
        A["admin (Store Administrator)"]
        S["staff (Billing Cashier)"]
        U["user1 (Inventory Operator)"]
    end

    subgraph Modules [Application Surface]
        POS["POS Billing & Checkout (:3000)"]
        INV["Inventory Ledger & Stock Ops"]
        FC["Forecasting & What-If Engine"]
        RO["Intelligent Replenishment Approval"]
        AUD["Audit Trails & System Config"]
    end

    A --> POS
    A --> INV
    A --> FC
    A --> RO
    A --> AUD

    S --> POS
    S --> INV

    U --> INV
    U --> FC
    U --> POS
```

---

## 2. Frontend Architecture & Components

The presentation tier is designed for sub-second reactive responsiveness, clear visual hierarchy, and resilient offline-first point-of-sale interactions.

### 2.1 Technology Stack
- **Core Framework:** Next.js 14 (React 18, App Router with Server & Client Component separation).
- **Styling & Design System:** Tailwind CSS with custom academic palette (slate, indigo, emerald, amber, rose).
- **Icons & Visual Language:** Lucide React (vector-optimized).
- **Data Visualization & Charts:** Recharts 2.13 (Responsive multi-axis line, area, bar, and pie charts).
- **Companion Lightweight Client:** Vanilla ES6+ HTML5/CSS3 SPA (`frontend/index.html`) optimized for zero-overhead, legacy browser terminals.

### 2.2 Component Directory & Responsibilities

| Component File | Role / Visibility | Key Capabilities & Operational Logic |
| :--- | :--- | :--- |
| [`LoginPage.tsx`](file:///d:/inventory%20management/src/components/LoginPage.tsx) | Public / Unauthenticated | Glassmorphic authentication portal, credential hashing verification, and 1-click instant login shortcuts for `admin`, `staff`, and `user1`. |
| [`Header.tsx`](file:///d:/inventory%20management/src/components/Header.tsx) | All Roles | Live store status banner, real-time clock, active actor badge (`admin`, `staff`, or `user1`), fast role switcher, and secure session sign-out. |
| [`Sidebar.tsx`](file:///d:/inventory%20management/src/components/Sidebar.tsx) | Dynamic by Role | Responsive collapsible navigation sidebar enforcing client-side permission locks on admin-only modules. |
| [`DashboardView.tsx`](file:///d:/inventory%20management/src/components/DashboardView.tsx) | All Roles | Real-time executive KPI metrics (Total SKUs, Stock Units, Valuation, Low-Stock Count, High-Risk Items), 30-day sales trajectory, stock health breakdown, and quick-action triggers. |
| [`PosView.tsx`](file:///d:/inventory%20management/src/components/PosView.tsx) | `staff`, `admin`, `user1` | Real-time Point-of-Sale terminal with SKU/barcode fuzzy search, cart management, instant item addition, auto-computed GST/tax, and keyboard-driven checkout. |
| [`ReceiptModal.tsx`](file:///d:/inventory%20management/src/components/ReceiptModal.tsx) | `staff`, `admin` | Printable thermal-style customer receipt dialog rendering transaction IDs, itemized breakdowns, GST tax summaries, and date-time stamps. |
| [`ProductsView.tsx`](file:///d:/inventory%20management/src/components/ProductsView.tsx) | `admin`, `user1` | Master inventory catalog with multi-column filtering, SKU barcode lookup, min/max thresholds, unit economics (cost vs selling price), and shelf bin locations. |
| [`CategoriesView.tsx`](file:///d:/inventory%20management/src/components/CategoriesView.tsx) | `admin` | Classification hierarchy management (Writing Instruments, Notebooks & Paper, Art & Craft Supplies, Desk Essentials, Exam Supplies, Filing). |
| [`SuppliersView.tsx`](file:///d:/inventory%20management/src/components/SuppliersView.tsx) | `admin`, `user1` | Vendor relationship hub tracking supplier lead times ($L$), contact records, status toggles, and catalog linkage. |
| [`InventoryOpsView.tsx`](file:///d:/inventory%20management/src/components/InventoryOpsView.tsx) | `admin`, `user1`, `staff` | Stock adjustment console: Inward goods receiving, outward bulk dispatches, damage reporting with reason codes, and real-time transaction ledger. |
| [`ForecastingView.tsx`](file:///d:/inventory%20management/src/components/ForecastingView.tsx) | `admin`, `user1` | Multi-horizon demand forecasting dashboard (7, 14, 30, 60 days) displaying historical velocity, seasonality curves, and academic event multipliers. |
| [`ReorderView.tsx`](file:///d:/inventory%20management/src/components/ReorderView.tsx) | `admin`, `user1` | Intelligent replenishment workbench providing automated order quantities, commercial pack rounding, cost projections, and XAI causal factor cards. |
| [`SimulationView.tsx`](file:///d:/inventory%20management/src/components/SimulationView.tsx) | `admin`, `user1` | Interactive "What-If" demand shock laboratory comparing conventional Fixed-Threshold inventory policies against the Intelligent Dynamic policy. |
| [`AnalyticsView.tsx`](file:///d:/inventory%20management/src/components/AnalyticsView.tsx) | `admin`, `user1` | Deep financial analytics: Gross margin analysis, category revenue contribution, inventory turnover ratios, and slow-moving SKU detection. |
| [`EventsCalendarView.tsx`](file:///d:/inventory%20management/src/components/EventsCalendarView.tsx) | `admin` | Academic calendar schedule manager: Maps semester beginnings, exam windows, and cultural fests to category-specific demand surge coefficients. |
| [`AuditLogsView.tsx`](file:///d:/inventory%20management/src/components/AuditLogsView.tsx) | `admin` | Immutable, non-repudiable audit ledger capturing all login events, inventory adjustments, and sales transactions attributed to `admin`, `staff`, or `user1`. |
| [`SettingsView.tsx`](file:///d:/inventory%20management/src/components/SettingsView.tsx) | `admin` | System-wide configuration editor: Store identity, GSTIN, currency symbol, default tax percentage, and global safety stock $Z$-score. |

---

## 3. Backend Architecture & Concurrent Services

The system features a dual-backend deployment capability, ensuring zero-dependency local operation as well as high-throughput production throughput.

```
+----------------------------------------------------------------------------------------------------+
|                                    BACKEND ARCHITECTURE DIAGRAM                                    |
+----------------------------------------------------------------------------------------------------+
|                                                                                                    |
|    [Client Presentation]         [Next.js App Server :3000]             [Data Layer]               |
|      React 18 / Vanilla SPA  -->   Next.js API Route Handlers     -->     Prisma ORM (SQLite / MySQL)|
|                                    - Auth & Session Controllers           - Transaction Pool       |
|                                    - Algorithmic Engine (TypeScript)                               |
|                                                                                                    |
|                                  [Java 21 HTTPServer :8080]                                        |
|                              -->   SimpleHttpServer (Virtual Threads) --> MySQL 8.0 Engine :3306   |
|                                    - PreparedStatement Raw JDBC           - InnoDB ACID Engine     |
|                                    - Service & DAO Layers                                          |
|                                                                                                    |
+----------------------------------------------------------------------------------------------------+
```

### 3.1 Primary Node.js / Next.js Micro-APIs (`:3000`)

| Route Endpoint | HTTP Methods | Authenticated Roles | Functional Purpose |
| :--- | :--- | :--- | :--- |
| `/api/auth/login` | `POST` | Public | Authenticates `admin`, `staff`, or `user1` via bcrypt hashed comparison and sets cookie session. |
| `/api/auth/logout` | `POST` | All | Terminates session and invalidates client credentials. |
| `/api/dashboard` | `GET` | All | Aggregates store valuation, low stock warnings, stock health buckets, and sales trends. |
| `/api/products` | `GET`, `POST` | `GET`: All, `POST`: `admin` | Lists filtered product catalog or registers a new stationery SKU with constraints. |
| `/api/products/[id]` | `GET`, `PUT`, `DELETE` | `admin` | Fetches, updates, or soft-deletes a specific inventory product record. |
| `/api/categories` | `GET`, `POST` | `GET`: All, `POST`: `admin` | Manages stationery product classifications. |
| `/api/suppliers` | `GET`, `POST` | `GET`: All, `POST`: `admin` | Manages supplier vendors and delivery lead times ($L$). |
| `/api/inventory/transactions` | `GET`, `POST` | All | Records stock transactions (`INWARD`, `OUTWARD`, `ADJUSTMENT`) and updates current stock. |
| `/api/inventory/damaged` | `GET`, `POST` | All | Logs defective or unsellable stock with mandatory root-cause reason codes. |
| `/api/pos/checkout` | `POST` | `staff`, `admin`, `user1` | **Atomic Point-of-Sale Checkout**: Verifies stock availability, decrements inventory, creates a Sale record, and logs audit entries in a single ACID transaction. |
| `/api/events` | `GET`, `POST` | `admin` | Retrieves or inserts academic calendar events with demand surge multipliers. |
| `/api/engine/forecast` | `POST` | `admin`, `user1` | Runs statistical Weighted Moving Average (WMA) demand forecast for a given SKU and horizon. |
| `/api/engine/replenish` | `GET`, `POST` | `admin`, `user1` | Generates dynamic $(R, s, S)$ replenishment recommendations with safety stock and pack constraints. |
| `/api/engine/simulate` | `POST` | `admin`, `user1` | Executes day-by-day counterfactual What-If simulation comparing static vs intelligent replenishment. |
| `/api/engine/evaluate` | `POST` | `admin`, `user1` | Computes historical forecast accuracy metrics (MAE, RMSE, MAPE, WMAPE, Bias). |

### 3.2 High-Concurrency Java 21 LTS Server (`:8080`)
Located in [`backend/src/`](file:///d:/inventory%20management/backend/src/), this engine serves REST APIs and compiled static SPA assets with pure Java SE:
- **Concurrency Model:** Uses Java 21 Project Loom Virtual Threads (`Executors.newVirtualThreadPerTaskExecutor()`), handling thousands of concurrent HTTP connections with negligible memory overhead.
- **SQL Injection Immunity:** Direct JDBC implementation using `java.sql.PreparedStatement` exclusively with strict parameterized queries.
- **Layered Structure:**
  - `model/`: Plain Java POJOs (`Product`, `Supplier`, `Category`, `Sale`, `StockTransaction`).
  - `dao/`: Data Access Objects implementing JDBC CRUD and transaction lifecycles.
  - `service/`: Business logic enforcing SKU uniqueness, reorder threshold checks, and inventory valuation.
  - `server/`: Custom `com.sun.net.httpserver.HttpServer` dispatcher with CORS header injection and static asset streaming.

---

## 4. Database Architecture & Data Persistence

The system implements a **Dual-Persistence Strategy**, supporting zero-configuration SQLite for instant evaluation and full-scale MySQL 8.0 for enterprise production.

### 4.1 Relational 3NF Database Schema

```mermaid
erDiagram
    USERS ||--o{ SALES : "processed_by"
    USERS ||--o{ AUDIT_LOGS : "performed_by"
    USERS ||--o{ INVENTORY_TRANSACTIONS : "recorded_by"
    CATEGORIES ||--o{ PRODUCTS : "classifies"
    SUPPLIERS ||--o{ PRODUCTS : "supplies"
    PRODUCTS ||--o{ SALE_ITEMS : "contains"
    PRODUCTS ||--o{ INVENTORY_TRANSACTIONS : "logs"
    PRODUCTS ||--o{ DAMAGED_STOCK : "reports"
    PRODUCTS ||--o{ REORDER_RECOMMENDATIONS : "generates"
    SALES ||--|{ SALE_ITEMS : "comprises"

    USERS {
        string id PK
        string username UK
        string password
        string fullName
        string role "ADMIN | STAFF"
        string email
        boolean active
    }

    CATEGORIES {
        string id PK
        string name UK
        string code UK
        string description
    }

    SUPPLIERS {
        string id PK
        string name UK
        string contactPerson
        string phone
        string email
        int leadTimeDays
        boolean active
    }

    PRODUCTS {
        string id PK
        string sku UK
        string name
        float costPrice
        float sellingPrice
        int currentStock
        int minStock
        int maxStock
        int reorderLevel
        int leadTimeDays
        string shelfLocation
        string status
    }

    SALES {
        string id PK
        string invoiceNumber UK
        float subtotal
        float taxAmount
        float totalAmount
        string paymentMethod
        datetime createdAt
    }

    SALE_ITEMS {
        string id PK
        string saleId FK
        string productId FK
        int quantity
        float unitPrice
        float totalPrice
    }

    INVENTORY_TRANSACTIONS {
        string id PK
        string productId FK
        string transactionType "INWARD | OUTWARD | DAMAGE | ADJUSTMENT | SALE"
        int quantity
        int balanceStock
        string remarks
        datetime createdAt
    }

    ACADEMIC_EVENTS {
        string id PK
        string name
        string eventType
        date startDate
        date endDate
        float demandMultiplier
        string affectedCategories
    }
```

### 4.2 Critical Database Integrity Constraints
1. **Quantity Non-Negativity:** Both SQLite and MySQL schemas enforce non-negative inventory balances: `CHECK (quantity >= 0)` and `CHECK (currentStock >= 0)`.
2. **Pricing Integrity:** Unit prices and cost prices are strictly validated: `CHECK (unit_price > 0)` and `CHECK (sellingPrice >= costPrice)`.
3. **Atomic Multi-Row Checkout:** POS checkout operations are wrapped inside atomic database transactions (`prisma.$transaction()` or JDBC `connection.commit()`). If any single SKU in a cart fails availability checks, the entire transaction rolls back completely, preventing inventory drift.
4. **Index Optimization:** B-Tree indexes are created on `sku`, `barcode`, `categoryId`, `supplierId`, `status`, `transaction_date`, and `sale_date` to ensure sub-millisecond query execution even with tens of thousands of transaction records.

---

## 5. Prediction Models & Demand Forecasting

The prediction engine is designed with a pluggable strategy pattern (`IForecastingStrategy`), allowing the built-in mathematical engine to operate stand-alone or connect to external Python ML microservices.

```mermaid
flowchart LR
    A[Historical Sales Time Series] --> B[7-Day & 30-Day Velocity]
    C[Academic Event Calendar] --> D[Event Surge Multiplier]
    E[Day-of-Week Calendar] --> F[Seasonality Indices]

    B --> G[Baseline Event-Aware Forecaster]
    D --> G
    F --> G

    G --> H[Point Forecasts: 7d, 14d, 30d, 60d]
    G --> I[Confidence Intervals: 95% Z=1.65]
```

### 5.1 Baseline Event-Aware Weighted Moving Average (WMA)
Implemented in [`src/lib/engine/forecasting.ts`](file:///d:/inventory%20management/src/lib/engine/forecasting.ts):
- **Base Velocity Formulation:** Combines short-term momentum (7-day window) with medium-term baseline stability (30-day window):
  $$\text{BaseVelocity} = 0.65 \cdot V_{7d} + 0.35 \cdot V_{30d}$$
  *Rationale:* Stationery sales exhibit sudden bursts when exams approach; giving 65% weight to the recent 7-day velocity ensures fast adaptation to emerging surges while dampening one-off daily noise.

### 5.2 Day-of-Week (DoW) Seasonality Multipliers
Stationery retail experiences pronounced intra-week cyclical patterns (e.g., peak student notebook purchases on Mondays and project materials on Fridays).
- For each day $d \in \{0, 1, \dots, 6\}$ (Sunday through Saturday):
  $$S_d = \max\left(0.5, \min\left(2.0, \frac{\bar{Q}_d}{\bar{Q}_{\text{overall}}}\right)\right)$$
  where $\bar{Q}_d$ is the historical average sales on weekday $d$, and $\bar{Q}_{\text{overall}}$ is the overall daily average velocity.

### 5.3 Academic & Seasonal Calendar Event Surge Multipliers
Academic events dynamically adjust category-level demand forecasts:
$$\text{DailyForecast}(t) = \text{BaseVelocity} \times S_{\text{dow}(t)} \times M_{\text{event}}(t, \text{category})$$

| Academic Calendar Event | Typical Duration | Targeted Category | Surge Multiplier ($M_{\text{event}}$) | Operational Impact |
| :--- | :--- | :--- | :--- | :--- |
| **New Academic Semester Reopening** | 14 Days | Writing Instruments, Notebooks | **$\times 1.60$ (+60%)** | Bulk purchases of long ruled notebooks, pens, and paper reams. |
| **Mid-Term Examination Window** | 10 Days | Pens, Examination Essentials | **$\times 1.45$ (+45%)** | High turnover of black ballpoint pens, transparent clipboards, and geometry boxes. |
| **Annual Art & Craft Exhibition** | 7 Days | Art & Craft Supplies | **$\times 1.70$ (+70%)** | Surge in craft glues, sketch pens, scissors, and poster paints. |
| **Final Board / University Exams** | 21 Days | Writing Instruments, Exam Pads | **$\times 1.50$ (+50%)** | Maximum demand for precision gel pens, erasers, and dark pencils. |
| **Summer Semester Break** | 30 Days | All Categories | **$\times 0.40$ (-60%)** | Off-peak demand floor preventing unnecessary overstocking and locked capital. |

### 5.4 Confidence Interval Estimation
To quantify demand uncertainty over an extended planning horizon $h$, the system computes upper and lower confidence bounds at a 95% statistical confidence level ($Z = 1.65$):
$$\text{Margin}(h) = 1.65 \times \sigma_d \times \sqrt{h} \times 0.4$$
$$\text{LowerBound}(h) = \max(0, \text{DailyForecast}(h) - \text{Margin}(h))$$
$$\text{UpperBound}(h) = \text{DailyForecast}(h) + \text{Margin}(h)$$
where $\sigma_d$ is the standard deviation of historical daily sales.

### 5.5 Pluggable Python ML Microservice Architecture
The engine includes [`PythonMLForecastingAdapter`](file:///d:/inventory%20management/src/lib/engine/forecasting.ts#L130), allowing the Node.js or Java backend to delegate forecasting to an external Python microservice (e.g. FastAPI serving LightGBM, XGBoost, Prophet, or LSTM models) via simple JSON payload:
```json
{
  "productId": "prod_123",
  "horizonDays": 14,
  "salesHistory": [...],
  "events": [...]
}
```

---

## 6. Replenishment Optimization Models & Inventory Mathematics

Implemented in [`src/lib/engine/reorderOptimization.ts`](file:///d:/inventory%20management/src/lib/engine/reorderOptimization.ts), the replenishment engine models inventory using an intelligent periodic-review $(R, s, S)$ base-stock policy.

### 6.1 Mathematical Formulation of Policies

```
             Target Level (S) = LTD + RPD + SS
     |----------------------------------------------------|
     |                                                    |
     |   RPD: Review Period Demand (7 Days)               |
     |                                                    |
-----+----------------------------------------------------+--- Dynamic Reorder Point (s) = LTD + SS
     |   LTD: Lead Time Demand (L Days)                   |
     |                                                    |
-----+----------------------------------------------------+--- Safety Stock Floor (SS) = Z * sigma_d * sqrt(L)
     |   SS: Safety Buffer (95% Service Level)            |
     |                                                    |
 0 --+----------------------------------------------------+
```

1. **Lead Time Demand ($LTD$):** Total forecasted consumption over supplier delivery latency $L$:
   $$LTD = \sum_{t=1}^{L} \text{Forecast}(t)$$
2. **Review Period Demand ($RPD$):** Expected consumption between consecutive ordering cycles ($R = 7$ days):
   $$RPD = \sum_{t=L+1}^{L+R} \text{Forecast}(t)$$
3. **Statistical Safety Stock ($SS$):** Buffer against demand variability during replenishment:
   $$SS = \lceil Z \times \sigma_d \times \sqrt{L} \rceil$$
   where $Z = 1.65$ (95% cycle service level), $\sigma_d$ is daily standard deviation, and $L$ is lead time in days.
4. **Dynamic Reorder Point ($s$):**
   $$s = \lceil LTD + SS \rceil$$
   *Trigger Condition:* An order is initiated whenever:
   $$\text{CurrentStock} \le s \quad \lor \quad \text{CurrentStock} \le \text{StaticReorderLevel}$$
5. **Target Base-Stock Level ($S$):**
   $$S = \lceil LTD + RPD + SS \rceil$$
6. **Recommended Replenishment Order Quantity ($Q^*$):**
   $$Q_{\text{raw}} = \max(0, S - \text{CurrentStock} - \text{PendingOrders})$$

### 6.2 Commercial Pack Rounding & Physical Capacity Constraints
In commercial stationery distribution, wholesale vendors do not deliver individual odd units (e.g., pens are packed in boxes of 10 or 20; erasers in packs of 20; reams in cartons of 5). The engine automatically rounds $Q_{\text{raw}}$:
- **Low-Cost Items ($\le â‚¹15$):** Rounded up to nearest multiple of 10 units:
  $$Q^* = \lceil Q_{\text{raw}} / 10 \rceil \times 10$$
- **Mid-Tier Items ($â‚¹16 - â‚¹70$):** Rounded up to nearest multiple of 5 units:
  $$Q^* = \lceil Q_{\text{raw}} / 5 \rceil \times 5$$
- **Storage Capacity Ceiling:** Guarantees warehouse storage constraints are never breached:
  $$Q_{\text{final}} = \min(Q^*, \max(0, \text{MaxStock} - \text{CurrentStock}))$$

---

## 7. Analytical Techniques, Risk Scoring, & Explainable AI (XAI)

### 7.1 Multi-Factor Stockout Risk Scoring ($0 - 100$)
Implemented in [`src/lib/engine/riskAnalysis.ts`](file:///d:/inventory%20management/src/lib/engine/riskAnalysis.ts), this algorithm calculates a composite risk score evaluating inventory runway:

$$\text{RiskScore} = \min\left(100, \sum \text{RiskFactors}\right)$$

| Evaluated Risk Factor | Trigger Condition | Points Allocated | Managerial Rationale |
| :--- | :--- | :--- | :--- |
| **Factor A: Complete / Near Depletion** | $\text{Stock} = 0$<br>$\text{Stock} \le 5$ | **+100 pts (Immediate Critical)**<br>**+45 pts** | Immediate lost sales; walk-in customer abandonment. |
| **Factor B: Lead Time Deficit** | $\text{Stock} < LTD$<br>$\text{Stock} < LTD + SS$ | **+40 pts**<br>**+25 pts** | Stock will deplete prior to supplier delivery arrival. Safety buffer compromised. |
| **Factor C: Reorder Level Breach** | $\text{Stock} \le \text{ReorderLevel}$ | **+20 pts** | Classical reorder threshold breached. |
| **Factor D: Sales Acceleration Trend** | $\text{Velocity}_{7d} > 1.20 \times \text{Velocity}_{30d}$ | **+15 pts** | Recent demand is accelerating by $>20\%$. |
| **Factor E: Upcoming Event Surge** | Active event in horizon with $M > 1.0$ | **+15 pts** | Demand surge expected to compound depletion rate. |

- **Risk Classification Tiers:**
  - **`SAFE` (Score $< 30$):** Inventory runway exceeds lead time demand and safety buffers.
  - **`MODERATE_RISK` (Score $30 - 59$):** Reorder threshold reached; standard replenishment order required.
  - **`HIGH_RISK` (Score $\ge 60$):** Stockout imminent within supplier lead time; expedited purchase order necessary.

### 7.2 Days of Inventory Remaining (DIR) / Runway Analysis
Calculates the exact number of operational days before shelves run completely bare:
$$\text{DIR} = \frac{\text{CurrentStock}}{\text{EffectiveDailyVelocity}}$$
$$\text{EstimatedStockoutDate} = \text{CurrentDate} + \lceil \text{DIR} \rceil \text{ days}$$

### 7.3 What-If Demand Shock Simulation Engine
Implemented in [`src/lib/engine/simulation.ts`](file:///d:/inventory%20management/src/lib/engine/simulation.ts), this engine conducts multi-day trajectory simulations comparing two distinct operational paradigms under demand shocks:
1. **Conventional Static Fixed-Threshold Policy:** Orders a fixed batch size only when stock falls below a static reorder point.
2. **Intelligent Dynamic Replenishment Policy:** Dynamically calculates lead-time demand, applies event-aware surge scaling, and proactively orders before stock falls below safety margins.
- **Tracked Comparative Metrics:**
  - Cumulative Stockout Days ($D_{\text{stockout}}$)
  - Unmet Demand & Lost Sales Units ($U_{\text{lost}}$)
  - Reorder Trigger Count ($N_{\text{orders}}$)
  - Average Daily Working Capital Locked in Stock

### 7.4 Explainable AI (XAI) Causal Factor Synthesis
Implemented in [`src/lib/engine/explanation.ts`](file:///d:/inventory%20management/src/lib/engine/explanation.ts):
Rather than acting as an uninterpretable "black box," the engine outputs structured, data-grounded causal factors for every recommendation:
- Identifies specific lead-time deficits with exact runout calculations.
- Highlights targeted academic events and percentage demand impacts.
- Explains safety stock sizing in terms of daily standard deviation $\sigma_d$.

### 7.5 Model Evaluation & Benchmarking Metrics
Implemented in [`src/lib/engine/evaluation.ts`](file:///d:/inventory%20management/src/lib/engine/evaluation.ts):
Allows empirical validation of forecasts against actual historical sales:
- **Mean Absolute Error (MAE):** $\frac{1}{n} \sum_{i=1}^{n} |y_i - \hat{y}_i|$
- **Root Mean Square Error (RMSE):** $\sqrt{\frac{1}{n} \sum_{i=1}^{n} (y_i - \hat{y}_i)^2}$
- **Mean Absolute Percentage Error (MAPE):** $\frac{100\%}{n} \sum_{i=1}^{n} \left|\frac{y_i - \hat{y}_i}{y_i}\right|$
- **Weighted MAPE (WMAPE):** $\frac{\sum |y_i - \hat{y}_i|}{\sum y_i} \times 100\%$ *(Prevents division by zero on zero-sales days)*
- **Forecast Bias:** $\frac{1}{n} \sum_{i=1}^{n} (y_i - \hat{y}_i)$

---

## 8. Localhost Deployment & Verification Runbook

### 8.1 Network & Port Allocation Table

| Local Port | Service / Application Component | Technology Stack | Status Verification URL |
| :--- | :--- | :--- | :--- |
| **`3000`** | Next.js Full-Stack App & AI Engine | Next.js 14, React 18, Prisma, SQLite | `http://localhost:3000/api/dashboard` |
| **`8080`** | High-Concurrency REST API & SPA Server | Java 21 LTS Virtual Threads, JDBC | `http://localhost:8080/api/reports/dashboard` |
| **`3306`** | Relational Database Engine (Optional) | MySQL Server 8.0 (InnoDB) | `mysql -u root -p -P 3306` |

---

### 8.2 Step-by-Step Localhost Deployment Procedure

#### Step 1: Clone Repository & Install Node Dependencies
Open PowerShell or Terminal in the project root:
```powershell
cd "d:\inventory management"
npm install
```

#### Step 2: Initialize Database & Push Schema
Configure environment variables in `.env` (by default, SQLite `file:./dev.db` is selected for zero-config startup):
```powershell
# Generate Prisma Client
npx prisma generate

# Push schema directly to database
npx prisma db push
```

#### Step 3: Seed Realistic 90-Day Enterprise Dataset
Seeds all categories, suppliers, stationery SKUs, academic events, historical sales, and standardized users (`admin`, `staff`, `user1`):
```powershell
npx tsx prisma/seed.ts
```
*Expected terminal output:*
```
ðŸŒ± Starting database seeding for Smart Supermarket Store...
ðŸ§¹ Cleaned old records.
ðŸ‘¤ Seeded users: admin (admin123), staff (staff123), user1 (user123), and cashier (cashier123)
ðŸ“ Seeded 6 categories.
ðŸ­ Seeded 6 suppliers.
ðŸ“¦ Seeded 24 stationery products.
ðŸ“… Seeded 5 academic and seasonal calendar events.
ðŸ“Š Generating 90-day realistic historical sales dataset...
âœ… Created ~574 historical sales transactions with realistic patterns.
ðŸ’¡ Seeded initial intelligent reorder recommendations with explainability.
ðŸŒŸ Seeding completed successfully!
```

#### Step 4: Launch Application Server on Localhost (:3000)
```powershell
npm run dev
```
The server will bind to `http://localhost:3000`.

---

### 8.3 Alternative / Simultaneous Java 21 Backend Launch (:8080)
If demonstrating the raw Java 21 project loom virtual thread backend:
```powershell
# Compile Java classes
cd "d:\inventory management\backend"
javac -cp "lib/mysql-connector-j.jar;src" -d "bin" src/model/*.java src/util/*.java src/dao/*.java src/service/*.java src/server/*.java src/*.java

# Run Java HttpServer
java -cp "bin;lib/mysql-connector-j.jar" Main
```
*The Java server will bind to `http://localhost:8080` and serve both REST API endpoints and static assets.*

---

### 8.4 Health Check & Verification Commands

To confirm that all localhost services are responsive, execute these commands from PowerShell or bash:

#### Verification 1: Health Check Dashboard
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/dashboard" -Method Get
```
*Expected Response:* JSON containing `totalProducts: 24`, `lowStockItems: 9`, `inventoryValue`, and sales trends.

#### Verification 2: Authenticate as `admin`
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method Post -ContentType "application/json" -Body '{"username":"admin","password":"admin123"}'
```
*Expected Response:* `{"success": true, "user": {"username": "admin", "role": "ADMIN", ...}}`

#### Verification 3: Authenticate as `staff`
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method Post -ContentType "application/json" -Body '{"username":"staff","password":"staff123"}'
```
*Expected Response:* `{"success": true, "user": {"username": "staff", "role": "STAFF", ...}}`

#### Verification 4: Authenticate as `user1`
```powershell
Invoke-RestMethod -Uri "http://localhost:3000/api/auth/login" -Method Post -ContentType "application/json" -Body '{"username":"user1","password":"user123"}'
```
*Expected Response:* `{"success": true, "user": {"username": "user1", "role": "STAFF", ...}}`

#### Verification 5: Verify Java Backend (:8080)
```powershell
Invoke-RestMethod -Uri "http://localhost:8080/api/reports/dashboard" -Method Get
```
*Expected Response:* `{"totalProducts": 5, "totalStock": 229, "inventoryValue": 4770.0, ...}`

---

### 8.5 Standard Operating Procedures (SOP) & Day-in-the-Life Workflows

#### Workflow A: Daily Morning Store Opening (`admin`)
1. Navigate to `http://localhost:3000` and log in as `admin`.
2. Inspect the **Executive Dashboard**: Check the count of items in the *High Risk / Depleted* bucket.
3. Open the **Reorder View**: Review recommendations generated by the $(R, s, S)$ replenishment engine.
4. Verify whether any upcoming **Academic Calendar Events** (e.g. Mid-Term Exams) require manual adjustment of safety stock multiplier.
5. Export vendor replenishment purchase order sheet.

#### Workflow B: Front-Desk Counter POS Operations (`staff`)
1. Log in as `staff` (or click *Login staff* on the demo login portal).
2. The UI automatically opens to the **Point-of-Sale (POS)** view.
3. Type the product SKU or scan barcode (e.g., `PEN-BLK-002` or `ERS-DOM-006`).
4. Modify cart quantities; tax and total amounts update instantaneously.
5. Click **Checkout & Print Invoice**: Transaction completes atomically, decrements inventory stock in real-time, and opens the printable receipt modal.

#### Workflow C: Inward Stock Receiving & Damaged Goods Audit (`user1`)
1. Log in as `user1`.
2. Open **Inventory Operations**: Select *Inward Stock Receipt*.
3. Choose supplier and product SKU, enter received batch quantity, and submit. The audit ledger records the inward movement and updates shelf stock.
4. If damaged items are discovered during shelf stocking: Select *Log Damaged Stock*, enter damaged quantity and reason code (e.g., "Ink leakage during shelf stocking"). Defective units are deducted from sellable stock.
5. Open **Simulation View**: Run a What-If demand shock test to evaluate warehouse resilience under unexpected surges.

---

### 8.6 Troubleshooting & Maintenance Matrix

| Symptom / Issue | Underlying Root Cause | Corrective Resolution Protocol |
| :--- | :--- | :--- |
| **Port 3000 is already in use** | An existing Node or Next.js background process is bound to port 3000. | Execute `Get-Process node \| Stop-Process -Force` in PowerShell, or launch Next.js on an alternate port: `npm run dev -- -p 3001`. |
| **Port 8080 is already in use** | A prior Java process or Tomcat instance is holding the socket. | Identify and terminate process: `Get-NetTCPConnection -LocalPort 8080` followed by `Stop-Process -Id <PID> -Force`. |
| **Database file locked (`dev.db-journal`)** | SQLite transaction interrupted mid-write. | Restart the Next.js process; SQLite will automatically rollback any pending journal transactions. |
| **CORS policy error on port 8080** | Browser blocking cross-origin requests from custom web host. | The Java server includes `SimpleHttpServer.java` with automatic `Access-Control-Allow-Origin: *` headers. Verify you are connecting to `http://localhost:8080/api`. |
| **Bcrypt password check failing** | Seed credentials altered or salt mismatch. | Re-run `npx tsx prisma/seed.ts` to cleanly refresh salted hashes for `admin`, `staff`, and `user1`. |

---

### 9. Document Governance & Release Metadata

- **Runbook Version:** `v2.4.0-ENTERPRISE`
- **Specification Status:** Fully Approved & Validated against Localhost Execution
- **System Identifiers Used:** `admin` (Store Administrator), `staff` (Billing Cashier), `user1` (Inventory Operations Lead)
- **Deployment Targets Tested:** `http://localhost:3000` (Next.js 14) & `http://localhost:8080` (Java 21 LTS)
